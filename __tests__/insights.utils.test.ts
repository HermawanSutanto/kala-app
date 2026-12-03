import {
  computeLongestStreak,
  computeSpaceInsights,
  computeYearMonthlyCounts,
} from '@/utils/insights.utils';
import type { PapPhoto } from '@/types/domain.types';

function makePhoto(overrides: Partial<PapPhoto>): PapPhoto {
  return {
    id: overrides.id ?? 'p1',
    spaceId: 's1',
    dateKey: overrides.dateKey ?? '2026-12-03',
    senderId: 'u1',
    senderName: 'Kamu',
    capturedAt: '2026-12-03T10:00:00.000Z',
    timeLabel: '10:00',
    localPath: 'photos/s1/p1.webp',
    caption: 'Test',
    location: overrides.location ?? null,
    special: false,
    sticker: null,
    qualityMode: 'webp_saver',
    sizeBytes: 1000,
    sizeLabel: '1 KB · WebP',
    reactions: overrides.reactions ?? { '❤️': 1, '😂': 0, '🔥': 0, '🥹': 0 },
    myReacts: [],
    comments: [],
    focalX: 0.5,
    focalY: 0.5,
    faceCount: overrides.faceCount ?? 0,
    smileScore: overrides.smileScore ?? 0,
    moodTag: overrides.moodTag ?? null,
    syncStatus: 'local_only',
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
    deletedAt: null,
  };
}

describe('insights.utils', () => {
  test('computes longest consecutive daily streak', () => {
    expect(computeLongestStreak([])).toBe(0);
    expect(
      computeLongestStreak([
        '2026-11-01',
        '2026-11-02',
        '2026-11-05',
        '2026-11-06',
        '2026-11-07',
        '2026-11-07',
      ])
    ).toBe(3);
  });

  test('computes year monthly heatmap counts', () => {
    const photos = [
      makePhoto({ id: '1', dateKey: '2026-01-10' }),
      makePhoto({ id: '2', dateKey: '2026-01-12' }),
      makePhoto({ id: '3', dateKey: '2026-12-03' }),
      makePhoto({ id: '4', dateKey: '2025-12-03' }),
    ];
    const counts = computeYearMonthlyCounts(photos, 2026);
    expect(counts[0]).toBe(2);
    expect(counts[11]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(3);
  });

  test('computes comprehensive space insights summary', () => {
    const loc = {
      id: 'blokm',
      name: 'Blok M',
      shortName: 'Blok M',
      latitude: -6.24,
      longitude: 106.79,
    };
    const photos = [
      makePhoto({
        id: '1',
        dateKey: '2026-12-01',
        faceCount: 2,
        smileScore: 0.9,
        moodTag: 'bahagia',
        location: loc,
        reactions: { '❤️': 3, '😂': 0, '🔥': 0, '🥹': 0 },
      }),
      makePhoto({
        id: '2',
        dateKey: '2026-12-02',
        faceCount: 1,
        smileScore: 0.2,
        moodTag: 'tenang',
        location: loc,
        reactions: { '❤️': 2, '😂': 1, '🔥': 0, '🥹': 0 },
      }),
    ];

    const insights = computeSpaceInsights(photos, 2026, 12);
    expect(insights.totalPhotos).toBe(2);
    expect(insights.monthPhotosCount).toBe(2);
    expect(insights.longestStreak).toBe(2);
    expect(insights.facePhotoCount).toBe(2);
    expect(insights.coupleGroupCount).toBe(1);
    expect(insights.smileRatePct).toBe(50);
    expect(insights.topLocations[0]).toEqual({ name: 'Blok M', count: 2 });
    expect(insights.topReaction).toEqual({ emoji: '❤️', count: 5 });
    expect(insights.moodBreakdown.find((m) => m.id === 'bahagia')?.count).toBe(1);
  });
});
