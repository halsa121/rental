import { describe, expect, it } from 'vitest';
import { FLOOR_ORDER, FLOOR_TYPES, ROOM_GRADES, ROOM_LEVELS, ROOMS_CELLS, LAUNDRY_LEVELS, GATE_LEVELS, PARKING_LEVELS, TRASH_LEVELS } from '../src/data/config';
import { allRooms, buildFloor, fairRent, floorBuildCost, makeBranch } from '../src/engine/building';
import { resolveEvent } from '../src/engine/events';
import { advanceWeek } from '../src/engine/sim';
import { childrenIn, signContract, startAd } from '../src/engine/tenants';
import { dateOf } from '../src/engine/time';
import { fillDemoTower, newGame } from '../src/store/gameState';

describe('bảng cấu hình', () => {
  it('mọi phòng có WC khép kín, chỉ 3 hạng phòng lớn có giặt phơi riêng', () => {
    for (const g of Object.values(ROOM_GRADES)) {
      expect(g.hasPrivateBathroom).toBe(true);
      expect(g.hasPrivateLaundry).toBe(g.cells >= 12);
    }
  });
  it('cả 5 mặt bằng chia đúng 36 ô và giá xây tăng dần 1.0x đến 2.5x', () => {
    expect(FLOOR_ORDER.map((t) => FLOOR_TYPES[t].buildCoef)).toEqual([1, 1.6, 1.95, 2.15, 2.5]);
    for (const t of FLOOR_ORDER) expect(FLOOR_TYPES[t].rooms.reduce((a, g) => a + ROOM_GRADES[g].cells, 0)).toBe(ROOMS_CELLS);
    expect(FLOOR_TYPES.f2.column).toBe('lounge');
    expect(FLOOR_ORDER.slice(0, 4).every((t) => FLOOR_TYPES[t].column === 'laundry')).toBe(true);
  });
  it('mọi hạng mục đủ 10 cấp', () => {
    for (const list of [...Object.values(ROOM_LEVELS), LAUNDRY_LEVELS, GATE_LEVELS, PARKING_LEVELS, TRASH_LEVELS]) expect(list).toHaveLength(10);
  });
});

describe('thời gian', () => {
  it('48 tuần là một năm, mỗi mùa 3 tháng', () => {
    expect(dateOf(0)).toEqual({ week: 1, month: 1, season: 'Xuân', year: 1 });
    expect(dateOf(47)).toEqual({ week: 4, month: 12, season: 'Đông', year: 1 });
    expect(dateOf(48).year).toBe(2);
  });
});

describe('vòng chơi', () => {
  it('đăng tin, có khách hỏi, ký hợp đồng, thu tiền cuối tháng', () => {
    const s = newGame('hn-caugiay');
    s.seed = 42;
    const b = s.branches[0];
    const room = b.floors[0].rooms[1];
    expect(startAd(s, b, room.id, 'featured').ok).toBe(true);
    advanceWeek(s);
    s.events = [];
    const a = b.applicants.find((x) => x.roomId === room.id)!;
    expect(a).toBeDefined();
    expect(signContract(s, b, a.id, { rent: Math.min(room.rent, a.budget), months: 12, depositMonths: 1 }).ok).toBe(true);
    for (let i = 0; i < 3; i++) advanceWeek(s);
    expect(s.reports[0].rent).toBeGreaterThan(0);
  });

  it('không xây tầng khi thiếu tiền, sàn 2 phòng đắt nhất', () => {
    const s = newGame('hn-caugiay');
    const b = s.branches[0];
    s.money = 1000;
    expect(buildFloor(s, b, 'f6').ok).toBe(false);
    const costs = FLOOR_ORDER.map((t) => floorBuildCost(b, t));
    expect([...costs].sort((x, y) => x - y)).toEqual(costs);
  });

  it('chạy 40 năm: không ai ở hai phòng, số con đúng giới hạn, có thế hệ mới', () => {
    let births = 0;
    let weddings = 0;
    let deaths = 0;
    let childHomes = 0;
    let left = 0;
    let oldest = 0;
    for (const seed of [1, 2, 3]) {
      const s = newGame('bd-vsip');
      s.seed = seed;
      fillDemoTower(s);
      s.branches.push(makeBranch(s, 'hn-hadong'));
      // chủ trọ chăm chút: phòng và tầng trệt cấp cao
      for (const b of s.branches) {
        for (const { room, floor } of allRooms(b)) {
          room.level = 8;
          floor.laundryLevel = 8;
        }
        Object.assign(b.ground, { gate: 8, parking: 10, trash: 8 });
      }
      const seen = new Set<string>();
      for (let w = 0; w < 48 * 40; w++) {
        advanceWeek(s);
        for (const e of [...s.events]) {
          if (e.kind === 'childRoom') childHomes++;
          s.money = Math.max(s.money, 50_000_000);
          resolveEvent(s, e.id, e.choices[0].action);
        }
        // giữ các phòng trống luôn có khách để vòng đời tiếp diễn
        if (w % 8 === 0)
          for (const b of s.branches) {
            for (const { room } of allRooms(b)) {
              if (!room.built || room.tenantIds.length) continue;
              s.money = Math.max(s.money, 50_000_000);
              const a = b.applicants.find((x) => x.roomId === room.id);
              if (a) signContract(s, b, a.id, { rent: Math.min(room.rent, a.budget), months: 24, depositMonths: 1 });
              else startAd(s, b, room.id, 'featured');
            }
          }
        for (const l of s.log) {
          const key = l.week + l.text;
          if (seen.has(key)) continue;
          seen.add(key);
          if (l.text.includes('đón thêm em bé')) births++;
          if (l.text.includes('đám cưới')) weddings++;
          if (l.text.includes('đã qua đời')) deaths++;
          if (/trả phòng|chấm dứt|không gia hạn/.test(l.text)) left++;
        }
        if (w % 48 === 0) {
          for (const b of s.branches) for (const { room } of allRooms(b)) for (const id of room.tenantIds) oldest = Math.max(oldest, s.people[id].age);
          for (const b of s.branches) {
            const ids = allRooms(b).flatMap((x) => x.room.tenantIds);
            expect(new Set(ids).size).toBe(ids.length);
            for (const { room, floorNo } of allRooms(b)) {
              expect(childrenIn(s, room).filter((c) => c.parentIds.length).length).toBeLessThanOrEqual(ROOM_GRADES[room.grade].maxChildren + 1);
              expect(Number.isFinite(fairRent(b, room, floorNo))).toBe(true);
            }
          }
          expect(Number.isFinite(s.money)).toBe(true);
        }
      }
    }
    console.log({ births, weddings, deaths, childHomes, left, oldest });
    expect(births).toBeGreaterThan(0);
    expect(weddings).toBeGreaterThan(0);
    expect(deaths).toBeGreaterThan(0);
  }, 60_000);
});
