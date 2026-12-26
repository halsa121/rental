import {
  ELEVATOR_UPKEEP, FLOOR_TYPES, ROOM_GRADES, TRASH_CAPACITY, WASHERS_AT_LEVEL, WHOLESALE, capacityOf,
} from '../data/config';
import { locationById } from '../data/locations';
import { allRooms, amenityBonus, builtRooms, fairRent, parkingCapacity, roundK } from './building';
import { adultsIn, branchResidents, childrenIn, residents } from './tenants';
import { dateOf, isRainy } from './time';
import type { Bill, Branch, Floor, GameState, MonthReport, Room } from './types';

/** Cấp bắt đầu có điều hòa và bình nóng lạnh */
export const AC_LEVEL: Record<Room['grade'], number> = { small: 6, smallPlus: 5, medium: 5, mediumLarge: 4, large: 3 };

export interface Factor {
  label: string;
  value: number;
}

/** Số người phòng nhỏ cùng dùng khu giặt chung của một tầng */
export const laundryUsers = (s: GameState, floor: Floor) =>
  floor.rooms.filter((r) => !ROOM_GRADES[r.grade].hasPrivateLaundry).reduce((a, r) => a + residents(s, r).length, 0);

export const laundryQueue = (s: GameState, floor: Floor) => {
  const washers = WASHERS_AT_LEVEL[floor.laundryLevel - 1];
  const users = laundryUsers(s, floor);
  return washers === 0 ? users > 3 : users / washers > 2;
};

export const trashPct = (b: Branch) => Math.min(1, b.ground.trashFill / TRASH_CAPACITY[b.ground.trash - 1]);

/** Số xe: mỗi người lớn một xe */
export const vehicleCount = (s: GameState, b: Branch) => branchResidents(s, b).filter((p) => p.age >= 16).length;

export const trashSmell = (b: Branch, week: number) => {
  if (b.ground.trash >= 6) return false;
  if (trashPct(b) > 0.8) return true;
  return b.ground.trash <= 3 && dateOf(week).season === 'Hạ' && trashPct(b) > 0.4;
};

/** Các yếu tố ảnh hưởng độ hài lòng của một hộ, dùng cả cho mô phỏng và giao diện */
export function happinessFactors(s: GameState, b: Branch, room: Room, floorNo: number): Factor[] {
  const out: Factor[] = [];
  const add = (label: string, value: number) => value && out.push({ label, value: Math.round(value) });
  const people = residents(s, room);
  const adults = adultsIn(s, room);
  const kids = childrenIn(s, room);
  if (!people.length) return out;
  const floor = b.floors[floorNo - 1];
  const g = ROOM_GRADES[room.grade];
  const l = locationById(b.locationId);
  const { season } = dateOf(s.week);
  const rain = isRainy(s.week, l.climate);

  const fair = fairRent(b, room, floorNo);
  const ratio = (room.rent + b.pricing.service * people.length) / (fair + 150_000 * people.length);
  add(ratio > 1 ? 'Giá thuê cao hơn giá trị phòng' : 'Giá thuê dễ chịu', ratio > 1 ? -(ratio - 1) * 100 : (1 - ratio) * 45);
  add('Giá điện cao', -Math.max(0, b.pricing.elec - 3_800) / 80);
  add('Giá nước cao', -Math.max(0, b.pricing.water - 25_000) / 900);

  const income = adults.reduce((a, p) => a + p.income, 0);
  const expected = Math.min(7, 1 + Math.floor(income / 6_000_000));
  add(room.level >= expected ? 'Phòng đủ tiện nghi' : 'Phòng thiếu tiện nghi', (room.level - expected) * (room.level >= expected ? 1.5 : 4));

  if (season === 'Hạ') add(room.level >= AC_LEVEL[room.grade] ? 'Có điều hòa ngày nóng' : 'Nóng, chưa có điều hòa', room.level >= AC_LEVEL[room.grade] ? 3 : -10);
  if (season === 'Đông' && l.climate === 'north' && room.level < AC_LEVEL[room.grade]) add('Rét, chưa có bình nóng lạnh', -7);

  if (g.hasPrivateLaundry) add('Có giặt phơi riêng', 4);
  else if (FLOOR_TYPES[floor.type].column === 'laundry') {
    if (laundryQueue(s, floor)) add('Xếp hàng chờ giặt', -6);
    if (WASHERS_AT_LEVEL[floor.laundryLevel - 1] === 0) add('Phải giặt tay', -3);
    if (rain && floor.laundryLevel < 4) add('Đồ phơi bị ướt mưa', -6);
    else if (rain && floor.laundryLevel < 6) add('Quần áo ẩm', -3);
    if (floor.laundryLevel >= 9) add('Khu giặt chung xịn', 4);
  }

  const gate = b.ground.gate;
  const nightly = adults.some((p) => p.traits.includes('Đi làm ca đêm') || p.traits.includes('Hay thức khuya') || p.job === 'Shipper' || p.group === 'worker');
  if (gate < 6 && nightly) add('Cổng đóng sau 23h', -6);
  if (gate >= 6 && nightly) add('Giờ giấc tự do 24/24', 4);
  add(gate >= 5 ? 'An ninh tốt' : 'An ninh yếu', gate >= 5 ? (gate - 4) * 0.8 : gate <= 2 ? -3 : 0);

  const over = vehicleCount(s, b) - parkingCapacity(b);
  if (over > 0) add('Nhà xe quá tải', -Math.min(10, 4 + over));
  if (trashSmell(b, s.week)) add('Mùi rác', floorNo === 1 ? -10 : -6);
  if (b.ground.trash >= 10) add('Khu xanh sạch', 2);

  if (b.elevator) add('Có thang máy', floorNo >= 2 ? 4 : 1);
  else if (floorNo > 2) add('Leo cầu thang mệt', -(floorNo - 2) * 3);

  if (adults.length > capacityOf(room.grade, room.level) || kids.length > g.maxChildren) add('Phòng chật so với số người', -18);
  if (floor.type === 'f6' && adults.some((p) => p.traits.includes('Thích yên tĩnh'))) add('Tầng đông, hơi ồn', -4);
  if (kids.length && b.amenities.includes('playground')) add('Con có sân chơi', 4);
  if (room.issue) add(room.issue.label, -12);
  return out;
}

