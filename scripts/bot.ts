import { economy, findEvent, floors, floorTypeList, type FloorType } from '../src/data';
import { canAddFloor, elevatorCost, elevatorUpkeep, floorCost, laundryCost, roomCost, upgradeCost } from '../src/sim/building';
import { execute, type Command } from '../src/sim/commands';
import { offerBlocker, offerChance } from '../src/sim/contracts';
import { choiceBlocker } from '../src/sim/events';
import { totalExpense, totalIncome } from '../src/sim/ledger';
import { fairRent, usualPrices } from '../src/sim/pricing';
import { residents } from '../src/sim/people';
import { averageMood } from '../src/sim/satisfaction';
import { roomsOf, SIDES, type Building, type GameState, type Property } from '../src/sim/state';
import { tick } from '../src/sim/tick';

/** Người chơi máy để thử cân bằng. `rent` là tiền thuê so với mặt bằng. */
export interface Bot {
  name: string;
  rent: number;
  /** Phụ thu điện nước so với giá phổ biến. */
  utilities: number;
  ad: string | null;
  /** Kiểu sàn lần lượt từ tầng 3 lên, hết danh sách thì lặp kiểu cuối; `auto` là tính kiểu hoàn vốn nhanh nhất. Bỏ trống thì không xây gì. */
  build?: FloorType[] | 'auto';
  /** Gặp sự kiện thì chọn cách rẻ nhất, thường là mặc kệ. Bỏ trống là chọn cách chu đáo nhất còn đủ tiền. */
  careless?: boolean;
  /** Chỉ xây một toà, không mở thêm hai bên. */
  single?: boolean;
}

export const BOTS: Bot[] = [
  { name: 'Thận trọng', rent: 0.95, utilities: 1, ad: 'to-roi' },
  { name: 'Đúng giá', rent: 1, utilities: 1, ad: 'hoi-nhom' },
  { name: 'Hơi cao', rent: 1.12, utilities: 1, ad: 'hoi-nhom' },
  { name: 'Tham lam', rent: 1.5, utilities: 1.3, ad: 'trang-dang-tin', careless: true },
  { name: 'Phá giá', rent: 0.4, utilities: 0.6, ad: 'to-roi' },
  { name: 'Bỏ mặc', rent: 1, utilities: 1, ad: null, careless: true },
];

/** Người chơi máy biết xây dựng, giá thuê đúng mặt bằng. */
export const BUILDERS: Bot[] = [
  { name: 'Tự tính', rent: 1, utilities: 1, ad: 'trang-dang-tin', build: 'auto' },
  { name: 'Pha trộn', rent: 1, utilities: 1, ad: 'trang-dang-tin', build: ['6', '4', '3A', '3B', '2', '4', '2'] },
  { name: 'Pha trộn, một toà', rent: 1, utilities: 1, ad: 'trang-dang-tin', build: ['6', '4', '3A', '3B', '2', '4', '2'], single: true },
  ...floorTypeList.map((type): Bot => ({ name: `Toàn ${floors.floorTypes[type].name.toLowerCase()}`, rent: 1, utilities: 1, ad: 'trang-dang-tin', build: [type], single: true })),
];

/** Giữ lại chừng này tiền trước khi đầu tư. */
const RESERVE = 10_000_000;
/** Phần tiền thuê tăng thêm thực sự vào túi, sau bảo trì và lúc phòng trống. */
const KEPT = 0.85;

type Plan = { command: Command; cost: number; payback: number };

