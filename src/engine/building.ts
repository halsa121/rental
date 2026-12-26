import {
  AMENITIES, ELEVATOR_COST, FLOOR_BASE_COST, FLOOR_TYPES, GATE_UPGRADE_COST, LAUNDRY_UPGRADE_COST,
  MAX_FLOORS, PARKING_CAPACITY, PARKING_UPGRADE_COST, ROOM_GRADES, ROOM_SLOT_COST, ROOM_UPGRADE_BASE,
  TRASH_UPGRADE_COST, levelRentMult, type FloorTypeId,
} from '../data/config';
import { locationById } from '../data/locations';
import { newId } from './rng';
import type { Branch, Floor, GameState, Room } from './types';

export function makeFloor(s: GameState, type: FloorTypeId, floorNo: number, branchRent: number, built = true): Floor {
  return {
    id: newId(s, 'f'),
    type,
    laundryLevel: 1,
    rooms: FLOOR_TYPES[type].rooms.map((grade, i) => ({
      id: newId(s, 'r'),
      code: `P${floorNo}0${i + 1}`,
      grade,
      built,
      level: 1,
      rent: roundK(branchRent * ROOM_GRADES[grade].areaCoef * (ROOM_GRADES[grade].hasPrivateLaundry ? 1.08 : 1)),
      tenantIds: [],
    })),
  };
}

export function makeBranch(s: GameState, locationId: string): Branch {
  const l = locationById(locationId);
  const floor = makeFloor(s, 'f6', 1, l.baseRent);
  floor.rooms.forEach((r, i) => (r.built = i < 2));
  return {
    id: newId(s, 'b'),
    name: `Xóm trọ ${l.area}`,
    locationId,
    floors: [floor],
    elevator: false,
    ground: { gate: 1, parking: 1, trash: 1, trashFill: 0 },
    amenities: [],
    pricing: { elec: 3_500, water: 22_000, service: 150_000 },
    reputation: 50,
    applicants: [],
    ads: [],
  };
}

export const roundK = (n: number) => Math.round(n / 50_000) * 50_000;

export const allRooms = (b: Branch): { room: Room; floor: Floor; floorNo: number }[] =>
  b.floors.flatMap((floor, i) => floor.rooms.map((room) => ({ room, floor, floorNo: i + 1 })));

export const findRoom = (b: Branch, roomId: string) => allRooms(b).find((x) => x.room.id === roomId);

export const builtRooms = (b: Branch) => allRooms(b).filter((x) => x.room.built);

export const vacantRooms = (b: Branch) => builtRooms(b).filter((x) => x.room.tenantIds.length === 0);

export const occupancy = (b: Branch) => {
  const rooms = builtRooms(b);
  return rooms.length ? rooms.filter((x) => x.room.tenantIds.length).length / rooms.length : 0;
};

export const floorBuildCost = (b: Branch, type: FloorTypeId) => {
  const l = locationById(b.locationId);
  const heightCoef = 1 + 0.3 * b.floors.length;
  return roundK(FLOOR_BASE_COST * FLOOR_TYPES[type].buildCoef * l.buildCoef * heightCoef);
};

export const roomUpgradeCost = (b: Branch, room: Room) =>
  room.level >= 10
    ? Infinity
    : roundK(ROOM_UPGRADE_BASE[room.level] * ROOM_GRADES[room.grade].areaCoef * locationById(b.locationId).buildCoef);

export const slotBuildCost = (b: Branch, room: Room) =>
  roundK(ROOM_SLOT_COST * ROOM_GRADES[room.grade].areaCoef * locationById(b.locationId).buildCoef);

export const laundryUpgradeCost = (level: number) => (level >= 10 ? Infinity : LAUNDRY_UPGRADE_COST[level]);

export type GroundPart = 'gate' | 'parking' | 'trash';
export const groundUpgradeCost = (part: GroundPart, level: number) => {
  if (level >= 10) return Infinity;
  return { gate: GATE_UPGRADE_COST, parking: PARKING_UPGRADE_COST, trash: TRASH_UPGRADE_COST }[part][level];
};

export const elevatorCost = (b: Branch) => roundK(ELEVATOR_COST * locationById(b.locationId).buildCoef);

