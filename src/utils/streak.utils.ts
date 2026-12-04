import { addDaysToIso, getTodayDateKey } from '@/utils/date.utils';

export interface StreakComputeOptions {
  allowMonthlyFreeze?: boolean;
  isGraceWindow?: boolean;
}

export interface StreakStatusSummary {
  streakDays: number;
  freezeUsedThisMonth: boolean;
  inGraceWindow: boolean;
}

function evaluateCurrentStreak(
  dateKeys: string[],
  todayKey: string,
  options?: StreakComputeOptions
): { streakDays: number; usedFreezeMonths: Set<string> } {
  const uniqueDates = new Set(dateKeys.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  const usedFreezeMonths = new Set<string>();
  if (uniqueDates.size === 0) {
    return { streakDays: 0, usedFreezeMonths };
  }

  const yesterdayKey = addDaysToIso(todayKey, -1);
  const twoDaysAgoKey = addDaysToIso(todayKey, -2);

  let cursor: string;
  if (uniqueDates.has(todayKey)) {
    cursor = todayKey;
  } else if (uniqueDates.has(yesterdayKey)) {
    cursor = yesterdayKey;
  } else if (
    (options?.isGraceWindow || options?.allowMonthlyFreeze) &&
    uniqueDates.has(twoDaysAgoKey)
  ) {
    if (!options?.isGraceWindow && options?.allowMonthlyFreeze) {
      usedFreezeMonths.add(yesterdayKey.slice(0, 7));
    }
    cursor = twoDaysAgoKey;
  } else {
    return { streakDays: 0, usedFreezeMonths };
  }

  let streak = 0;
  while (cursor) {
    if (uniqueDates.has(cursor)) {
      streak += 1;
      cursor = addDaysToIso(cursor, -1);
      continue;
    }

    if (options?.allowMonthlyFreeze) {
      const monthKey = cursor.slice(0, 7);
      const dayBeforeGap = addDaysToIso(cursor, -1);
      if (!usedFreezeMonths.has(monthKey) && uniqueDates.has(dayBeforeGap)) {
        usedFreezeMonths.add(monthKey);
        cursor = dayBeforeGap;
        continue;
      }
    }
    break;
  }

  return { streakDays: streak, usedFreezeMonths };
}

/**
 * Computes consecutive daily PAP streak ending at `todayKey` (or yesterday if today
 * does not have a PAP yet). Duplicate photos on the same day count once.
 */
export function computeCurrentStreak(
  dateKeys: string[],
  todayKey: string = getTodayDateKey(),
  options?: StreakComputeOptions
): number {
  return evaluateCurrentStreak(dateKeys, todayKey, options).streakDays;
}

/**
 * Evaluates current streak with automatic 1x/month Streak Freeze and 00:00-02:00 midnight grace window.
 */
export function computeStreakStatus(
  dateKeys: string[],
  now: Date = new Date()
): StreakStatusSummary {
  const todayKey = getTodayDateKey(now);
  const inGraceWindow = now.getHours() < 2;
  const { streakDays, usedFreezeMonths } = evaluateCurrentStreak(dateKeys, todayKey, {
    allowMonthlyFreeze: true,
    isGraceWindow: inGraceWindow,
  });

  return {
    streakDays,
    freezeUsedThisMonth: usedFreezeMonths.has(todayKey.slice(0, 7)),
    inGraceWindow,
  };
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

export type StreakTierId = 'dormant' | 'spark' | 'blazing' | 'plasma' | 'cosmic';

export interface StreakTierInfo {
  id: StreakTierId;
  label: string;
  minDays: number;
  nextThreshold: number | null;
  nextLabel: string;
  outerColor: string;
  midColor: string;
  innerColor: string;
  auraColor: string;
  textColor: string;
  pillScale: number;
  sparkCount: number;
}

export function getStreakTierInfo(streakDays: number): StreakTierInfo {
  if (streakDays >= 100) {
    return {
      id: 'cosmic',
      label: 'Api Kosmik',
      minDays: 100,
      nextThreshold: null,
      nextLabel: 'Tingkat Maksimal',
      outerColor: '#7C3AED',
      midColor: '#EC4899',
      innerColor: '#FDE68A',
      auraColor: 'rgba(168, 85, 247, 0.24)',
      textColor: '#9333EA',
      pillScale: 1.26,
      sparkCount: 3,
    };
  }
  if (streakDays >= 30) {
    return {
      id: 'plasma',
      label: 'Api Biru',
      minDays: 30,
      nextThreshold: 100,
      nextLabel: 'Api Kosmik (100 hr)',
      outerColor: '#2563EB',
      midColor: '#06B6D4',
      innerColor: '#E0F2FE',
      auraColor: 'rgba(6, 182, 212, 0.22)',
      textColor: '#0284C7',
      pillScale: 1.18,
      sparkCount: 2,
    };
  }
  if (streakDays >= 7) {
    return {
      id: 'blazing',
      label: 'Api Membara',
      minDays: 7,
      nextThreshold: 30,
      nextLabel: 'Api Biru (30 hr)',
      outerColor: '#EA580C',
      midColor: '#F59E0B',
      innerColor: '#FEF9C3',
      auraColor: 'rgba(245, 158, 11, 0.2)',
      textColor: '#D97706',
      pillScale: 1.1,
      sparkCount: 1,
    };
  }
  if (streakDays >= 1) {
    return {
      id: 'spark',
      label: 'Percikan Awal',
      minDays: 1,
      nextThreshold: 7,
      nextLabel: 'Api Membara (7 hr)',
      outerColor: '#F97316',
      midColor: '#FB923C',
      innerColor: '#FEF08A',
      auraColor: 'rgba(249, 115, 22, 0.14)',
      textColor: '#EA580C',
      pillScale: 1.0,
      sparkCount: 0,
    };
  }
  return {
    id: 'dormant',
    label: 'Belum Mulai',
    minDays: 0,
    nextThreshold: 1,
    nextLabel: 'Percikan (1 hr)',
    outerColor: '#9CA3AF',
    midColor: '#D1D5DB',
    innerColor: '#F3F4F6',
    auraColor: 'rgba(156, 163, 175, 0.1)',
    textColor: '#6B7280',
    pillScale: 0.92,
    sparkCount: 0,
  };
}
