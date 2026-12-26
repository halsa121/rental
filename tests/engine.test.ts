import { describe, expect, it } from 'vitest';
import { FEATURE_LEVEL, LAYOUTS, LAYOUT_IDS, ROOM_KINDS, ROOM_KIND_IDS, ROOM_LEVELS, LAUNDRY_LEVELS, adultCap } from '../src/data/floors';
import { AREAS } from '../src/data/locations';
import { FACILITIES } from '../src/data/ground';
import { acceptApplicant, active, advanceWeek, bailout, bestApplicant, borrow, buildFloor, buildRoom, checkMission, claimMission, makeFloor, newGame, startAd, upgradeFacility, upgradeLaundry, upgradeRoom } from '../src/engine/game';
import { canAddFloor, fairRent, floorCost, moodTarget, people, priceCheck, residents, roomBuildCost, trashStat, parkingStat, upgradeCost, usableRooms, monthlyBill } from '../src/engine/economy';
import { canHaveChild, giveBirth, kill, marry } from '../src/engine/life';
import { makePerson, signContract, tickAds } from '../src/engine/tenants';
import { EVENTS, eventCtx, eventValid, resolveEvent } from '../src/engine/events';
import { dateOf, formatDate } from '../src/engine/time';
import type { GameState } from '../src/engine/types';

const look = { skin: 0, hair: 0, hairColor: 0, top: 0, topColor: 0, bottom: 0, bottomColor: 0, acc: 0 };
const fresh = (seed = 7, areaId = 'hn-caugiay') => newGame({ areaId, name: 'Trọ Test', landlord: 'Chủ', gender: 'F', look, seed });
const adult = (s: GameState, gender: 'M' | 'F', age = 26) => makePerson(s, { age, gender, job: 'office' });

describe('thời gian', () => {
  it('48 tuần/năm, 4 tuần/tháng, 3 tháng/mùa', () => {
    expect(dateOf(47)).toMatchObject({ week: 4, month: 12, season: 3, year: 1 });
    expect(dateOf(48)).toMatchObject({ week: 1, month: 1, season: 0, year: 2 });
    expect(formatDate(12)).toBe('Tuần 1 – Tháng 4 – Mùa Hạ – Năm 1');
  });
});

describe('cấu hình sàn & phòng', () => {
  it('mọi kiểu sàn đều rộng đúng 36 ô và càng ít phòng càng đắt', () => {
    for (const id of LAYOUT_IDS) expect(LAYOUTS[id].rooms.reduce((n, k) => n + ROOM_KINDS[k].cells, 0)).toBe(36);
    const f = LAYOUT_IDS.map((id) => LAYOUTS[id].factor);
    expect([...f].sort((a, b) => a - b)).toEqual(f);
  });
  it('WC riêng cho mọi phòng, giặt phơi riêng chỉ cho 12/15/18 ô', () => {
    for (const k of ROOM_KIND_IDS) {
      expect(ROOM_KINDS[k].hasPrivateBathroom).toBe(true);
      expect(ROOM_KINDS[k].hasPrivateLaundry).toBe(ROOM_KINDS[k].cells >= 12);
      expect(ROOM_LEVELS[k]).toHaveLength(10);
      if (!ROOM_KINDS[k].hasPrivateLaundry) for (const w of ['washerTop', 'washerFront', 'dryer', 'smartRack'] as const) expect(FEATURE_LEVEL[w][ROOM_KIND_IDS.indexOf(k)]).toBeGreaterThan(10);
    }
    expect(LAUNDRY_LEVELS).toHaveLength(10);
    for (const f of Object.values(FACILITIES)) expect(f.levels).toHaveLength(10);
  });
  it('bản đồ có đủ tỉnh/khu vực', () => expect(AREAS.size).toBeGreaterThanOrEqual(20));
});

