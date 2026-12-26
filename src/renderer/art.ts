import type { Building, Floor, GameState, Room } from '../engine/types';
import { LAYOUTS, ROOM_KINDS } from '../data/floors';
import { people } from '../engine/economy';
import { buildEmptySlot, buildFloorFrame, type FloorArt } from './cutaway/floor';
import { buildFence, buildGround } from './cutaway/ground';
import { buildRoom, type Item, type RoomArt, type RoomView } from './cutaway/room';

/** Kho hình dựng sẵn. Mỗi khung hình chỉ dựng tối đa vài món, món chưa xong thì tạm dùng bản cũ. */
const rooms = new Map<string, RoomArt>();
const floors = new Map<string, FloorArt>();
const last = new Map<string, unknown>();
let grounds: { key: string; art: { base: HTMLCanvasElement; items: Item[] }; fence: HTMLCanvasElement } | undefined;
let budget = 0;
export const frameBudget = (ms: number) => (budget = performance.now() + ms);
const trim = (m: Map<string, unknown>, n: number) => {
  while (m.size > n) m.delete(m.keys().next().value!);
};
function lazy<T>(map: Map<string, T>, id: string, key: string, make: () => T, cap: number): T {
  const hit = map.get(key);
  if (hit) {
    last.set(id, hit);
    return hit;
  }
  const old = last.get(id) as T | undefined;
  if (old && performance.now() > budget) return old;
  const a = make();
  map.set(key, a);
  last.set(id, a);
  trim(map as Map<string, unknown>, cap);
  return a;
}
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 5);

export function roomArt(s: GameState, room: Room, window: RoomView['window'], wet: boolean): RoomArt {
  const ps = people(s, room.tenants);
  const v: RoomView = {
    kind: room.kind, level: room.level, variant: hash(room.id) % 24, occupied: ps.length > 0,
    crib: ps.some((p) => p.age < 3), kids: ps.some((p) => p.age >= 3 && p.age < 13), cat: ps.some((p) => p.traits.includes('pet')),
    leak: room.issue?.id === 'leak', window, wet,
  };
  return lazy(rooms, 'r' + room.id, Object.values(v).join('|'), () => buildRoom(v), 260);
}
export function floorArt(b: Building, fi: number, floor: Floor, used: number, window: RoomView['window'], wet: boolean): FloorArt {
  const key = [floor.layout, floor.laundryLevel, fi % 4, Math.min(6, used), window, wet].join('|');
  return lazy(floors, `f${b.id}${fi}${floor.layout}`, key, () => buildFloorFrame({ floor, index: fi, used: Math.min(6, used), window, wet }), 60);
}
const empties = new Map<string, HTMLCanvasElement>();
export function emptyArt(w: number, scaffold: boolean) {
  const k = `${w}${scaffold}`;
  let c = empties.get(k);
  if (!c) empties.set(k, (c = buildEmptySlot(w, scaffold)));
  return c;
}
export function groundArt(b: Building, fill: number, full: boolean, wet: boolean) {
  const key = [b.gate, b.parking, b.trash, Math.round(fill * 10), wet, full, b.name].join('|');
  if (grounds?.key !== key) grounds = { key, art: buildGround({ gate: b.gate, parking: b.parking, trash: b.trash, trashFill: Math.round(fill * 10) / 10, wet }), fence: buildFence(b.gate, b.name, full) };
  return grounds;
}
export const roomWidth = (r: Room) => ROOM_KINDS[r.kind].cells * 16;
export const isShared = (f: Floor) => LAYOUTS[f.layout].sharedLaundry;
