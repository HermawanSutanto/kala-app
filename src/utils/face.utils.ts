import type { ImageContentPosition } from 'expo-image';

import type { PapPhoto } from '@/types/domain.types';

export function clampFocal(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0.5;
  return Math.max(0.05, Math.min(0.95, value));
}

export function getPhotoContentPosition(
  focalX?: number | null,
  focalY?: number | null
): ImageContentPosition {
  const leftPct = `${Math.round(clampFocal(focalX) * 100)}%` as `${number}%`;
  const topPct = `${Math.round(clampFocal(focalY) * 100)}%` as `${number}%`;
  return { left: leftPct, top: topPct };
}

export function getFaceSmartLabel(faceCount: number, smileScore: number): string | null {
  if (faceCount <= 0) return null;
  const smiling = smileScore >= 0.65;
  if (faceCount === 1) {
    return smiling ? 'Potret Tersenyum' : '1 Wajah';
  }
  if (faceCount === 2) {
    return smiling ? 'Berdua Bahagia' : 'Berdua';
  }
  return smiling ? `Grup ${faceCount} · Ceria` : `Grup ${faceCount} Orang`;
}

export function scorePhotoForRecap(photo: PapPhoto): number {
  const reactTotal = Object.values(photo.reactions).reduce((acc, n) => acc + n, 0);
  const specialBonus = photo.special ? 100 : 0;
  const smileBonus = photo.smileScore >= 0.65 ? 40 : photo.smileScore * 20;
  const coupleBonus = photo.faceCount >= 2 ? 30 : photo.faceCount === 1 ? 12 : 0;
  const captionBonus = photo.caption.trim().length > 0 ? 5 : 0;
  return specialBonus + smileBonus + coupleBonus + reactTotal * 4 + captionBonus;
}
