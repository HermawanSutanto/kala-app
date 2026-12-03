import {
  buildReactionFloatSpecs,
  getActiveReactionEmojis,
} from '@/utils/reaction.utils';

describe('reaction.utils', () => {
  test('extracts unique active emojis in display order', () => {
    const active = getActiveReactionEmojis({
      reactions: { '❤️': 2, '😂': 0, '🔥': 1, '🥹': 0 },
      myReacts: ['❤️', '🥹'],
    });
    expect(active).toEqual(['❤️', '🔥', '🥹']);
  });

  test('limits floating reaction specs and cycles variety across active emojis', () => {
    const single = buildReactionFloatSpecs(['❤️'], 1);
    expect(single.length).toBe(5);
    expect(single.every((s) => s.emoji === '❤️')).toBe(true);

    const variety = buildReactionFloatSpecs(['❤️', '😂', '🔥', '🥹'], 2);
    expect(variety.length).toBe(10);
    const unique = new Set(variety.map((s) => s.emoji));
    expect(unique).toEqual(new Set(['❤️', '😂', '🔥', '🥹']));
  });

  test('returns empty array when no active emojis or nonce is 0', () => {
    expect(buildReactionFloatSpecs([], 1)).toEqual([]);
    expect(buildReactionFloatSpecs(['❤️'], 0)).toEqual([]);
  });
});
