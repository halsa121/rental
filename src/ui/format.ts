import { dateOf } from '../sim/clock';

const vnd = new Intl.NumberFormat('vi-VN');

export function formatMoney(amount: number): string {
  return `${vnd.format(amount)}đ`;
}

export function formatDate(week: number): string {
  const d = dateOf(week);
  return `Tuần ${d.weekOfMonth}, tháng ${d.month}, năm ${d.year}`;
}
