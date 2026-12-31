import { economy, findArea, findTrait, floors, maxAdults, time } from '../data';
import { dateOf } from './clock';
import { book } from './ledger';
import { giveBedrooms } from './home';
import { depart, remember, settleIn } from './people';
import { acceptance, climbFloors, costRatio, feltRatio, monthlyCost, monthlyKwh, roundMoney } from './pricing';
import { weatherOf } from './weather';
import { chance, random } from './rng';
import { averageMood, hardToClimb, renewChance, updateMood } from './satisfaction';
import { addNews, splitHousehold, takeId, tenantsOf, type Applicant, type Bill, type Contract, type GameState, type Person, type Prices, type Property, type Room, type RoomSpot } from './state';

const STREAM = 'tenants';
const rules = economy.contract;
const { utilities } = economy;

export interface Offer {
  prices: Prices;
  months: number;
  depositMonths: number;
}

const vnd = (amount: number): string => `${amount.toLocaleString('vi-VN')}đ`;

/** Mỗi tháng hộ này tốn khoảng bao nhiêu nếu nhận lời. */
export const offerCost = (room: Room, prices: Prices, people: readonly Person[]): number => roundMoney(monthlyCost(prices, people.length, monthlyKwh(people, room.level)));

/** Số tiền nhà tối đa hộ này chịu được mỗi tháng. */
export const budgetOf = (people: readonly Person[]): number => roundMoney(people.reduce((sum, p) => sum + p.income, 0) * economy.acceptance.incomeShare);

/** Lý do chắc chắn không thuê được, hoặc null. */
export function offerBlocker(room: Room, applicant: Applicant, prices: Prices): string | null {
  return room.contract ? 'Phòng này đang có người ở.' : unsuited(room, applicant, prices);
}

/** Tên hạng phòng nhỏ nhất đạt diện tích này. */
export const sizeFrom = (units: number): string => Object.values(floors.roomSizes).filter((size) => size.units >= units).sort((a, b) => a.units - b.units)[0]!.name;

/** Như `offerBlocker` nhưng không xét phòng đang có người. */
export function unsuited(room: Room, applicant: Pick<Applicant, 'people' | 'minLevel' | 'minUnits'>, prices: Prices): string | null {
  const { adults, children } = splitHousehold(applicant.people);
  const adultLimit = maxAdults(room.size, room.level), childLimit = floors.roomSizes[room.size].maxChildren;
  if (adults.length > adultLimit) return `Phòng chỉ đủ chỗ cho ${adultLimit} người lớn.`;
  if (children.length > childLimit) return `Phòng chỉ nhận tối đa ${childLimit} trẻ em.`;
  if (floors.roomSizes[room.size].units < applicant.minUnits) return `Khách muốn phòng rộng hơn, từ ${sizeFrom(applicant.minUnits)}.`;
  if (room.level < applicant.minLevel) return `Khách muốn phòng từ cấp ${applicant.minLevel} trở lên.`;
  const cost = offerCost(room, prices, applicant.people), budget = budgetOf(applicant.people);
  if (cost > budget) return `Mỗi tháng tốn khoảng ${vnd(cost)}, quá sức khách (tối đa ${vnd(budget)}).`;
  return null;
}

/** Khách này ở được phòng này, chưa xét giá: giá thì chủ trọ còn đổi được. */
export const roomBlocker = (room: Room, applicant: Applicant): string | null => offerBlocker(room, applicant, { rent: 0, electricity: 0, water: 0, service: 0 });

/** Xác suất khách nhận lời, khi đã qua `offerBlocker`. `charm` là tài ăn nói của người mời. */
export function offerChance(spot: RoomSpot, applicant: Applicant, offer: Offer, charm = 0): number {
  const { perDepositMonth, wrongTerm, perSpareLevel, climbPerFloor } = economy.acceptance, { property, building, floor, room } = spot;
  const { adults } = splitHousehold(applicant.people);
  const taste = adults.reduce((sum, p) => sum + p.traitIds.reduce((x, id) => x + (findTrait(id).priceSense ?? 0), 0), 0) / adults.length;
  const ratio = feltRatio(property, room.size, costRatio(spot, room, offer.prices, applicant.people))
    + (offer.depositMonths - 1) * perDepositMonth
    + (offer.months === applicant.months ? 0 : wrongTerm)
    - (room.level - applicant.minLevel) * perSpareLevel
    + (hardToClimb(applicant.people, applicant.arrivedWeek) ? climbFloors(building, floor) * climbPerFloor : 0)
    + taste - charm;
  return acceptance(ratio);
}

