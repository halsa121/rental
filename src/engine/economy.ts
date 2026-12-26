import { areaStats } from '../data/locations';
import { AMENITIES, FACILITIES, PARKING_CAPACITY, TRASH_CAPACITY } from '../data/ground';
import { ELEVATOR_REQUIRED_FROM, FEATURE_LEVEL, LAUNDRY_LEVELS, LAYOUTS, LEVEL_RENT, MAX_FLOORS, ROOM_KINDS, ROOM_KIND_IDS, has } from '../data/floors';
import type { Building, FacilityId, Floor, GameState, LayoutId, MonthReport, Person, Prices, Room, RoomKind } from './types';
import { clamp } from './rng';
import { dateOf, isEnrollment } from './time';

export const MARKET = { electric: 3800, water: 25_000, waterPerson: 100_000, service: 120_000 };
export const COST = { electric: 2650, water: 12_000, service: 52_000 };
export const defaultPrices = (): Prices => ({ electric: 3800, waterMode: 'm3', water: 25_000, waterPerson: 100_000, service: 120_000 });

export const skill = (s: GameState, k: keyof GameState['landlord']['skills']) => s.landlord.skills[k];
export const roundK = (v: number, step = 10_000) => Math.round(v / step) * step;

export function fmt(v: number): string {
  return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';
}
export function fmtShort(v: number): string {
  const n = Math.abs(v);
  if (n < 500) return '0 đ';
  const sign = v < 0 ? '−' : '';
  const f = (x: number, d: number) => (d ? x.toFixed(d).replace(/\.?0+$/, '') : x.toFixed(0)).replace('.', ',');
  if (n >= 1e9) return `${sign}${f(n / 1e9, 2)} tỷ`;
  if (n >= 1e6) return `${sign}${f(n / 1e6, n >= 1e8 ? 0 : 1)} tr`;
  return `${sign}${Math.round(n / 1000)}k`;
}

export const allRooms = (b: Building) => b.floors.flatMap((f, fi) => f.rooms.map((room) => ({ room, floor: f, fi })));
export const usableRooms = (b: Building) => allRooms(b).filter((r) => r.room.built && r.floor.building === 0);
export const people = (s: GameState, ids: string[]) => ids.map((id) => s.people[id]).filter(Boolean);
export const residents = (s: GameState, b: Building) => usableRooms(b).flatMap((r) => people(s, r.room.tenants));
export function findRoom(b: Building, roomId?: string) {
  return roomId ? allRooms(b).find((r) => r.room.id === roomId) : undefined;
}
export const occupancy = (b: Building) => {
  const rs = usableRooms(b);
  return { used: rs.filter((r) => r.room.tenants.length).length, total: rs.length };
};

/* ───────── Giá trị thực của phòng ───────── */

export function attraction(b: Building): number {
  let v = 0;
  for (const a of b.amenities) if (a) v += AMENITIES[a.id].attract * (0.6 + a.level * 0.4);
  return v + b.extraAmenities.length * 2;
}
export function fairRent(s: GameState, b: Building, fi: number, room: Room): number {
  const st = areaStats(b.areaId);
  const k = ROOM_KINDS[room.kind];
  let v = st.baseRent * k.rentFactor * LEVEL_RENT[room.level - 1];
  v *= b.elevator ? 1 + fi * 0.012 + 0.03 : 1 - fi * 0.02;
  v *= 1 + attraction(b) * 0.004;
  v *= 1 + (b.gate + b.parking + b.trash - 3) * 0.004;
  v *= 0.92 + b.reputation * 0.0016;
  v *= 1 + skill(s, 'negotiate') * 0.02;
  return roundK(v);
}
export const personLoad = (p: Person) => (p.age < 3 ? 0.4 : p.age < 13 ? 0.6 : 1);

