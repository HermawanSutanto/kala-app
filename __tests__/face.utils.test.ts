import {
  clampFocal,
  getFaceSmartLabel,
  getPhotoContentPosition,
  scorePhotoForRecap,
} from '@/utils/face.utils';
import type { PapPhoto } from '@/types/domain.types';

function makePhoto(overrides: Partial<PapPhoto>): PapPhoto {
  return {
    id: overrides.id ?? 'p1',
    spaceId: 'sp-1',
    dateKey: '2026-12-03',
    senderId: 'u1',
    senderName: 'Raka',
    capturedAt: '2026-12-03T10:00:00.000Z',
    timeLabel: '10:00',
    localPath: 'photos/sp-1/p1.webp',
    caption: overrides.caption ?? 'Kenangan',
    location: null,
    special: overrides.special ?? false,
    sticker: null,
    qualityMode: 'webp_saver',
    sizeBytes: 1000,
    sizeLabel: '1 KB · WebP',
    reactions: overrides.reactions ?? { '❤️': 0, '😂': 0, '🔥': 0, '🥹': 0 },
    myReacts: [],
    comments: [],
    focalX: overrides.focalX ?? 0.5,
    focalY: overrides.focalY ?? 0.5,
    faceCount: overrides.faceCount ?? 0,
    smileScore: overrides.smileScore ?? 0,
    syncStatus: 'local_only',
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
    deletedAt: null,
  };
}

describe('face.utils', () => {
  test('clamps focal values and formats contentPosition percentages', () => {
    expect(clampFocal(undefined)).toBe(0.5);
    expect(clampFocal(0)).toBe(0.05);
    expect(clampFocal(1.4)).toBe(0.95);
    expect(getPhotoContentPosition(0.24, 0.78)).toEqual({ left: '24%', top: '78%' });
  });

  test('generates smart Indonesian labels for face count and smile score', () => {
    expect(getFaceSmartLabel(0, 0.9)).toBeNull();
    expect(getFaceSmartLabel(1, 0.2)).toBe('1 Wajah');
    expect(getFaceSmartLabel(1, 0.8)).toBe('Potret Tersenyum');
    expect(getFaceSmartLabel(2, 0.3)).toBe('Berdua');
    expect(getFaceSmartLabel(2, 0.75)).toBe('Berdua Bahagia');
    expect(getFaceSmartLabel(4, 0.85)).toBe('Grup 4 · Ceria');
  });

  test('scores special and smiling couple photos higher for recap selection', () => {
    const plain = makePhoto({ id: 'plain', faceCount: 0, smileScore: 0 });
    const smilingCouple = makePhoto({ id: 'couple', faceCount: 2, smileScore: 0.9 });
    const special = makePhoto({ id: 'special', special: true, faceCount: 1, smileScore: 0.7 });

    expect(scorePhotoForRecap(smilingCouple)).toBeGreaterThan(scorePhotoForRecap(plain));
    expect(scorePhotoForRecap(special)).toBeGreaterThan(scorePhotoForRecap(smilingCouple));
  });
});
