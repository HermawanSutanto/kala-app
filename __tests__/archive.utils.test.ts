import { filterArchivePhotos } from '@/utils/archive.utils';
import type { PapPhoto } from '@/types/domain.types';

function makePhoto(overrides: Partial<PapPhoto>): PapPhoto {
  return {
    id: overrides.id ?? 'p1',
    spaceId: 's1',
    dateKey: overrides.dateKey ?? '2026-11-10',
    senderId: 'u1',
    senderName: overrides.senderName ?? 'Kamu',
    capturedAt: overrides.capturedAt ?? '2026-11-10T10:00:00.000Z',
    timeLabel: '10:00',
    localPath: 'photos/s1/p1.webp',
    caption: 'Test',
    location: null,
    special: overrides.special ?? false,
    sticker: null,
    qualityMode: 'webp_saver',
    sizeBytes: 1000,
    sizeLabel: '1 KB · WebP',
    reactions: { '❤️': 0, '😂': 0, '🔥': 0, '🥹': 0 },
    myReacts: [],
    comments: [],
    syncStatus: 'local_only',
    createdAt: '2026-11-10T10:00:00.000Z',
    updatedAt: '2026-11-10T10:00:00.000Z',
    deletedAt: null,
  };
}

describe('archive.utils', () => {
  const sample: PapPhoto[] = [
    makePhoto({ id: 'a', dateKey: '2026-10-20', senderName: 'Nadia', special: true }),
    makePhoto({ id: 'b', dateKey: '2026-11-05', senderName: 'Kamu', special: false }),
    makePhoto({ id: 'c', dateKey: '2026-11-18', senderName: 'Bima', special: true }),
  ];

  test('filters by month and specialOnly and sorts newest first', () => {
    const nov = filterArchivePhotos(sample, {
      spaceType: 'circle',
      monthFilter: '2026-11',
      specialOnly: false,
      senderFilter: 'all',
    });
    expect(nov.map((p) => p.id)).toEqual(['c', 'b']);

    const specialOnly = filterArchivePhotos(sample, {
      spaceType: 'circle',
      monthFilter: 'all',
      specialOnly: true,
      senderFilter: 'all',
    });
    expect(specialOnly.map((p) => p.id)).toEqual(['c', 'a']);
  });

  test('applies senderFilter in circle mode and ignores it in couple mode', () => {
    const circleFiltered = filterArchivePhotos(sample, {
      spaceType: 'circle',
      monthFilter: 'all',
      specialOnly: false,
      senderFilter: 'Bima',
    });
    expect(circleFiltered.map((p) => p.id)).toEqual(['c']);

    const coupleIgnored = filterArchivePhotos(sample, {
      spaceType: 'couple',
      monthFilter: 'all',
      specialOnly: false,
      senderFilter: 'Bima',
    });
    expect(coupleIgnored.map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });
});

