import { getDatabase } from '@/db/database';
import { deleteLocalPhoto } from '@/services/fileStorage.service';
import { formatIndonesianDate, getTodayDateKey } from '@/utils/date.utils';
import { generateUuid } from '@/utils/id.utils';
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
  caption: string;
  location_json: string | null;
  special: number;
  sticker: string | null;
  quality_mode: string;
  size_bytes: number;
  size_label: string;
  reactions_json: string;
  my_reacts_json: string;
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

  insertPhoto(photo: PapPhoto): void {
    const db = getDatabase();
    db.runSync(
      `INSERT INTO pap_photos (
        id, space_id, date_key, sender_id, sender_name, captured_at, time_label,
        local_path, remote_url, caption, location_json, special, sticker,
        quality_mode, size_bytes, size_label, reactions_json, my_reacts_json,
        focal_x, focal_y, face_count, smile_score, mood_tag,
        sync_status, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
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
        photo.caption,
        photo.location ? JSON.stringify(photo.location) : null,
        photo.special ? 1 : 0,
        photo.sticker ?? null,
        photo.qualityMode,
        photo.sizeBytes,
        photo.sizeLabel,
        JSON.stringify(photo.reactions),
        JSON.stringify(photo.myReacts),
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
    myReacts: ReactionEmoji[]
  ): void {
    const db = getDatabase();
    db.runSync(
      'UPDATE pap_photos SET reactions_json = ?, my_reacts_json = ?, updated_at = ? WHERE id = ?;',
      [JSON.stringify(reactions), JSON.stringify(myReacts), new Date().toISOString(), photoId]
    );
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
