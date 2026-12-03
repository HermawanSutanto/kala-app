import {
  aggregateReactionsFromMap,
  generateInviteCode,
  needsMediaDownload,
  normalizeInviteCode,
  shouldSyncSpaceToCloud,
} from '@/utils/sync.utils';

describe('sync.utils', () => {
  test('shouldSyncSpaceToCloud keeps personal space strictly local', () => {
    expect(shouldSyncSpaceToCloud({ type: 'personal', isShared: false })).toBe(false);
    expect(shouldSyncSpaceToCloud({ type: 'personal', isShared: true })).toBe(false);
    expect(shouldSyncSpaceToCloud({ type: 'couple', isShared: false })).toBe(false);
    expect(shouldSyncSpaceToCloud({ type: 'couple', isShared: true })).toBe(true);
    expect(shouldSyncSpaceToCloud({ type: 'circle', isShared: true })).toBe(true);
  });

  test('needsMediaDownload checks local file existence and mediaVersion without unnecessary downloads', () => {
    const sharedSpace = { type: 'couple' as const, isShared: true };
    const personalSpace = { type: 'personal' as const, isShared: false };
    const basePhoto = {
      deletedAt: null,
      r2Key: 'spaces/s1/photos/p1.webp',
      remoteUrl: 'https://worker.example/media/s1/p1.webp',
      mediaVersion: 1,
      localMediaVersion: 1,
    };

    // 1. Personal space never downloads from cloud
    expect(
      needsMediaDownload({ space: personalSpace, photo: basePhoto, localFileExists: false })
    ).toBe(false);

    // 2. Soft-deleted photo skips download
    expect(
      needsMediaDownload({
        space: sharedSpace,
        photo: { ...basePhoto, deletedAt: '2026-12-01T00:00:00Z' },
        localFileExists: false,
      })
    ).toBe(false);

    // 3. No remote key/url skips download
    expect(
      needsMediaDownload({
        space: sharedSpace,
        photo: { ...basePhoto, r2Key: null, remoteUrl: null },
        localFileExists: false,
      })
    ).toBe(false);

    // 4. Missing local file requires download
    expect(
      needsMediaDownload({ space: sharedSpace, photo: basePhoto, localFileExists: false })
    ).toBe(true);

    // 5. Outdated localMediaVersion requires download even when file exists
    expect(
      needsMediaDownload({
        space: sharedSpace,
        photo: { ...basePhoto, mediaVersion: 2, localMediaVersion: 1 },
        localFileExists: true,
      })
    ).toBe(true);

    // 6. Existing file + matching mediaVersion skips download
    expect(
      needsMediaDownload({ space: sharedSpace, photo: basePhoto, localFileExists: true })
    ).toBe(false);
  });

  test('aggregateReactionsFromMap aggregates unique reactions across users', () => {
    const result = aggregateReactionsFromMap(
      {
        u1: ['❤️', '😂', '❤️'],
        u2: ['❤️', '🥹'],
      },
      'u2'
    );
    expect(result.reactions).toEqual({
      '❤️': 2,
      '😂': 1,
      '🔥': 0,
      '🥹': 1,
    });
    expect(result.myReacts).toEqual(['❤️', '🥹']);
  });

  test('generateInviteCode and normalizeInviteCode handle codes and kala://invite links', () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^KALA-[A-Z0-9]{6}$/);
    expect(normalizeInviteCode('  kala-ab23cd ')).toBe('KALA-AB23CD');
    expect(normalizeInviteCode('kala://invite/kala-9x4m2p')).toBe('KALA-9X4M2P');
  });
});
