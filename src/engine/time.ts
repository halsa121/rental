export const WEEKS_PER_MONTH = 4;
export const MONTHS_PER_YEAR = 12;
export const WEEKS_PER_YEAR = 48;
/** Thời gian thực (giây) của một tuần ở tốc độ x1. Mỗi tuần hiển thị bằng một vòng ngày–đêm đại diện. */
export const WEEK_SECONDS = 40;
export const SPEEDS = [0, 1, 2, 4, 8, 16] as const;
export const SEASONS = ['Xuân', 'Hạ', 'Thu', 'Đông'] as const;

export interface GameDate {
  week: number;
  month: number;
  season: number;
  year: number;
  weekOfYear: number;
}
export function dateOf(week: number): GameDate {
  const weekOfYear = week % WEEKS_PER_YEAR;
  const month = Math.floor(weekOfYear / WEEKS_PER_MONTH) + 1;
  return {
    week: (week % WEEKS_PER_MONTH) + 1,
    month,
    season: Math.floor((month - 1) / 3),
    year: Math.floor(week / WEEKS_PER_YEAR) + 1,
    weekOfYear,
  };
}
export function formatDate(week: number): string {
  const d = dateOf(week);
  return `Tuần ${d.week} – Tháng ${d.month} – Mùa ${SEASONS[d.season]} – Năm ${d.year}`;
}
export const shortDate = (week: number) => {
  const d = dateOf(week);
  return `T${d.week}/Th.${d.month}/N.${d.year}`;
};
/** Tết rơi vào hai tuần đầu tháng 1. */
export const isTet = (week: number) => dateOf(week).weekOfYear < 2;
/** Cuối Hạ – đầu Thu: tháng 6 đến tháng 8 là mùa nhập học. */
export const isEnrollment = (week: number) => {
  const m = dateOf(week).month;
  return m >= 6 && m <= 8;
};