/** Mọi việc có thể xây lúc này trong một toà, kèm số tháng hoàn vốn ước tính. */
export function investments(property: Property, building: Building, types: readonly FloorType[]): Plan[] {
  const list: Plan[] = [];
  const add = (command: Command, cost: number, gain: number) => list.push({ command, cost, payback: gain > 0 ? cost / gain : Infinity });
  const { side } = building, propertyId = property.id;
  const rents = () => roomsOf(property).filter((spot) => spot.building === building).reduce((sum, spot) => sum + fairRent(spot, spot.room), 0);
  const upkeep = (size: keyof typeof floors.roomSizes) => economy.maintenance.perRoom + economy.maintenance.perUnit * floors.roomSizes[size].units;
  for (const floor of building.floors) {
    const place = { property, building, floor };
    floor.slots.forEach((room, slot) => {
      const size = floors.floorTypes[floor.type].slots[slot]!;
      if (!room) add({ type: 'buildRoom', propertyId, side, floorLevel: floor.level, slot }, roomCost(size), fairRent(place, { size, level: 1 }) * KEPT - upkeep(size));
      else if (room.level < floors.maxRoomLevel) add({ type: 'upgradeRoom', roomId: room.id }, upgradeCost(size, room.level), (fairRent(place, { size, level: room.level + 1 }) - fairRent(place, room)) * KEPT);
    });
    if (floor.laundryLevel !== null && floor.laundryLevel < floors.maxRoomLevel) {
      const now = rents();
      floor.laundryLevel++;
      const gain = rents() - now;
      floor.laundryLevel--;
      add({ type: 'upgradeLaundry', propertyId, side, floorLevel: floor.level }, laundryCost(floor.laundryLevel), gain * KEPT);
    }
  }
  if (canAddFloor(property, building)) {
    for (const type of types) {
      // Tính luôn tiền xây nốt các ô, vì tầng mới chỉ có 2 phòng
      const { slots } = floors.floorTypes[type], level = building.floors.length + 2;
      const floor = { level, type, slots: [], laundryLevel: 1 };
      const cost = floorCost(building, type), rest = slots.slice(economy.building.floor.rooms).reduce((sum, size) => sum + roomCost(size), 0);
      const gain = slots.reduce((sum, size) => sum + fairRent({ property, building, floor }, { size, level: 1 }) * KEPT - upkeep(size), 0);
      list.push({ command: { type: 'buildFloor', propertyId, side, floorType: type }, cost, payback: (cost + rest) / gain });
    }
  }
  if (!building.hasElevator && building.floors.length > 0) {
    const now = rents(), cost = elevatorCost(building);
    building.hasElevator = true;
    const gain = (rents() - now) * KEPT - elevatorUpkeep(building);
    building.hasElevator = false;
    add({ type: 'buildElevator', propertyId, side }, cost, gain);
  }
  return list;
}

/** Mở toà mới: ước hoàn vốn theo hai tầng đầu, vì chỉ có đất và tầng trệt thì chưa sinh tiền. */
function newLot(property: Property, type: FloorType): Plan[] {
  const side = SIDES.find((s) => !property.buildings.some((b) => b.side === s));
  if (!side) return [];
  const { slots } = floors.floorTypes[type], { cost } = economy.building.lot, building: Building = { side, floors: [], hasElevator: false };
  const rest = slots.slice(economy.building.floor.rooms).reduce((sum, size) => sum + roomCost(size), 0);
  const gain = slots.reduce((sum, size) => sum + fairRent({ property, building, floor: { level: 2, type, slots: [], laundryLevel: 1 } }, { size, level: 1 }) * KEPT, 0);
  return [{ command: { type: 'buyLot', propertyId: property.id, side }, cost, payback: (cost + 2 * (floorCost(building, type) + rest)) / (2 * gain) }];
}

/** Đầu tư khi phòng đã gần kín. Chọn việc hoàn vốn nhanh nhất, chưa đủ tiền thì để dành. */
function invest(state: GameState, property: Property, { build, single }: Bot): void {
  const typesOf = (building: Building) => (build === 'auto' ? floorTypeList : [build![Math.min(Math.max(building.floors.length, 1), build!.length) - 1]!]);
  for (;;) {
    const rooms = roomsOf(property), vacant = rooms.filter(({ room }) => !room.contract).length;
    // Phòng trống nhiều thì chỉ nâng cấp, không xây thêm
    const busy = vacant / rooms.length > 0.15 && vacant > 1;
    const plans = [...property.buildings.flatMap((building) => investments(property, building, typesOf(building))), ...(single ? [] : newLot(property, build === 'auto' ? '6' : build![0]!))];
    const [best] = plans.filter(({ command }) => !busy || !['buildRoom', 'buildFloor', 'buyLot'].includes(command.type)).sort((x, y) => x.payback - y.payback);
    if (!best || best.payback === Infinity || state.cash < best.cost + RESERVE) return;
    const result = execute(state, best.command);
    if (!result.ok) throw new Error(result.reason);
  }
}

