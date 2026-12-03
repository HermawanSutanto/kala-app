import { localBackupSchema } from '@/services/localBackup.schema';

describe('localBackupSchema', () => {
  test('accepts valid version 1 Kala local backup payload', () => {
    const valid = localBackupSchema.safeParse({
      version: 1,
      exportedAt: '2026-12-03T02:00:00.000Z',
      preferences: {
        localUserName: 'Raka',
        darkMode: false,
        activeSpaceId: 'sp-1',
      },
      spaces: [
        {
          id: 'sp-1',
          name: 'Kita Berdua',
          type: 'couple',
          memberCap: 2,
          isShared: false,
          members: [{ id: 'm-1', name: 'Raka', role: 'Pemilik', birthdayLabel: '14 Apr' }],
          themeId: 'terracotta',
          frameStyle: 'minimal',
          hdQuality: false,
          streakDays: 5,
          dailyPrompt: null,
          syncStatus: 'local_only',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-03T00:00:00.000Z',
        },
      ],
      photos: [],
      dates: [],
    });
    expect(valid.success).toBe(true);
  });

  test('rejects invalid backup version or malformed payload', () => {
    const bad = localBackupSchema.safeParse({
      version: 2,
      spaces: [],
    });
    expect(bad.success).toBe(false);
  });
});
