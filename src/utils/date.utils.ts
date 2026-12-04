export const ID_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const ID_MONTHS_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const WEEKDAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export interface MonthCellSlot {
  key: string;
  dayNumber: number | null;
  dateKey: string | null;
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayDateKey(now: Date = new Date()): string {
  return toDateKey(now);
}

export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function formatIndonesianDate(iso: string): string {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return `${d.getDate()} ${ID_MONTHS_SHORT[d.getMonth()] ?? ''} ${d.getFullYear()}`;
}

export function formatDayMonthShort(dateKey: string): string {
  const d = parseIsoDate(dateKey);
  if (!d) return dateKey;
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}

export function formatMonthYearLabel(year: number, month1Based: number): string {
  const name = ID_MONTHS_FULL[month1Based - 1] ?? '';
  return `${name} ${year}`;
}

export function formatMonthYearShort(year: number, month1Based: number): string {
  const name = ID_MONTHS_SHORT[month1Based - 1] ?? '';
  return `${name} ${year}`;
}

export function computeDaysLeft(iso: string, baseIso: string = getTodayDateKey()): number {
  const target = parseIsoDate(iso);
  const base = parseIsoDate(baseIso);
  if (!target || !base) return 0;
  const diff = Math.round((target.getTime() - base.getTime()) / 86_400_000);
  return Math.max(0, diff);
}

export function isAnnualRecurringCategory(category: string): boolean {
  return category === 'Anniversary' || category === 'Ulang Tahun';
}

function buildClampedYearDate(year: number, monthIndex0: number, dayOfMonth: number): Date {
  const maxDay = new Date(year, monthIndex0 + 1, 0).getDate();
  return new Date(year, monthIndex0, Math.min(dayOfMonth, maxDay));
}

/**
 * Resolves the active occurrence ISO date for recurring annual events (Anniversary / Ulang Tahun).
 */
export function resolveNextOccurrenceIso(
  iso: string,
  isRecurring: boolean,
  baseIso: string = getTodayDateKey()
): string {
  if (!isRecurring) return iso;
  const target = parseIsoDate(iso);
  const base = parseIsoDate(baseIso);
  if (!target || !base) return iso;

  const monthIdx = target.getMonth();
  const dayOfMonth = target.getDate();
  let candidate = buildClampedYearDate(base.getFullYear(), monthIdx, dayOfMonth);
  if (candidate.getTime() < base.getTime()) {
    candidate = buildClampedYearDate(base.getFullYear() + 1, monthIdx, dayOfMonth);
  }
  return toDateKey(candidate);
}

export function computeEffectiveDaysLeft(
  iso: string,
  isRecurring: boolean,
  baseIso: string = getTodayDateKey()
): { daysLeft: number; isToday: boolean; isPast: boolean; nextIso: string } {
  const nextIso = resolveNextOccurrenceIso(iso, isRecurring, baseIso);
  const target = parseIsoDate(nextIso);
  const base = parseIsoDate(baseIso);
  if (!target || !base) {
    return { daysLeft: 0, isToday: false, isPast: false, nextIso };
  }
  const diff = Math.round((target.getTime() - base.getTime()) / 86_400_000);
  if (diff === 0) {
    return { daysLeft: 0, isToday: true, isPast: false, nextIso };
  }
  if (diff < 0) {
    return { daysLeft: 0, isToday: false, isPast: true, nextIso };
  }
  return { daysLeft: diff, isToday: false, isPast: false, nextIso };
}

export function shiftMonth(
  year: number,
  month1Based: number,
  deltaMonths: number
): { year: number; month: number } {
  const d = new Date(year, month1Based - 1 + deltaMonths, 1);
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
  };
}

export function getMonthPrefix(year: number, month1Based: number): string {
  return `${year}-${pad2(month1Based)}`;
}

/**
 * Builds Monday-first calendar grid slots (padded with trailing nulls to complete rows of 7).
 */
export function buildMonthGrid(year: number, month1Based: number): MonthCellSlot[] {
  const firstDay = new Date(year, month1Based - 1, 1);
  const daysInMonth = new Date(year, month1Based, 0).getDate();
  const mondayFirstOffset = (firstDay.getDay() + 6) % 7;

  const slots: MonthCellSlot[] = [];
  for (let i = 0; i < mondayFirstOffset; i += 1) {
    slots.push({ key: `empty-lead-${i}`, dayNumber: null, dateKey: null });
  }
  const prefix = getMonthPrefix(year, month1Based);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${prefix}-${pad2(day)}`;
    slots.push({ key: dateKey, dayNumber: day, dateKey });
  }
  while (slots.length % 7 !== 0) {
    slots.push({ key: `empty-tail-${slots.length}`, dayNumber: null, dateKey: null });
  }
  return slots;
}

export function formatTimeHHMM(date: Date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function addDaysToIso(baseIso: string, deltaDays: number): string {
  const d = parseIsoDate(baseIso) ?? new Date();
  const shifted = new Date(d.getFullYear(), d.getMonth(), d.getDate() + deltaDays);
  return toDateKey(shifted);
}
