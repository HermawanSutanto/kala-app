import type { ArchiveFaceFilter, PapMoodTag, PapPhoto, SpaceMode } from '@/types/domain.types';

export interface ArchiveFilterParams {
  spaceType: SpaceMode;
  allowSenderFilter?: boolean;
  monthFilter: string; // 'all' or 'YYYY-MM'
  specialOnly: boolean;
  senderFilter: string; // 'all' or senderName
  searchQuery?: string;
  faceFilter?: ArchiveFaceFilter;
  moodFilter?: PapMoodTag | 'all';
}

export function filterArchivePhotos(
  photos: PapPhoto[],
  params: ArchiveFilterParams
): PapPhoto[] {
  const query = (params.searchQuery ?? '').trim().toLowerCase();
  const faceFilter = params.faceFilter ?? 'all';
  const moodFilter = params.moodFilter ?? 'all';

  return photos
    .filter((p) => {
      if (params.monthFilter !== 'all' && !p.dateKey.startsWith(params.monthFilter)) {
        return false;
      }
      if (params.specialOnly && !p.special) {
        return false;
      }
      if (
        (params.spaceType === 'circle' || params.allowSenderFilter) &&
        params.senderFilter !== 'all' &&
        p.senderName !== params.senderFilter
      ) {
        return false;
      }
      if (faceFilter === 'with_faces' && (p.faceCount ?? 0) < 1) {
        return false;
      }
      if (faceFilter === 'couple_group' && (p.faceCount ?? 0) < 2) {
        return false;
      }
      if (faceFilter === 'smiles' && (p.smileScore ?? 0) < 0.65) {
        return false;
      }
      if (moodFilter !== 'all' && p.moodTag !== moodFilter) {
        return false;
      }
      if (query.length > 0) {
        const haystack = [
          p.caption,
          p.senderName,
          p.dateKey,
          p.location?.name ?? '',
          p.location?.shortName ?? '',
          ...p.comments.map((c) => c.text),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.capturedAt.localeCompare(a.capturedAt));
}
