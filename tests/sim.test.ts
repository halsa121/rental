import { describe, expect, it } from 'vitest';
import { act } from '../scripts/bot';
import { floors, hasSharedLaundry, maxAdults, type FloorType, type RoomSize } from '../src/data';
import { dateOf, isLastWeekOfMonth, WEEKS_PER_YEAR } from '../src/sim/clock';
import { execute } from '../src/sim/commands';
import { findProblems } from '../src/sim/invariants';
import { residents } from '../src/sim/people';
import { createRng, pick, random, randomInt } from '../src/sim/rng';
import { fromJson, pack, toJson, unpack } from '../src/sim/save';
import { newGame, roomNumber, roomsOf, type GameState, type Person } from '../src/sim/state';
import { tick } from '../src/sim/tick';
import { live, smallStart } from './giup';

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

/** Ghi ván đang chơi theo cấu trúc cũ. Trước bản 10 chưa có bạn bè và phòng riêng của con, trước bản 9 chưa có mục tiêu, trước bản 8 chưa có tiện ích, quản lý và sổ theo từng khu, trước bản 7 chưa có thời tiết và sự kiện, trước bản 6 chưa có vòng đời, trước bản 5 tầng và thang máy nằm thẳng trong khu trọ. */
const older = (state: GameState, version: number): object => {
  const strip = ({ status: _s, leftWeek: _l, partner, history: _h, ...person }: Person) => ({ ...person, partnerId: partner?.id ?? null });
  const plain = ({ friendIds: _f, bedroom: _b, ...person }: Person): object => (version < 6 ? strip(person as Person) : person);
  const { pending, habits, goals: _goals, rng: { weather, ...rng }, ...rest } = state, eventful = version >= 7;
  return {
    ...rest, ...(eventful ? { pending, habits, rng: { ...rng, weather } } : { rng }), version,
    news: state.news.map(({ propertyId: _i, ...news }) => news),
    ledger: state.ledger.map(({ shares: _s, ...month }) => month),
    people: version < 6 ? residents(state).map(plain) : Object.fromEntries(Object.entries(state.people).map(([id, person]) => [id, plain(person)])),
    properties: state.properties.map(({ buildings, applicants, weather, modifiers, eventWeeks, amenities: _a, manager: _g, ...property }) => ({
      ...property, ...(eventful ? { weather, modifiers, eventWeeks } : {}), applicants: applicants.map((a) => ({ ...a, people: a.people.map(plain) })),
      ...(version < 5 ? { floors: buildings[0]!.floors, hasElevator: buildings[0]!.hasElevator } : { buildings }),
    })),
  };
};
/** Ván không còn dấu vết vòng đời, thời tiết và sự kiện, để so với file lưu cũ. */
function forget(state: GameState): GameState {
  const copy = structuredClone(state);
  copy.rng.weather = createRng(copy.seed).weather;
  copy.pending = [];
  copy.news = copy.news.filter(({ stop }) => stop !== 'event').map((news) => ({ ...news, propertyId: null }));
  Object.assign(copy.properties[0]!, { weather: 'dep', modifiers: [], eventWeeks: {} });
  copy.people = Object.fromEntries(residents(copy).map((p) => [p.id, p]));
  for (const p of [...Object.values(copy.people), ...copy.properties[0]!.applicants.flatMap(({ people }) => people)]) {
    p.history = [];
    p.partner = null;
  }
  // File cũ không ghi bạn bè, chỉ suy ra được từ người ở chung phòng hoặc đi thuê cùng nhau
  const groups = [...roomsOf(copy.properties[0]!).flatMap(({ room }) => (room.contract ? [room.contract.tenantIds] : [])), ...copy.properties[0]!.applicants.map(({ people }) => people.map(({ id }) => id))];
  for (const p of [...Object.values(copy.people), ...copy.properties[0]!.applicants.flatMap(({ people }) => people)]) p.friendIds = p.friendIds.filter((id) => groups.some((group) => group.includes(p.id) && group.includes(id)));
  return copy;
}

