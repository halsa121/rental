import { describe, expect, it } from 'vitest';
import { floors } from '../src/data';
import { dateOf, isLastWeekOfMonth, WEEKS_PER_YEAR } from '../src/sim/clock';
import { execute } from '../src/sim/commands';
import { findProblems } from '../src/sim/invariants';
import { createRng, pick, random, randomInt } from '../src/sim/rng';
import { fromJson, pack, toJson, unpack } from '../src/sim/save';
import { newGame, roomNumber, type GameState } from '../src/sim/state';
import { tick } from '../src/sim/tick';

const start = (seed = 1): GameState =>
  newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });

describe('ngẫu nhiên', () => {
  it('cùng seed ra cùng dãy số', () => {
    const a = createRng(42);
    const b = createRng(42);
    const draw = (s: typeof a) => Array.from({ length: 50 }, () => random(s, 'events'));
    expect(draw(a)).toEqual(draw(b));
    expect(draw(createRng(43))).not.toEqual(draw(createRng(42)));
  });

  it('luồng này không làm lệch luồng kia', () => {
    const a = createRng(7);
    const b = createRng(7);
    for (let i = 0; i < 10; i++) random(a, 'events');
    expect(random(a, 'applicants')).toBe(random(b, 'applicants'));
  });

  it('randomInt phủ đủ hai đầu và phân bố đều', () => {
    const s = createRng(3);
    const count = [0, 0, 0, 0];
    for (let i = 0; i < 8000; i++) count[randomInt(s, 'misc', 0, 3)]! += 1;
    for (const c of count) expect(c).toBeGreaterThan(1800);
    expect(() => pick(s, 'misc', [])).toThrow();
  });
});

describe('đồng hồ', () => {
  it('4 tuần một tháng, 12 tháng một năm', () => {
    expect(WEEKS_PER_YEAR).toBe(48);
    expect(dateOf(0)).toEqual({ year: 1, month: 1, weekOfMonth: 1, weekOfYear: 1 });
    expect(dateOf(3).weekOfMonth).toBe(4);
    expect(dateOf(4)).toMatchObject({ month: 2, weekOfMonth: 1 });
    expect(dateOf(47)).toEqual({ year: 1, month: 12, weekOfMonth: 4, weekOfYear: 48 });
    expect(dateOf(48)).toMatchObject({ year: 2, month: 1 });
    expect([0, 1, 2, 3, 4].map(isLastWeekOfMonth)).toEqual([false, false, false, true, false]);
  });
});

describe('khởi đầu', () => {
  it('có tầng 2 loại 6 ô với 2 phòng nhỏ cấp 1', () => {
    const state = start();
    const property = state.properties[0]!;
    expect(property.floors).toHaveLength(1);
    expect(property.floors[0]).toMatchObject({ level: 2, type: '6' });
    expect(property.floors[0]!.slots.map((r) => r?.level ?? null)).toEqual([1, 1, null, null, null, null]);
    expect(state.cash).toBe(50_000_000);
    expect(findProblems(state)).toEqual([]);
  });

  it('mọi loại sàn rộng bằng nhau và đúng số phòng', () => {
    for (const [id, type] of Object.entries(floors.floorTypes)) expect(type.slots).toHaveLength(Number(id));
    expect(roomNumber(2, 0)).toBe('201');
  });

  it('khu vực không có thật thì báo lỗi', () => {
    expect(() => newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'x' })).toThrow();
  });
});

describe('lệnh', () => {
  it('đổi tên khu trọ, tên sai thì giữ nguyên', () => {
    const state = start();
    const id = state.properties[0]!.id;
    expect(execute(state, { type: 'renameProperty', propertyId: id, name: '  Xóm Mận ' })).toEqual({ ok: true });
    expect(state.properties[0]!.name).toBe('Xóm Mận');
    for (const name of ['   ', 'a'.repeat(31)]) {
      expect(execute(state, { type: 'renameProperty', propertyId: id, name }).ok).toBe(false);
    }
    expect(execute(state, { type: 'renameProperty', propertyId: 999, name: 'A' }).ok).toBe(false);
    expect(state.properties[0]!.name).toBe('Xóm Mận');
  });
});

describe('lưu và tải', () => {
  it('đi một vòng không mất gì, và chơi tiếp ra cùng kết quả', () => {
    const state = start(123);
    for (let i = 0; i < 30; i++) tick(state);
    for (const loaded of [fromJson(toJson(state)), unpack(pack(state))]) {
      if (!loaded.ok) throw new Error(loaded.reason);
      expect(loaded.state).toEqual(state);
      const original = structuredClone(state);
      for (let i = 0; i < 10; i++) {
        tick(original);
        tick(loaded.state);
      }
      expect(loaded.state).toEqual(original);
      expect(random(loaded.state.rng, 'misc')).toBe(random(original.rng, 'misc'));
    }
  });

  it('từ chối file hỏng, file lạ, file từ bản mới hơn', () => {
    const state = start();
    const broken = structuredClone(state);
    broken.properties[0]!.floors[0]!.slots[0]!.level = 99;
    const bad = ['', 'xin chào', '{}', 'null', '[]', toJson({ ...state, version: 999 }), toJson({ ...state, version: 0 }),
      toJson({ ...state, cash: 1.5 }), toJson(broken)];
    for (const text of bad) expect(fromJson(text).ok, text.slice(0, 40)).toBe(false);
    expect(unpack('linh tinh').ok).toBe(false);
  });
});
