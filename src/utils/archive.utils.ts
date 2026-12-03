import type { PapPhoto, SpaceMode } from '@/types/domain.types';

export interface ArchiveFilterParams {
  spaceType: SpaceMode;
  monthFilter: string; // 'all' or 'YYYY-MM'
  specialOnly: boolean;
  senderFilter: string; // 'all' or senderName
}

export function filterArchivePhotos(
  photos: PapPhoto[],
  params: ArchiveFilterParams
): PapPhoto[] {
  return photos
    .filter((p) => {
      if (params.monthFilter !== 'all' && !p.dateKey.startsWith(params.monthFilter)) {
        return false;
      }
      if (params.specialOnly && !p.special) {
        return false;
      }
      if (
        params.spaceType === 'circle' &&
        params.senderFilter !== 'all' &&
        p.senderName !== params.senderFilter
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.capturedAt.localeCompare(a.capturedAt));
}
