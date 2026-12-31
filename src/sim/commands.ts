import { ads, economy, findAd, findEvent, floors, managers, type FloorType } from '../data';
import { dismiss, feltPrice, refuse } from './applicants';
import { buildAmenity, buildElevator, buildFloor, buildRoom, buyLot, openProperty, upgradeLaundry, upgradeRoom } from './building';
import { evict, offerBlocker, offerChance, sign, type Offer } from './contracts';
import { choiceBlocker, resolve } from './events';
import { book } from './ledger';
import { fairRent, priceProblem, roomierSize, roundMoney } from './pricing';
import { chance } from './rng';
import { findRoom, roomsOf, type Applicant, type GameState, type Manager, type Prices, type Property, type Side } from './state';

export const MAX_NAME_LENGTH = 30;

/** Mọi việc người chơi làm đều đi qua đây. Thêm loại lệnh mới vào union này. */
export type Command =
  | { type: 'renameProperty'; propertyId: number; name: string }
  /** `size` là mọi phòng cùng hạng, `all` là mọi phòng: lấy cùng giá điện nước, còn tiền thuê theo cùng mức so với mặt bằng của từng phòng. */
  | { type: 'setPrices'; roomId: number; prices: Prices; scope: 'room' | 'size' | 'all' }
  | { type: 'buyAd'; propertyId: number; channelId: string }
  | { type: 'offerContract'; applicantId: number; roomId: number; offer: Offer }
  | { type: 'dismissApplicant'; applicantId: number }
  | { type: 'setRenewal'; roomId: number; renew: boolean }
  | { type: 'endContract'; roomId: number }
  | { type: 'buildRoom'; propertyId: number; side: Side; floorLevel: number; slot: number }
  | { type: 'upgradeRoom'; roomId: number }
  | { type: 'upgradeLaundry'; propertyId: number; side: Side; floorLevel: number }
  | { type: 'buildFloor'; propertyId: number; side: Side; floorType: FloorType }
  | { type: 'buildElevator'; propertyId: number; side: Side }
  | { type: 'buyLot'; propertyId: number; side: Side }
  /** Mở khu trọ mới ở khu vực chưa có khu nào của mình. */
  | { type: 'openProperty'; regionId: string; areaId: string; name: string }
  /** Xây tiện ích, hoặc nâng lên cấp kế nếu đã có. */
  | { type: 'buildAmenity'; propertyId: number; amenityId: string }
  /** Thuê, đổi người, đổi việc đã giao. null là cho nghỉ. */
  | { type: 'setManager'; propertyId: number; manager: Manager | null }
  /** Xử lý sự kiện đang chờ đầu tiên. `remember`: lần sau tự làm như vậy. */
  | { type: 'chooseEvent'; choice: number; remember: boolean }
  | { type: 'forgetHabit'; eventId: string }
  | { type: 'takeFamilyLoan' }
  | { type: 'continueFree' };

/** `refusal` là lời khách từ chối: lệnh vẫn chạy đúng nhưng không ký được. */
export type CommandResult = { ok: true; refusal?: string } | { ok: false; reason: string };

const fail = (reason: string): CommandResult => ({ ok: false, reason });
const done: CommandResult = { ok: true };
const outcome = (problem: string | null): CommandResult => (problem === null ? done : fail(problem));
const NO_ROOM = 'Không tìm thấy phòng này.';
const VACANT = 'Phòng này chưa có người thuê.';

