import { getDatabase } from '@/db/database';
import { deleteLocalPhoto } from '@/services/fileStorage.service';
import { formatIndonesianDate, getTodayDateKey } from '@/utils/date.utils';
import { generateUuid } from '@/utils/id.utils';
import { isItemOwnedByCurrentUser } from '@/utils/sync.utils';
import type {
  OnThisDayMemory,
  PapMoodTag,
  PapPhoto,
  PhotoComment,
  PhotoLocation,
  ReactionEmoji,
  SyncStatus,
} from '@/types/domain.types';

interface PhotoRow {
  id: string;
  space_id: string;
  date_key: string;
  sender_id: string;
  sender_name: string;
  captured_at: string;
  time_label: string;
  local_path: string;
  remote_url: string | null;
  r2_key: string | null;
  media_version: number | null;
  local_media_version: number | null;
  caption: string;
  location_json: string | null;
  special: number;
  sticker: string | null;
  quality_mode: string;
  size_bytes: number;
  size_label: string;
  reactions_json: string;
  my_reacts_json: string;
  reactions_by_user_json: string | null;
  focal_x: number | null;
  focal_y: number | null;
  face_count: number | null;
  smile_score: number | null;
  mood_tag: string | null;
  sync_status: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface CommentRow {
  id: string;
  photo_id: string;
  author_id: string;
  author_name: string;
  text: string;
  sync_status: string;
  created_at: string;
}

function parseJsonSafe<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapRowsToPhotos(photoRows: PhotoRow[], commentRows: CommentRow[]): PapPhoto[] {
  const commentsByPhoto = new Map<string, PhotoComment[]>();
  for (const c of commentRows) {
    const list = commentsByPhoto.get(c.photo_id) ?? [];
    list.push({
      id: c.id,
      photoId: c.photo_id,
      authorId: c.author_id,
      authorName: c.author_name,
      text: c.text,
      syncStatus: c.sync_status as SyncStatus,
      createdAt: c.created_at,
    });
    commentsByPhoto.set(c.photo_id, list);
  }

  return photoRows.map((row) => ({
    id: row.id,
    spaceId: row.space_id,
    dateKey: row.date_key,
    senderId: row.sender_id,
    senderName: row.sender_name,
    capturedAt: row.captured_at,
    timeLabel: row.time_label,
    localPath: row.local_path,
    remoteUrl: row.remote_url,
    r2Key: row.r2_key ?? null,
    mediaVersion: typeof row.media_version === 'number' ? row.media_version : 1,
    localMediaVersion:
      typeof row.local_media_version === 'number' ? row.local_media_version : 1,
    caption: row.caption,
    location: parseJsonSafe<PhotoLocation | null>(row.location_json, null),
    special: row.special === 1,
    sticker: row.sticker,
    qualityMode: row.quality_mode === 'hd_original' ? 'hd_original' : 'webp_saver',
    sizeBytes: row.size_bytes,
    sizeLabel: row.size_label,
    reactions: parseJsonSafe<Record<ReactionEmoji, number>>(row.reactions_json, {
      '❤️': 0,
      '😂': 0,
      '🔥': 0,
      '🥹': 0,
    }),
    myReacts: parseJsonSafe<ReactionEmoji[]>(row.my_reacts_json, []),
    reactionsByUser: parseJsonSafe<Record<string, ReactionEmoji[]> | undefined>(
      row.reactions_by_user_json,
      undefined
    ),
    comments: commentsByPhoto.get(row.id) ?? [],
    focalX: typeof row.focal_x === 'number' ? row.focal_x : 0.5,
    focalY: typeof row.focal_y === 'number' ? row.focal_y : 0.5,
    faceCount: typeof row.face_count === 'number' ? row.face_count : 0,
    smileScore: typeof row.smile_score === 'number' ? row.smile_score : 0,
    moodTag: (row.mood_tag as PapMoodTag | null) ?? null,
    syncStatus: row.sync_status as SyncStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  }));
}

export const photoRepository = {
  getPhotosBySpace(spaceId: string): PapPhoto[] {
    const db = getDatabase();
    const photoRows = db.getAllSync<PhotoRow>(
      `SELECT * FROM pap_photos
       WHERE space_id = ? AND deleted_at IS NULL
       ORDER BY date_key DESC, captured_at ASC;`,
      [spaceId]
    );
    if (photoRows.length === 0) return [];

    const commentRows = db.getAllSync<CommentRow>(
      `SELECT c.* FROM photo_comments c
       INNER JOIN pap_photos p ON p.id = c.photo_id
       WHERE p.space_id = ? AND p.deleted_at IS NULL
       ORDER BY c.created_at ASC;`,
      [spaceId]
    );
    return mapRowsToPhotos(photoRows, commentRows);
  },

  getTrashedPhotos(spaceId: string): PapPhoto[] {
    const db = getDatabase();
    const photoRows = db.getAllSync<PhotoRow>(
      `SELECT * FROM pap_photos
       WHERE space_id = ? AND deleted_at IS NOT NULL
       ORDER BY deleted_at DESC;`,
      [spaceId]
    );
    if (photoRows.length === 0) return [];
    const commentRows = db.getAllSync<CommentRow>(
      `SELECT c.* FROM photo_comments c
       INNER JOIN pap_photos p ON p.id = c.photo_id
       WHERE p.space_id = ? AND p.deleted_at IS NOT NULL
       ORDER BY c.created_at ASC;`,
      [spaceId]
    );
    return mapRowsToPhotos(photoRows, commentRows);
  },

  getPhotoById(photoId: string): PapPhoto | null {
    const db = getDatabase();
    const row = db.getFirstSync<PhotoRow>('SELECT * FROM pap_photos WHERE id = ?;', [photoId]);
    if (!row) return null;
    const commentRows = db.getAllSync<CommentRow>(
      'SELECT * FROM photo_comments WHERE photo_id = ? ORDER BY created_at ASC;',
      [photoId]
    );
    return mapRowsToPhotos([row], commentRows)[0] ?? null;
  },

  insertPhoto(photo: PapPhoto): void {
    const db = getDatabase();
    db.runSync(
      `INSERT INTO pap_photos (
        id, space_id, date_key, sender_id, sender_name, captured_at, time_label,
        local_path, remote_url, r2_key, media_version, local_media_version,
        caption, location_json, special, sticker,
        quality_mode, size_bytes, size_label, reactions_json, my_reacts_json, reactions_by_user_json,
        focal_x, focal_y, face_count, smile_score, mood_tag,
        sync_status, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        photo.id,
        photo.spaceId,
        photo.dateKey,
        photo.senderId,
        photo.senderName,
        photo.capturedAt,
        photo.timeLabel,
        photo.localPath,
        photo.remoteUrl ?? null,
        photo.r2Key ?? null,
        photo.mediaVersion ?? 1,
        photo.localMediaVersion ?? 1,
        photo.caption,
        photo.location ? JSON.stringify(photo.location) : null,
        photo.special ? 1 : 0,
        photo.sticker ?? null,
        photo.qualityMode,
        photo.sizeBytes,
        photo.sizeLabel,
        JSON.stringify(photo.reactions),
        JSON.stringify(photo.myReacts),
        photo.reactionsByUser ? JSON.stringify(photo.reactionsByUser) : null,
        photo.focalX,
        photo.focalY,
        photo.faceCount,
        photo.smileScore,
        photo.moodTag ?? null,
        photo.syncStatus,
        photo.createdAt,
        photo.updatedAt,
        photo.deletedAt ?? null,
      ]
    );
    for (const c of photo.comments) {
      db.runSync(
        `INSERT INTO photo_comments (id, photo_id, author_id, author_name, text, sync_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [c.id, photo.id, c.authorId, c.authorName, c.text, c.syncStatus, c.createdAt]
      );
    }
  },

  updateSpecial(photoId: string, special: boolean, sticker: string | null): void {
    const db = getDatabase();
    db.runSync(
      'UPDATE pap_photos SET special = ?, sticker = ?, updated_at = ? WHERE id = ?;',
      [special ? 1 : 0, sticker, new Date().toISOString(), photoId]
    );
  },

  updatePhotoDetails(
    photoId: string,
    params: {
      caption: string;
      location: PhotoLocation | null;
      sticker: string | null;
      focalX?: number;
      focalY?: number;
      moodTag?: PapMoodTag | null;
    }
  ): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE pap_photos
       SET caption = ?, location_json = ?, sticker = ?,
           focal_x = COALESCE(?, focal_x),
           focal_y = COALESCE(?, focal_y),
           mood_tag = ?,
           updated_at = ?
       WHERE id = ?;`,
      [
        params.caption.trim() || 'PAP harian',
        params.location ? JSON.stringify(params.location) : null,
        params.sticker,
        params.focalX ?? null,
        params.focalY ?? null,
        params.moodTag ?? null,
        new Date().toISOString(),
        photoId,
      ]
    );
  },

  deleteComment(commentId: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM photo_comments WHERE id = ?;', [commentId]);
  },

  updateReactions(
    photoId: string,
    reactions: Record<ReactionEmoji, number>,
    myReacts: ReactionEmoji[],
    reactionsByUser?: Record<string, ReactionEmoji[]>
  ): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE pap_photos
       SET reactions_json = ?, my_reacts_json = ?, reactions_by_user_json = ?, updated_at = ?
       WHERE id = ?;`,
      [
        JSON.stringify(reactions),
        JSON.stringify(myReacts),
        reactionsByUser ? JSON.stringify(reactionsByUser) : null,
        new Date().toISOString(),
        photoId,
      ]
    );
  },

  updateCloudMediaState(
    photoId: string,
    params: {
      r2Key?: string | null;
      remoteUrl?: string | null;
      mediaVersion?: number;
      syncStatus: SyncStatus;
    }
  ): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE pap_photos
       SET r2_key = COALESCE(?, r2_key),
           remote_url = COALESCE(?, remote_url),
           media_version = COALESCE(?, media_version),
           sync_status = ?
       WHERE id = ?;`,
      [
        params.r2Key ?? null,
        params.remoteUrl ?? null,
        params.mediaVersion ?? null,
        params.syncStatus,
        photoId,
      ]
    );
  },

  updateLocalMediaState(
    photoId: string,
    params: {
      localPath: string;
      localMediaVersion: number;
      sizeBytes?: number;
    }
  ): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE pap_photos
       SET local_path = ?, local_media_version = ?, size_bytes = COALESCE(?, size_bytes)
       WHERE id = ?;`,
      [params.localPath, params.localMediaVersion, params.sizeBytes ?? null, photoId]
    );
  },

  upsertRemotePhoto(remote: PapPhoto): void {
    const db = getDatabase();
    const existing = db.getFirstSync<{
      local_path: string;
      local_media_version: number | null;
      sync_status: string;
      updated_at: string;
    }>('SELECT local_path, local_media_version, sync_status, updated_at FROM pap_photos WHERE id = ?;', [
      remote.id,
    ]);

    if (
      existing &&
      ((existing.sync_status === 'pending_sync' && existing.updated_at >= remote.updatedAt) ||
        existing.updated_at > remote.updatedAt)
    ) {
      return;
    }

    if (!existing) {
      db.runSync(
        `INSERT INTO pap_photos (
          id, space_id, date_key, sender_id, sender_name, captured_at, time_label,
          local_path, remote_url, r2_key, media_version, local_media_version,
          caption, location_json, special, sticker,
          quality_mode, size_bytes, size_label, reactions_json, my_reacts_json, reactions_by_user_json,
          focal_x, focal_y, face_count, smile_score, mood_tag,
          sync_status, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          remote.id,
          remote.spaceId,
          remote.dateKey,
          remote.senderId,
          remote.senderName,
          remote.capturedAt,
          remote.timeLabel,
          remote.localPath,
          remote.remoteUrl ?? null,
          remote.r2Key ?? null,
          remote.mediaVersion ?? 1,
          0, // Not downloaded yet on this device
          remote.caption,
          remote.location ? JSON.stringify(remote.location) : null,
          remote.special ? 1 : 0,
          remote.sticker ?? null,
          remote.qualityMode,
          remote.sizeBytes,
          remote.sizeLabel,
          JSON.stringify(remote.reactions),
          JSON.stringify(remote.myReacts),
          remote.reactionsByUser ? JSON.stringify(remote.reactionsByUser) : null,
          remote.focalX,
          remote.focalY,
          remote.faceCount,
          remote.smileScore,
          remote.moodTag ?? null,
          remote.syncStatus,
          remote.createdAt,
          remote.updatedAt,
          remote.deletedAt ?? null,
        ]
      );
      return;
    }

    // Preserve local_path & local_media_version so check-before-download keeps accurate local state!
    db.runSync(
      `UPDATE pap_photos SET
        sender_name = ?,
        remote_url = COALESCE(?, remote_url),
        r2_key = COALESCE(?, r2_key),
        media_version = ?,
        caption = ?,
        location_json = ?,
        special = ?,
        sticker = ?,
        quality_mode = ?,
        size_bytes = ?,
        size_label = ?,
        reactions_json = ?,
        my_reacts_json = ?,
        reactions_by_user_json = ?,
        focal_x = ?,
        focal_y = ?,
        face_count = ?,
        smile_score = ?,
        mood_tag = ?,
        sync_status = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?;`,
      [
        remote.senderName,
        remote.remoteUrl ?? null,
        remote.r2Key ?? null,
        remote.mediaVersion ?? 1,
        remote.caption,
        remote.location ? JSON.stringify(remote.location) : null,
        remote.special ? 1 : 0,
        remote.sticker ?? null,
        remote.qualityMode,
        remote.sizeBytes,
        remote.sizeLabel,
        JSON.stringify(remote.reactions),
        JSON.stringify(remote.myReacts),
        remote.reactionsByUser ? JSON.stringify(remote.reactionsByUser) : null,
        remote.focalX,
        remote.focalY,
        remote.faceCount,
        remote.smileScore,
        remote.moodTag ?? null,
        remote.syncStatus,
        remote.updatedAt,
        remote.deletedAt ?? null,
        remote.id,
      ]
    );
  },

  upsertRemoteComment(comment: PhotoComment): void {
    const db = getDatabase();
    db.runSync(
      `INSERT INTO photo_comments (id, photo_id, author_id, author_name, text, sync_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         author_name = excluded.author_name,
         text = excluded.text,
         sync_status = excluded.sync_status;`,
      [
        comment.id,
        comment.photoId,
        comment.authorId,
        comment.authorName,
        comment.text,
        comment.syncStatus,
        comment.createdAt,
      ]
    );
  },

  reassignSenderIdForSpace(
    spaceId: string,
    oldSenderId: string,
    newSenderId: string,
    newSenderName: string
  ): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE pap_photos
       SET sender_id = ?, sender_name = ?
       WHERE space_id = ? AND sender_id = ?;`,
      [newSenderId, newSenderName, spaceId, oldSenderId]
    );
    db.runSync(
      `UPDATE photo_comments
       SET author_id = ?, author_name = ?
       WHERE author_id = ? AND photo_id IN (SELECT id FROM pap_photos WHERE space_id = ?);`,
      [newSenderId, newSenderName, oldSenderId, spaceId]
    );
  },

  renameLocalUserAcrossAllSpaces(params: {
    oldName: string;
    newName: string;
    ownedUserIds: Set<string>;
    otherMemberIds: Set<string>;
    sharedSpaceIds: Set<string>;
  }): {
    updatedPhotos: { id: string; spaceId: string }[];
    updatedComments: { comment: PhotoComment; spaceId: string }[];
  } {
    const db = getDatabase();
    const now = new Date().toISOString();

    const allPhotos = db.getAllSync<{
      id: string;
      space_id: string;
      sender_id: string;
      sender_name: string;
    }>('SELECT id, space_id, sender_id, sender_name FROM pap_photos;');

    const updatedPhotos: { id: string; spaceId: string }[] = [];
    for (const row of allPhotos) {
      const owned = isItemOwnedByCurrentUser({
        authorId: row.sender_id,
        authorName: row.sender_name,
        spaceId: row.space_id,
        oldName: params.oldName,
        ownedUserIds: params.ownedUserIds,
        otherMemberIds: params.otherMemberIds,
        sharedSpaceIds: params.sharedSpaceIds,
      });
      if (owned && row.sender_name !== params.newName) {
        db.runSync('UPDATE pap_photos SET sender_name = ?, updated_at = ? WHERE id = ?;', [
          params.newName,
          now,
          row.id,
        ]);
        updatedPhotos.push({ id: row.id, spaceId: row.space_id });
      }
    }

    const allComments = db.getAllSync<{
      id: string;
      photo_id: string;
      author_id: string;
      author_name: string;
      text: string;
      sync_status: string;
      created_at: string;
      space_id: string;
    }>(
      `SELECT c.id, c.photo_id, c.author_id, c.author_name, c.text, c.sync_status, c.created_at, p.space_id
       FROM photo_comments c
       INNER JOIN pap_photos p ON p.id = c.photo_id;`
    );

    const updatedComments: { comment: PhotoComment; spaceId: string }[] = [];
    for (const row of allComments) {
      const owned = isItemOwnedByCurrentUser({
        authorId: row.author_id,
        authorName: row.author_name,
        spaceId: row.space_id,
        oldName: params.oldName,
        ownedUserIds: params.ownedUserIds,
        otherMemberIds: params.otherMemberIds,
        sharedSpaceIds: params.sharedSpaceIds,
      });
      if (owned && row.author_name !== params.newName) {
        db.runSync('UPDATE photo_comments SET author_name = ? WHERE id = ?;', [
          params.newName,
          row.id,
        ]);
        updatedComments.push({
          spaceId: row.space_id,
          comment: {
            id: row.id,
            photoId: row.photo_id,
            authorId: row.author_id,
            authorName: params.newName,
            text: row.text,
            syncStatus: row.sync_status as SyncStatus,
            createdAt: row.created_at,
          },
        });
      }
    }

    return { updatedPhotos, updatedComments };
  },

  reconcileRemotePhotosForSpace(spaceId: string, remotePhotos: PapPhoto[]): string[] {
    const db = getDatabase();
    for (const rp of remotePhotos) {
      this.upsertRemotePhoto(rp);
    }
    const remoteIds = new Set(remotePhotos.map((p) => p.id));
    const localSyncedPhotos = db.getAllSync<{ id: string; local_path: string }>(
      `SELECT id, local_path
       FROM pap_photos
       WHERE space_id = ? AND sync_status = 'synced';`,
      [spaceId]
    );
    const deletedLocalPaths: string[] = [];
    for (const row of localSyncedPhotos) {
      if (!remoteIds.has(row.id)) {
        db.runSync('DELETE FROM photo_comments WHERE photo_id = ?;', [row.id]);
        db.runSync('DELETE FROM pap_photos WHERE id = ?;', [row.id]);
        if (row.local_path && row.local_path.trim().length > 0) {
          deletedLocalPaths.push(row.local_path);
        }
      }
    }
    return deletedLocalPaths;
  },

  reconcileRemoteCommentsForSpace(spaceId: string, remoteComments: PhotoComment[]): void {
    const db = getDatabase();
    for (const comment of remoteComments) {
      this.upsertRemoteComment(comment);
    }
    const remoteIds = new Set(remoteComments.map((c) => c.id));
    const localSyncedComments = db.getAllSync<{ id: string }>(
      `SELECT c.id
       FROM photo_comments c
       INNER JOIN pap_photos p ON p.id = c.photo_id
       WHERE p.space_id = ? AND c.sync_status = 'synced';`,
      [spaceId]
    );
    for (const row of localSyncedComments) {
      if (!remoteIds.has(row.id)) {
        db.runSync('DELETE FROM photo_comments WHERE id = ?;', [row.id]);
      }
    }
  },

  applyRemotePhotoDeltas(spaceId: string, upserts: PapPhoto[], purgedIds: string[]): string[] {
    const db = getDatabase();
    for (const rp of upserts) {
      this.upsertRemotePhoto(rp);
    }
    const deletedLocalPaths: string[] = [];
    for (const id of purgedIds) {
      const existing = db.getFirstSync<{ local_path: string }>(
        'SELECT local_path FROM pap_photos WHERE id = ? AND space_id = ?;',
        [id, spaceId]
      );
      if (existing) {
        db.runSync('DELETE FROM photo_comments WHERE photo_id = ?;', [id]);
        db.runSync('DELETE FROM pap_photos WHERE id = ?;', [id]);
        if (existing.local_path && existing.local_path.trim().length > 0) {
          deletedLocalPaths.push(existing.local_path);
        }
      }
    }
    return deletedLocalPaths;
  },

  applyRemoteCommentDeltas(upserts: PhotoComment[], purgedIds: string[]): void {
    const db = getDatabase();
    for (const comment of upserts) {
      this.upsertRemoteComment(comment);
    }
    for (const id of purgedIds) {
      db.runSync('DELETE FROM photo_comments WHERE id = ?;', [id]);
    }
  },

  addComment(params: { photoId: string; authorId: string; authorName: string; text: string }): PhotoComment {
    const db = getDatabase();
    const comment: PhotoComment = {
      id: generateUuid(),
      photoId: params.photoId,
      authorId: params.authorId,
      authorName: params.authorName,
      text: params.text.trim(),
      syncStatus: 'local_only',
      createdAt: new Date().toISOString(),
    };
    db.runSync(
      `INSERT INTO photo_comments (id, photo_id, author_id, author_name, text, sync_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        comment.id,
        comment.photoId,
        comment.authorId,
        comment.authorName,
        comment.text,
        comment.syncStatus,
        comment.createdAt,
      ]
    );
    return comment;
  },

  softDeletePhoto(photoId: string): string {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.runSync(
      'UPDATE pap_photos SET deleted_at = ?, updated_at = ? WHERE id = ?;',
      [now, now, photoId]
    );
    return now;
  },

  restorePhoto(photoId: string): void {
    const db = getDatabase();
    db.runSync(
      'UPDATE pap_photos SET deleted_at = NULL, updated_at = ? WHERE id = ?;',
      [new Date().toISOString(), photoId]
    );
  },

  async permanentlyDeletePhoto(photo: PapPhoto): Promise<void> {
    const db = getDatabase();
    db.runSync('DELETE FROM pap_photos WHERE id = ?;', [photo.id]);
    await deleteLocalPhoto(photo.localPath);
  },

  async deletePhoto(photo: PapPhoto): Promise<void> {
    await this.permanentlyDeletePhoto(photo);
  },

  async purgeExpiredTrash(maxAgeDays = 30): Promise<number> {
    const db = getDatabase();
    const cutoff = new Date(Date.now() - maxAgeDays * 86_400_000).toISOString();
    const expired = db.getAllSync<{ id: string; local_path: string }>(
      'SELECT id, local_path FROM pap_photos WHERE deleted_at IS NOT NULL AND deleted_at < ?;',
      [cutoff]
    );
    for (const row of expired) {
      db.runSync('DELETE FROM pap_photos WHERE id = ?;', [row.id]);
      await deleteLocalPhoto(row.local_path);
    }
    return expired.length;
  },

  getOnThisDayMemory(spaceId: string, todayKey: string = getTodayDateKey()): OnThisDayMemory | null {
    const db = getDatabase();
    const currentYear = Number(todayKey.slice(0, 4));
    const mmDd = todayKey.slice(5, 10);

    const row = db.getFirstSync<PhotoRow>(
      `SELECT * FROM pap_photos
       WHERE space_id = ?
         AND deleted_at IS NULL
         AND substr(date_key, 6, 5) = ?
         AND CAST(substr(date_key, 1, 4) AS INTEGER) < ?
       ORDER BY date_key DESC
       LIMIT 1;`,
      [spaceId, mmDd, currentYear]
    );
    if (!row) return null;

    const photoYear = Number(row.date_key.slice(0, 4));
    return {
      dateLabel: formatIndonesianDate(row.date_key),
      title: row.caption || 'Kenangan di hari ini',
      photoId: row.id,
      localPath: row.local_path,
      yearsAgo: Math.max(1, currentYear - photoYear),
    };
  },
};
