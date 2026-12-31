import { smallStart } from './giup';
import { describe, expect, it } from 'vitest';
import { BUILDERS, play } from '../scripts/bot';
import { floors, floorTypeList, type FloorType } from '../src/data';
import { withDebugTower } from '../src/debug';
import { canAddFloor, elevatorCost, elevatorUpkeep, floorCost, laundryCost, lotCost, roomCost, upgradeCost } from '../src/sim/building';
import { execute, type Command } from '../src/sim/commands';
import { offerChance, sizeFrom, unsuited } from '../src/sim/contracts';
import { findProblems } from '../src/sim/invariants';
import { closingCash } from '../src/sim/ledger';
import { fairRent } from '../src/sim/pricing';
import { hardToClimb, laundryQueue } from '../src/sim/satisfaction';
import { fromJson, toJson } from '../src/sim/save';
import { roomsOf, type Applicant, type GameState, type Person } from '../src/sim/state';
import { tick } from '../src/sim/tick';

const start = (cash = 50_000_000, seed = 1): GameState => {
  const state = smallStart({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });
  state.cash = state.ledger[0]!.opening = cash;
  return state;
};
const run = (state: GameState, command: Command) => expect(execute(state, command)).toMatchObject({ ok: true });
/** Lệnh phải bị từ chối và không đổi gì. */
const refuse = (state: GameState, command: Command, reason: RegExp) => {
  const before = structuredClone(state), result = execute(state, command);
  expect(result.ok ? '' : result.reason).toMatch(reason);
  expect(state).toEqual(before);
};
const types = floorTypeList;
const RICH = 1_000_000_000_000;

describe('giá xây', () => {
  it('phòng to đắt hơn, cấp cao đắt hơn, sàn ít phòng đắt hơn, tầng cao đắt dần', () => {
    const state = start(RICH), property = state.properties[0]!;
    expect(roomCost(property, 'nho')).toBe(15_000_000);
    expect(roomCost(property, 'ratNho')).toBeLessThan(roomCost(property, 'nho'));
    expect(upgradeCost(property, 'nho', 1)).toBe(7_000_000);
    const rising = (list: number[]) => list.every((n, i) => i === 0 || n > list[i - 1]!);
    expect(rising((['nho', 'nhoRong', 'vua', 'toVua', 'lon'] as const).map((size) => roomCost(property, size)))).toBe(true);
    for (const cost of [(l: number) => upgradeCost(property, 'lon', l), (l: number) => laundryCost(property, l)]) expect(rising([1, 2, 3, 4, 5, 6, 7, 8, 9].map(cost))).toBe(true);
    expect(rising(types.map((type) => floorCost(property, property.buildings[0]!, type)))).toBe(true);
    const first = floorCost(property, property.buildings[0]!, '6');
    run(state, { type: 'buildFloor', propertyId: property.id, side: 'giua', floorType: '6' });
    const growth = floorCost(property, property.buildings[0]!, '6') / first;
    expect(growth).toBeGreaterThanOrEqual(1.25);
    expect(growth).toBeLessThanOrEqual(1.35);
  });
});

