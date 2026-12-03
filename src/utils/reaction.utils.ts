import { REACTION_EMOJIS } from '@/utils/constants';
import type { PapPhoto, ReactionEmoji } from '@/types/domain.types';

export interface FloatingReactionSpec {
  id: number;
  emoji: ReactionEmoji;
  startXRatio: number;
  driftX: number;
  riseY: number;
  delayMs: number;
  durationMs: number;
  scale: number;
  rotateDeg: number;
}

function pseudoRandom(seed: number): number {
  const raw = Math.sin(seed * 19.37 + 0.73) * 43758.5453;
  return raw - Math.floor(raw);
}

export function getActiveReactionEmojis(
  photo: Pick<PapPhoto, 'reactions' | 'myReacts'>
): ReactionEmoji[] {
  return REACTION_EMOJIS.filter(
    (em) => photo.myReacts.includes(em) || (photo.reactions[em] ?? 0) > 0
  );
}

export function buildReactionFloatSpecs(
  emojis: ReactionEmoji[],
  burstNonce: number
): FloatingReactionSpec[] {
  if (emojis.length === 0 || burstNonce <= 0) return [];

  const totalCount = Math.min(10, Math.max(5, emojis.length * 3));
  return Array.from({ length: totalCount }, (_, idx) => {
    const r1 = pseudoRandom(burstNonce * 97 + idx * 5 + 1);
    const r2 = pseudoRandom(burstNonce * 97 + idx * 5 + 2);
    const r3 = pseudoRandom(burstNonce * 97 + idx * 5 + 3);
    const r4 = pseudoRandom(burstNonce * 97 + idx * 5 + 4);

    return {
      id: burstNonce * 100 + idx,
      emoji: emojis[idx % emojis.length]!,
      startXRatio: 0.14 + r1 * 0.72,
      driftX: (r2 - 0.5) * 68,
      riseY: 165 + r3 * 125,
      delayMs: Math.round(r4 * 260 + idx * 35),
      durationMs: Math.round(920 + r2 * 380),
      scale: 0.9 + r3 * 0.45,
      rotateDeg: (r1 - 0.5) * 32,
    };
  });
}