describe('kinh tế', () => {
  it('khởi đầu có Tầng 1 với 2 phòng xây sẵn trên 6 ô và có ứng viên', () => {
    const s = fresh();
    const b = active(s);
    expect(b.floors).toHaveLength(1);
    expect(b.floors[0].rooms.filter((r) => r.built)).toHaveLength(2);
    expect(b.applicants.length).toBeGreaterThanOrEqual(3);
  });
  it('ký hợp đồng, chốt hóa đơn cuối tuần 4', () => {
    const s = fresh();
    const b = active(s);
    const m = bestApplicant(s, b)!;
    const cash = s.cash;
    expect(acceptApplicant(s, b, m.fi, m.room, m.a, 12).ok).toBe(true);
    expect(s.cash).toBe(cash + m.room.rent);
    for (let i = 0; i < 4; i++) advanceWeek(s);
    const bill = m.room.lastBill!;
    expect(bill.total).toBe(bill.rent + bill.electric + bill.water + bill.service);
    expect(bill.service).toBe(bill.heads * b.prices.service);
    expect(b.reports.at(-1)!.rent).toBeGreaterThan(0);
  });
  it('tính tiền nước theo m³ hoặc theo đầu người', () => {
    const p = { ...active(fresh()).prices };
    expect(monthlyBill(p, 0, 0, 5, 2).water).toBe(5 * p.water);
    expect(monthlyBill({ ...p, waterMode: 'person' }, 0, 0, 5, 2).water).toBe(2 * p.waterPerson);
  });
  it('giá quá đắt làm hẻo khách và giảm hài lòng', () => {
    const count = (mul: number) => {
      let n = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const s = fresh(seed);
        const b = active(s);
        b.applicants = [];
        usableRooms(b).forEach((r) => (r.room.rent = fairRent(s, b, r.fi, r.room) * mul));
        b.ad = { id: 'group', weeks: 3 };
        tickAds(s, b);
        n += b.applicants.length;
      }
      return n;
    };
    expect(count(1.6)).toBeLessThan(count(1) * 0.45);
    const s = fresh();
    const b = active(s);
    const { room } = usableRooms(b)[0];
    const p = adult(s, 'F');
    signContract(s, b, 0, room, [p], 12);
    const happy = moodTarget(s, b, 0, room, p);
    room.rent *= 1.5;
    expect(moodTarget(s, b, 0, room, p)).toBeLessThan(happy - 15);
    expect(priceCheck(s, b, 0, room, [p]).ratio).toBeGreaterThan(1.2);
  });
  it('mùa hạ tốn điện hơn khi có điều hòa', async () => {
    const { usage } = await import('../src/engine/economy');
    const r = { kind: 'small' as const, level: 6 };
    expect(usage(r, 1, 13).kwh).toBeGreaterThan(usage(r, 1, 1).kwh * 1.4);
  });
});

describe('xây dựng', () => {
  it('phải lấp kín Tầng 1 rồi mới xây tầng mới, từ tầng 7 cần thang máy', () => {
    const s = fresh();
    const b = active(s);
    s.cash = 1e11;
    expect(buildFloor(s, b, 'F4').ok).toBe(false);
    b.floors[0].rooms.filter((r) => !r.built).forEach((r) => expect(buildRoom(s, b, r).ok).toBe(true));
    expect(floorCost(s, b, 'F2')).toBeGreaterThan(floorCost(s, b, 'F6') * 2.4);
    expect(buildFloor(s, b, 'F2').ok).toBe(true);
    expect(canAddFloor(b)).toContain('thi công');
    for (let i = 0; i < 3; i++) advanceWeek(s);
    expect(b.floors[1].building).toBe(0);
    for (let i = 2; i < 6; i++) b.floors.push(makeFloor(b.id, i, 'F6'));
    expect(canAddFloor(b)).toContain('thang máy');
  });
  it('không đủ tiền thì không xây được', () => {
    const s = fresh();
    s.cash = 1000;
    expect(upgradeRoom(s, active(s), 0, active(s).floors[0].rooms[0]).ok).toBe(false);
  });
});

