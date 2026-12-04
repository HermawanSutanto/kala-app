import {
  addDaysToIso,
  buildMonthGrid,
  computeDaysLeft,
  computeEffectiveDaysLeft,
  formatDayMonthShort,
  formatIndonesianDate,
  formatMonthYearLabel,
  isAnnualRecurringCategory,
  parseIsoDate,
  resolveNextOccurrenceIso,
  shiftMonth,
} from '@/utils/date.utils';

describe('date.utils', () => {
  test('parseIsoDate validates real calendar dates and rejects invalid ones', () => {
    const valid = parseIsoDate('2026-11-23');
    expect(valid).not.toBeNull();
    expect(valid?.getFullYear()).toBe(2026);
    expect(valid?.getMonth()).toBe(10);
    expect(valid?.getDate()).toBe(23);

    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('invalid-date')).toBeNull();
  });

  test('formatIndonesianDate & formatDayMonthShort format Indonesian labels', () => {
    expect(formatIndonesianDate('2026-12-02')).toBe('2 Des 2026');
    expect(formatDayMonthShort('2026-11-05')).toBe('05/11');
    expect(formatMonthYearLabel(2026, 11)).toBe('November 2026');
  });

  test('computeDaysLeft returns non-negative countdown days', () => {
    expect(computeDaysLeft('2026-12-14', '2026-11-23')).toBe(21);
    expect(computeDaysLeft('2026-11-23', '2026-11-23')).toBe(0);
    expect(computeDaysLeft('2026-11-01', '2026-11-23')).toBe(0);
  });

  test('shiftMonth and addDaysToIso handle year boundaries', () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(addDaysToIso('2026-12-30', 3)).toBe('2027-01-02');
  });

  test('buildMonthGrid starts Monday-first and pads rows to multiples of 7', () => {
    // 2026-11-01 is Sunday -> Monday-first offset = 6 leading nulls, 30 days => 36 -> padded to 42
    const nov2026 = buildMonthGrid(2026, 11);
    expect(nov2026.length % 7).toBe(0);
    expect(nov2026.slice(0, 6).every((s) => s.dayNumber === null)).toBe(true);
    expect(nov2026[6]?.dayNumber).toBe(1);
    expect(nov2026[6]?.dateKey).toBe('2026-11-01');
  });

  test('resolveNextOccurrenceIso and computeEffectiveDaysLeft handle recurring annual dates', () => {
    expect(isAnnualRecurringCategory('Anniversary')).toBe(true);
    expect(isAnnualRecurringCategory('Ulang Tahun')).toBe(true);
    expect(isAnnualRecurringCategory('Trip')).toBe(false);

    // Past-year anniversary rolls forward to next upcoming annual occurrence
    expect(resolveNextOccurrenceIso('2024-05-10', true, '2026-12-04')).toBe('2027-05-10');
    const rolling = computeEffectiveDaysLeft('2024-05-10', true, '2026-12-04');
    expect(rolling.isPast).toBe(false);
    expect(rolling.isToday).toBe(false);
    expect(rolling.daysLeft).toBeGreaterThan(150);

    // Same calendar month/day from an earlier year counts as Today
    expect(computeEffectiveDaysLeft('2023-12-04', true, '2026-12-04')).toEqual({
      daysLeft: 0,
      isToday: true,
      isPast: false,
      nextIso: '2026-12-04',
    });

    // Non-recurring past date stays isPast
    expect(computeEffectiveDaysLeft('2026-11-01', false, '2026-12-04')).toEqual({
      daysLeft: 0,
      isToday: false,
      isPast: true,
      nextIso: '2026-11-01',
    });

    // Leap day clamps cleanly to Feb 28 in non-leap year 2026
    expect(resolveNextOccurrenceIso('2024-02-29', true, '2026-01-10')).toBe('2026-02-28');
  });
});
