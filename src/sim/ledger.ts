import { economy } from '../data';
import { addNews, EXPENSE_LINES, INCOME_LINES, type ExpenseLine, type GameState, type IncomeLine, type LedgerMonth, type LedgerShare, type Property } from './state';

const sum = (lines: Partial<Record<string, number>>): number => Object.values(lines).reduce<number>((total, value) => total + (value ?? 0), 0);

export const totalIncome = (month: LedgerMonth): number => sum(month.income);
export const totalExpense = (month: LedgerMonth): number => sum(month.expense);
export const closingCash = (month: LedgerMonth): number => month.opening + totalIncome(month) - totalExpense(month);

const isIncome = (line: IncomeLine | ExpenseLine): line is IncomeLine => (INCOME_LINES as readonly string[]).includes(line);

/** Cách duy nhất để tiền mặt thay đổi: vừa đổi tiền vừa ghi sổ tháng đang chạy. `property` là khu trọ có khoản này, null là việc nhà của chủ trọ. */
export function book(state: GameState, property: Property | null, line: IncomeLine | ExpenseLine, amount: number): void {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error(`Số tiền ghi sổ sai: ${line} ${amount}`);
  if (amount === 0) return;
  const month = state.ledger.at(-1)!;
  if (property) {
    const share = (month.shares[property.id] ??= { income: 0, expense: 0, building: 0 });
    share[isIncome(line) ? 'income' : 'expense'] += amount;
    if (line === 'building') share.building += amount;
  }
  if (isIncome(line)) {
    month.income[line] = (month.income[line] ?? 0) + amount;
    state.cash += amount;
  } else {
    month.expense[line] = (month.expense[line] ?? 0) + amount;
    state.cash -= amount;
  }
}

/** Cộng nhiều tháng thành một, dùng cho sổ theo năm. */
export function mergeMonths(months: readonly LedgerMonth[]): LedgerMonth {
  const total: LedgerMonth = { month: months[0]!.month, opening: months[0]!.opening, income: {}, expense: {}, shares: {} };
  for (const month of months) {
    for (const line of INCOME_LINES) if (month.income[line]) total.income[line] = (total.income[line] ?? 0) + month.income[line];
    for (const line of EXPENSE_LINES) if (month.expense[line]) total.expense[line] = (total.expense[line] ?? 0) + month.expense[line];
    for (const [id, share] of Object.entries(month.shares)) {
      const sum: LedgerShare = (total.shares[Number(id)] ??= { income: 0, expense: 0, building: 0 });
      for (const key of ['income', 'expense', 'building'] as const) sum[key] += share[key];
    }
  }
  return total;
}

/** Nợ quá mức này thì phá sản ngay: 3 tháng doanh thu trung bình, nhưng không dưới mức sàn. */
export function debtLimit(state: GameState): number {
  const { debtMonths, debtFloor } = economy.bankruptcy;
  const recent = state.ledger.slice(-debtMonths);
  const revenue = recent.reduce((total, month) => total + totalIncome(month) - (month.income.loan ?? 0) - (month.income.goalReward ?? 0), 0);
  return Math.max(debtFloor, revenue);
}

/** Trả góp, xét phá sản, rồi mở trang sổ mới. Gọi sau khi mọi khoản của tháng đã ghi xong. */
export function closeMonth(state: GameState): void {
  const { finance } = state;
  const { negativeMonths } = economy.bankruptcy;
  if (finance.loan) {
    book(state, null, 'loanRepayment', finance.loan.monthly);
    finance.loan.monthsLeft -= 1;
    if (finance.loan.monthsLeft === 0) {
      finance.loan = null;
      addNews(state, null, 'good', 'Đã trả hết tiền vay gia đình.');
    }
  }
  if (state.cash >= 0) finance.negativeMonths = 0;
  else {
    finance.negativeMonths += 1;
    const left = negativeMonths - finance.negativeMonths;
    if (finance.status === 'free') addNews(state, null, 'bad', 'Cuối tháng vẫn âm tiền.');
    else if (left <= 0 || -state.cash > debtLimit(state)) {
      finance.status = 'bankrupt';
      addNews(state, null, 'bad', 'Khu trọ đã phá sản.', 'money');
    } else addNews(state, null, 'bad', `Cuối tháng tiền bị âm. Còn ${left} tháng để có tiền dương trở lại, nếu không sẽ phá sản.`, 'money');
  }
  state.ledger.push({ month: state.ledger.at(-1)!.month + 1, opening: state.cash, income: {}, expense: {}, shares: {} });
}
