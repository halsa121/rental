import { economy, findEvent, findTrait, floors, maxAdults } from '../data';
import { ageOf } from './clock';
import { climbFloors, costRatio } from './pricing';
import { weatherOf } from './weather';
import { tenantsOf, type Contract, type Floor, type GameState, type Person, type Property, type RoomSpot } from './state';

const rules = economy.satisfaction;
const clamp = (value: number, [low, high]: readonly [number, number]): number => Math.min(high, Math.max(low, value));

export interface MoodFactor {
  label: string;
  value: number;
}

/** Số phòng có người phải xếp hàng vì khu giặt chung không kịp phục vụ. */
export function laundryQueue(floor: Floor): number {
  if (floor.laundryLevel === null) return 0;
  const users = floor.slots.filter((room) => room?.contract && !floors.roomSizes[room.size].hasPrivateLaundry).length;
  return Math.max(0, users - floors.sharedLaundry.serves[floor.laundryLevel - 1]!);
}

/** Hộ có người già hoặc trẻ nhỏ thì ngại leo cầu thang. */
export const hardToClimb = (people: readonly Person[], week: number): boolean => people.some((p) => { const age = ageOf(p.birthWeek, week); return age >= 60 || age <= 6; });

/** Có người yêu, bố mẹ hoặc con cái đang ở phòng khác trong khu trọ. */
function hasFamilyNearby(state: GameState, contract: Contract): boolean {
  const near = (id: number) => state.people[id]?.status === 'dangO' && !contract.tenantIds.includes(id);
  return tenantsOf(state, contract).some((p) => (p.partner && near(p.partner.id)) || p.parentIds.some(near) || p.childIds.some(near));
}

/** Các khoản làm khách vui hay buồn, chung cho cả phòng. */
export function roomFactors(state: GameState, spot: RoomSpot, contract: Contract): MoodFactor[] {
  const { property, building, floor, room } = spot;
  const people = tenantsOf(state, contract), size = floors.roomSizes[room.size];
  const ratio = costRatio(spot, room, contract.prices, people);
  const price = clamp((1 - ratio) * 100 * rules.pricePerPercent, rules.priceRange);
  const spare = room.level - contract.minLevel;
  const laundry = size.hasPrivateLaundry || floor.laundryLevel === null ? 0 : ((floor.laundryLevel - 1) / (floors.maxRoomLevel - 1)) * rules.sharedLaundryMax;
  const wet = !size.hasPrivateLaundry && floor.laundryLevel !== null && floor.laundryLevel < floors.sharedLaundry.coveredFrom && weatherOf(property).wet;
  const extra = people.length - maxAdults(room.size, room.level);
  return [
    { label: price < 0 ? 'Giá cao hơn mặt bằng' : 'Giá dễ chịu', value: price },
    { label: spare < 0 ? 'Phòng dưới mong đợi' : 'Phòng tốt hơn mong đợi', value: clamp(spare * rules.perSpareLevel, rules.levelRange) },
    { label: 'Khu giặt phơi chung', value: laundry },
    { label: 'Chờ lượt giặt đồ', value: size.hasPrivateLaundry ? 0 : -laundryQueue(floor) * rules.laundryQueue },
    { label: 'Leo cầu thang cao', value: hardToClimb(people, state.week) ? -climbFloors(building, floor) * rules.climbPerFloor : 0 },
    { label: 'Có người thân trong xóm', value: hasFamilyNearby(state, contract) ? rules.familyNearby : 0 },
    { label: 'Đồ phơi bị ướt', value: wet ? -rules.wetLaundry : 0 },
    ...eventFactors(property, room.id),
    { label: 'Ở đông', value: -Math.min(rules.crowdMax, Math.max(0, extra) * rules.perExtraPerson) },
  ].map((f) => ({ ...f, value: Math.round(f.value) })).filter((f) => f.value !== 0);
}

/** Dư âm sự kiện ở một phòng. Tổng vượt khung thì các khoản cùng co lại. */
function eventFactors(property: Property, roomId: number): MoodFactor[] {
  const list = property.modifiers.filter(({ mood, roomIds }) => mood !== 0 && (roomIds === null || roomIds.includes(roomId)));
  const total = list.reduce((sum, { mood }) => sum + mood, 0), scale = total === 0 ? 1 : clamp(total, rules.eventRange) / total;
  return list.map(({ eventId, mood }) => ({ label: findEvent(eventId).title, value: mood * scale }));
}

const moodOf = (person: Person): number => person.traitIds.reduce((sum, id) => sum + (findTrait(id).mood ?? 0), 0);

/** Mức hài lòng mà người này sẽ tiến dần tới. */
export function moodTarget(person: Person, factors: readonly MoodFactor[]): number {
  return clamp(rules.base + moodOf(person) + factors.reduce((sum, f) => sum + f.value, 0), [0, 100]);
}

export function averageMood(people: readonly Person[]): number {
  return people.reduce((sum, person) => sum + person.satisfaction, 0) / people.length;
}

export function updateMood(state: GameState, spot: RoomSpot, contract: Contract): void {
  const factors = roomFactors(state, spot, contract);
  for (const person of tenantsOf(state, contract)) {
    const next = person.satisfaction + (moodTarget(person, factors) - person.satisfaction) * rules.weeklyShift;
    person.satisfaction = Math.round(next * 10) / 10;
  }
}

/** Xác suất muốn ở tiếp khi hết hạn, chưa xét giá mới. */
export function renewChance(mood: number): number {
  return clamp((mood - rules.renewFrom) / rules.renewSpan, rules.renewRange);
}
