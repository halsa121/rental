import { economy, findAmenity, findEvent, findTrait, floors, maxAdults } from '../data';
import { ageOf } from './clock';
import { climbFloors, costRatio } from './pricing';
import { weatherOf } from './weather';
import { roomsOf, splitHousehold, tenantsOf, type Contract, type Floor, type GameState, type Person, type Property, type RoomSpot } from './state';

const rules = economy.satisfaction;
const clamp = (value: number, [low, high]: readonly [number, number]): number => Math.min(high, Math.max(low, value));

export interface MoodFactor {
  label: string;
  value: number;
}

/** Số phòng có người phải xếp hàng vì khu giặt chung không kịp phục vụ. Có tiệm giặt dưới nhà thì đỡ một nửa. */
export function laundryQueue(property: Property, floor: Floor): number {
  if (floor.laundryLevel === null) return 0;
  const users = floor.slots.filter((room) => room?.contract && !floors.roomSizes[room.size].hasPrivateLaundry).length;
  const waiting = Math.max(0, users - floors.sharedLaundry.serves[floor.laundryLevel - 1]!);
  return property.amenities['giat-ui'] ? Math.floor(waiting / 2) : waiting;
}

/** Hộ có người già hoặc trẻ nhỏ thì ngại leo cầu thang. */
export const hardToClimb = (people: readonly Person[], week: number): boolean => people.some((p) => { const age = ageOf(p.birthWeek, week); return age >= 60 || age <= 6; });

/** Có người yêu, bố mẹ hoặc con cái đang ở phòng khác trong khu trọ này. */
function hasFamilyNearby(state: GameState, property: Property, contract: Contract): boolean {
  const near = (id: number) => state.people[id]?.status === 'dangO' && !contract.tenantIds.includes(id) && (state.properties.length === 1 || roomsOf(property).some(({ room }) => room.contract?.tenantIds.includes(id)));
  return tenantsOf(state, contract).some((p) => (p.partner && near(p.partner.id)) || p.parentIds.some(near) || p.childIds.some(near));
}

/** Ở chung với bạn thì vui nhất, có bạn ở phòng khác cũng đỡ buồn. */
function friendFactor(state: GameState, property: Property, contract: Contract, people: readonly Person[]): MoodFactor {
  if (people.some((p) => p.friendIds.some((id) => contract.tenantIds.includes(id)))) return { label: 'Ở chung với bạn', value: rules.friendTogether };
  const near = (id: number) => state.people[id]?.status === 'dangO' && (state.properties.length === 1 || roomsOf(property).some(({ room }) => room.contract?.tenantIds.includes(id)));
  return { label: 'Có bạn trong xóm', value: people.some((p) => p.friendIds.some(near)) ? rules.friendNearby : 0 };
}

/** Các khoản làm khách vui hay buồn, chung cho cả phòng. */
export function roomFactors(state: GameState, spot: RoomSpot, contract: Contract): MoodFactor[] {
  const { property, building, floor, room } = spot;
  const people = tenantsOf(state, contract), size = floors.roomSizes[room.size];
  const ratio = costRatio(spot, room, contract.prices, people);
  const price = clamp((1 - ratio) * 100 * rules.pricePerPercent, rules.priceRange);
  const spare = room.level - contract.minLevel;
  const laundry = size.hasPrivateLaundry || floor.laundryLevel === null ? 0 : ((floor.laundryLevel - 1) / (floors.maxRoomLevel - 1)) * rules.sharedLaundryMax;
  const wet = !size.hasPrivateLaundry && (property.amenities['giat-ui'] ?? 0) < DRYER_LEVEL && floor.laundryLevel !== null && floor.laundryLevel < floors.sharedLaundry.coveredFrom && weatherOf(property).wet;
  const extra = people.length - maxAdults(room.size, room.level);
  return [
    { label: price < 0 ? 'Giá cao hơn mặt bằng' : 'Giá dễ chịu', value: price },
    { label: spare < 0 ? 'Phòng dưới mong đợi' : 'Phòng tốt hơn mong đợi', value: clamp(spare * rules.perSpareLevel, rules.levelRange) },
    { label: 'Khu giặt phơi chung', value: laundry },
    ...amenityFactors(spot, people, rules.amenityMax - laundry),
    { label: 'Chờ lượt giặt đồ', value: size.hasPrivateLaundry ? 0 : -laundryQueue(property, floor) * rules.laundryQueue },
    { label: 'Leo cầu thang cao', value: hardToClimb(people, state.week) ? -climbFloors(building, floor) * rules.climbPerFloor : 0 },
    { label: 'Có người thân trong xóm', value: hasFamilyNearby(state, property, contract) ? rules.familyNearby : 0 },
    friendFactor(state, property, contract, people),
    { label: 'Đồ phơi bị ướt', value: wet ? -rules.wetLaundry : 0 },
    ...eventFactors(property, room.id),
    { label: 'Ở đông', value: -Math.min(rules.crowdMax, Math.max(0, extra) * rules.perExtraPerson) },
  ].map((f) => ({ ...f, value: Math.round(f.value) })).filter((f) => f.value !== 0);
}

/** Từ cấp này tiệm giặt có máy sấy, đồ của phòng giặt chung không bị ướt mưa. */
const DRYER_LEVEL = 2;

/** Tiện ích hợp với phòng này. Cộng cả khu giặt chung mà vượt trần thì các khoản cùng co lại. */
function amenityFactors({ property, room }: RoomSpot, people: readonly Person[], left: number): MoodFactor[] {
  const list = Object.entries(property.amenities).flatMap(([id, level]) => {
    const { name, audience, levels } = findAmenity(id);
    const suits = audience === 'all' || (audience === 'children' ? splitHousehold(people).children.length > 0 : !floors.roomSizes[room.size].hasPrivateLaundry);
    // Sân chơi thì ai cũng ngồi hóng mát được, tuy không vui bằng trẻ con
    const value = suits ? levels[level - 1]!.mood : audience === 'children' ? levels[level - 1]!.mood / 4 : 0;
    return value ? [{ label: name, value }] : [];
  });
  const total = list.reduce((sum, { value }) => sum + value, 0), scale = Math.min(1, Math.max(0, left) / (total || 1));
  return list.map(({ label, value }) => ({ label, value: value * scale }));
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