describe('vòng đời', () => {
  const setup = (kind: 'small' | 'large') => {
    const s = fresh(3);
    const b = active(s);
    b.floors[0] = makeFloor(b.id, 0, kind === 'small' ? 'F6' : 'F2');
    b.floors[0].rooms.forEach((r) => ((r.level = 6), (r.rent = 2e6)));
    const mom = adult(s, 'F');
    const dad = adult(s, 'M');
    signContract(s, b, 0, b.floors[0].rooms[0], [mom, dad], 24);
    marry(s, b, mom, dad);
    return { s, b, mom, dad, room: b.floors[0].rooms[0] };
  };
  it('phòng nhỏ chỉ được sinh 1 con, phòng lớn 2–3 con', () => {
    const a = setup('small');
    giveBirth(a.s, a.b, a.room, a.mom);
    expect(canHaveChild(a.s, a.room)).toBe(false);
    const c = setup('large');
    giveBirth(c.s, c.b, c.room, c.mom);
    giveBirth(c.s, c.b, c.room, c.mom);
    expect(canHaveChild(c.s, c.room)).toBe(true);
    giveBirth(c.s, c.b, c.room, c.mom);
    expect(canHaveChild(c.s, c.room)).toBe(false);
    expect(ROOM_KINDS.smallPlus.maxChildren).toBe(1);
  });
  it('con kết hôn: còn phòng trống thì xin ký hợp đồng phòng mới, giữ liên kết bố mẹ', () => {
    const { s, b, mom, room } = setup('small');
    const kid = giveBirth(s, b, room, mom);
    kid.age = 25;
    const lover = adult(s, 'M');
    marry(s, b, kid, lover);
    const e = s.events.find((x) => x.defId === 'newlywed')!;
    expect(eventValid(s, e)).toBe(true);
    resolveEvent(s, e, 0);
    expect(kid.roomId).toBe(e.roomId);
    expect(lover.roomId).toBe(e.roomId);
    expect(kid.parents).toContain(mom.id);
    expect(s.stats.generations).toBe(1);
    expect(room.tenants).not.toContain(kid.id);
  });
  it('con kết hôn: hết phòng trống thì phải rời khu trọ', () => {
    const { s, b, mom, room } = setup('small');
    b.floors[0].rooms.slice(1).forEach((r) => signContract(s, b, 0, r, [adult(s, 'M')], 24));
    const kid = giveBirth(s, b, room, mom);
    kid.age = 25;
    marry(s, b, kid, adult(s, 'M'));
    expect(s.events.some((x) => x.defId === 'newlywed')).toBe(false);
    expect(kid.roomId).toBeUndefined();
  });
  it('qua đời: cập nhật gia phả, bàn giao phòng khi không còn ai', () => {
    const { s, b, mom, dad, room } = setup('small');
    kill(s, b, mom);
    expect(dad.relation).toBe('widowed');
    expect(room.tenants).toEqual([dad.id]);
    kill(s, b, dad);
    expect(room.tenants).toEqual([]);
    expect(room.contract).toBeUndefined();
  });
  it('sức chứa người lớn tăng khi xây gác lửng', () => {
    expect(adultCap('small', 4)).toBe(1);
    expect(adultCap('small', 5)).toBe(2);
    expect(adultCap('smallPlus', 4)).toBe(2);
  });
});

describe('sự kiện', () => {
  it('mọi lựa chọn của mọi sự kiện đều chạy được', () => {
    for (const def of EVENTS) for (let i = 0; i < def.choices.length; i++) {
      const s = fresh(5);
      const b = active(s);
      const [r0, r1] = b.floors[0].rooms;
      r0.level = 6;
      const p = adult(s, 'F');
      const o = adult(s, 'M');
      signContract(s, b, 0, r0, [p, o], 12);
      const e = { uid: 'x', defId: def.id, buildingId: b.id, roomId: def.id === 'newlywed' ? r1.id : r0.id, personId: p.id, otherId: o.id, week: s.week };
      const c = eventCtx(s, e)!;
      expect(def.text(c)).toBeTruthy();
      expect(def.choices[i].hint(c)).toBeTruthy();
      expect(resolveEvent(s, e, i).length).toBeGreaterThan(5);
    }
  });
});

