import { areaStats } from '../data/locations';
import { ADS, AMENITIES, AMENITY_MAX_LEVEL, AMENITY_SLOTS, FACILITIES } from '../data/ground';
import { LAYOUTS, ROOM_KINDS } from '../data/floors';
import { MISSIONS, SKILL_MAX } from '../data/missions';
import type { AmenityId, Applicant, Building, FacilityId, Floor, GameState, Gender, LayoutId, Look, Person, Room, SkillId, Weather } from './types';
import {
  assetValue, canAddFloor, closeMonth, defaultPrices, elevatorCost, elevatorFloorCost, facilityCost, fairRent, floorCost, fmtShort, laundryCost, laundryStat, loanLimit, loanRate, managerWage, people, personLoad,
  priceCheck, residents, roomBuildCost, roundK, trashStat, upgradeCost, usableRooms,
} from './economy';
import { clamp, uid, weighted, between } from './rng';
import { applicantFit, leaveRoom, signContract, tickAds } from './tenants';
import { prunePeople, tickLife } from './life';
import { EVENT, eventValid, resolveEvent, tickEvents } from './events';
import { dateOf } from './time';
import { log } from './log';

export const SAVE_VERSION = 1;
export const START_CASH = 130_000_000;
export type Result = { ok: true; msg?: string } | { ok: false; msg: string };
const ok = (msg?: string): Result => ({ ok: true, msg });
const no = (msg: string): Result => ({ ok: false, msg });

export function makeFloor(bid: string, index: number, layout: LayoutId, builtCount = 99, building = 0): Floor {
  return {
    layout, laundryLevel: 1, building,
    rooms: LAYOUTS[layout].rooms.map((kind, slot) => ({ id: `${bid}-${index}-${slot}`, code: `P${index + 1}0${slot + 1}`, slot, kind, built: slot < builtCount, level: 1, rent: 0, tenants: [], kwh: 0, m3: 0, vacant: 0 })),
  };
}
export function makeBuilding(s: GameState, areaId: string, name: string): Building {
  const id = uid(s, 'b');
  const b: Building = {
    id, name, areaId, founded: s.week, landCost: areaStats(areaId).landCost, floors: [makeFloor(id, 0, 'F6', 2)], gate: 1, parking: 1, trash: 1, trashFill: 0, elevator: false,
    amenities: Array(AMENITY_SLOTS).fill(null), prices: defaultPrices(), reputation: 50, applicants: [], manager: false, reports: [], boost: 0, boostWeeks: 0, extraAmenities: [], extraMonth: 0,
  };
  resetRents(s, b);
  return b;
}
export function resetRents(s: GameState, b: Building) {
  b.floors.forEach((f, fi) => f.rooms.forEach((r) => (r.rent = r.rent || fairRent(s, b, fi, r))));
}
export function newGame(o: { areaId: string; name: string; landlord: string; gender: Gender; look: Look; seed: number }): GameState {
  const s: GameState = {
    version: SAVE_VERSION, rng: o.seed | 0, uid: 0, cash: START_CASH, loan: 0, week: 12, weather: 'sunny',
    landlord: { name: o.landlord, gender: o.gender, look: o.look, exp: 0, level: 1, points: 1, skills: { negotiate: 0, handy: 0, social: 0, marketing: 0, finance: 0 } },
    buildings: [], activeBuilding: '', people: {}, events: [], cooldown: {}, log: [], mission: 0, missionReady: false,
    stats: { signed: 0, births: 0, deaths: 0, weddings: 0, generations: 0, events: 0, earned: 0 }, netWorth: [], debtMonths: 0,
  };
  const b = makeBuilding(s, o.areaId, o.name);
  s.buildings.push(b);
  s.activeBuilding = b.id;
  log(s, 'info', `${o.name} khai trương tại ${areaStats(o.areaId).area.name}, ${areaStats(o.areaId).area.province.name}.`, b.id);
  // Vài khách đi ngang thấy biển "Cho thuê phòng trọ" để người chơi có việc làm ngay.
  b.ad = { id: 'group', weeks: 2 };
  while (b.applicants.length < 3) tickAds(s, b);
  b.ad = undefined;
  return s;
}
export const active = (s: GameState) => s.buildings.find((b) => b.id === s.activeBuilding)!;