describe('xây dựng', () => {
  it('xây ô trống: trừ đúng tiền, có phòng cấp 1, ghi sổ; ô đã có phòng thì thôi', () => {
    const state = start(), property = state.properties[0]!, build: Command = { type: 'buildRoom', propertyId: property.id, side: 'giua', floorLevel: 2, slot: 2 };
    run(state, build);
    expect(state.cash).toBe(35_000_000);
    expect(property.buildings[0]!.floors[0]!.slots[2]).toMatchObject({ size: 'nho', level: 1, contract: null, listed: { rent: 1_800_000 } });
    expect(state.ledger.at(-1)!.expense.building).toBe(15_000_000);
    expect(findProblems(state)).toEqual([]);
    refuse(state, build, /đã có phòng/);
    refuse(state, { ...build, slot: 9 }, /Không có ô/);
    refuse(state, { ...build, floorLevel: 5 }, /Không có ô/);
  });

  it('nâng cấp phòng đang có khách: giá niêm yết đổi cùng tỉ lệ, hợp đồng giữ nguyên', () => {
    const state = withDebugTower(start(RICH)), spot = roomsOf(state.properties[0]!)[0]!, { room } = spot;
    room.listed.rent = Math.round(fairRent(spot, room) * 1.1);
    run(state, { type: 'upgradeRoom', roomId: room.id });
    expect(room.level).toBe(2);
    expect(room.listed.rent / fairRent(spot, room)).toBeCloseTo(1.1, 2);
    for (let level = 2; level < floors.maxRoomLevel; level++) run(state, { type: 'upgradeRoom', roomId: room.id });
    refuse(state, { type: 'upgradeRoom', roomId: room.id }, /cấp cao nhất/);
    refuse(state, { type: 'upgradeRoom', roomId: 99_999 }, /./);
  });

  it('nâng khu giặt chung làm phòng giặt chung có giá hơn; tầng có sảnh thì không nâng được', () => {
    const state = withDebugTower(start(RICH)), property = state.properties[0]!, spot = roomsOf(property)[0]!, { floor, room } = spot;
    const before = fairRent(spot, room);
    run(state, { type: 'upgradeLaundry', propertyId: property.id, side: 'giua', floorLevel: 2 });
    expect(floor.laundryLevel).toBe(2);
    expect(fairRent(spot, room)).toBeGreaterThan(before);
    refuse(state, { type: 'upgradeLaundry', propertyId: property.id, side: 'giua', floorLevel: 7 }, /không có khu giặt/);
  });

  it('từ 2 phòng lên 8 tầng, mỗi tầng giao 2 phòng, không xây được tầng thứ 9', () => {
    const state = start(RICH), property = state.properties[0]!, building = property.buildings[0]!;
    for (let i = 0; i < 7; i++) {
      expect(canAddFloor(property, building)).toBe(true);
      const type = types[i % types.length] as FloorType;
      run(state, { type: 'buildFloor', propertyId: property.id, side: 'giua', floorType: type });
      const floor = building.floors.at(-1)!;
      expect(floor).toMatchObject({ level: i + 3, type });
      expect(floor.slots.filter(Boolean)).toHaveLength(2);
    }
    expect(findProblems(state)).toEqual([]);
    refuse(state, { type: 'buildFloor', propertyId: property.id, side: 'giua', floorType: '6' }, /không cho xây cao hơn/);
    expect(closingCash(state.ledger.at(-1)!)).toBe(state.cash);
    const loaded = fromJson(toJson(state));
    expect(loaded.ok && loaded.state).toEqual(state);
  });

  it('không đủ tiền thì không xây được gì', () => {
    const state = start(1_000_000), { id } = state.properties[0]!;
    for (const command of [
      { type: 'buildRoom', propertyId: id, side: 'giua', floorLevel: 2, slot: 2 }, { type: 'upgradeRoom', roomId: roomsOf(state.properties[0]!)[0]!.room.id }, { type: 'upgradeLaundry', propertyId: id, side: 'giua', floorLevel: 2 },
      { type: 'buildFloor', propertyId: id, side: 'giua', floorType: '6' }, { type: 'buildElevator', propertyId: id, side: 'giua' }, { type: 'buyLot', propertyId: id, side: 'phai' },
    ] satisfies Command[]) refuse(state, command, /Không đủ tiền/);
  });
});

describe('mở toà bên cạnh', () => {
  it('mua lô đất thì có toà mới chỉ có tầng trệt, xây tầng và lắp thang máy riêng, tiền thuê đất tính theo số lô', () => {
    const state = start(RICH), property = state.properties[0]!, { id } = property;
    refuse(state, { type: 'buildFloor', propertyId: id, side: 'phai', floorType: '6' }, /chưa có toà nhà/);
    run(state, { type: 'buyLot', propertyId: id, side: 'phai' });
    expect(state.cash).toBe(RICH - lotCost(property));
    refuse(state, { type: 'buyLot', propertyId: id, side: 'phai' }, /đã là của bạn/);
    refuse(state, { type: 'buyLot', propertyId: id, side: 'giua' }, /đã là của bạn/);
    refuse(state, { type: 'buildElevator', propertyId: id, side: 'phai' }, /xây tầng ở trước/);
    expect(findProblems(state)).toEqual([]);
    run(state, { type: 'buildFloor', propertyId: id, side: 'phai', floorType: '9' });
    run(state, { type: 'buildElevator', propertyId: id, side: 'phai' });
    expect(property.buildings.map((b) => [b.side, b.floors.length, b.hasElevator])).toEqual([['giua', 1, false], ['phai', 1, true]]);
    expect(roomsOf(property).map(({ number }) => number)).toEqual(['201', '202', 'C201', 'C202']);
    for (let i = 0; i < 4; i++) tick(state);
    expect(state.ledger.at(-2)!.expense.landRent).toBe(2 * 2_000_000);
    expect(findProblems(state)).toEqual([]);
    const loaded = fromJson(toJson(state));
    expect(loaded.ok && loaded.state).toEqual(state);
  });
});

