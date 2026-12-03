import { addDaysToIso, getTodayDateKey } from '@/utils/date.utils';

/**
 * Computes consecutive daily PAP streak ending at `todayKey` (or yesterday if today
 * does not have a PAP yet). Duplicate photos on the same day count once.
 */
export function computeCurrentStreak(
  dateKeys: string[],
  todayKey: string = getTodayDateKey()
): number {
  const uniqueDates = new Set(dateKeys.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  if (uniqueDates.size === 0) return 0;

  let cursor = uniqueDates.has(todayKey) ? todayKey : addDaysToIso(todayKey, -1);
  if (!uniqueDates.has(cursor)) return 0;

  let streak = 0;
  while (uniqueDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToIso(cursor, -1);
  }
  return streak;
}

/**
 * Deterministic streak update when adding a PAP:
 * - Multiple PAPs on the same day never inflate the streak twice.
 * - Preserves seeded historical streak continuity if the Space already has a streak >= 1.
 */
export function computeNextStreakAfterAdd(
  currentStreak: number,
  existingDateKeys: string[],
  addedDateKey: string,
  todayKey: string = getTodayDateKey()
): number {
  const uniqueExisting = new Set(existingDateKeys);
  const actualChain = computeCurrentStreak([...existingDateKeys, addedDateKey], todayKey);

  if (addedDateKey !== todayKey) {
    return Math.max(currentStreak, actualChain);
  }

  if (uniqueExisting.has(todayKey)) {
    return Math.max(currentStreak, actualChain, 1);
  }

  return Math.max(currentStreak + 1, actualChain);
}

/**
 * Deterministic streak update when deleting a PAP:
 * - Only decreases if deleting the last remaining PAP on todayKey.
 */
export function computeNextStreakAfterDelete(
  currentStreak: number,
  remainingDateKeys: string[],
  deletedDateKey: string,
  todayKey: string = getTodayDateKey()
): number {
  const actualChain = computeCurrentStreak(remainingDateKeys, todayKey);
  if (deletedDateKey !== todayKey) {
    return Math.max(0, Math.min(currentStreak, Math.max(actualChain, currentStreak)));
  }

  const stillHasToday = remainingDateKeys.includes(todayKey);
  if (stillHasToday) {
    return Math.max(currentStreak, actualChain, 1);
  }

  return Math.max(actualChain, Math.max(0, currentStreak - 1));
}