/** Việc một người chơi làm trong tuần: đặt giá, quảng cáo khi có phòng trống, mời khách hợp nhất. */
export function act(state: GameState, bot: Bot): void {
  const must = (command: Command) => {
    const result = execute(state, command);
    if (!result.ok) throw new Error(`${bot.name}: ${result.reason}`);
  };
  if (state.finance.status === 'bankrupt') return;
  if (state.cash < 0 && !state.finance.loanUsed) must({ type: 'takeFamilyLoan' });
  while (state.pending.length) {
    const pending = state.pending[0]!, { choices } = findEvent(pending.eventId), order = bot.careless ? [...choices.keys()].reverse() : [...choices.keys()];
    must({ type: 'chooseEvent', choice: order.find((i) => choiceBlocker(state, pending, choices[i]!) === null)!, remember: false });
  }
  for (const property of state.properties) {
    for (const spot of roomsOf(property)) {
      const { room } = spot, usual = usualPrices(spot, room);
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
    if (bot.build) invest(state, property, bot);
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
  /** Tuần có tầng ở thứ hai, toà thứ hai, toà đầu đủ số tầng, và mọi phòng đã xây đều cấp 10. */
  second: number | null;
  annex: number | null;
  tallest: number | null;
  finished: number | null;
  /** Tổng số toà và số tầng ở. */
  buildings: number;
  floors: number;
  /** Lãi mỗi tháng trong năm cuối, chưa trừ xây dựng. */
  lastYear: number;
}

export function play(state: GameState, bot: Bot, weeks: number, check?: (state: GameState) => void): Report {
  const startCash = state.cash;
  let second: number | null = null, annex: number | null = null, tallest: number | null = null, finished: number | null = null;
  let full = 0, moods = 0, lived = 0, weeksDone = 0;
  for (let i = 0; i < weeks && state.finance.status !== 'bankrupt'; i++) {
    act(state, bot);
    const rooms = state.properties.flatMap(roomsOf);
    full += rooms.filter(({ room }) => room.contract).length / rooms.length;
    const people = residents(state);
    if (people.length) { moods += averageMood(people); lived++; }
    tick(state);
    if (bot.build) {
      const property = state.properties[0]!, main = property.buildings[0]!;
      if (main.floors.length > 1) second ??= state.week;
      if (property.buildings.length > 1) annex ??= state.week;
      if (!canAddFloor(property, main)) tallest ??= state.week;
      if (tallest !== null && finished === null && property.buildings.every((b) => b.floors.every((f) => f.slots.every((r) => r && r.level === floors.maxRoomLevel)))) finished = state.week;
    }
    weeksDone++;
    check?.(state);
  }
  const borrowed = state.finance.loanUsed ? economy.familyLoan.amount - (state.finance.loan ? economy.familyLoan.amount - state.finance.loan.monthsLeft * state.finance.loan.monthly : economy.familyLoan.amount) : 0;
  const year = state.ledger.slice(-13, -1);
  return {
    weeks: weeksDone,
    bankruptWeek: state.finance.status === 'bankrupt' ? state.week : null,
    cash: state.cash,
    monthly: ((state.cash - startCash - borrowed) / weeksDone) * 4,
    occupancy: full / weeksDone,
    mood: lived ? moods / lived : 0,
    second, annex, tallest, finished,
    buildings: state.properties[0]!.buildings.length,
    floors: state.properties[0]!.buildings.reduce((sum, b) => sum + b.floors.length, 0),
    lastYear: year.length ? year.reduce((sum, m) => sum + totalIncome(m) - totalExpense(m) + (m.expense.building ?? 0), 0) / year.length : 0,
  };
}