describe('thang máy và khu giặt', () => {
  it('thang máy làm tầng cao có giá hơn, tốn bảo trì mỗi tháng, chỉ lắp một lần', () => {
    const state = withDebugTower(start(RICH)), property = state.properties[0]!, building = property.buildings[0]!, high = building.floors.at(-1)!, low = building.floors[0]!;
    const rents = () => [high, low].map((floor) => fairRent({ property, building, floor }, floor.slots[0]!)) as [number, number], before = rents(), cost = elevatorCost(property, building);
    run(state, { type: 'buildElevator', propertyId: property.id, side: 'giua' });
    expect(state.cash).toBe(RICH - cost);
    expect(rents()[0]).toBeGreaterThan(before[0]);
    expect(rents()[1]).toBe(before[1]);
    refuse(state, { type: 'buildElevator', propertyId: property.id, side: 'giua' }, /đã có thang máy/);
    for (let i = 0; i < 4; i++) tick(state);
    expect(state.ledger.at(-2)!.expense.elevator).toBe(elevatorUpkeep(building));
  });

  it('người già và hộ có con nhỏ ngại tầng cao, có thang máy thì hết ngại', () => {
    const state = withDebugTower(start(RICH)), property = state.properties[0]!;
    const guest = (age: number): Person => ({ id: 1, name: 'A', gender: 'nam', birthWeek: -age * 48, jobId: 'xe-om-cong-nghe', income: 30_000_000, traitIds: [], satisfaction: 60, look: 'chuBaLo', status: 'nguoiNgoai', leftWeek: null, partner: null, parentIds: [], childIds: [], friendIds: [], bedroom: null, history: [] });
    expect([62, 30, 4].map((age) => hardToClimb([guest(age)], 0))).toEqual([true, false, true]);
    const chance = (age: number, floor: number) => {
      const spot = roomsOf(property).find((r) => r.floor.level === floor)!;
      const applicant: Applicant = { id: 2, channelId: 'to-roi', segmentId: 'tu-do', people: [guest(age)], minLevel: 1, minUnits: 1, months: 6, arrivedWeek: 0, leaveWeek: 6, offersLeft: 2 };
      return offerChance(spot, applicant, { prices: { ...spot.room.listed, rent: 2_000_000 }, months: 6, depositMonths: 1 });
    };
    expect(chance(62, 5)).toBeLessThan(chance(30, 5));
    expect(chance(62, 2)).toBeCloseTo(chance(30, 2));
    property.buildings[0]!.hasElevator = true;
    expect(chance(62, 5)).toBeCloseTo(chance(30, 5));
  });

  it('khu giặt chung càng cao cấp thì càng ít phải chờ', () => {
    const property = withDebugTower(start()).properties[0]!, floor = structuredClone(property.buildings[0]!.floors[1]!);
    for (const room of floor.slots) room!.contract = {} as never;
    expect(floors.sharedLaundry.serves.map((_, i) => laundryQueue(property, { ...floor, laundryLevel: i + 1 }))).toEqual([4, 4, 3, 3, 2, 1, 0, 0, 0, 0]);
  });

  it('khách đòi phòng rộng thì phòng nhỏ không vừa', () => {
    const state = withDebugTower(start()), [small] = roomsOf(state.properties[0]!), wide = roomsOf(state.properties[0]!).find(({ room }) => room.size === 'vua')!;
    const people = [{ income: 30_000_000, parentIds: [], id: 1, traitIds: [] }] as unknown as Person[];
    expect(unsuited(small!.room, { people, minLevel: 1, minUnits: 2 }, small!.room.listed)).toMatch(/rộng hơn/);
    expect(unsuited(wide.room, { people, minLevel: 1, minUnits: 2 }, wide.room.listed)).toBeNull();
    expect(sizeFrom(1.5)).toBe(floors.roomSizes.nhoRong.name);
  });
});

describe('người chơi máy biết xây', () => {
  const report = (name: string, years: number) => play(start(50_000_000, 3), BUILDERS.find((b) => b.name === name)!, years * 48, (state) => expect(findProblems(state)).toEqual([]));
  it('từ 2 phòng lên đủ 8 tầng trong 15 năm, không phá sản', () => {
    const { tallest, bankruptWeek } = report('Pha trộn, một toà', 15);
    expect(bankruptWeek).toBeNull();
    expect(tallest! / 48).toBeGreaterThan(6);
    expect(tallest! / 48).toBeLessThan(13);
  }, 30_000);
  it('mở được cả hai toà bên cạnh trong 20 năm mà vẫn có lãi hơn hẳn một toà', () => {
    const many = report('Pha trộn', 20), one = report('Pha trộn, một toà', 20);
    expect(many).toMatchObject({ bankruptWeek: null, buildings: 3 });
    expect(many.annex! / 48).toBeGreaterThan(3);
    expect(many.lastYear).toBeGreaterThan(one.lastYear * 1.4);
  }, 30_000);
  it('không kiểu sàn nào luôn tốt nhất: sàn 6 phòng lên nhanh, sàn 2 phòng lãi nhiều khi đã đủ tầng', () => {
    const six = report('Toàn sàn 6 phòng', 16), two = report('Toàn sàn 2 phòng', 16);
    expect(six.second!).toBeLessThan(two.second!);
    expect(two.lastYear).toBeGreaterThan(six.lastYear);
  }, 30_000);
});
