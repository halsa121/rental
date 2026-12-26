/** Nhịp mô phỏng theo tuần: chạy cho mọi chi nhánh, kể cả chi nhánh không mở màn hình. */
import { FLOOR_TYPES } from '../data/config';
import { AMENITIES } from '../data/config';
import { allRooms, fairRent } from './building';
import { closeMonth, happinessFactors, happinessTarget } from './economy';
import { rollEvent } from './events';
import { monthlyLife, yearlyLife } from './lifecycle';
import { log } from './log';
import { chance } from './rng';
import { generateApplicants, moveOut, residents } from './tenants';
import { WEEKS_PER_MONTH, WEEKS_PER_YEAR, dateOf } from './time';
import type { Branch, GameState, MonthReport } from './types';

function branchWeek(s: GameState, b: Branch) {
  // tin đăng tuần trước có phản hồi
  for (const ad of [...b.ads]) {
    if (ad.week >= s.week) continue;
    const n = generateApplicants(s, b, ad.roomId, ad.kind);
    const room = allRooms(b).find((x) => x.room.id === ad.roomId)?.room;
    if (room) log(s, n ? `Phòng ${room.code} có ${n} người hỏi thuê.` : `Phòng ${room.code} chưa ai hỏi. Thử giảm giá hoặc đăng gói mạnh hơn.`, n ? 'good' : 'bad');
    b.ads = b.ads.filter((a) => a !== ad);
  }
  b.applicants = b.applicants.filter((a) => a.expiresWeek > s.week);

  // rác
  const people = allRooms(b).flatMap((x) => residents(s, x.room));
  if (s.week % (b.ground.trash >= 4 ? 1 : 2) === 0) b.ground.trashFill = 0;
  b.ground.trashFill += people.reduce((a, p) => a + (p.traits.includes('Mê nấu ăn') ? 4.5 : 3), 0);

  // độ hài lòng
  let total = 0;
  let n = 0;
  for (const { room, floorNo } of allRooms(b)) {
    if (!room.tenantIds.length) continue;
    const target = happinessTarget(happinessFactors(s, b, room, floorNo));
    for (const p of residents(s, room)) {
      p.happiness = Math.round(p.happiness + (target - p.happiness) * 0.25);
      total += p.happiness;
      n++;
    }
  }
  const prestige =
    b.floors.filter((f) => FLOOR_TYPES[f.type].column === 'lounge').length * 4 +
    (b.ground.gate >= 10 ? 4 : 0) +
    (b.ground.trash >= 10 ? 3 : 0) +
    b.floors.filter((f) => f.laundryLevel >= 10).length * 2 +
    AMENITIES.filter((a) => b.amenities.includes(a.id)).length;
  const target = Math.min(100, (n ? total / n : 55) + prestige);
  b.reputation = Math.round((b.reputation + (target - b.reputation) * 0.08) * 10) / 10;

  rollEvent(s, b);
}

function branchMonth(s: GameState, b: Branch): MonthReport {
  const report = closeMonth(s, b);
  // hết hạn hợp đồng và trả phòng sớm
  for (const { room, floorNo } of allRooms(b)) {
    if (!room.tenantIds.length) continue;
    const ppl = residents(s, room);
    const mood = ppl.reduce((a, p) => a + p.happiness, 0) / ppl.length;
    const c = room.contract;
    const expired = c && s.week - c.startWeek >= c.months * WEEKS_PER_MONTH;
    const early = mood < 35 && chance(s, 0.25);
    const atEnd = expired && (mood < 50 || room.rent > fairRent(b, room, floorNo) * 1.2 || chance(s, 0.05));
    if (early || atEnd) {
      log(s, early ? `Phòng ${room.code} chấm dứt hợp đồng sớm vì không hài lòng.` : `Phòng ${room.code} hết hợp đồng và không gia hạn.`, 'bad');
      moveOut(s, room);
    } else if (expired && c) {
      c.startWeek = s.week;
      log(s, `Phòng ${room.code} gia hạn thêm ${c.months} tháng.`, 'good');
    }
  }
  monthlyLife(s, b);
  return report;
}

export function advanceWeek(s: GameState) {
  s.week++;
  const monthStart = s.week % WEEKS_PER_MONTH === 0;
  const total: MonthReport = { week: s.week, rent: 0, utilities: 0, extra: 0, costs: 0, net: 0 };
  for (const b of s.branches) {
    if (monthStart) {
      const r = branchMonth(s, b);
      total.rent += r.rent;
      total.utilities += r.utilities;
      total.extra += r.extra;
      total.costs += r.costs;
      total.net += r.net;
    }
    branchWeek(s, b);
  }
  if (monthStart) {
    s.reports.unshift(total);
    if (s.reports.length > 24) s.reports.length = 24;
    const d = dateOf(s.week - 1);
    log(s, `Chốt sổ tháng ${d.month}: lãi ròng ${(total.net / 1e6).toFixed(1)} triệu.`, total.net >= 0 ? 'good' : 'bad');
  }
  if (s.week % WEEKS_PER_YEAR === 0) yearlyLife(s);
}
