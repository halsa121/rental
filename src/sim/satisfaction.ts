import { economy, findTrait, floors, maxAdults } from '../data';
import { costRatio } from './pricing';
import { tenantsOf, type Contract, type GameState, type Person, type RoomSpot } from './state';

const rules = economy.satisfaction;
const clamp = (value: number, [low, high]: readonly [number, number]): number => Math.min(high, Math.max(low, value));

export interface MoodFactor {
  label: string;
  value: number;
}

/** Các khoản làm khách vui hay buồn, chung cho cả phòng. */
export function roomFactors(state: GameState, spot: RoomSpot, contract: Contract): MoodFactor[] {
  const { property, floor, room } = spot;
  const people = tenantsOf(state, contract), size = floors.roomSizes[room.size];
  const ratio = costRatio(property, floor, room, contract.prices, people);
  const price = clamp((1 - ratio) * 100 * rules.pricePerPercent, rules.priceRange);
  const spare = room.level - contract.minLevel;
  const laundry = size.hasPrivateLaundry || floor.laundryLevel === null ? 0 : ((floor.laundryLevel - 1) / (floors.maxRoomLevel - 1)) * rules.sharedLaundryMax;
  const extra = people.length - maxAdults(room.size, room.level);
  return [
    { label: price < 0 ? 'Giá cao hơn mặt bằng' : 'Giá dễ chịu', value: price },
    { label: spare < 0 ? 'Phòng dưới mong đợi' : 'Phòng tốt hơn mong đợi', value: clamp(spare * rules.perSpareLevel, rules.levelRange) },
    { label: 'Khu giặt phơi chung', value: laundry },
    { label: 'Ở đông', value: -Math.min(rules.crowdMax, Math.max(0, extra) * rules.perExtraPerson) },
  ].map((f) => ({ ...f, value: Math.round(f.value) })).filter((f) => f.value !== 0);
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