/** Lượng điện, nước trung bình một tháng cho phòng với số người tương ứng. */
export function usage(room: { kind: RoomKind; level: number }, load: number, week: number, night = 0) {
  const season = dateOf(week).season;
  const u = ROOM_KINDS[room.kind].unit;
  let kwh = 18 + 24 * load + room.level * 3.4 * Math.sqrt(u) + night * 9;
  if (has(room.kind, room.level, 'ac')) kwh += season === 1 ? 62 * Math.sqrt(u) : season === 2 ? 18 : 4;
  else if (season === 1) kwh *= 1.25;
  if (has(room.kind, room.level, 'heater')) kwh += season === 3 ? 26 : 9;
  let m3 = 3.6 * load + 0.4 * u;
  if (season === 1) m3 *= 1.15;
  return { kwh, m3 };
}
export function monthlyBill(prices: Prices, rent: number, kwh: number, m3: number, heads: number) {
  const electric = Math.round(kwh) * prices.electric;
  const water = prices.waterMode === 'm3' ? Math.round(m3) * prices.water : heads * prices.waterPerson;
  const service = heads * prices.service;
  return { rent, kwh: Math.round(kwh), electric, m3: Math.round(m3), water, service, heads, total: rent + electric + water + service };
}
/** Tổng chi phí dự kiến so với giá trị thực của khu vực. */
export function priceCheck(s: GameState, b: Building, fi: number, room: Room, ps?: Person[]) {
  const load = ps?.length ? ps.reduce((a, p) => a + personLoad(p), 0) : ROOM_KINDS[room.kind].unit >= 2 ? 2 : 1;
  const heads = ps?.length || Math.round(load);
  const u = usage(room, load, s.week);
  const asked = monthlyBill(b.prices, room.rent, u.kwh, u.m3, heads).total;
  const fr = fairRent(s, b, fi, room);
  const fair = monthlyBill({ ...MARKET, waterMode: 'm3' }, fr, u.kwh, u.m3, heads).total;
  return { asked, fair, fairRent: fr, ratio: asked / fair };
}
export const priceLabel = (r: number) => (r <= 0.9 ? 'Rất rẻ' : r <= 0.98 ? 'Mềm' : r <= 1.05 ? 'Hợp lý' : r <= 1.15 ? 'Hơi cao' : r <= 1.3 ? 'Đắt' : 'Quá đắt');

/* ───────── Nhu cầu thuê ───────── */

export function demandNow(s: GameState, b: Building): number {
  const st = areaStats(b.areaId);
  const { month, weekOfYear } = dateOf(s.week);
  let d = st.demand + attraction(b) + b.boost;
  if (isEnrollment(s.week)) d *= st.area.type === 'uni' ? 1.45 : 1.18;
  if (month === 12) d *= 0.8;
  if (weekOfYear < 3) d *= 0.55;
  else if (month <= 2) d *= st.area.type === 'industrial' ? 1.3 : 1.12;
  return d;
}

/* ───────── Chi phí xây dựng ───────── */

const buildDiscount = (s: GameState) => 1 - skill(s, 'finance') * 0.04;
const handyDiscount = (s: GameState) => 1 - skill(s, 'handy') * 0.05;
export const roomBuildCost = (s: GameState, b: Building) => roundK(20e6 * areaStats(b.areaId).buildFactor * buildDiscount(s), 100_000);
export function floorCost(s: GameState, b: Building, layout: LayoutId): number {
  const n = b.floors.length;
  return roundK(115e6 * areaStats(b.areaId).buildFactor * LAYOUTS[layout].factor * Math.pow(1.31, n - 1) * buildDiscount(s), 100_000);
}
export function canAddFloor(b: Building): string | null {
  if (b.floors.length >= MAX_FLOORS) return `Đã đạt tối đa ${MAX_FLOORS} tầng.`;
  if (b.floors.some((f) => f.building > 0)) return 'Đang thi công một tầng khác.';
  if (b.floors.length + 1 >= ELEVATOR_REQUIRED_FROM && !b.elevator) return `Từ tầng ${ELEVATOR_REQUIRED_FROM} bắt buộc phải có thang máy.`;
  if (b.floors[0].rooms.some((r) => !r.built)) return 'Hãy xây kín các ô trống ở Tầng 1 trước.';
  return null;
}
export const upgradeCost = (s: GameState, room: Room) => roundK(3e6 * Math.pow(ROOM_KINDS[room.kind].unit, 0.9) * Math.pow(1.4, room.level - 1) * handyDiscount(s), 50_000);
export const laundryCost = (s: GameState, f: Floor) => roundK(2.6e6 * Math.pow(1.36, f.laundryLevel - 1) * handyDiscount(s), 50_000);
export const facilityCost = (s: GameState, b: Building, id: FacilityId) => roundK(FACILITIES[id].base * Math.pow(1.4, b[id] - 1) * handyDiscount(s), 50_000);
export const elevatorCost = (s: GameState, b: Building) => roundK((90e6 + b.floors.length * 18e6) * buildDiscount(s), 100_000);
export const elevatorFloorCost = 18e6;