export function sign(state: GameState, spot: RoomSpot, applicant: Applicant, offer: Offer): void {
  const { property, room, number } = spot;
  const { adults } = splitHousehold(applicant.people);
  room.contract = {
    id: takeId(state),
    segmentId: applicant.segmentId,
    tenantIds: applicant.people.map((p) => p.id),
    signerId: adults[0]!.id,
    minLevel: applicant.minLevel,
    minUnits: applicant.minUnits,
    prices: { ...offer.prices },
    deposit: offer.prices.rent * offer.depositMonths,
    months: offer.months,
    startWeek: state.week,
    endWeek: state.week + offer.months * time.weeksPerMonth,
    renew: true,
    debt: 0,
    weeks: 0,
    kwh: 0,
    liters: 0,
    lastBill: null,
    unhappyWeeks: 0,
    complainedWeek: null,
  };
  for (const person of applicant.people) settleIn(state, person, number);
  for (const person of adults) {
    const friends = adults.filter(({ id }) => person.friendIds.includes(id));
    if (friends.length) remember(state, person, `Thuê chung phòng với bạn là ${friends.map(({ name }) => name).join(' và ')}.`);
  }
  giveBedrooms(state, spot, room.contract, false);
  property.applicants = property.applicants.filter((a) => a.id !== applicant.id);
  addNews(state, property, 'good', `${adults[0]!.name} đã ký thuê phòng ${number} trong ${offer.months} tháng.`);
}

// ---- Hoá đơn --------------------------------------------------------------

/** Tiền tính tới lúc này kể từ lần chốt trước. */
export function currentBill(contract: Contract, week: number): Bill {
  const { prices, weeks, kwh, liters, tenantIds } = contract, part = weeks / time.weeksPerMonth;
  const rent = roundMoney(prices.rent * part), electricity = roundMoney(kwh * prices.electricity);
  const water = roundMoney((liters * prices.water) / 1000), service = roundMoney(prices.service * tenantIds.length * part);
  return { week, rent, electricity, water, service, total: rent + electricity + water + service, paid: false };
}

/** Chủ trọ trả giá gốc cho phần khách đã dùng, dù khách có trả tiền hay không. */
function payUtilities(state: GameState, property: Property, { weeks, kwh, liters, tenantIds }: Contract): void {
  book(state, property, 'electricityCost', roundMoney(kwh * utilities.electricity.cost));
  book(state, property, 'waterCost', roundMoney((liters * utilities.water.cost) / 1000));
  book(state, property, 'serviceCost', roundMoney((utilities.service.cost * tenantIds.length * weeks) / time.weeksPerMonth));
}

function receive(state: GameState, property: Property, bill: Bill): void {
  for (const line of ['rent', 'electricity', 'water', 'service'] as const) book(state, property, line, bill[line]);
}

function payChance(people: readonly Person[]): number {
  const { adults } = splitHousehold(people);
  const own = adults.flatMap((p) => p.traitIds.flatMap((id) => findTrait(id).payChance ?? []));
  return own.length ? Math.min(...own) : rules.payChance;
}

/** Chốt tháng cho một phòng đang có người: thu tiền, hoặc ghi nợ nếu khách trễ. */
export function billRoom(state: GameState, { property, room, number }: RoomSpot, contract: Contract): void {
  const bill = currentBill(contract, state.week);
  payUtilities(state, property, contract);
  bill.paid = chance(state.rng, STREAM, payChance(tenantsOf(state, contract)));
  if (bill.paid) {
    receive(state, property, bill);
    if (contract.debt > 0) {
      book(state, property, 'debtCollected', contract.debt);
      addNews(state, property, 'good', `Phòng ${number} đã trả hết nợ cũ.`);
    }
    contract.debt = 0;
  } else {
    contract.debt += bill.total;
    addNews(state, property, 'bad', `Phòng ${number} chưa trả tiền tháng này, đang nợ ${vnd(contract.debt)}.`);
  }
  contract.lastBill = bill;
  contract.weeks = contract.kwh = contract.liters = 0;
  book(state, property, 'maintenance', roomUpkeep(state, room));
}

export function roomUpkeep(state: GameState, room: Room): number {
  const { perRoom, perUnit, rentShare } = economy.maintenance;
  const wear = room.contract ? tenantsOf(state, room.contract).reduce((x, p) => p.traitIds.reduce((y, id) => y * (findTrait(id).wear ?? 1), x), 1) : 1;
  return roundMoney((perRoom + perUnit * floors.roomSizes[room.size].units + (room.contract?.prices.rent ?? 0) * rentShare) * wear);
}

// ---- Hằng tuần ------------------------------------------------------------

