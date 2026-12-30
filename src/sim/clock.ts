import { time } from '../data';

export interface GameDate {
  /** Tất cả đều đếm từ 1. */
  year: number;
  month: number;
  weekOfMonth: number;
  weekOfYear: number;
}

export const WEEKS_PER_YEAR = time.weeksPerMonth * time.monthsPerYear;

/** `week` là số tuần đã trôi qua, tuần đầu tiên của game là 0. */
export function dateOf(week: number): GameDate {
  const weekOfYear = week % WEEKS_PER_YEAR;
  return {
    year: Math.floor(week / WEEKS_PER_YEAR) + 1,
    month: Math.floor(weekOfYear / time.weeksPerMonth) + 1,
    weekOfMonth: (weekOfYear % time.weeksPerMonth) + 1,
    weekOfYear: weekOfYear + 1,
  };
}

export function isLastWeekOfMonth(week: number): boolean {
  return dateOf(week).weekOfMonth === time.weeksPerMonth;
}