/* ───────── Sức chứa hạ tầng ───────── */

export function parkingStat(s: GameState, b: Building) {
  const lot = b.amenities.find((a) => a?.id === 'parkinglot');
  const cap = PARKING_CAPACITY[b.parking - 1] + (lot ? 14 * lot.level : 0);
  const used = residents(s, b).filter((p) => p.vehicle !== 'none').length;
  return { cap, used, fill: used / cap };
}
export const trashStat = (b: Building) => {
  const cap = TRASH_CAPACITY[b.trash - 1];
  return { cap, used: b.trashFill, fill: b.trashFill / cap };
};
export function laundryStat(s: GameState, b: Building, f: Floor) {
  if (!LAYOUTS[f.layout].sharedLaundry) return { cap: 0, used: 0, fill: 0 };
  const shop = b.amenities.find((a) => a?.id === 'laundromat');
  const cap = LAUNDRY_LEVELS[f.laundryLevel - 1].capacity + (shop ? 2 * shop.level : 0);
  const used = f.rooms.filter((r) => !ROOM_KINDS[r.kind].hasPrivateLaundry).reduce((n, r) => n + people(s, r.tenants).reduce((a, p) => a + personLoad(p), 0), 0);
  return { cap, used, fill: used / cap };
}
export function groundWarnings(s: GameState, b: Building): string[] {
  const w: string[] = [];
  const p = parkingStat(s, b);
  const t = trashStat(b);
  if (p.fill > 1) w.push(`Nhà để xe quá tải: ${p.used}/${p.cap} xe`);
  if (t.fill > 0.8) w.push(`Khu rác đầy ${Math.round(t.fill * 100)}%`);
  if (b.alert) w.push(b.alert);
  return w;
}

/* ───────── Hài lòng: danh sách yếu tố dùng cho cả engine lẫn bảng giải thích ───────── */

