import { REACTION_EMOJIS } from '@/utils/constants';
import type { PapPhoto, ReactionEmoji, Space } from '@/types/domain.types';

const INVITE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Hanya Ruang Bersama (couple/circle dengan isShared = true) yang disinkronkan
 * ke Firebase & Cloudflare R2. Album Pribadi (`personal`) selalu 100% lokal.
 */
export function shouldSyncSpaceToCloud(space: Pick<Space, 'type' | 'isShared'>): boolean {
  return space.type !== 'personal' && space.isShared;
}

/**
 * Pola Check-Before-Download:
 * - Lewati jika bukan Ruang Bersama
 * - Lewati jika sudah masuk Trash atau belum ada key/URL remote
 * - Download hanya jika file belum ada di lokal ATAU versi media di cloud lebih baru
 */
export function needsMediaDownload(params: {
  space: Pick<Space, 'type' | 'isShared'>;
  photo: Pick<
    PapPhoto,
    'deletedAt' | 'r2Key' | 'remoteUrl' | 'mediaVersion' | 'localMediaVersion'
  >;
  localFileExists: boolean;
}): boolean {
  const { space, photo, localFileExists } = params;
  if (!shouldSyncSpaceToCloud(space)) return false;
  if (photo.deletedAt) return false;
  if (!photo.r2Key && !photo.remoteUrl) return false;
  if (!localFileExists) return true;
  const remoteVer = photo.mediaVersion ?? 1;
  const localVer = photo.localMediaVersion ?? 0;
  return localVer < remoteVer;
}

export function aggregateReactionsFromMap(
  reactionsByUser: Record<string, ReactionEmoji[]> | undefined,
  currentUid: string | null
): { reactions: Record<ReactionEmoji, number>; myReacts: ReactionEmoji[] } {
  const counts: Record<ReactionEmoji, number> = {
    '❤️': 0,
    '😂': 0,
    '🔥': 0,
    '🥹': 0,
  };
  let myReacts: ReactionEmoji[] = [];

  if (!reactionsByUser) {
    return { reactions: counts, myReacts };
  }

  for (const [uid, emojis] of Object.entries(reactionsByUser)) {
    if (!Array.isArray(emojis)) continue;
    const unique = new Set<ReactionEmoji>();
    for (const emoji of emojis) {
      if (REACTION_EMOJIS.includes(emoji) && !unique.has(emoji)) {
        unique.add(emoji);
        counts[emoji] = (counts[emoji] ?? 0) + 1;
      }
    }
    if (currentUid && uid === currentUid) {
      myReacts = Array.from(unique);
    }
  }

  return { reactions: counts, myReacts };
}

export function generateInviteCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * INVITE_CHARS.length);
    code += INVITE_CHARS[idx] ?? 'K';
  }
  return `KALA-${code}`;
}

export function normalizeInviteCode(raw: string): string {
  const trimmed = raw.trim();
  const match = /invite\/([a-zA-Z0-9-]+)/i.exec(trimmed);
  const candidate = match?.[1] ?? trimmed;
  return candidate.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
}
