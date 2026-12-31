import { floors, life } from '../data';
import { ageOf } from './clock';
import { remember } from './people';
import { addNews, splitHousehold, tenantsOf, type Contract, type GameState, type Person, type RoomSpot } from './state';

// Đồ đạc cho con: nôi trong phòng bố mẹ, rồi phòng ngủ riêng. Bố mẹ tự mua, chủ trọ không tốn gì.

const canSleepAlone = (person: Person, week: number): boolean => ageOf(person.birthWeek, week) >= life.ownRoom.from;

/** Trong nhà có con còn nhỏ, chưa ngủ riêng được nên có nôi trong phòng ngủ chính. */
export function hasCrib(state: GameState, contract: Contract): boolean {
  return splitHousehold(tenantsOf(state, contract)).children.some((child) => child.bedroom === null && !canSleepAlone(child, state.week));
}

/** Con đủ tuổi thì được một phòng ngủ phụ còn trống, đứa lớn trước. `bought` là vừa sắm, còn không thì đồ đã có từ nhà cũ. */
export function giveBedrooms(state: GameState, { property, room, number }: RoomSpot, contract: Contract, bought: boolean): void {
  const { spareBedrooms } = floors.roomSizes[room.size];
  if (!spareBedrooms) return;
  const people = tenantsOf(state, contract), { adults, children } = splitHousehold(people);
  const waiting = children.filter((child) => child.bedroom === null && canSleepAlone(child, state.week)).sort((a, b) => a.birthWeek - b.birthWeek);
  for (const child of waiting) {
    const free = Array.from({ length: spareBedrooms }, (_, i) => i).find((i) => !people.some((p) => p.bedroom === i));
    if (free === undefined) return;
    child.bedroom = free;
    if (!bought) continue;
    remember(state, child, 'Có phòng ngủ riêng.');
    for (const p of [child, ...adults]) p.satisfaction = Math.min(100, p.satisfaction + life.mood.ownRoom);
    addNews(state, property, 'good', `Bố mẹ ${child.name} ở phòng ${number} đang đi mua giường, trang trí phòng riêng cho con.`);
  }
}