/** Ghi điện nước và cập nhật hài lòng cho tuần vừa qua. */
export function liveOneWeek(state: GameState, spot: RoomSpot, contract: Contract): void {
  const people = tenantsOf(state, contract), { region } = findArea(spot.property.regionId, spot.property.areaId), weather = weatherOf(spot.property);
  const season = region.electricityByMonth[dateOf(state.week).month - 1]!;
  const vary = () => 0.85 + random(state.rng, STREAM) * 0.3;
  contract.weeks += 1;
  contract.kwh += Math.round((monthlyKwh(people, spot.room.level) * season * weather.electricity * vary()) / time.weeksPerMonth);
  contract.liters += Math.round((people.length * utilities.water.litersPerPerson * weather.water * vary()) / time.weeksPerMonth);
  updateMood(state, spot, contract);
}

/** Khách buồn thì phàn nàn, buồn lâu thì bỏ đi. */
export function checkUnhappy(state: GameState, spot: RoomSpot, contract: Contract): void {
  const { complainBelow, complainEveryWeeks, leaveBelow, leaveAfterWeeks, leaveChance } = economy.satisfaction;
  const { property } = spot, mood = averageMood(tenantsOf(state, contract));
  contract.unhappyWeeks = mood < leaveBelow ? contract.unhappyWeeks + 1 : 0;
  if (contract.unhappyWeeks >= leaveAfterWeeks && chance(state.rng, STREAM, leaveChance)) {
    payUtilities(state, property, contract);
    book(state, property, 'depositKept', contract.deposit);
    addNews(state, property, 'bad', `Khách phòng ${spot.number} chán nản bỏ đi trước hạn${contract.deposit ? ', mất tiền cọc' : ''}.`);
    vacate(state, spot.room, contract);
  } else if (mood < complainBelow && (contract.complainedWeek === null || state.week - contract.complainedWeek >= complainEveryWeeks)) {
    contract.complainedWeek = state.week;
    addNews(state, property, 'bad', `Khách phòng ${spot.number} phàn nàn, có thể sẽ không ở lâu.`);
  }
}

/** Nhắc trước khi hết hạn, và tới hạn thì gia hạn hoặc chia tay. */
export function checkExpiry(state: GameState, spot: RoomSpot, contract: Contract): void {
  const { property, room, number } = spot;
  if (contract.endWeek - state.week === rules.noticeWeeks) {
    addNews(state, property, 'plain', contract.renew
      ? `Hợp đồng phòng ${number} còn ${rules.noticeWeeks} tuần. Khách sẽ cân nhắc ở tiếp theo giá niêm yết.`
      : `Phòng ${number} còn ${rules.noticeWeeks} tuần là trống.`);
  }
  if (contract.endWeek > state.week) return;
  const people = tenantsOf(state, contract);
  if (contract.renew) {
    const affordable = offerCost(room, room.listed, people) <= budgetOf(people);
    const price = Math.min(1, acceptance(feltRatio(property, room.size, costRatio(spot, room, room.listed, people))) / acceptance(1));
    if (chance(state.rng, STREAM, affordable ? renewChance(averageMood(people)) * price : 0)) {
      Object.assign(contract, { prices: { ...room.listed }, startWeek: state.week, endWeek: state.week + contract.months * time.weeksPerMonth });
      addNews(state, property, 'good', `Phòng ${number} ở tiếp ${contract.months} tháng, giá thuê ${vnd(contract.prices.rent)}.`);
      return;
    }
  }
  settleAndLeave(state, spot, contract);
  addNews(state, property, contract.renew ? 'bad' : 'plain', contract.renew ? `Khách phòng ${number} hết hạn và dọn đi, không ở tiếp.` : `Khách phòng ${number} đã dọn đi đúng hạn.`);
}

/** Chốt hoá đơn cuối rồi trả phòng. Khách đang nợ thì trừ vào tiền cọc. */
export function settleAndLeave(state: GameState, { property, room }: RoomSpot, contract: Contract): void {
  const bill = currentBill(contract, state.week);
  payUtilities(state, property, contract);
  if (contract.debt > 0) book(state, property, 'debtCollected', Math.min(contract.deposit, contract.debt + bill.total));
  else receive(state, property, bill);
  vacate(state, room, contract);
}

function vacate(state: GameState, room: Room, contract: Contract): void {
  depart(state, tenantsOf(state, contract));
  room.contract = null;
}

/** Tiền phải đền nếu chủ trọ chấm dứt hợp đồng ngay bây giờ. */
export function evictionCost(contract: Contract): number {
  return contract.debt >= contract.prices.rent * rules.evictDebtMonths ? 0 : contract.deposit || contract.prices.rent;
}

export function evict(state: GameState, spot: RoomSpot, contract: Contract): void {
  const { property } = spot;
  book(state, property, 'compensation', evictionCost(contract));
  settleAndLeave(state, spot, contract);
  addNews(state, property, 'plain', `Đã chấm dứt hợp đồng phòng ${spot.number}.`);
}
