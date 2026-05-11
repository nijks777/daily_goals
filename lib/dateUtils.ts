import { TOTAL_DAYS, TOTAL_WEEKS } from './constants';

const START_MS = new Date('2026-05-11T00:00:00.000+05:30').getTime();

export function getCurrentDay(): number | null {
  const now = new Date();
  const daysSinceStart = Math.floor((now.getTime() - START_MS) / (1000 * 60 * 60 * 24));
  const day = daysSinceStart + 1;
  if (day < 1 || day > TOTAL_DAYS) return null;
  return day;
}

export function weekForDay(day: number): number {
  return Math.ceil(day / 7);
}

export function dayRangeForWeek(week: number): { start: number; end: number } {
  return {
    start: (week - 1) * 7 + 1,
    end: Math.min(week * 7, TOTAL_DAYS),
  };
}

export function dayNumberToDate(dayNumber: number): Date {
  const d = new Date(START_MS);
  d.setDate(d.getDate() + dayNumber - 1);
  return d;
}

export function formatDayLabel(dayNumber: number): string {
  const date = dayNumberToDate(dayNumber);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export { TOTAL_WEEKS };
