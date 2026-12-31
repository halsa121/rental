import { dateOf } from '../sim/clock';

const vnd = new Intl.NumberFormat('vi-VN');

export function formatMoney(amount: number): string {
  return `${amount < 0 ? '-' : ''}${vnd.format(Math.abs(amount))}đ`;
}

/** Có dấu cộng trừ, dùng cho lãi lỗ. */
export const formatChange = (amount: number): string => `${amount < 0 ? '-' : amount > 0 ? '+' : ''}${formatMoney(Math.abs(amount))}`;

export const formatMonth = (month: number): string => `Tháng ${(month % 12) + 1}, năm ${Math.floor(month / 12) + 1}`;

export const formatPercent = (share: number, digits = 0): string => `${(share * 100).toLocaleString('vi-VN', { maximumFractionDigits: digits })}%`;

export function formatDate(week: number): string {
  const d = dateOf(week);
  return `Tuần ${d.weekOfMonth}, tháng ${d.month}, năm ${d.year}`;
}
