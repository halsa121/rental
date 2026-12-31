import { goals, type Goal } from '../data';
import { WEEKS_PER_YEAR } from './clock';
import { book, totalExpense, totalIncome } from './ledger';
import { bornHere, findPerson, residents, stayStart } from './people';
import { averageMood } from './satisfaction';
import { addNews, roomsOf, type Building, type GameState, type LedgerMonth } from './state';

/** Lãi từ việc cho thuê trong một tháng, chưa trừ tiền xây dựng, không tính tiền vay và tiền thưởng. */
export const monthProfit = (month: LedgerMonth): number =>
  totalIncome(month) - (month.income.loan ?? 0) - (month.income.goalReward ?? 0) - totalExpense(month) + (month.expense.building ?? 0) + (month.expense.loanRepayment ?? 0);

/** Tiền mặt cộng tiền đã bỏ ra xây dựng từ đầu ván. */
export const wealth = (state: GameState): number => state.cash + state.ledger.reduce((sum, month) => sum + (month.expense.building ?? 0), 0);

/** Vui hơn mức này thì tuần đó được tính. */
const HAPPY = goals.find(({ kind }) => kind === 'happyWeeks')?.above ?? 100;

const isFull = ({ floors }: Building): boolean => floors.every(({ slots }) => slots.every((room) => room?.contract));
const most = (values: readonly number[]): number => values.reduce((a, b) => Math.max(a, b), 0);

/** Đã đi tới đâu, cùng đơn vị với `target`. */
const MEASURES: Record<Goal['kind'], (state: GameState) => number> = {
  rented: (state) => state.properties.flatMap(roomsOf).filter(({ room }) => room.contract).length,
  profit: (state) => { const last = state.ledger.at(-2); return last ? monthProfit(last) : 0; },
  floors: (state) => most(state.properties.flatMap(({ buildings }) => buildings.map(({ floors }) => floors.length))),
  elevator: (state) => state.properties.flatMap(({ buildings }) => buildings).filter(({ hasElevator }) => hasElevator).length,
  roomLevel: (state) => most(state.properties.flatMap(roomsOf).map(({ room }) => room.level)),
  happyWeeks: (state) => state.goals.happyWeeks,
  amenities: (state) => state.properties.reduce((sum, { amenities }) => sum + Object.keys(amenities).length, 0),
  fullTower: (state) => most(state.properties.flatMap(({ buildings }) => buildings).filter(isFull).map(({ floors }) => floors.length)),
  regions: (state) => new Set(state.properties.map(({ regionId }) => regionId)).size,
  wealth,
  reputation: (state) => most(state.properties.map(({ reputation }) => reputation)),
  births: (state) => residents(state).filter(bornHere).length,
  returned: (state) => state.properties.flatMap(roomsOf).filter(({ room }) => { const signer = room.contract && state.people[room.contract.signerId]; return signer && bornHere(signer) && !signer.parentIds.some((id) => room.contract!.tenantIds.includes(id)); }).length,
  generations: (state) => {
    const here = residents(state), parents = (ids: readonly number[]) => ids.flatMap((id) => { const p = findPerson(state, id); return p?.status === 'dangO' ? [p] : []; });
    const depth = (person: (typeof here)[number]): number => 1 + most(parents(person.parentIds).map(depth));
    return most(here.map(depth));
  },
  stayYears: (state) => Math.floor(most(residents(state).filter((p) => !bornHere(p)).map((p) => state.week - stayStart(p))) / WEEKS_PER_YEAR),
};

export const goalProgress = (state: GameState, goal: Goal): number => MEASURES[goal.kind](state);

/** Dòng tin khi đạt mục tiêu. */
export const goalNews = ({ name, reward }: Goal): string => `Đạt mục tiêu "${name}", được thưởng ${reward.toLocaleString('vi-VN')}đ.`;

/** Mỗi tuần: đếm chuỗi tuần cả xóm vui, rồi trao thưởng cho mục tiêu vừa đạt. */
export function checkGoals(state: GameState): void {
  const here = residents(state);
  state.goals.happyWeeks = here.length && averageMood(here) > HAPPY ? state.goals.happyWeeks + 1 : 0;
  for (const goal of goals) {
    if (state.goals.done[goal.id] !== undefined || goalProgress(state, goal) < goal.target) continue;
    state.goals.done[goal.id] = state.week;
    book(state, null, 'goalReward', goal.reward);
    addNews(state, null, 'good', goalNews(goal));
  }
}