/** Người chơi máy: mô phỏng cách chơi hợp lý để kiểm tra cân bằng và độ bền qua nhiều thế hệ. */
export function bot(s: GameState) {
  const b = active(s);
  checkMission(s);
  if (s.missionReady) claimMission(s);
  // Chừa phòng cho con của khách thuê sắp cưới.
  const engaged = residents(s, b).some((p) => p.wedding !== undefined && p.parents.some((id) => s.people[id]?.roomId === p.roomId)) || s.events.some((e) => e.defId === 'newlywed');
  for (let i = 0; i < 5 && !(engaged && usableRooms(b).filter((r) => !r.room.tenants.length).length < 2); i++) {
    const m = bestApplicant(s, b);
    if (!m) break;
    acceptApplicant(s, b, m.fi, m.room, m.a, m.a.months);
  }
  for (const e of [...s.events]) resolveEvent(s, e, 0);
  const rs = usableRooms(b);
  const vacant = rs.filter((r) => !r.room.tenants.length).length;
  if (vacant && !b.ad) startAd(s, b, s.cash > 8e6 ? 'group' : 'poster');
  const reserve = 6e6;
  const can = (c: number) => s.cash - c > reserve;
  if (trashStat(b).fill > 0.8) upgradeFacility(s, b, 'trash');
  if (parkingStat(s, b).fill > 1) upgradeFacility(s, b, 'parking');
  const slot = b.floors[0].rooms.find((r) => !r.built);
  if (slot && vacant === 0) return void (can(roomBuildCost(s, b)) && buildRoom(s, b, slot));
  const low = [...rs].sort((x, y) => x.room.level - y.room.level)[0];
  if (low && low.room.level < Math.min(10, 2 + b.floors.length * 1.6) && can(upgradeCost(s, low.room))) {
    upgradeRoom(s, b, low.fi, low.room);
    low.room.rent = fairRent(s, b, low.fi, low.room);
  }
  b.floors.forEach((f, i) => f.laundryLevel < 3 + i && can(9e6) && upgradeLaundry(s, b, i));
  if (!slot && vacant === 0 && !canAddFloor(b) && can(floorCost(s, b, 'F4'))) buildFloor(s, b, 'F4');
}

describe('mô phỏng dài hạn', () => {
  it('người chơi hợp lý có lãi, và trạng thái luôn nhất quán qua 80 năm', () => {
    const s = fresh(11);
    for (let w = 0; w < 48 * 80; w++) {
      bot(s);
      advanceWeek(s);
      bailout(s);
      for (const b of s.buildings) for (const { room } of usableRooms(b)) {
        const ps = people(s, room.tenants);
        expect(ps.length).toBe(room.tenants.length);
        expect(!!room.contract).toBe(ps.length > 0);
        for (const p of ps) expect(p.roomId).toBe(room.id);
        expect(ps.every((p) => p.alive)).toBe(true);
      }
    }
    expect(s.cash).toBeGreaterThan(0);
    expect(s.stats.births).toBeGreaterThan(3);
    expect(s.stats.deaths).toBeGreaterThan(0);
    expect(s.stats.generations).toBeGreaterThan(0);
    expect(JSON.stringify(s).length).toBeLessThan(600_000);
    expect(residents(s, active(s)).length).toBeGreaterThan(5);
  }, 60_000);
  it('chi nhánh không mở màn hình vẫn vận hành nhờ quản gia', () => {
    const s = fresh(2);
    borrow(s, 20e6);
    const b = active(s);
    b.manager = true;
    for (let w = 0; w < 48; w++) advanceWeek(s);
    expect(b.reports.length).toBe(12);
    expect(b.reports.reduce((n, r) => n + r.rent, 0)).toBeGreaterThan(10e6);
  });
});
