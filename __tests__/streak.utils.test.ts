import {
  computeCurrentStreak,
  computeNextStreakAfterAdd,
  computeNextStreakAfterDelete,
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
});