export const parkingCapacity = (b: Branch) =>
  PARKING_CAPACITY[b.ground.parking - 1] + (b.amenities.includes('parkingExt') ? 12 : 0);

export const amenityBonus = (b: Branch) =>
  AMENITIES.filter((a) => b.amenities.includes(a.id)).reduce(
    (acc, a) => ({ rent: acc.rent + a.rentBonus, demand: acc.demand + a.demand, income: acc.income + a.income }),
    { rent: 0, demand: 0, income: 0 },
  );

/** Giá thuê "đúng giá trị" của một phòng */
export function fairRent(b: Branch, room: Room, floorNo: number): number {
  const l = locationById(b.locationId);
  const g = ROOM_GRADES[room.grade];
  let env = 1 + amenityBonus(b).rent;
  env += (b.ground.gate - 1) * 0.008 + (b.ground.parking - 1) * 0.005 + (b.ground.trash - 1) * 0.003;
  if (b.elevator) env += floorNo >= 2 ? 0.05 : 0.02;
  else env -= Math.max(0, floorNo - 2) * 0.03;
  if (b.floors.some((f) => f.type === 'f2')) env += 0.02;
  return roundK(l.baseRent * g.areaCoef * levelRentMult(room.level) * (g.hasPrivateLaundry ? 1.08 : 1) * env);
}

export type BuildResult = { ok: true } | { ok: false; reason: string };
const fail = (reason: string): BuildResult => ({ ok: false, reason });

function spend(s: GameState, cost: number): BuildResult {
  if (!Number.isFinite(cost)) return fail('Đã đạt cấp tối đa.');
  if (s.money < cost) return fail('Chưa đủ tiền. Chờ thu tiền trọ cuối tháng rồi thử lại.');
  s.money -= cost;
  return { ok: true };
}

export function buildFloor(s: GameState, b: Branch, type: FloorTypeId): BuildResult {
  if (b.floors.length >= MAX_FLOORS) return fail(`Móng chỉ chịu được ${MAX_FLOORS} tầng phòng.`);
  const res = spend(s, floorBuildCost(b, type));
  if (res.ok) b.floors.push(makeFloor(s, type, b.floors.length + 1, locationById(b.locationId).baseRent));
  return res;
}

export function buildSlot(s: GameState, b: Branch, roomId: string): BuildResult {
  const x = findRoom(b, roomId);
  if (!x || x.room.built) return fail('Ô này đã xây rồi.');
  const res = spend(s, slotBuildCost(b, x.room));
  if (res.ok) x.room.built = true;
  return res;
}

export function upgradeRoom(s: GameState, b: Branch, roomId: string): BuildResult {
  const x = findRoom(b, roomId);
  if (!x || !x.room.built) return fail('Phòng chưa được xây.');
  const res = spend(s, roomUpgradeCost(b, x.room));
  if (res.ok) {
    x.room.level++;
    x.room.tenantIds.forEach((id) => {
      const p = s.people[id];
      if (p) p.happiness = Math.min(100, p.happiness + 6);
    });
  }
  return res;
}

export function upgradeLaundry(s: GameState, b: Branch, floorId: string): BuildResult {
  const f = b.floors.find((x) => x.id === floorId);
  if (!f || FLOOR_TYPES[f.type].column !== 'laundry') return fail('Tầng này không có khu giặt chung.');
  const res = spend(s, laundryUpgradeCost(f.laundryLevel));
  if (res.ok) f.laundryLevel++;
  return res;
}

export function upgradeGround(s: GameState, b: Branch, part: GroundPart): BuildResult {
  const res = spend(s, groundUpgradeCost(part, b.ground[part]));
  if (res.ok) b.ground[part]++;
  return res;
}

export function buildElevator(s: GameState, b: Branch): BuildResult {
  if (b.elevator) return fail('Đã có thang máy.');
  const res = spend(s, elevatorCost(b));
  if (res.ok) b.elevator = true;
  return res;
}

export function buildAmenity(s: GameState, b: Branch, id: string): BuildResult {
  const a = AMENITIES.find((x) => x.id === id);
  if (!a || b.amenities.includes(id)) return fail('Tiện ích này đã có.');
  const res = spend(s, a.cost);
  if (res.ok) b.amenities.push(id);
  return res;
}
