import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import {
  localBackupSchema,
  type LocalBackupPayload,
} from '@/services/localBackup.schema';

import { dateRepository } from '@/repositories/date.repository';
import { photoRepository } from '@/repositories/photo.repository';
import { spaceRepository } from '@/repositories/space.repository';
import {
  deleteAllLocalPhotos,
  ensurePhotoDir,
  resolvePhotoUri,
} from '@/services/fileStorage.service';
import {
  scheduleDailyStreakReminder,
  scheduleDateReminderH1,
} from '@/services/localNotification.service';
import { getTodayDateKey } from '@/utils/date.utils';
import type { ImportantDate, PapPhoto, Space } from '@/types/domain.types';

export { localBackupSchema, type LocalBackupPayload } from '@/services/localBackup.schema';

export async function exportLocalBackupFile(): Promise<{ ok: boolean; reason?: string }> {
  const spaces = spaceRepository.getAllSpaces();
  const photos: (PapPhoto & { imageBase64?: string })[] = [];
  const dates: ImportantDate[] = [];

  for (const sp of spaces) {
    const spPhotos = photoRepository.getPhotosBySpace(sp.id);
    for (const p of spPhotos) {
      let imageBase64: string | undefined;
      try {
        const uri = resolvePhotoUri(p.localPath);
        const info = await FileSystem.getInfoAsync(uri);
        if (info.exists) {
          imageBase64 = await FileSystem.readAsStringAsync(uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
        }
      } catch {
        imageBase64 = undefined;
      }
      photos.push({ ...p, imageBase64 });
    }
    dates.push(...dateRepository.getDatesBySpace(sp.id));
  }

  const payload: LocalBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    preferences: {
      localUserName: spaceRepository.getLocalUserName(),
      darkMode: spaceRepository.getPreference('darkMode') === 'true',
      activeSpaceId: spaceRepository.getPreference('activeSpaceId') ?? spaces[0]?.id ?? '',
      streakReminderEnabled: spaceRepository.getPreference('streakReminderEnabled') === 'true',
      hapticsEnabled: spaceRepository.getPreference('hapticsEnabled') !== 'false',
    },
    spaces,
    photos,
    dates,
  };

  const fileName = `kala-backup-${getTodayDateKey()}.kala.json`;
  const targetUri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory ?? ''}${fileName}`;
  await FileSystem.writeAsStringAsync(targetUri, JSON.stringify(payload));

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    return { ok: false, reason: 'Fitur berbagi tidak tersedia di perangkat ini.' };
  }

  await Sharing.shareAsync(targetUri, {
    mimeType: 'application/json',
    dialogTitle: 'Simpan Cadangan Lokal Kala',
  });
  return { ok: true };
}

export async function importLocalBackupFile(): Promise<{
  ok: boolean;
  reason?: string;
  restoredSpaces?: number;
  restoredPhotos?: number;
}> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', '*/*'],
    copyToCacheDirectory: true,
  });

  if (picked.canceled || !picked.assets[0]) {
    return { ok: false, reason: 'canceled' };
  }

  const rawText = await FileSystem.readAsStringAsync(picked.assets[0].uri);
  let jsonRaw: unknown;
  try {
    jsonRaw = JSON.parse(rawText);
  } catch {
    return { ok: false, reason: 'File cadangan bukan JSON yang valid.' };
  }

  const parsed = localBackupSchema.safeParse(jsonRaw);
  if (!parsed.success) {
    return { ok: false, reason: 'Format file cadangan Kala tidak sesuai.' };
  }

  const data = parsed.data;
  if (data.spaces.length === 0) {
    return { ok: false, reason: 'File cadangan tidak memiliki data Space.' };
  }

  spaceRepository.clearAllData();
  await deleteAllLocalPhotos();

  for (const sp of data.spaces) {
    const spaceObj: Space = {
      ...sp,
      memberCap: sp.memberCap,
    };
    spaceRepository.insertRawSpace(spaceObj);
  }

  for (const photo of data.photos) {
    const ext = photo.qualityMode === 'hd_original' ? 'jpg' : 'webp';
    const relativePath = `photos/${photo.spaceId}/${photo.id}.${ext}`;
    let restoredLocalPath = '';
    if (photo.imageBase64) {
      await ensurePhotoDir(photo.spaceId);
      await FileSystem.writeAsStringAsync(resolvePhotoUri(relativePath), photo.imageBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      restoredLocalPath = relativePath;
    }

    const { imageBase64: _ignore, ...rest } = photo;
    void _ignore;
    photoRepository.insertPhoto({
      ...rest,
      focalX: rest.focalX ?? 0.5,
      focalY: rest.focalY ?? 0.5,
      faceCount: rest.faceCount ?? 0,
      smileScore: rest.smileScore ?? 0,
      moodTag: rest.moodTag ?? null,
      localPath: restoredLocalPath,
      localMediaVersion: restoredLocalPath ? 1 : 0,
      remoteUrl: null,
      sticker: rest.sticker ?? null,
      deletedAt: rest.deletedAt ?? null,
    });
  }

  const spaceNameMap = new Map(data.spaces.map((sp) => [sp.id, sp.name]));
  for (const d of data.dates) {
    let restoredNotifId: string | null = null;
    if (d.reminderEnabled) {
      restoredNotifId = await scheduleDateReminderH1({
        dateId: d.id,
        title: d.title,
        dateIso: d.dateIso,
        spaceName: spaceNameMap.get(d.spaceId) ?? 'Kala',
      });
    }
    dateRepository.insertRawDate({
      ...d,
      notificationId: restoredNotifId,
    });
  }

  spaceRepository.setLocalUserName(data.preferences.localUserName);
  spaceRepository.setPreference('darkMode', data.preferences.darkMode ? 'true' : 'false');
  spaceRepository.setPreference('activeSpaceId', data.preferences.activeSpaceId);
  spaceRepository.setPreference(
    'hapticsEnabled',
    data.preferences.hapticsEnabled === false ? 'false' : 'true'
  );
  spaceRepository.setPreference('onboardingCompleted', 'true');

  if (data.preferences.streakReminderEnabled) {
    const streakNotifId = await scheduleDailyStreakReminder(20, 0);
    spaceRepository.setPreference('streakReminderEnabled', streakNotifId ? 'true' : 'false');
    spaceRepository.setPreference('streakReminderNotificationId', streakNotifId ?? '');
  } else {
    spaceRepository.setPreference('streakReminderEnabled', 'false');
    spaceRepository.setPreference('streakReminderNotificationId', '');
  }

  return {
    ok: true,
    restoredSpaces: data.spaces.length,
    restoredPhotos: data.photos.length,
  };
}
