import { dateRepository } from '@/repositories/date.repository';
import { photoRepository } from '@/repositories/photo.repository';
import { spaceRepository } from '@/repositories/space.repository';
import { syncQueueRepository } from '@/repositories/syncQueue.repository';
import { localFileExists } from '@/services/fileStorage.service';
import {
  getCurrentFirebaseIdToken,
  isFirebaseConfigured,
  isR2WorkerConfigured,
} from '@/services/firebase.service';
import {
  deleteCommentFromCloud,
  deleteDateFromCloud,
  deletePhotoDocFromCloud,
  ensureSpaceInviteCode,
  pushCommentToCloud,
  pushDateToCloud,
  pushPhotoMetadataToCloud,
  pushSpaceToCloud,
} from '@/services/firestoreSync.service';
import {
  deletePhotoFromR2,
  downloadPhotoFromR2,
  uploadPhotoToR2,
} from '@/services/r2Media.service';
import { needsMediaDownload, shouldSyncSpaceToCloud } from '@/utils/sync.utils';
import type { AuthUserProfile, PapPhoto, PhotoComment, Space } from '@/types/domain.types';

let syncInFlight = false;
let syncRescanRequested = false;
const activeDownloads = new Set<string>();

export async function processSyncQueue(authUser: AuthUserProfile | null): Promise<{
  processed: number;
  failed: number;
  remaining: number;
  lastError: string | null;
}> {
  if (!authUser || !isFirebaseConfigured()) {
    return {
      processed: 0,
      failed: 0,
      remaining: syncQueueRepository.getPendingCount(),
      lastError: null,
    };
  }
  if (syncInFlight) {
    syncRescanRequested = true;
    return {
      processed: 0,
      failed: 0,
      remaining: syncQueueRepository.getPendingCount(),
      lastError: null,
    };
  }

  syncInFlight = true;
  syncRescanRequested = false;
  let processed = 0;
  let failed = 0;
  let lastError: string | null = null;
  const failedIdsThisRun = new Set<string>();

  try {
    const idToken = await getCurrentFirebaseIdToken();

    do {
      syncRescanRequested = false;
      const spaces = spaceRepository.getAllSpaces();
      const spaceMap = new Map(spaces.map((s) => [s.id, s]));
      const queue = syncQueueRepository.getPendingItems();

      for (const item of queue) {
        if (failedIdsThisRun.has(item.id)) continue;
        const space = spaceMap.get(item.spaceId);
        if (item.entityType !== 'photo' && (!space || !shouldSyncSpaceToCloud(space))) {
          syncQueueRepository.remove(item.id);
          continue;
        }

        try {
          if (item.entityType === 'space' && space) {
            await pushSpaceToCloud(space, authUser.uid);
            spaceRepository.updateCloudMeta(space.id, {
              syncStatus: 'synced',
              lastSyncedAt: new Date().toISOString(),
            });
            syncQueueRepository.remove(item.id);
            processed += 1;
            continue;
          }

          if (item.entityType === 'photo') {
            if (item.operation === 'purge_media') {
              let payload: { r2Key?: string | null } = {};
              try {
                payload = item.payloadJson
                  ? (JSON.parse(item.payloadJson) as { r2Key?: string | null })
                  : {};
              } catch {
                payload = {};
              }
              if (payload.r2Key && idToken && isR2WorkerConfigured()) {
                await deletePhotoFromR2({
                  spaceId: item.spaceId,
                  photoId: item.entityId,
                  r2Key: payload.r2Key,
                  idToken,
                });
              }
              await deletePhotoDocFromCloud(item.spaceId, item.entityId);
              syncQueueRepository.remove(item.id);
              processed += 1;
              continue;
            }

            if (!space || !shouldSyncSpaceToCloud(space)) {
              syncQueueRepository.remove(item.id);
              continue;
            }

            const photo = photoRepository.getPhotoById(item.entityId);
            if (!photo) {
              syncQueueRepository.remove(item.id);
              continue;
            }

            let updatedPhoto = photo;
            const hasLocalFile = await localFileExists(photo.localPath);
            const needsUpload =
              hasLocalFile &&
              (!photo.r2Key ||
                (photo.localMediaVersion ?? 1) > (photo.mediaVersion ?? 0));

            if (needsUpload && !photo.deletedAt) {
              if (!isR2WorkerConfigured() || !idToken) {
                // R2 Worker belum disiapkan: tetap sinkronkan metadata ke Firestore dulu
              } else {
                const uploadRes = await uploadPhotoToR2({
                  localPath: photo.localPath,
                  spaceId: photo.spaceId,
                  photoId: photo.id,
                  qualityMode: photo.qualityMode,
                  idToken,
                });
                const nextMediaVersion = Math.max(
                  photo.mediaVersion ?? 1,
                  photo.localMediaVersion ?? 1
                );
                photoRepository.updateCloudMediaState(photo.id, {
                  r2Key: uploadRes.r2Key,
                  remoteUrl: uploadRes.remoteUrl,
                  mediaVersion: nextMediaVersion,
                  syncStatus: 'synced',
                });
                updatedPhoto = {
                  ...photo,
                  r2Key: uploadRes.r2Key,
                  remoteUrl: uploadRes.remoteUrl,
                  mediaVersion: nextMediaVersion,
                  syncStatus: 'synced',
                };
              }
            }

            await pushPhotoMetadataToCloud(updatedPhoto);
            photoRepository.updateCloudMediaState(updatedPhoto.id, {
              syncStatus: 'synced',
            });
            syncQueueRepository.remove(item.id);
            processed += 1;
            continue;
          }

          if (item.entityType === 'comment') {
            if (item.operation === 'delete') {
              await deleteCommentFromCloud(item.spaceId, item.entityId);
              syncQueueRepository.remove(item.id);
              processed += 1;
              continue;
            }
            if (!item.payloadJson) {
              syncQueueRepository.remove(item.id);
              continue;
            }
            const comment = JSON.parse(item.payloadJson) as PhotoComment;
            await pushCommentToCloud(item.spaceId, comment);
            syncQueueRepository.remove(item.id);
            processed += 1;
            continue;
          }

          if (item.entityType === 'date') {
            if (item.operation === 'delete') {
              await deleteDateFromCloud(item.spaceId, item.entityId);
              syncQueueRepository.remove(item.id);
              processed += 1;
              continue;
            }
            const dates = dateRepository.getDatesBySpace(item.spaceId);
            const found = dates.find((d) => d.id === item.entityId);
            if (found) {
              await pushDateToCloud(found);
            }
            syncQueueRepository.remove(item.id);
            processed += 1;
          }
        } catch (err) {
          failed += 1;
          failedIdsThisRun.add(item.id);
          const msg = err instanceof Error ? err.message : 'Gagal sinkronisasi';
          lastError = msg;
          syncQueueRepository.markFailed(item.id, msg);
        }
      }
    } while (syncRescanRequested);
  } finally {
    syncInFlight = false;
    syncRescanRequested = false;
  }

  return {
    processed,
    failed,
    remaining: syncQueueRepository.getPendingCount(),
    lastError,
  };
}

