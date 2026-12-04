import { NativeModules, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

import { resolvePhotoUri } from '@/services/fileStorage.service';
import { getSpaceThemePreset } from '@/theme/spaceThemes';
import { computeEffectiveDaysLeft, isAnnualRecurringCategory } from '@/utils/date.utils';
import type { ImportantDate, PapPhoto, Space, WidgetSnapshot } from '@/types/domain.types';

const WIDGET_SNAPSHOT_PATH = `${FileSystem.documentDirectory ?? ''}widget-snapshot.json`;

/**
 * Writes the active Space snapshot to local storage so native Android Glance / iOS WidgetKit
 * extensions can render the latest Daily PAP, streak, and countdown offline.
 */
export async function syncLocalWidgetSnapshot(params: {
  space: Space;
  photos: PapPhoto[];
  dates: ImportantDate[];
}): Promise<void> {
  if (!FileSystem.documentDirectory) return;

  const sortedPhotos = [...params.photos].sort((a, b) =>
    b.capturedAt.localeCompare(a.capturedAt)
  );
  const latest = sortedPhotos[0] ?? null;

  const upcomingDates = params.dates
    .map((d) => {
      const info = computeEffectiveDaysLeft(
        d.dateIso,
        d.autoBirthday || isAnnualRecurringCategory(d.category)
      );
      return { date: d, daysLeft: info.daysLeft, isPast: info.isPast };
    })
    .filter((item) => !item.isPast && item.daysLeft > 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const nextUpcoming = upcomingDates[0] ?? null;
  const theme = getSpaceThemePreset(params.space.themeId);

  const snapshot: WidgetSnapshot = {
    updatedAt: new Date().toISOString(),
    spaceId: params.space.id,
    spaceName: params.space.name,
    themeId: params.space.themeId,
    accentColor: theme.accent,
    streakDays: params.space.streakDays,
    latestPhotoUri: latest ? resolvePhotoUri(latest.localPath) : null,
    latestDateKey: latest?.dateKey ?? null,
    latestFocalX: latest?.focalX ?? 0.5,
    latestFocalY: latest?.focalY ?? 0.5,
    latestCaption: latest?.caption || 'Belum ada PAP hari ini',
    latestSender: latest?.senderName || 'Kala',
    nextDateTitle: nextUpcoming?.date.title ?? null,
    nextDateDaysLeft: nextUpcoming?.daysLeft ?? null,
  };

  try {
    await FileSystem.writeAsStringAsync(WIDGET_SNAPSHOT_PATH, JSON.stringify(snapshot));
    if (Platform.OS === 'android') {
      const widgetMod = NativeModules.KalaWidget as
        | { refreshAllWidgets?: () => void }
        | undefined;
      widgetMod?.refreshAllWidgets?.();
    }
  } catch {
    // Non-fatal if snapshot write fails
  }
}
