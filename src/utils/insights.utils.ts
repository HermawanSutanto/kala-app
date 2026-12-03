import { MOOD_TAGS, REACTION_EMOJIS } from '@/utils/constants';
import type { PapMoodTag, PapPhoto, ReactionEmoji } from '@/types/domain.types';

export interface SpaceInsightsSummary {
  totalPhotos: number;
  monthPhotosCount: number;
  longestStreak: number;
  favoriteWeekday: string;
  topLocations: { name: string; count: number }[];
  facePhotoCount: number;
  coupleGroupCount: number;
  smileCount: number;
  smileRatePct: number;
  topReaction: { emoji: ReactionEmoji; count: number } | null;
  moodBreakdown: { id: PapMoodTag; label: string; emoji: string; count: number }[];
}

const WEEKDAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export function computeLongestStreak(dateKeys: string[]): number {
  const uniqueSorted = Array.from(
    new Set(dateKeys.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)))
  ).sort();
  if (uniqueSorted.length === 0) return 0;

  let best = 1;
  let current = 1;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const prevParts = uniqueSorted[i - 1]!.split('-').map(Number);
    const curParts = uniqueSorted[i]!.split('-').map(Number);
    const prevMs = Date.UTC(prevParts[0]!, prevParts[1]! - 1, prevParts[2]!);
    const curMs = Date.UTC(curParts[0]!, curParts[1]! - 1, curParts[2]!);
    const diffDays = Math.round((curMs - prevMs) / 86_400_000);
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function computeYearMonthlyCounts(photos: PapPhoto[], year: number): number[] {
  const counts = Array.from({ length: 12 }, () => 0);
  const yearPrefix = `${year}-`;
  for (const p of photos) {
    if (!p.dateKey.startsWith(yearPrefix)) continue;
    const month = Number(p.dateKey.slice(5, 7));
    if (month >= 1 && month <= 12) {
      counts[month - 1] = (counts[month - 1] ?? 0) + 1;
    }
  }
  return counts;
}

export function computeSpaceInsights(
  photos: PapPhoto[],
  year: number,
  month: number
): SpaceInsightsSummary {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthPhotosCount = photos.filter((p) => p.dateKey.startsWith(monthPrefix)).length;
  const longestStreak = computeLongestStreak(photos.map((p) => p.dateKey));

  const weekdayCounts = new Map<number, number>();
  const locCounts = new Map<string, number>();
  const reactTotals: Record<ReactionEmoji, number> = {
    '❤️': 0,
    '😂': 0,
    '🔥': 0,
    '🥹': 0,
  };
  const moodCounts = new Map<PapMoodTag, number>();

  let facePhotoCount = 0;
  let coupleGroupCount = 0;
  let smileCount = 0;

  for (const p of photos) {
    const [y, m, d] = p.dateKey.split('-').map(Number);
    if (y && m && d) {
      const dow = new Date(y, m - 1, d).getDay();
      weekdayCounts.set(dow, (weekdayCounts.get(dow) ?? 0) + 1);
    }

    if (p.location?.shortName) {
      const key = p.location.shortName;
      locCounts.set(key, (locCounts.get(key) ?? 0) + 1);
    }

    if ((p.faceCount ?? 0) >= 1) facePhotoCount += 1;
    if ((p.faceCount ?? 0) >= 2) coupleGroupCount += 1;
    if ((p.smileScore ?? 0) >= 0.65) smileCount += 1;

    for (const em of REACTION_EMOJIS) {
      reactTotals[em] += p.reactions[em] ?? 0;
    }

    if (p.moodTag) {
      moodCounts.set(p.moodTag, (moodCounts.get(p.moodTag) ?? 0) + 1);
    }
  }

  let favoriteWeekday = 'Belum ada';
  let maxDowCount = 0;
  weekdayCounts.forEach((cnt, dow) => {
    if (cnt > maxDowCount) {
      maxDowCount = cnt;
      favoriteWeekday = WEEKDAY_NAMES_ID[dow] ?? 'Senin';
    }
  });

  const topLocations = Array.from(locCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));

  let topReaction: { emoji: ReactionEmoji; count: number } | null = null;
  for (const em of REACTION_EMOJIS) {
    const c = reactTotals[em];
    if (c > 0 && (!topReaction || c > topReaction.count)) {
      topReaction = { emoji: em, count: c };
    }
  }

  const smileRatePct =
    facePhotoCount > 0 ? Math.round((smileCount / facePhotoCount) * 100) : 0;

  const moodBreakdown = MOOD_TAGS.map((tag) => ({
    id: tag.id,
    label: tag.label,
    emoji: tag.emoji,
    count: moodCounts.get(tag.id) ?? 0,
  }));

  return {
    totalPhotos: photos.length,
    monthPhotosCount,
    longestStreak,
    favoriteWeekday,
    topLocations,
    facePhotoCount,
    coupleGroupCount,
    smileCount,
    smileRatePct,
    topReaction,
    moodBreakdown,
  };
}