/* ───────── Hành động của người chơi ───────── */

const spend = (s: GameState, cost: number, run: () => void, msg: string): Result => {
  if (s.cash < cost) return no(`Còn thiếu ${fmtShort(cost - s.cash)}.`);
  s.cash -= cost;
  run();
  return ok(msg);
};
export const buildRoom = (s: GameState, b: Building, room: Room) =>
  spend(s, roomBuildCost(s, b), () => {
    room.built = true;
    room.rent = fairRent(s, b, 0, room);
    s.landlord.exp += 15;
    log(s, 'build', `Xây xong phòng ${room.code}.`, b.id);
  }, `Đã xây phòng ${room.code}`);
export function buildFloor(s: GameState, b: Building, layout: LayoutId): Result {
  const why = canAddFloor(b);
  if (why) return no(why);
  const cost = floorCost(s, b, layout) + (b.elevator ? elevatorFloorCost : 0);
  return spend(s, cost, () => {
    b.floors.push(makeFloor(b.id, b.floors.length, layout, 99, 3));
    resetRents(s, b);
    s.landlord.exp += 40;
    log(s, 'build', `Khởi công Tầng ${b.floors.length} (${LAYOUTS[layout].name}), dự kiến 3 tuần.`, b.id);
  }, `Khởi công Tầng ${b.floors.length + 1}, xong sau 3 tuần`);
}
/** Giá thuê đi theo giá hợp lý mới nếu trước đó người chơi đang để quanh mức hợp lý. */
export function upgradeRoom(s: GameState, b: Building, fi: number, room: Room): Result {
  if (room.level >= 10) return no('Phòng đã đạt cấp tối đa.');
  const before = fairRent(s, b, fi, room);
  return spend(s, upgradeCost(s, room), () => {
    const gap = room.rent / before;
    room.level++;
    if (!room.tenants.length) room.rent = roundK(fairRent(s, b, fi, room) * gap);
    for (const p of people(s, room.tenants)) p.mood = clamp(p.mood + 5, 0, 100);
    s.landlord.exp += 6 + room.level;
  }, `${room.code} lên cấp ${room.level + 1}`);
}
export const upgradeLaundry = (s: GameState, b: Building, fi: number): Result =>
  b.floors[fi].laundryLevel >= 10 ? no('Khu giặt đã đạt cấp tối đa.') : spend(s, laundryCost(s, b.floors[fi]), () => { b.floors[fi].laundryLevel++; s.landlord.exp += 8; }, `Khu Giặt Phơi Tầng ${fi + 1} lên cấp ${b.floors[fi].laundryLevel + 1}`);
export const upgradeFacility = (s: GameState, b: Building, id: FacilityId): Result =>
  b[id] >= 10 ? no('Đã đạt cấp tối đa.') : spend(s, facilityCost(s, b, id), () => { b[id]++; s.landlord.exp += 8; }, `${FACILITIES[id].name} lên cấp ${b[id] + 1}`);
export const buildElevator = (s: GameState, b: Building): Result =>
  b.elevator ? no('Tòa nhà đã có thang máy.') : spend(s, elevatorCost(s, b), () => { b.elevator = true; s.landlord.exp += 60; log(s, 'build', 'Thang máy chính thức hoạt động.', b.id); }, 'Đã lắp thang máy');
