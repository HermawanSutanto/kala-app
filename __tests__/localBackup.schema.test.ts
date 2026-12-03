import { localBackupSchema } from '@/services/localBackup.schema';

describe('localBackupSchema', () => {
  test('accepts legacy version 1 payload without optional face or reminder fields', () => {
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

  test('accepts full payload with streakReminderEnabled and face metadata', () => {
    const valid = localBackupSchema.safeParse({
      version: 1,
      exportedAt: '2026-12-03T02:00:00.000Z',
      preferences: {
        localUserName: 'Raka',
        darkMode: true,
        activeSpaceId: 'sp-1',
        streakReminderEnabled: true,
      },
      spaces: [],
      photos: [
        {
          id: 'ph-1',
          spaceId: 'sp-1',
          dateKey: '2026-12-03',
          senderId: 'm-1',
          senderName: 'Raka',
          capturedAt: '2026-12-03T02:00:00.000Z',
          timeLabel: '09:00',
          localPath: 'photos/sp-1/ph-1.webp',
          caption: 'Kopi pagi',
          location: null,
          special: true,
          qualityMode: 'webp_saver',
          sizeBytes: 12000,
          sizeLabel: '12 KB · WebP',
          reactions: { '❤️': 1, '😂': 0, '🔥': 0, '🥹': 0 },
          myReacts: ['❤️'],
          comments: [],
          syncStatus: 'local_only',
          focalX: 0.42,
          focalY: 0.36,
          faceCount: 2,
          smileScore: 0.91,
          createdAt: '2026-12-03T02:00:00.000Z',
          updatedAt: '2026-12-03T02:00:00.000Z',
        },
      ],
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