/**
 * Cek tiap foto di Ruang Bersama apakah file lokal belum ada atau versi media di cloud lebih baru.
 * Mengunduh maksimal 2 foto paralel dengan prioritas foto terbaru terlebih dahulu.
 */
export async function syncMissingOrUpdatedMediaForSpace(
  space: Space,
  photos: PapPhoto[],
  onPhotoDownloaded: (photoId: string, localPath: string, sizeBytes: number) => void
): Promise<number> {
  if (!shouldSyncSpaceToCloud(space) || !isR2WorkerConfigured()) {
    return 0;
  }

  const idToken = await getCurrentFirebaseIdToken();
  if (!idToken) return 0;

  const sorted = [...photos].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const candidates: PapPhoto[] = [];

  for (const photo of sorted) {
    if (activeDownloads.has(photo.id)) continue;
    const exists = await localFileExists(photo.localPath);
    if (needsMediaDownload({ space, photo, localFileExists: exists })) {
      candidates.push(photo);
    }
  }

  if (candidates.length === 0) return 0;

  let downloadedCount = 0;
  let cursor = 0;
  const workerCount = Math.min(2, candidates.length);

  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < candidates.length) {
      const idx = cursor;
      cursor += 1;
      const photo = candidates[idx];
      if (!photo) break;

      activeDownloads.add(photo.id);
      try {
        const res = await downloadPhotoFromR2({
          r2Key: photo.r2Key,
          remoteUrl: photo.remoteUrl,
          spaceId: photo.spaceId,
          photoId: photo.id,
          qualityMode: photo.qualityMode,
          idToken,
        });
        photoRepository.updateLocalMediaState(photo.id, {
          localPath: res.localPath,
          localMediaVersion: photo.mediaVersion ?? 1,
          sizeBytes: res.sizeBytes,
        });
        downloadedCount += 1;
        onPhotoDownloaded(photo.id, res.localPath, res.sizeBytes);
      } catch {
        // Leave local_media_version unchanged so next sync retries cleanly
      } finally {
        activeDownloads.delete(photo.id);
      }
    }
  });

  await Promise.all(workers);
  return downloadedCount;
}

