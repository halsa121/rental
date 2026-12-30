import { economy } from '../src/data';
import { execute } from '../src/sim/commands';
import { offerBlocker, offerChance } from '../src/sim/contracts';
import { usualPrices } from '../src/sim/pricing';
import { averageMood } from '../src/sim/satisfaction';
import { roomsOf, type GameState } from '../src/sim/state';
import { tick } from '../src/sim/tick';

/** Người chơi máy để thử cân bằng. `rent` là tiền thuê so với mặt bằng. */
export interface Bot {
  name: string;
  rent: number;
  /** Phụ thu điện nước so với giá phổ biến. */
  utilities: number;
  ad: string | null;
}

export const BOTS: Bot[] = [
  { name: 'Thận trọng', rent: 0.95, utilities: 1, ad: 'to-roi' },
  { name: 'Đúng giá', rent: 1, utilities: 1, ad: 'hoi-nhom' },
  { name: 'Hơi cao', rent: 1.12, utilities: 1, ad: 'hoi-nhom' },
  { name: 'Tham lam', rent: 1.5, utilities: 1.3, ad: 'trang-dang-tin' },
  { name: 'Phá giá', rent: 0.4, utilities: 0.6, ad: 'to-roi' },
  { name: 'Bỏ mặc', rent: 1, utilities: 1, ad: null },
];

/** Việc một người chơi làm trong tuần: đặt giá, quảng cáo khi có phòng trống, mời khách hợp nhất. */
export function act(state: GameState, bot: Bot): void {
  const must = (command: Parameters<typeof execute>[1]) => {
    const result = execute(state, command);
    if (!result.ok) throw new Error(`${bot.name}: ${result.reason}`);
  };
  if (state.finance.status === 'bankrupt') return;
  if (state.cash < 0 && !state.finance.loanUsed) must({ type: 'takeFamilyLoan' });
  for (const property of state.properties) {
    for (const { floor, room } of roomsOf(property)) {
      const usual = usualPrices(property, floor, room);
      const prices = {
        rent: Math.round((usual.rent * bot.rent) / 10_000) * 10_000,
        electricity: Math.round(usual.electricity * bot.utilities), water: Math.round(usual.water * bot.utilities), service: Math.round(usual.service * bot.utilities),
      };
      if (JSON.stringify(prices) !== JSON.stringify(room.listed)) must({ type: 'setPrices', roomId: room.id, prices, all: false });
    }
    if (!bot.ad && state.week > 0) continue;
    for (const applicant of [...property.applicants]) {
      const offerFor = (room: { listed: Parameters<typeof offerBlocker>[2] }) => ({ prices: room.listed, months: applicant.months, depositMonths: 1 });
      const best = roomsOf(property)
        .filter(({ room }) => !offerBlocker(room, applicant, room.listed))
        .map((spot) => ({ spot, odds: offerChance(spot, applicant, offerFor(spot.room)) }))
        .sort((a, b) => b.odds - a.odds)[0];
      if (best) must({ type: 'offerContract', applicantId: applicant.id, roomId: best.spot.room.id, offer: offerFor(best.spot.room) });
    }
    const vacant = roomsOf(property).some(({ room }) => !room.contract);
    if (bot.ad && vacant && property.applicants.length < 3 && !property.ads.length) execute(state, { type: 'buyAd', propertyId: property.id, channelId: bot.ad });
  }
}

export interface Report {
  weeks: number;
  bankruptWeek: number | null;
  cash: number;
  /** Lãi trung bình mỗi tháng, không tính tiền vay. */
  monthly: number;
  occupancy: number;
  mood: number;
}

export function play(state: GameState, bot: Bot, weeks: number, check?: (state: GameState) => void): Report {
  const startCash = state.cash;
  let full = 0, moods = 0, lived = 0, weeksDone = 0;
  for (let i = 0; i < weeks && state.finance.status !== 'bankrupt'; i++) {
    act(state, bot);
    const rooms = state.properties.flatMap(roomsOf);
    full += rooms.filter(({ room }) => room.contract).length / rooms.length;
    if (state.people.length) { moods += averageMood(state.people); lived++; }
    tick(state);
    weeksDone++;
    check?.(state);
  }
  const borrowed = state.finance.loanUsed ? economy.familyLoan.amount - (state.finance.loan ? economy.familyLoan.amount - state.finance.loan.monthsLeft * state.finance.loan.monthly : economy.familyLoan.amount) : 0;
  return {
    weeks: weeksDone,
    bankruptWeek: state.finance.status === 'bankrupt' ? state.week : null,
    cash: state.cash,
    monthly: ((state.cash - startCash - borrowed) / weeksDone) * 4,
    occupancy: full / weeksDone,
    mood: lived ? moods / lived : 0,
  };
}