export const amenityCost = (id: AmenityId, level: number) => roundK(AMENITIES[id].cost * Math.pow(1.5, level), 100_000);
export function buildAmenity(s: GameState, b: Building, slot: number, id: AmenityId): Result {
  const cur = b.amenities[slot];
  if (cur && cur.id !== id) return no('Ô đất này đã có công trình.');
  if (cur && cur.level >= AMENITY_MAX_LEVEL) return no('Tiện ích đã đạt cấp tối đa.');
  if (!cur && b.amenities.some((a) => a?.id === id)) return no('Khu trọ đã có tiện ích này.');
  return spend(s, amenityCost(id, cur?.level ?? 0), () => {
    if (cur) cur.level++;
    else b.amenities[slot] = { id, level: 1 };
    s.landlord.exp += 35;
    log(s, 'build', `${AMENITIES[id].name} ${cur ? `lên cấp ${cur.level}` : 'khai trương'}.`, b.id);
  }, `${AMENITIES[id].name} ${cur ? 'đã nâng cấp' : 'đã khai trương'}`);
}
export function setRent(s: GameState, b: Building, fi: number, room: Room, rent: number) {
  const old = room.rent;
  room.rent = clamp(roundK(rent), 200_000, 200_000_000);
  if (room.tenants.length && room.rent > old) for (const p of people(s, room.tenants)) p.mood = clamp(p.mood - (room.rent / old - 1) * 60, 1, 100);
  void b; void fi;
}
export function startAd(s: GameState, b: Building, id: string): Result {
  const ad = ADS.find((a) => a.id === id)!;
  if (b.ad) return no('Đang có một chiến dịch chạy rồi.');
  return spend(s, ad.cost, () => { b.ad = { id, weeks: ad.weeks }; tickAds(s, b); }, `Đã chạy quảng cáo: ${ad.name}`);
}
export function acceptApplicant(s: GameState, b: Building, fi: number, room: Room, a: Applicant, months: number): Result {
  const fit = applicantFit(s, b, fi, room, a);
  if (!fit.ok) return no(fit.reasons.join('. ') + '.');
  b.applicants = b.applicants.filter((x) => x.id !== a.id);
  signContract(s, b, fi, room, a.people, months);
  log(s, 'people', `${a.people[0].name} ký hợp đồng ${months} tháng, dọn vào phòng ${room.code}.`, b.id);
  return ok(`${a.people[0].name} dọn vào ${room.code}`);
}
/** Chủ trọ chấm dứt hợp đồng trước hạn: hoàn cọc, đền thêm nửa tháng và mất uy tín. */
export function evict(s: GameState, b: Building, room: Room): Result {
  const c = room.contract;
  if (!c) return no('Phòng này chưa có hợp đồng.');
  const early = s.week < c.end && !c.owedMonths && !c.owed;
  if (early) {
    s.cash -= Math.round(room.rent / 2);
    b.reputation = clamp(b.reputation - 4, 0, 100);
  }
  leaveRoom(s, b, room, [...room.tenants]);
  log(s, 'people', `Chấm dứt hợp đồng phòng ${room.code}.`, b.id);
  return ok(`Đã chấm dứt hợp đồng ${room.code}`);
}
export function repair(s: GameState, room: Room): Result {
  if (!room.issue) return no('Phòng không có sự cố.');
  return spend(s, room.issue.cost, () => { room.issue = undefined; for (const p of people(s, room.tenants)) p.mood = clamp(p.mood + 4, 0, 100); }, `Đã sửa xong phòng ${room.code}`);
}
export function buyLand(s: GameState, areaId: string, name: string): Result {
  if (s.buildings.some((b) => b.areaId === areaId)) return no('Bạn đã có khu trọ ở khu vực này.');
  const cost = branchCost(s, areaId);
  return spend(s, cost, () => {
    const b = makeBuilding(s, areaId, name);
    s.buildings.push(b);
    s.activeBuilding = b.id;
    s.landlord.exp += 120;
    log(s, 'build', `Mở chi nhánh mới: ${name}.`, b.id);
  }, `Đã mở ${name}`);
}
/** Đất + tòa nhà khởi đầu (Tầng Trệt và Tầng 1 với 2 phòng). */
export const branchCost = (s: GameState, areaId: string) => areaStats(areaId).landCost + roundK(85e6 * areaStats(areaId).buildFactor * (1 - s.landlord.skills.finance * 0.04), 100_000);
export function borrow(s: GameState, amount: number): Result {
  if (s.loan + amount > loanLimit(s)) return no('Vượt hạn mức vay của ngân hàng.');
  s.loan += amount;
  s.cash += amount;
  return ok(`Đã vay ${fmtShort(amount)}`);
}
export function repay(s: GameState, amount: number): Result {
  const a = Math.min(amount, s.loan);
  return spend(s, a, () => (s.loan -= a), `Đã trả ${fmtShort(a)}`);
}
export function learn(s: GameState, k: SkillId): Result {
  if (s.landlord.points < 1) return no('Chưa có điểm kỹ năng.');
  if (s.landlord.skills[k] >= SKILL_MAX) return no('Kỹ năng đã tối đa.');
  s.landlord.points--;
  s.landlord.skills[k]++;
  return ok('Đã học kỹ năng');
}
export const expNeed = (level: number) => 60 + level * 55;
export function claimMission(s: GameState): Result {
  const m = MISSIONS[s.mission];
  if (!m || !s.missionReady) return no('Chưa hoàn thành mục tiêu.');
  s.cash += m.reward;
  s.landlord.exp += m.exp;
  s.mission++;
  s.missionReady = false;
  checkMission(s);
  levelUp(s);
  return ok(`Nhận thưởng ${fmtShort(m.reward)}`);
}
export function checkMission(s: GameState) {
  const m = MISSIONS[s.mission];
  if (m) {
    const [a, b] = m.progress(s);
    if (a >= b) s.missionReady = true;
  }
}
export function levelUp(s: GameState) {
  while (s.landlord.exp >= expNeed(s.landlord.level)) {
    s.landlord.exp -= expNeed(s.landlord.level);
    s.landlord.level++;
    s.landlord.points++;
    log(s, 'info', `${s.landlord.name} lên cấp chủ trọ ${s.landlord.level}, nhận 1 điểm kỹ năng.`);
  }
}