describe('khởi đầu', () => {
  it('có tầng 2 loại 9 ô với 3 phòng rất nhỏ cấp 1', () => {
    const state = start();
    const property = state.properties[0]!;
    expect(property.buildings).toMatchObject([{ side: 'giua', hasElevator: false }]);
    expect(property.buildings[0]!.floors).toHaveLength(1);
    expect(property.buildings[0]!.floors[0]).toMatchObject({ level: 2, type: '9', laundryLevel: 1 });
    expect(property.buildings[0]!.floors[0]!.slots.map((r) => r && `${r.size} ${r.level}`)).toEqual([...Array(3).fill('ratNho 1'), ...Array(6).fill(null)]);
    expect(state.cash).toBe(50_000_000);
    expect(findProblems(state)).toEqual([]);
  });

  it('6 kiểu sàn: số phòng, giá tăng dần, phòng nhỏ gần cầu thang', () => {
    const order: FloorType[] = ['9', '6', '4', '3A', '3B', '2'];
    expect(Object.keys(floors.floorTypes).sort()).toEqual([...order].sort());
    expect(order.map((id) => floors.floorTypes[id].slots.length)).toEqual([9, 6, 4, 3, 3, 2]);
    expect(order.map((id) => floors.floorTypes[id].buildFactor)).toEqual([0.9, 1, 1.6, 1.95, 2.15, 2.5]);
    for (const id of order) {
      const units = floors.floorTypes[id].slots.map((size) => floors.roomSizes[size].units);
      expect(units).toEqual([...units].sort((a, b) => a - b));
      expect(floors.floorTypes[id].slots.reduce((sum, size) => sum + floors.roomSizes[size].width, 0)).toBe(floors.slotWidth);
    }
    expect(order.map(hasSharedLaundry)).toEqual([true, true, true, true, true, false]);
    expect([roomNumber('giua', 2, 0), roomNumber('trai', 3, 11)]).toEqual(['201', 'B312']);
  });

  it('phòng dưới 18 ô giặt chung, có gác lửng mới ở được hai người', () => {
    const tiles = (size: RoomSize) => floors.roomSizes[size].width * 6;
    const sizes: RoomSize[] = ['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon'];
    expect(sizes.map(tiles)).toEqual([6, 9, 13.5, 18, 22.5, 27]);
    for (const size of sizes) expect(floors.roomSizes[size].hasPrivateLaundry).toBe(tiles(size) >= 18);
    expect([maxAdults('nho', 4), maxAdults('nho', 5), maxAdults('nhoRong', 3), maxAdults('nhoRong', 4)]).toEqual([1, 2, 1, 2]);
    expect([maxAdults('vua', 10), maxAdults('toVua', 1), maxAdults('toVua', 10), maxAdults('lon', 10)]).toEqual([2, 2, 3, 3]);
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
    live(state, 30);
    for (const loaded of [fromJson(toJson(state)), unpack(pack(state))]) {
      if (!loaded.ok) throw new Error(loaded.reason);
      expect(loaded.state).toEqual(state);
      const original = structuredClone(state);
      live(original, 10);
      live(loaded.state, 10);
      expect(original.week).toBe(state.week + 10);
      expect(loaded.state).toEqual(original);
      expect(random(loaded.state.rng, 'misc')).toBe(random(original.rng, 'misc'));
    }
  });

  it('đọc được file lưu bản 1 và 2, thêm khu giặt chung, giá và sổ thu chi', () => {
    const state = smallStart({ seed: 5, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });
    const old = (version: 1 | 2) => ({
      version, seed: 5, rng: { applicants: 1, events: 2, lifecycle: 3, misc: 4 }, week: 30, cash: 41_000_000, nextId: 4,
      properties: [{
        id: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc', name: 'Xóm Mận', hasElevator: false,
        floors: [{
          level: 2, type: '6', slots: [{ id: 2, size: 'nho', level: 1 }, { id: 3, size: 'nho', level: 1 }, null, null, null, null],
          ...(version === 2 ? { laundryLevel: 1 } : {}),
        }],
      }],
    });
    for (const version of [1, 2] as const) {
      const loaded = fromJson(JSON.stringify(old(version)));
      if (!loaded.ok) throw new Error(loaded.reason);
      expect(loaded.state).toMatchObject({ week: 30, cash: 41_000_000, people: {}, ledger: [{ month: 7, opening: 41_000_000 }] });
      expect(loaded.state.properties[0]!.buildings).toEqual(state.properties[0]!.buildings);
      live(loaded.state, 60);
      expect(findProblems(loaded.state)).toEqual([]);
    }
  });

  it('đọc được file lưu bản 3 đang có khách thuê và khách hỏi', () => {
    const state = start(7);
    for (let i = 0; i < 40; i++) { act(state, { name: 'thử', rent: 1, utilities: 1, ad: 'hoi-nhom' }); tick(state); }
    // Kín cả hai phòng thì không ai tới hỏi, nên lấy lại một phòng
    execute(state, { type: 'endContract', roomId: roomsOf(state.properties[0]!)[1]!.room.id });
    execute(state, { type: 'buyAd', propertyId: state.properties[0]!.id, channelId: 'hoi-nhom' });
    for (let i = 0; i < 8 && state.properties[0]!.applicants.length === 0; i++) live(state);
    expect(roomsOf(state.properties[0]!).some(({ room }) => room.contract)).toBe(true);
    expect(state.properties[0]!.applicants.length).toBeGreaterThan(0);
    const loaded = fromJson(JSON.stringify(older(forget(state), 3), (key, value: unknown) => (key === 'minUnits' ? undefined : value)));
    if (!loaded.ok) throw new Error(loaded.reason);
    for (const { room } of roomsOf(loaded.state.properties[0]!)) if (room.contract) expect(room.contract.minUnits).toBe(1);
    live(loaded.state, 60);
    expect(findProblems(loaded.state)).toEqual([]);
  });

  it('đọc được file lưu bản 4, 5 và 6, lúc chưa có nhiều toà, vòng đời, sự kiện', () => {
    let state = start(7);
    for (let i = 0; i < 40; i++) { act(state, { name: 'thử', rent: 1, utilities: 1, ad: 'hoi-nhom' }); tick(state); }
    state.properties[0]!.buildings[0]!.hasElevator = true;
    state = forget(state);
    for (const version of [4, 5, 6]) {
      const loaded = fromJson(JSON.stringify(older(state, version)));
      expect(loaded.ok && loaded.state).toEqual(state);
    }
  });

  it('đọc được file lưu bản 7, lúc chưa có tiện ích và sổ theo từng khu', () => {
    const state = start(9);
    for (let i = 0; i < 60; i++) { act(state, { name: 'thử', rent: 1, utilities: 1, ad: 'hoi-nhom' }); tick(state); }
    const loaded = fromJson(JSON.stringify(older(state, 7)));
    expect(loaded.ok && loaded.state).toEqual({ ...state, news: state.news.map((news) => ({ ...news, propertyId: null })) });
  });

  it('từ chối file hỏng, file lạ, file từ bản mới hơn', () => {
    const state = start();
    const broken = structuredClone(state);
    broken.properties[0]!.buildings[0]!.floors[0]!.slots[0]!.level = 99;
    const dry = structuredClone(state);
    dry.properties[0]!.buildings[0]!.floors[0]!.laundryLevel = null;
    const bad = ['', 'xin chào', '{}', 'null', '[]', toJson({ ...state, version: 999 }), toJson({ ...state, version: 0 }),
      toJson({ ...state, cash: 1.5 }), toJson(broken), toJson(dry), '{"version":1}'];
    for (const text of bad) expect(fromJson(text).ok, text.slice(0, 40)).toBe(false);
    expect(unpack('linh tinh').ok).toBe(false);
  });
});
