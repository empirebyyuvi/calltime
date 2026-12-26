export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const DAY_LONG = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

/** Local-midnight date from a yyyy-mm-dd string. */
export function parseISODate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return startOfDay(new Date());
}

export function toISODate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseISODate(value);
  return toISODate(date) === value;
}

/** Monday of the week containing `date`. */
export function getMonday(date: Date = new Date()): Date {
  const day = startOfDay(date);
  const offset = (day.getDay() + 6) % 7;
  return addDays(day, -offset);
}

export function mondayISO(date: Date = new Date()): string {
  return toISODate(getMonday(date));
}

/** Seven local dates, Monday first. */
export function weekDates(weekStartISO: string): Date[] {
  const start = parseISODate(weekStartISO);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

/** 0 = Monday … 6 = Sunday. */
export function todayDayIndex(date: Date = new Date()): number {
  return (date.getDay() + 6) % 7;
}

export function isSameISODate(iso: string, date: Date): boolean {
  return iso === toISODate(date);
}

export function formatWeekRange(weekStartISO: string): string {
  const start = parseISODate(weekStartISO);
  const end = addDays(start, 6);
  const startMonth = MONTH_SHORT[start.getMonth()];
  const endMonth = MONTH_SHORT[end.getMonth()];

  if (start.getFullYear() !== end.getFullYear()) {
    return `${startMonth} ${start.getDate()}, ${start.getFullYear()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${startMonth} ${start.getDate()}–${end.getDate()}`;
  }
  return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}`;
}

export function formatWeekRangeLong(weekStartISO: string): string {
  const start = parseISODate(weekStartISO);
  const end = addDays(start, 6);
  return `${MONTH_LONG[start.getMonth()]} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}`;
}

export function formatShortDate(date: Date): string {
  return `${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatFullDate(date: Date): string {
  const weekday = DAY_LONG[(date.getDay() + 6) % 7];
  return `${weekday}, ${MONTH_LONG[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatMonthYear(date: Date): string {
  return `${MONTH_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

export function dayDate(weekStartISO: string, dayIndex: number): Date {
  return addDays(parseISODate(weekStartISO), dayIndex);
}

export function dayLabelShort(weekStartISO: string, dayIndex: number): string {
  const date = dayDate(weekStartISO, dayIndex);
  return `${DAY_SHORT[dayIndex]} ${date.getDate()}`;
}

/** "Monday, March 4" for a day in a project's shoot week. */
export function formatShootDayLong(weekStartISO: string, dayIndex: number): string {
  const date = dayDate(weekStartISO, dayIndex);
  return `${DAY_LONG[dayIndex]}, ${MONTH_LONG[date.getMonth()]} ${date.getDate()}`;
}

export function getISOWeekNumber(input: Date): number {
  const date = new Date(Date.UTC(input.getFullYear(), input.getMonth(), input.getDate()));
  const dayNumber = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** A friendly label relative to the current week. */
export function relativeWeekLabel(weekStartISO: string, now: Date = new Date()): string {
  const start = parseISODate(weekStartISO).getTime();
  const current = parseISODate(mondayISO(now)).getTime();
  const weeks = Math.round((start - current) / (7 * 86_400_000));
  if (weeks === 0) return "This week";
  if (weeks === 1) return "Next week";
  if (weeks === -1) return "Last week";
  if (weeks > 1) return `In ${weeks} weeks`;
  return `${Math.abs(weeks)} weeks ago`;
}

/** mm:ss below an hour, h:mm:ss above it. */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  if (safe < 60) return `${safe} min`;
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function isValidCallTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  return Number(match[1]) < 24 && Number(match[2]) < 60;
}

/** Adds minutes to a 24h "HH:MM" time, wrapping at midnight. */
export function addMinutesToTime(time: string, minutes: number): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  const base = match ? Number(match[1]) * 60 + Number(match[2]) : 9 * 60;
  const total = (((base + Math.round(minutes)) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