export async function promoteSpacesToCloud(
  spaceIds: string[],
  authUser: AuthUserProfile
): Promise<number> {
  const allSpaces = spaceRepository.getAllSpaces();
  let promotedCount = 0;

  for (const spaceId of spaceIds) {
    const space = allSpaces.find((s) => s.id === spaceId);
    if (!space || space.type === 'personal') continue;

    const updatedMembers = space.members.map((m, idx) =>
      idx === 0 || m.id === 'local-user'
        ? { ...m, id: authUser.uid, name: authUser.displayName }
        : m
    );
    const updatedMemberUids = Array.from(
      new Set([...(space.memberUids ?? []), authUser.uid])
    );

    spaceRepository.updateMembers(space.id, updatedMembers);
    spaceRepository.updateCloudMeta(space.id, {
      isShared: true,
      ownerUid: space.ownerUid || authUser.uid,
      memberUids: updatedMemberUids,
      syncStatus: 'pending_sync',
    });

    const oldSenderId = space.members[0]?.id ?? 'local-user';
    if (oldSenderId !== authUser.uid) {
      photoRepository.reassignSenderIdForSpace(
        space.id,
        oldSenderId,
        authUser.uid,
        authUser.displayName
      );
    }
    if (oldSenderId !== 'local-user') {
      photoRepository.reassignSenderIdForSpace(
        space.id,
        'local-user',
        authUser.uid,
        authUser.displayName
      );
    }

    const latestSpace = spaceRepository.getAllSpaces().find((s) => s.id === space.id);
    if (latestSpace) {
      const code = await ensureSpaceInviteCode(latestSpace, authUser.uid);
      spaceRepository.updateCloudMeta(space.id, { inviteCode: code });
      syncQueueRepository.enqueue({
        entityType: 'space',
        entityId: space.id,
        spaceId: space.id,
        operation: 'upsert',
      });
    }

    const photos = photoRepository.getPhotosBySpace(space.id);
    for (const p of photos) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: p.id,
        spaceId: space.id,
        operation: 'upsert',
      });
      for (const c of p.comments) {
        syncQueueRepository.enqueue({
          entityType: 'comment',
          entityId: c.id,
          spaceId: space.id,
          operation: 'upsert',
          payload: c,
        });
      }
    }

    const dates = dateRepository.getDatesBySpace(space.id);
    for (const d of dates) {
      syncQueueRepository.enqueue({
        entityType: 'date',
        entityId: d.id,
        spaceId: space.id,
        operation: 'upsert',
      });
    }

    promotedCount += 1;
  }

  await processSyncQueue(authUser);
  return promotedCount;
}