export const happinessTarget = (factors: Factor[]) =>
  Math.max(0, Math.min(100, 68 + factors.reduce((a, f) => a + f.value, 0)));

export function makeBill(s: GameState, b: Branch, room: Room): Bill {
  const adults = adultsIn(s, room).length;
  const kids = childrenIn(s, room).length;
  const n = adults + kids;
  const { season } = dateOf(s.week);
  const g = ROOM_GRADES[room.grade];
  let kwh = adults * 42 + kids * 18 + g.areaCoef * 12;
  if (room.level >= AC_LEVEL[room.grade]) kwh += (season === 'Hạ' ? 95 : 30) * Math.sqrt(g.areaCoef);
  else if (season === 'Hạ') kwh += 20;
  if (room.level >= 7) kwh += 25;
  kwh = Math.round(kwh);
  const m3 = Math.round(n * 3.6 * 10) / 10;
  const elec = roundK(kwh * b.pricing.elec);
  const water = roundK(m3 * b.pricing.water);
  const service = b.pricing.service * n;
  return { week: s.week, rent: room.rent, kwh, elec, m3, water, service, total: room.rent + elec + water + service };
}

/** Chốt sổ cuối tháng cho một chi nhánh */
export function closeMonth(s: GameState, b: Branch): MonthReport {
  const report: MonthReport = { week: s.week, rent: 0, utilities: 0, extra: 0, costs: 0, net: 0 };
  for (const { room, floor } of allRooms(b)) {
    if (!room.built) continue;
    report.costs += 40_000 * room.level * ROOM_GRADES[room.grade].areaCoef;
    if (!room.tenantIds.length) continue;
    const bill = makeBill(s, b, room);
    room.lastBill = bill;
    report.rent += bill.rent;
    report.utilities += bill.elec + bill.water + bill.service;
    const n = room.tenantIds.length;
    report.costs += bill.kwh * WHOLESALE.elec + bill.m3 * WHOLESALE.water + n * WHOLESALE.servicePerPerson;
    if (!ROOM_GRADES[room.grade].hasPrivateLaundry && floor.laundryLevel >= 9) report.extra += 90_000 * n;
  }
  const people = branchResidents(s, b).length;
  if (b.ground.trash >= 6) report.extra += 40_000 * people;
  report.extra += amenityBonus(b).income;
  if (b.elevator) report.costs += ELEVATOR_UPKEEP;
  report.costs = roundK(report.costs);
  report.net = report.rent + report.utilities + report.extra - report.costs;
  s.money += report.net;
  return report;
}

export const vacantBuilt = (b: Branch) => builtRooms(b).filter((x) => !x.room.tenantIds.length).length;
