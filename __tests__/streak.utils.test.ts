import {
  computeCurrentStreak,
  computeNextStreakAfterAdd,
  computeNextStreakAfterDelete,
  computeStreakStatus,
  getStreakTierInfo,
} from '@/utils/streak.utils';

describe('streak.utils', () => {
  test('computeCurrentStreak counts consecutive days ending today or yesterday', () => {
    expect(
      computeCurrentStreak(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-03')
    ).toBe(3);
    // Still preserves streak if today has no PAP yet, as long as yesterday exists
    expect(
      computeCurrentStreak(['2026-12-01', '2026-12-02'], '2026-12-03')
    ).toBe(2);
    // Duplicate photos on same day only count once
    expect(
      computeCurrentStreak(['2026-12-02', '2026-12-02', '2026-12-03'], '2026-12-03')
    ).toBe(2);
    // Gap breaks streak
    expect(
      computeCurrentStreak(['2026-11-30', '2026-12-03'], '2026-12-03')
    ).toBe(1);
  });

  test('computeNextStreakAfterAdd increments once per day and never double-counts same day', () => {
    // First PAP today increments streak
    expect(
      computeNextStreakAfterAdd(42, ['2026-12-02'], '2026-12-03', '2026-12-03')
    ).toBe(43);

    // Second PAP today keeps streak unchanged
    expect(
      computeNextStreakAfterAdd(43, ['2026-12-02', '2026-12-03'], '2026-12-03', '2026-12-03')
    ).toBe(43);
  });

  test('computeNextStreakAfterDelete only decrements when removing last remaining photo today', () => {
    // Still another photo today -> keep streak
    expect(
      computeNextStreakAfterDelete(43, ['2026-12-03'], '2026-12-03', '2026-12-03')
    ).toBe(43);

    // Last photo today removed -> decrement back
    expect(
      computeNextStreakAfterDelete(43, ['2026-12-02'], '2026-12-03', '2026-12-03')
    ).toBe(42);
  });

  test('computeStreakStatus applies 1x/month Streak Freeze and midnight grace period', () => {
    // Missed 1 day (2026-12-03) inside 2026-12 -> saved by monthly Streak Freeze, counts only real PAP days
    const frozenStatus = computeStreakStatus(
      ['2026-12-01', '2026-12-02', '2026-12-04'],
      new Date(2026, 11, 4, 14, 0, 0)
    );
    expect(frozenStatus).toEqual({
      streakDays: 3,
      freezeUsedThisMonth: true,
      inGraceWindow: false,
    });

    // Two missed days in the same month (12-02 and 12-03) break the streak before gap
    const twoMisses = computeStreakStatus(
      ['2026-12-01', '2026-12-04'],
      new Date(2026, 11, 4, 14, 0, 0)
    );
    expect(twoMisses.streakDays).toBe(1);

    // One gap in Nov and one gap in Dec (different months) both freeze independently
    const crossMonth = computeStreakStatus(
      ['2026-11-28', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-04'],
      new Date(2026, 11, 4, 14, 0, 0)
    );
    expect(crossMonth.streakDays).toBe(5);
    expect(crossMonth.freezeUsedThisMonth).toBe(true);

    // Grace window (00:30 local): yesterday (12-03) empty still keeps 12-01..12-02 active without consuming freeze
    const grace = computeStreakStatus(
      ['2026-12-01', '2026-12-02'],
      new Date(2026, 11, 4, 0, 30, 0)
    );
    expect(grace).toEqual({
      streakDays: 2,
      freezeUsedThisMonth: false,
      inGraceWindow: true,
    });
  });

  test('getStreakTierInfo maps streak counts across all 5 flame tiers', () => {
    expect(getStreakTierInfo(0).id).toBe('dormant');
    expect(getStreakTierInfo(3).id).toBe('spark');
    expect(getStreakTierInfo(14).id).toBe('blazing');
    expect(getStreakTierInfo(45).id).toBe('plasma');
    expect(getStreakTierInfo(120).id).toBe('cosmic');
    expect(getStreakTierInfo(120).nextThreshold).toBeNull();
  });
});