export const COMFORT_IDS = ROOM_KIND_IDS;
export function moodFactors(s: GameState, b: Building, fi: number, room: Room, p: Person): { label: string; value: number }[] {
  const f = b.floors[fi];
  const out: { label: string; value: number }[] = [];
  const add = (label: string, value: number) => Math.abs(value) >= 0.5 && out.push({ label, value: Math.round(value) });
  const k = ROOM_KINDS[room.kind];
  const { season } = dateOf(s.week);
  const mates = people(s, room.tenants);
  add('Tiện nghi phòng', room.level * 2.6 + (k.unit - 1) * 2);
  const { ratio } = priceCheck(s, b, fi, room, mates);
  add(ratio > 1.03 ? 'Giá cao so với giá trị' : 'Giá dễ chịu', clamp((1.03 - ratio) * (p.traits.includes('frugal') ? 130 : 90), -45, 10));
  const adults = mates.filter((m) => m.age >= 18).length;
  const cap = room.level >= k.adults[2] ? k.adults[1] : k.adults[0];
  if (adults > cap) add('Phòng chật', -9 * (adults - cap));
  if (season === 1) add('Nóng bức', has(room.kind, room.level, 'ac') ? 0 : room.level >= FEATURE_LEVEL.standFan[ROOM_KIND_IDS.indexOf(room.kind)] ? -5 : -8);
  if (season === 3 && areaStats(b.areaId).area.province.region !== 'S') add('Lạnh, thiếu nước nóng', has(room.kind, room.level, 'heater') ? 0 : -6);
  if (k.hasPrivateLaundry) add('Có khu giặt phơi riêng', 4);
  else {
    const l = laundryStat(s, b, f);
    if (l.fill > 1) add('Xếp hàng giặt đồ', -clamp((l.fill - 1) * 14, 2, 12));
    const def = LAUNDRY_LEVELS[f.laundryLevel - 1];
    if (['rain', 'storm', 'drizzle'].includes(s.weather) && !def.dryer) add('Quần áo ẩm mùa mưa', def.roof ? -2 : -6);
    if (f.laundryLevel >= 7) add('Khu giặt chung tiện lợi', 2);
  }
  if (!b.elevator && fi >= 1) add('Leo thang bộ', -Math.min(12, fi * 2.2 + (p.age >= 60 ? fi * 2 : 0)));
  if (b.elevator) add('Có thang máy', 3 + Math.min(3, fi));
  const pk = parkingStat(s, b);
  if (pk.fill > 1) add('Nhà xe chật kín', -clamp((pk.fill - 1) * 22, 2, 12));
  else if (b.parking >= 7) add('Nhà xe sạch đẹp', 2);
  const t = trashStat(b);
  if (b.trash < 10 && t.fill > 0.8) add('Mùi khu rác', -(fi === 0 ? 8 : 4) * (b.trash >= 6 ? 0.4 : 1));
  if (b.trash >= 10) add('Khu trọ xanh sạch', 2);
  const night = p.job === 'worker-n' || p.traits.includes('nightowl') || p.job === 'shipper' || p.job === 'barista';
  if (night && b.gate < 6) add('Khóa cổng sau 23h', -7);
  if (night && b.gate >= 6) add('Giờ giấc tự do', 3);
  if (b.gate >= 5) add('An ninh tốt', 1 + b.gate * 0.2);
  let am = 0;
  for (const a of b.amenities) if (a) am += AMENITIES[a.id].mood * (0.7 + a.level * 0.3) * (a.id === 'playground' && mates.some((m) => m.age < 13) ? 1.8 : a.id === 'playground' ? 0.4 : 1);
  add('Tiện ích quanh khu trọ', Math.min(14, am));
  const near = [...f.rooms].filter((r) => Math.abs(r.slot - room.slot) === 1).flatMap((r) => people(s, r.tenants));
  if (near.some((n) => n.traits.includes('noisy'))) add('Hàng xóm ồn ào', has(room.kind, room.level, 'soundproof') ? 0 : p.traits.includes('quiet') ? -9 : -3);
  if (f.rooms.some((r) => people(s, r.tenants).some((n) => n.id !== p.id && n.traits.includes('friendly')))) add('Hàng xóm hòa đồng', 3);
  if (!LAYOUTS[f.layout].sharedLaundry) add('Sảnh ban công thư giãn', 3);
  if (room.issue) add(room.issue.label, -room.issue.penalty);
  if (mates.some((m) => m.id === p.partnerId)) add('Sống cùng bạn đời', 4);
  add('Chủ trọ tận tâm', skill(s, 'social') * 1.6);
  return out;
}
export const MOOD_BASE = 50;
export const moodTarget = (s: GameState, b: Building, fi: number, room: Room, p: Person) =>
  clamp(moodFactors(s, b, fi, room, p).reduce((a, f) => a + f.value, MOOD_BASE), 2, 100);

/* ───────── Chốt sổ cuối tháng ───────── */

export function fixedCosts(s: GameState, b: Building): { label: string; value: number }[] {
  const rs = usableRooms(b).length;
  const out = [{ label: 'Bảo trì tòa nhà', value: 220_000 * b.floors.length + 45_000 * rs + 40_000 * (b.gate + b.parking + b.trash) }];
  if (b.elevator) out.push({ label: 'Bảo trì thang máy', value: 900_000 + 180_000 * b.floors.length });
  if (b.manager) out.push({ label: 'Lương quản gia', value: managerWage(b) });
  return out;
}
export const managerWage = (b: Building) => 1_200_000 + 110_000 * usableRooms(b).length;
export const amenityIncome = (s: GameState, b: Building) =>
  b.amenities.reduce((sum, a) => sum + (a ? (AMENITIES[a.id].income + AMENITIES[a.id].perHead * residents(s, b).length * 0.5) * (0.55 + a.level * 0.45) : 0), 0);