/* ───────── Quản gia ───────── */

export function bestApplicant(s: GameState, b: Building) {
  let best: { a: Applicant; fi: number; room: Room; score: number } | undefined;
  for (const { room, fi } of usableRooms(b)) {
    if (room.tenants.length) continue;
    for (const a of b.applicants) {
      const fit = applicantFit(s, b, fi, room, a);
      if (!fit.ok) continue;
      const t = a.people[0].traits;
      const score = a.budget / fit.total + ROOM_KINDS[room.kind].unit * 0.05 + a.months * 0.01 + (t.includes('tidy') ? 0.1 : 0) - (t.includes('noisy') ? 0.2 : 0) - (t.includes('messy') ? 0.1 : 0);
      if (!best || score > best.score) best = { a, fi, room, score };
    }
  }
  return best;
}
function tickManager(s: GameState, b: Building) {
  for (let i = 0; i < 6; i++) {
    const m = bestApplicant(s, b);
    if (!m) break;
    acceptApplicant(s, b, m.fi, m.room, m.a, m.a.months);
  }
  const empty = usableRooms(b).filter((r) => !r.room.tenants.length);
  if (empty.length && !b.ad) startAd(s, b, s.cash > 5e6 ? 'group' : 'poster');
  for (const r of empty) if (r.room.vacant > 5 && priceCheck(s, b, r.fi, r.room).ratio > 1) r.room.rent = roundK(r.room.rent * 0.97);
  for (const { room } of usableRooms(b)) if (room.issue && s.cash > room.issue.cost * 3) repair(s, room);
  for (const e of s.events.filter((x) => x.buildingId === b.id)) resolveEvent(s, e, eventValid(s, e) ? EVENT[e.defId].auto : 0);
}

/* ───────── Nhịp tuần ───────── */

function rollWeather(s: GameState): Weather {
  const region = areaStats(active(s).areaId).area.province.region;
  const { season } = dateOf(s.week);
  const t: Record<Weather, number>[] = [
    { sunny: 5, cloudy: 3, drizzle: region === 'N' ? 5 : 1, rain: 1, hot: region === 'S' ? 2 : 0, cold: 0, storm: 0 },
    { sunny: 4, cloudy: 1, drizzle: 0, rain: 4, hot: 5, cold: 0, storm: 1 },
    { sunny: 4, cloudy: 3, drizzle: 1, rain: region === 'N' ? 2 : 4, hot: 0, cold: 0, storm: region === 'C' ? 3 : 1 },
    { sunny: 3, cloudy: 4, drizzle: region === 'S' ? 0 : 2, rain: 1, hot: 0, cold: region === 'S' ? 0 : 6, storm: 0 },
  ];
  return weighted(s, Object.entries(t[season]) as [Weather, number][], (x) => x[1])[0];
}

