/** 1 tháng = 4 tuần, 1 mùa = 3 tháng, 1 năm = 48 tuần */
export const WEEKS_PER_MONTH = 4;
export const WEEKS_PER_YEAR = 48;
/** số giây thực cho 1 tuần ở tốc độ x1 */
export const SECONDS_PER_WEEK = 12;
export const SPEEDS = [0, 1, 2, 4, 8, 16] as const;

export const SEASONS = ['Xuân', 'Hạ', 'Thu', 'Đông'] as const;
export type Season = (typeof SEASONS)[number];

export interface DateParts {
  week: number; // 1-4
  month: number; // 1-12
  season: Season;
  year: number;
}

export function dateOf(abs: number): DateParts {
  const month = Math.floor((abs % WEEKS_PER_YEAR) / WEEKS_PER_MONTH) + 1;
  return {
    week: (abs % WEEKS_PER_MONTH) + 1,
    month,
    season: SEASONS[Math.floor((month - 1) / 3)],
    year: Math.floor(abs / WEEKS_PER_YEAR) + 1,
  };
}

export const formatDate = (abs: number) => {
  const d = dateOf(abs);
  return `Tuần ${d.week} · Tháng ${d.month} · Mùa ${d.season} · Năm ${d.year}`;
};

/** Trời mưa hay không trong một tuần, suy ra từ số tuần để ổn định khi tải lại game */
export function isRainy(abs: number, climate: 'north' | 'central' | 'south'): boolean {
  const { month } = dateOf(abs);
  const r = ((Math.sin(abs * 127.1 + 31.7) * 43758.5453) % 1 + 1) % 1;
  const wetMonths = climate === 'south' ? [5, 6, 7, 8, 9, 10] : climate === 'central' ? [9, 10, 11, 12] : [2, 3, 6, 7, 8];
  return r < (wetMonths.includes(month) ? 0.55 : 0.1);
}
