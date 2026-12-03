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
    caption: overrides.caption ?? 'Test',
    location: overrides.location ?? null,
    special: overrides.special ?? false,
    sticker: null,
    moodTag: overrides.moodTag ?? null,
    qualityMode: 'webp_saver',
    sizeBytes: 1000,
    sizeLabel: '1 KB · WebP',
    reactions: { '❤️': 0, '😂': 0, '🔥': 0, '🥹': 0 },
    myReacts: [],
    comments: overrides.comments ?? [],
    focalX: overrides.focalX ?? 0.5,
    focalY: overrides.focalY ?? 0.5,
    faceCount: overrides.faceCount ?? 0,
    smileScore: overrides.smileScore ?? 0,
    syncStatus: 'local_only',
    createdAt: '2026-11-10T10:00:00.000Z',
    updatedAt: '2026-11-10T10:00:00.000Z',
    deletedAt: null,
  };
}

describe('archive.utils', () => {
  const sample: PapPhoto[] = [
    makePhoto({
      id: 'a',
      dateKey: '2026-10-20',
      senderName: 'Nadia',
      special: true,
      caption: 'Kopi pagi di Kemang',
      faceCount: 2,
      smileScore: 0.88,
      moodTag: 'bahagia',
    }),
    makePhoto({
      id: 'b',
      dateKey: '2026-11-05',
      senderName: 'Kamu',
      special: false,
      caption: 'Jalan sore',
      faceCount: 1,
      smileScore: 0.25,
      comments: [
        {
          id: 'cm1',
          photoId: 'b',
          authorId: 'u2',
          authorName: 'Nadia',
          text: 'Seru banget senjanya',
          createdAt: '2026-11-05T18:00:00.000Z',
          syncStatus: 'local_only',
        },
      ],
    }),
    makePhoto({
      id: 'c',
      dateKey: '2026-11-18',
      senderName: 'Bima',
      special: true,
      caption: 'Makan malam',
      location: {
        id: 'loc-1',
        name: 'Blok M Jakarta',
        shortName: 'Blok M',
        latitude: -6.244,
        longitude: 106.798,
      },
      faceCount: 0,
      smileScore: 0,
    }),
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

  test('filters by searchQuery across caption, location, and comments', () => {
    expect(
      filterArchivePhotos(sample, {
        spaceType: 'couple',
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'all',
        searchQuery: 'blok m',
      }).map((p) => p.id)
    ).toEqual(['c']);

    expect(
      filterArchivePhotos(sample, {
        spaceType: 'couple',
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'all',
        searchQuery: 'senjanya',
      }).map((p) => p.id)
    ).toEqual(['b']);
  });

  test('filters by smart face filters (with_faces, couple_group, smiles)', () => {
    expect(
      filterArchivePhotos(sample, {
        spaceType: 'couple',
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'all',
        faceFilter: 'with_faces',
      }).map((p) => p.id)
    ).toEqual(['b', 'a']);

    expect(
      filterArchivePhotos(sample, {
        spaceType: 'couple',
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'all',
        faceFilter: 'couple_group',
      }).map((p) => p.id)
    ).toEqual(['a']);

    expect(
      filterArchivePhotos(sample, {
        spaceType: 'couple',
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'all',
        faceFilter: 'smiles',
      }).map((p) => p.id)
    ).toEqual(['a']);

    expect(
      filterArchivePhotos(sample, {
        spaceType: 'couple',
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'all',
        moodFilter: 'bahagia',
      }).map((p) => p.id)
    ).toEqual(['a']);

    expect(
      filterArchivePhotos(sample, {
        spaceType: 'personal',
        allowSenderFilter: true,
        monthFilter: 'all',
        specialOnly: false,
        senderFilter: 'Nadia',
      }).map((p) => p.id)
    ).toEqual(['a']);
  });
});