function tickBuilding(s: GameState, b: Building) {
  for (const [i, f] of b.floors.entries()) {
    if (f.building > 0 && --f.building === 0) {
      f.rooms.forEach((r) => (r.rent = fairRent(s, b, i, r)));
      log(s, 'build', `Tầng ${i + 1} đã hoàn thiện, sẵn sàng cho thuê!`, b.id);
    }
  }
  if (b.boostWeeks > 0 && --b.boostWeeks === 0) b.boost = 0;
  const rs = residents(s, b);
  b.trashFill += rs.reduce((n, p) => n + personLoad(p) * (p.traits.includes('messy') ? 1.4 : p.traits.includes('tidy') ? 0.75 : 1) * (p.traits.includes('cook') ? 1.15 : 1), 0);
  // Phần rác vượt sức chứa vẫn tồn ở vỉa hè nhưng không cộng dồn vô hạn.
  b.trashFill = Math.min(b.trashFill, trashStat(b).cap * 1.4);
  tickAds(s, b);
  tickLife(s, b);
  tickEvents(s, b);
  if (b.manager) tickManager(s, b);
  if (s.week % 2 === 0) b.trashFill = 0;
  const now = residents(s, b);
  if (now.length) {
    const avg = now.reduce((n, p) => n + p.mood, 0) / now.length;
    b.reputation = clamp(b.reputation + (avg + 4 - b.reputation) * 0.018, 0, 100);
  } else b.reputation = clamp(b.reputation - 0.15, 20, 100);
  b.alert = b.floors.some((f, i) => !f.building && laundryStat(s, b, f).fill > 1.25) ? 'Khu giặt chung quá tải' : undefined;
}

export interface WeekResult {
  monthClosed: boolean;
}
export function advanceWeek(s: GameState): WeekResult {
  const closing = dateOf(s.week).week === 4;
  if (closing) {
    let net = 0;
    for (const b of s.buildings) net += closeMonth(s, b, s.week).net;
    if (s.loan > 0) {
      const interest = Math.round(s.loan * loanRate(s));
      s.cash -= interest;
      active(s).reports.at(-1)!.lines.push({ label: 'Lãi vay ngân hàng', value: -interest });
      net -= interest;
    }
    s.debtMonths = s.cash < 0 ? s.debtMonths + 1 : 0;
    log(s, 'money', `Chốt sổ tháng ${dateOf(s.week).month}: ${net >= 0 ? 'lãi' : 'lỗ'} ${fmtShort(Math.abs(net))}.`);
    s.netWorth.push(Math.round(s.cash - s.loan + assetValue(s)));
    if (s.netWorth.length > 120) s.netWorth.shift();
  }
  s.week++;
  s.weather = rollWeather(s);
  for (const b of s.buildings) tickBuilding(s, b);
  if (dateOf(s.week).weekOfYear === 0) prunePeople(s);
  s.events = s.events.filter((e) => eventValid(s, e) || e.defId === 'newlywed');
  checkMission(s);
  levelUp(s);
  return { monthClosed: closing };
}

/** Điều kiện vay cứu trợ: âm tiền 3 tháng liên tiếp thì ngân hàng tự cho vay để người chơi không bị kẹt. */
export function bailout(s: GameState): number {
  if (s.cash >= 0 || s.debtMonths < 3) return 0;
  const amount = roundK(-s.cash + 20e6, 1e6);
  s.loan += amount;
  s.cash += amount;
  s.debtMonths = 0;
  log(s, 'money', `Ngân hàng cho vay cứu trợ ${fmtShort(amount)} để khu trọ tiếp tục hoạt động.`);
  return amount;
}
export type { Person };
export { managerWage, between };
