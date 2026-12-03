import {
  MAX_CAPTION_LENGTH,
  MAX_COMMENT_LENGTH,
  MAX_DATE_TITLE_LENGTH,
  MAX_SPACE_NAME_LENGTH,
} from '@/utils/constants';
import {
  createCommentSchema,
  createDateSchema,
  createPapSchema,
  createSpaceSchema,
} from '@/utils/validation.schemas';

describe('validation.schemas', () => {
  test('createSpaceSchema validates name length, mode, and theme', () => {
    const ok = createSpaceSchema.safeParse({
      name: 'Kita Berdua',
      type: 'couple',
      themeId: 'terracotta',
    });
    expect(ok.success).toBe(true);

    const personalOk = createSpaceSchema.safeParse({
      name: 'Album Pribadiku',
      type: 'personal',
      themeId: 'cobalt',
    });
    expect(personalOk.success).toBe(true);

    const tooLong = createSpaceSchema.safeParse({
      name: 'a'.repeat(MAX_SPACE_NAME_LENGTH + 1),
      type: 'circle',
      themeId: 'pine',
    });
    expect(tooLong.success).toBe(false);
  });

  test('createPapSchema enforces caption max length', () => {
    expect(
      createPapSchema.safeParse({
        spaceId: 'space-1',
        caption: 'Kopi sore bersama',
        special: false,
      }).success
    ).toBe(true);

    expect(
      createPapSchema.safeParse({
        spaceId: 'space-1',
        caption: 'x'.repeat(MAX_CAPTION_LENGTH + 1),
        special: true,
      }).success
    ).toBe(false);
  });

  test('createDateSchema enforces valid ISO date and title limit', () => {
    expect(
      createDateSchema.safeParse({
        title: 'Anniversary ke-2',
        dateIso: '2026-12-14',
        category: 'Anniversary',
      }).success
    ).toBe(true);

    expect(
      createDateSchema.safeParse({
        title: 't'.repeat(MAX_DATE_TITLE_LENGTH + 1),
        dateIso: '2026-12-14',
        category: 'Trip',
      }).success
    ).toBe(false);

    expect(
      createDateSchema.safeParse({
        title: 'Trip',
        dateIso: '2026-02-31',
        category: 'Trip',
      }).success
    ).toBe(false);
  });

  test('createCommentSchema rejects empty and overly long comments', () => {
    expect(createCommentSchema.safeParse({ text: '   ' }).success).toBe(false);
    expect(
      createCommentSchema.safeParse({ text: 'c'.repeat(MAX_COMMENT_LENGTH + 1) }).success
    ).toBe(false);
    expect(createCommentSchema.safeParse({ text: 'Mantap!' }).success).toBe(true);
  });
});