/** Lệnh lỗi thì `state` giữ nguyên. */
export function execute(state: GameState, command: Command): CommandResult {
  const { finance } = state;
  if (finance.status === 'bankrupt' && command.type !== 'continueFree') return fail('Khu trọ đã phá sản.');
  switch (command.type) {
    case 'renameProperty': {
      const property = findProperty(state, command.propertyId);
      const name = command.name.trim(), problem = nameProblem(name);
      if (!property) return fail('Không tìm thấy khu trọ này.');
      if (problem) return fail(problem);
      property.name = name;
      return done;
    }
    case 'openProperty': {
      const name = command.name.trim();
      return outcome(nameProblem(name) ?? openProperty(state, command.regionId, command.areaId, name));
    }
    case 'buildAmenity': {
      const property = findProperty(state, command.propertyId);
      return property ? outcome(buildAmenity(state, property, command.amenityId)) : fail('Không tìm thấy khu trọ này.');
    }
    case 'setManager': {
      const property = findProperty(state, command.propertyId), { manager } = command;
      if (!property) return fail('Không tìm thấy khu trọ này.');
      if (manager && !managers.some(({ id }) => id === manager.kindId)) return fail('Không có kiểu quản lý này.');
      if (manager && manager.adId !== null && !ads.some((ad) => ad.id === manager.adId && ad.weeks > 0)) return fail('Không có kênh quảng cáo này.');
      property.manager = manager && { ...manager };
      return done;
    }
    case 'setPrices': {
      const spot = findRoom(state, command.roomId);
      if (!spot) return fail(NO_ROOM);
      const problem = priceProblem(command.prices);
      if (problem) return fail(problem);
      const { property, room } = spot, level = command.prices.rent / fairRent(spot, room);
      const others = command.scope === 'room' ? [] : roomsOf(property).filter((other) => other.room.id !== room.id && (command.scope === 'all' || other.room.size === room.size));
      room.listed = { ...command.prices };
      for (const other of others) {
        const rent = Math.min(economy.pricing.maxRent, roundMoney(fairRent(other, other.room) * level, 10_000));
        other.room.listed = { ...command.prices, rent };
      }
      return done;
    }
    case 'buyAd': {
      const property = findProperty(state, command.propertyId);
      if (!property) return fail('Không tìm thấy khu trọ này.');
      if (!ads.some((ad) => ad.id === command.channelId && ad.weeks > 0)) return fail('Không có kênh quảng cáo này.');
      const ad = findAd(command.channelId);
      if (property.ads.some((running) => running.channelId === ad.id)) return fail(`${ad.name} vẫn đang chạy.`);
      if (state.cash < ad.cost) return fail('Không đủ tiền.');
      book(state, property, 'ads', ad.cost);
      property.ads.push({ channelId: ad.id, endWeek: state.week + ad.weeks, visits: 0 });
      return done;
    }
    case 'offerContract': {
      const { offer } = command;
      const found = findApplicant(state, command.applicantId), spot = findRoom(state, command.roomId);
      if (!found) return fail('Khách này đã đi rồi.');
      if (!spot || spot.property !== found.property) return fail(NO_ROOM);
      const problem = priceProblem(offer.prices) ?? offerBlocker(spot.room, found.applicant, offer.prices);
      if (problem) return fail(problem);
      if (!economy.contract.termMonths.includes(offer.months)) return fail('Thời hạn hợp đồng không hợp lệ.');
      if (!economy.contract.depositMonths.includes(offer.depositMonths)) return fail('Tiền cọc không hợp lệ.');
      const { applicant } = found;
      if (chance(state.rng, 'applicants', offerChance(spot, applicant, offer))) {
        sign(state, spot, applicant, offer);
        return done;
      }
      const { room } = spot, dear = feltPrice(spot, applicant, offer.prices) > 1.03, better = roomierSize(spot, room, offer.prices.rent);
      const why = better ? `Khách chê đắt: giá này thuê được ${floors.roomSizes[better].name} ở chỗ khác.` : dear ? 'Khách chê giá cao hơn chỗ khác.' : offer.depositMonths > 1 ? 'Khách thấy tiền cọc hơi nhiều.' : 'Khách còn phân vân, chưa ưng hẳn.';
      if (refuse(state, spot, applicant, offer.prices)) return { ok: true, refusal: `${why} Khách đã đi tìm chỗ khác.` };
      return { ok: true, refusal: `${why} Bạn có thể đổi điều kiện và mời thêm ${applicant.offersLeft} lần.` };
    }
    case 'dismissApplicant': {
      const found = findApplicant(state, command.applicantId);
      if (!found) return fail('Khách này đã đi rồi.');
      dismiss(state, found.property, found.applicant);
      return done;
    }
    case 'setRenewal': {
      const spot = findRoom(state, command.roomId);
      if (!spot) return fail(NO_ROOM);
      if (!spot.room.contract) return fail(VACANT);
      spot.room.contract.renew = command.renew;
      return done;
    }
    case 'endContract': {
      const spot = findRoom(state, command.roomId);
      if (!spot) return fail(NO_ROOM);
      if (!spot.room.contract) return fail(VACANT);
      evict(state, spot, spot.room.contract);
      return done;
    }
    case 'buildRoom':
    case 'upgradeLaundry':
    case 'buildFloor':
    case 'buildElevator': {
      const property = findProperty(state, command.propertyId);
      if (!property) return fail('Không tìm thấy khu trọ này.');
      const building = property.buildings.find((b) => b.side === command.side);
      if (!building) return fail('Bạn chưa có toà nhà ở lô đất này.');
      return outcome(
        command.type === 'buildFloor' ? buildFloor(state, property, building, command.floorType)
        : command.type === 'buildElevator' ? buildElevator(state, property, building)
        : command.type === 'buildRoom' ? buildRoom(state, property, building, command.floorLevel, command.slot)
        : upgradeLaundry(state, property, building, command.floorLevel));
    }
    case 'buyLot': {
      const property = findProperty(state, command.propertyId);
      return property ? outcome(buyLot(state, property, command.side)) : fail('Không tìm thấy khu trọ này.');
    }
    case 'upgradeRoom': {
      const spot = findRoom(state, command.roomId);
      return spot ? outcome(upgradeRoom(state, spot)) : fail(NO_ROOM);
    }
    case 'chooseEvent': {
      const pending = state.pending[0], event = pending && findEvent(pending.eventId), choice = event?.choices[command.choice];
      if (!pending || !choice) return fail('Không có sự kiện nào đang chờ.');
      const problem = choiceBlocker(state, pending, choice);
      if (problem) return fail(problem);
      resolve(state, pending, command.choice);
      if (command.remember) state.habits[event.id] = command.choice;
      return done;
    }
    case 'forgetHabit': {
      if (state.habits[command.eventId] === undefined) return fail('Sự kiện này chưa có cách xử lý sẵn.');
      delete state.habits[command.eventId];
      return done;
    }
    case 'takeFamilyLoan': {
      if (finance.loanUsed) return fail('Gia đình chỉ cho vay được một lần.');
      if (state.cash >= 0) return fail('Chỉ vay gia đình khi đang âm tiền.');
      const { amount, months } = economy.familyLoan;
      book(state, null, 'loan', amount);
      finance.loan = { monthsLeft: months, monthly: amount / months };
      finance.loanUsed = true;
      return done;
    }
    case 'continueFree': {
      if (finance.status !== 'bankrupt') return fail('Khu trọ chưa phá sản.');
      finance.status = 'free';
      finance.negativeMonths = 0;
      return done;
    }
  }
}

/** Lý do tên khu trọ không dùng được, hoặc null. */
export function nameProblem(name: string): string | null {
  if (name.length === 0) return 'Hãy nhập tên khu trọ.';
  return name.length > MAX_NAME_LENGTH ? `Tên dài tối đa ${MAX_NAME_LENGTH} chữ.` : null;
}

export function findProperty(state: GameState, id: number): Property | undefined {
  return state.properties.find((p) => p.id === id);
}

export function findApplicant(state: GameState, id: number): { property: Property; applicant: Applicant } | undefined {
  for (const property of state.properties) {
    const applicant = property.applicants.find((a) => a.id === id);
    if (applicant) return { property, applicant };
  }
  return undefined;
}