export function closeMonth(s: GameState, b: Building, week: number): MonthReport {
  const d = dateOf(week);
  const r: MonthReport = { month: d.month, year: d.year, rent: 0, utilities: 0, service: 0, extra: 0, expense: 0, net: 0, lines: [] };
  let costE = 0;
  let costW = 0;
  let costS = 0;
  for (const { room } of usableRooms(b)) {
    const ps = people(s, room.tenants);
    if (!ps.length || !room.contract) {
      room.kwh = room.m3 = 0;
      continue;
    }
    const bill = { week, ...monthlyBill(b.prices, room.rent, room.kwh, room.m3, ps.length) };
    room.lastBill = bill;
    costE += bill.kwh * COST.electric;
    costW += bill.m3 * COST.water;
    costS += bill.heads * COST.service;
    room.kwh = room.m3 = 0;
    if (room.contract.owedMonths > 0) {
      room.contract.owedMonths--;
      room.contract.owed += bill.total;
      continue;
    }
    if (room.contract.owed > 0) {
      r.extra += room.contract.owed;
      r.lines.push({ label: `${room.code} trả tiền nợ`, value: room.contract.owed });
      room.contract.owed = 0;
    }
    r.rent += bill.rent;
    r.utilities += bill.electric + bill.water;
    r.service += bill.service;
  }
  const am = Math.round(amenityIncome(s, b));
  if (am) r.lines.push({ label: 'Tiện ích quanh khu trọ', value: am });
  let laundry = 0;
  for (const f of b.floors) {
    if (f.building || !LAYOUTS[f.layout].sharedLaundry || f.laundryLevel < 3) continue;
    laundry += laundryStat(s, b, f).used * (f.laundryLevel >= 9 ? 70_000 : 32_000);
  }
  if (laundry) r.lines.push({ label: 'Máy giặt chung thu phí', value: Math.round(laundry) });
  const recycle = b.trash >= 6 ? residents(s, b).length * (b.trash >= 9 ? 26_000 : 15_000) : 0;
  if (recycle) r.lines.push({ label: 'Bán đồ tái chế', value: recycle });
  r.extra += am + Math.round(laundry) + recycle;
  if (b.extraMonth) {
    r.lines.push({ label: 'Khoản phát sinh', value: b.extraMonth });
    b.extraMonth = 0;
  }
  const costs = [
    { label: 'Tiền điện trả EVN', value: Math.round(costE + 60_000 * b.floors.length) },
    { label: 'Tiền nước', value: Math.round(costW) },
    { label: 'Rác, wifi, vệ sinh', value: Math.round(costS + 150_000) },
    ...fixedCosts(s, b),
  ];
  // Thuế khoán cho thuê nhà: chỉ phần doanh thu tiền phòng vượt 20 triệu/tháng.
  const tax = Math.round(Math.max(0, r.rent - 20e6) * 0.12);
  if (tax) costs.push({ label: 'Thuế cho thuê nhà', value: tax });
  for (const c of costs) if (c.value) r.lines.push({ label: c.label, value: -c.value });
  r.expense = costs.reduce((a, c) => a + c.value, 0);
  r.net = r.rent + r.utilities + r.service + r.extra - r.expense;
  s.cash += r.net;
  s.stats.earned += Math.max(0, r.net);
  b.reports.push(r);
  if (b.reports.length > 24) b.reports.shift();
  return r;
}

export const loanRate = (s: GameState) => 0.012 - skill(s, 'finance') * 0.0012;
export function assetValue(s: GameState): number {
  let v = 0;
  for (const b of s.buildings) {
    v += b.landCost;
    b.floors.forEach((f, i) => (v += 105e6 * LAYOUTS[f.layout].factor * Math.pow(1.2, i) * 0.8));
    for (const { room } of usableRooms(b)) v += 3e6 * ROOM_KINDS[room.kind].unit * ((Math.pow(1.4, room.level - 1) - 1) / 0.4);
    if (b.elevator) v += 90e6;
    for (const a of b.amenities) if (a) v += AMENITIES[a.id].cost * a.level;
  }
  return v;
}
export const loanLimit = (s: GameState) => roundK(60e6 + assetValue(s) * 0.35, 1e6);
