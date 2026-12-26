import type { Building, GameState, LayoutId } from './types';
import { ELEVATOR_REQUIRED_FROM } from '../data/floors';
import { fairRent, usableRooms } from './economy';
import { acceptApplicant, makeFloor } from './game';
import { EVENT } from './events';
import { queueEvent } from './queue';
import { makeApplicant } from './tenants';

/** Công cụ kiểm thử: chỉ Menu Debug gọi tới. */
export const DEBUG_TOWER: LayoutId[] = ['F6', 'F4', 'F3A', 'F3B', 'F2'];

export function fillRooms(s: GameState, b: Building) {
  const keep = b.applicants;
  for (const { room, fi } of usableRooms(b)) for (let i = 0; i < 60 && !room.tenants.length; i++) {
    const a = makeApplicant(s, b, { room, fi });
    a.budget = Math.max(a.budget, 9e9);
    acceptApplicant(s, b, fi, room, a, a.months);
  }
  b.applicants = keep;
}
/** Dựng nhanh toà 5 tầng: F6 → F4 → F3A → F3B → F2 (Tầng 1 giữ khách đang ở). */
export function quickTower(s: GameState, b: Building) {
  for (const r of b.floors[0].rooms) r.built = true;
  for (const f of b.floors) f.building = 0;
  for (let i = b.floors.length; i < DEBUG_TOWER.length; i++) b.floors.push(makeFloor(b.id, i, DEBUG_TOWER[i], 99, 0));
  b.floors.forEach((f, i) => {
    if (f.laundryLevel < 3) f.laundryLevel = 3 + i;
    f.rooms.forEach((r, k) => (r.level = Math.max(r.level, Math.min(10, 2 + i * 2 + k))));
  });
  b.parking = Math.max(b.parking, 7);
  b.gate = Math.max(b.gate, 7);
  b.trash = Math.max(b.trash, 6);
  b.elevator ||= b.floors.length >= ELEVATOR_REQUIRED_FROM - 1;
  for (const { room, fi } of usableRooms(b)) room.rent = fairRent(s, b, fi, room);
  fillRooms(s, b);
}

export function triggerEvent(s: GameState, b: Building, id: string): boolean {
  const def = EVENT[id];
  const target = def.target ? def.target(s, b) : {};
  if (!target) return false;
  queueEvent(s, { defId: id, buildingId: b.id, ...target }, true);
  return true;
}
