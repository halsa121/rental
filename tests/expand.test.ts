import { describe, expect, it } from 'vitest';
import { act, type Bot } from '../scripts/bot';
import { amenities, findAmenity, findArea, managers, provinces, regions, floors } from '../src/data';
import { amenityCost, floorCost, openCost } from '../src/sim/building';
import { execute, type Command } from '../src/sim/commands';
import { offerChance } from '../src/sim/contracts';
import { targetsOf } from '../src/sim/events';
import { findProblems } from '../src/sim/invariants';
import { closingCash, mergeMonths } from '../src/sim/ledger';
import { amenityMonth, managerPay } from '../src/sim/manager';
import { acceptance, fairRent, feltRatio } from '../src/sim/pricing';
import { roomFactors } from '../src/sim/satisfaction';
import { fromJson, toJson } from '../src/sim/save';
import { findRoom, newGame, roomsOf, type GameState, type Manager, type Property } from '../src/sim/state';
import { tick } from '../src/sim/tick';
import { findEvent } from '../src/data';
import { live } from './giup';

const AREAS = regions.flatMap((region) => region.areas.map((area) => ({ region, area })));
const RICH = 1_000_000_000_000;
const start = (cash = RICH, seed = 1): GameState => {
  const state = newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });
  state.cash = state.ledger[0]!.opening = cash;
  return state;
};
const run = (state: GameState, command: Command) => expect(execute(state, command)).toMatchObject({ ok: true });
const refuse = (state: GameState, command: Command, reason: RegExp) => {
  const before = structuredClone(state), result = execute(state, command);
  expect(result.ok ? '' : result.reason).toMatch(reason);
  expect(state).toEqual(before);
};
const HELPER: Manager = { kindId: 'quan-ly', sign: true, adId: 'trang-dang-tin', events: true };
const plain: Bot = { name: 'thử', rent: 1, utilities: 1, ad: 'trang-dang-tin' };
/** Sống mấy tuần với phòng kín dần. */
const settle = (state: GameState, weeks: number) => { for (let i = 0; i < weeks; i++) { act(state, plain); tick(state); } };

describe('khu vực', () => {
  it('có đủ 34 tỉnh thành, đã mở ba nơi đầu, khu vực nào cũng đủ nhóm khách', () => {
    expect(provinces).toHaveLength(34);
    expect(provinces.filter(({ city }) => city)).toHaveLength(7);
    expect(regions.map(({ name }) => name)).toEqual(expect.arrayContaining(['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng']));
    for (const { areas } of regions) expect(areas.length).toBeGreaterThan(0);
    for (const { area } of AREAS) expect(Object.values(area.segments).reduce((sum, { weight }) => sum + weight, 0)).toBeCloseTo(1);
  });

  it('bắt đầu được ở mọi khu vực và sống qua một năm mà dữ liệu vẫn đúng', () => {
    for (const { region, area } of AREAS) {
      const state = newGame({ seed: 3, regionId: region.id, areaId: area.id });
      settle(state, 48);
      expect(findProblems(state)).toEqual([]);
      expect(state.finance.status).toBe('playing');
    }
  });

  it('nơi cạnh tranh cao thì giá đắt mất khách nhanh hơn, giá rẻ thì như nhau', () => {
    const at = (areaId: string) => AREAS.find(({ area }) => area.id === areaId)!, place = (areaId: string) => ({ regionId: at(areaId).region.id, areaId }) as Property;
    const odds = (areaId: string, ratio: number) => acceptance(feltRatio(place(areaId), 'nho', ratio));
    expect(odds('binh-thanh', 1.2)).toBeLessThan(odds('lang-dai-hoc-thu-duc', 1.2));
    expect(odds('kcn-thang-long', 1.2)).toBeGreaterThan(odds('lang-dai-hoc-thu-duc', 1.2));
    expect(odds('binh-thanh', 0.9)).toBe(odds('kcn-thang-long', 0.9));
  });
});

describe('nhiều khu trọ', () => {
  const second: Command = { type: 'openProperty', regionId: 'da-nang', areaId: 'my-an', name: 'Trọ Biển' };

  it('mở khu mới thì trả đúng giá, có tầng ở với các phòng trống, mỗi khu vực chỉ một khu, khu sau đắt hơn', () => {
    const state = start(), { area } = findArea('da-nang', 'my-an'), cost = openCost(area, 1);
    refuse(start(cost - 1), second, /Không đủ tiền/);
    refuse(state, { ...second, name: ' ' }, /nhập tên/);
    refuse(state, { ...second, areaId: 'la-lam' }, /Không có khu vực/);
    refuse(state, { ...second, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }, /đã có khu trọ/);
    run(state, second);
    expect(state.cash).toBe(RICH - cost);
    expect(state.properties.map(({ name }) => name)).toEqual(['Khu trọ của tôi', 'Trọ Biển']);
    expect(roomsOf(state.properties[1]!).map(({ room }) => room.contract)).toEqual(Array(floors.start.rooms).fill(null));
    refuse(state, second, /đã có khu trọ/);
    expect(openCost(area, 2)).toBeGreaterThan(cost);
    expect(findProblems(state)).toEqual([]);
  });

  it('các khu sống riêng: khu này không đụng khách, tiện ích, uy tín của khu kia', () => {
    const state = start();
    settle(state, 30);
    const [home] = state.properties as [Property], before = structuredClone(home);
    run(state, second);
    const away = state.properties[1]!;
    run(state, { type: 'buildAmenity', propertyId: away.id, amenityId: 'tap-hoa' });
    run(state, { type: 'setManager', propertyId: away.id, manager: HELPER });
    run(state, { type: 'renameProperty', propertyId: away.id, name: 'Tên khác' });
    run(state, { type: 'buyLot', propertyId: away.id, side: 'phai' });
    expect(home).toEqual(before);
    settle(state, 60);
    expect(findProblems(state)).toEqual([]);
    const people = state.properties.map((property) => roomsOf(property).flatMap(({ room }) => room.contract?.tenantIds ?? []));
    expect(people[1]!.length).toBeGreaterThan(0);
    expect(people[0]!.some((id) => people[1]!.includes(id))).toBe(false);
  });

  it('lưu và tải giữ nguyên mọi khu, chạy tiếp vẫn ra cùng kết quả', () => {
    const state = start();
    run(state, second);
    run(state, { type: 'openProperty', regionId: 'ha-noi', areaId: 'dong-da', name: 'Trọ Đống Đa' });
    for (const property of state.properties.slice(1)) run(state, { type: 'setManager', propertyId: property.id, manager: HELPER });
    settle(state, 50);
    const loaded = fromJson(toJson(state));
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.state).toEqual(state);
    settle(state, 30);
    settle(loaded.state, 30);
    expect(loaded.state).toEqual(state);
  });

  it('sổ ghi riêng phần của từng khu, cộng lại bằng cả sổ', () => {
    const state = start();
    run(state, second);
    run(state, { type: 'setManager', propertyId: state.properties[1]!.id, manager: HELPER });
    settle(state, 24);
    const year = mergeMonths(state.ledger), shares = Object.values(year.shares);
    expect(shares).toHaveLength(2);
    // Tiền thưởng mục tiêu là của chung, không thuộc khu nào
    expect(shares.reduce((sum, share) => sum + share.income - share.expense, 0)).toBe(closingCash(year) - year.opening - (year.income.goalReward ?? 0));
    // Sửa phần của một khu thì bị phát hiện
    const broken = structuredClone(state);
    Object.values(broken.ledger[0]!.shares)[0]!.expense += 1;
    expect(findProblems(broken).join()).toMatch(/không khớp phần/);
  });

  it('giá xây theo khu vực', () => {
    const at = (regionId: string, areaId: string) => newGame({ seed: 1, regionId, areaId }).properties[0]!;
    const cost = (property: Property) => floorCost(property, property.buildings[0]!, '6');
    expect(cost(at('ha-noi', 'dong-da'))).toBe(cost(at('tp-hcm', 'lang-dai-hoc-thu-duc')) * 1.2);
  });
});

describe('tiện ích', () => {
  it('xây rồi nâng từng cấp, trả đúng tiền, hết cấp thì thôi', () => {
    for (const { id, levels } of amenities) {
      const state = start(), property = state.properties[0]!, command: Command = { type: 'buildAmenity', propertyId: property.id, amenityId: id };
      let left = RICH;
      levels.forEach(({ cost }, level) => {
        expect(amenityCost(property, id, level)).toBe(cost);
        run(state, command);
        left -= cost;
        expect([property.amenities[id], state.cash]).toEqual([level + 1, left]);
      });
      refuse(state, command, /cấp cao nhất/);
      expect(findProblems(state)).toEqual([]);
    }
    refuse(start(1000), { type: 'buildAmenity', propertyId: 1, amenityId: 'tap-hoa' }, /Không đủ tiền/);
    refuse(start(), { type: 'buildAmenity', propertyId: 1, amenityId: 'ho-boi' }, /Không có tiện ích/);
  });

  it('phòng có giá hơn, giá niêm yết đổi theo, hợp đồng cũ giữ nguyên', () => {
    const state = start(), property = state.properties[0]!;
    settle(state, 20);
    const spot = roomsOf(property).find(({ room }) => room.contract)!, fair = fairRent(spot, spot.room), { rent } = spot.room.contract!.prices;
    run(state, { type: 'buildAmenity', propertyId: property.id, amenityId: 'san-choi' });
    const bonus = findAmenity('san-choi').levels[0]!.rentBonus;
    expect(fairRent(spot, spot.room)).toBeCloseTo(fair * (1 + bonus));
    expect(spot.room.listed.rent).toBeGreaterThan(rent);
    expect(spot.room.contract!.prices.rent).toBe(rent);
  });

  it('cuối tháng thu tiền hàng quán và trả chi phí, đông khách trọ thì thu nhiều hơn', () => {
    const state = start(), property = state.properties[0]!;
    run(state, { type: 'buildAmenity', propertyId: property.id, amenityId: 'quan-an' });
    const empty = amenityMonth(property, 'quan-an', 1, 0);
    live(state, 4);
    expect(state.ledger[0]!.income.amenityIncome).toBe(empty.income);
    expect(state.ledger[0]!.expense.amenities).toBe(empty.upkeep);
    // Ít người thì quán lỗ
    expect(empty.income).toBeLessThan(empty.upkeep);
    settle(state, 40);
    const people = roomsOf(property).reduce((sum, { room }) => sum + (room.contract?.tenantIds.length ?? 0), 0);
    expect(people).toBeGreaterThan(0);
    expect(amenityMonth(property, 'quan-an', 1, 0).income).toBe(empty.income + people * findAmenity('quan-an').levels[0]!.perPerson);
  });

  it('khách vui hơn; tiệm giặt sấy cứu đồ phơi ngày mưa; bãi xe có camera thì không mất xe', () => {
    const state = start(), property = state.properties[0]!;
    settle(state, 20);
    const spot = roomsOf(property).find(({ room }) => room.contract)!, factor = (label: RegExp) => roomFactors(state, spot, spot.room.contract!).find((f) => label.test(f.label))?.value ?? 0;
    property.weather = 'mua-to';
    expect(factor(/bị ướt/)).toBeLessThan(0);
    expect(targetsOf(state, property, findEvent('mat-xe')).length).toBeGreaterThan(0);
    for (const amenityId of ['giat-ui', 'giat-ui', 'bai-xe', 'bai-xe', 'tap-hoa']) run(state, { type: 'buildAmenity', propertyId: property.id, amenityId });
    expect(factor(/bị ướt/)).toBe(0);
    expect(factor(/Tạp hoá/)).toBe(2);
    expect(factor(/Giặt ủi/)).toBe(5);
    expect(targetsOf(state, property, findEvent('mat-xe'))).toEqual([]);
    // Xây hết thì các khoản co lại cho vừa trần
    for (const { id, levels } of amenities) property.amenities[id] = levels.length;
    const total = roomFactors(state, spot, spot.room.contract!).filter(({ label }) => amenities.some(({ name }) => name === label) || label === 'Khu giặt phơi chung').reduce((sum, { value }) => sum + value, 0);
    expect(total).toBeGreaterThan(10);
    expect(total).toBeLessThanOrEqual(17); // trần 15, cộng phần làm tròn
  });
});

describe('người quản lý', () => {
  it('tự đăng tin, mời khách theo giá niêm yết, xử lý sự kiện, không gọi chủ trọ', () => {
    for (const { id, events } of managers) {
      const state = start(RICH, 5), property = state.properties[0]!;
      run(state, { type: 'setManager', propertyId: property.id, manager: { ...HELPER, kindId: id } });
      let signed = 0, asked = 0;
      for (let i = 0; i < 96; i++) {
        live(state);
        signed = Math.max(signed, roomsOf(property).filter(({ room }) => room.contract).length);
        asked += state.pending.length;
        expect(findProblems(state)).toEqual([]);
      }
      expect(signed).toBe(floors.start.rooms);
      expect(asked > 0).toBe(!events);
      expect(state.news.some(({ stop }) => stop === 'visitors')).toBe(false);
      expect(state.ledger.at(-2)!.expense.managers).toBeGreaterThan(0);
    }
  });

  it('chỉ làm việc được giao, và cho nghỉ thì hết trả lương', () => {
    const state = start(RICH, 5), property = state.properties[0]!;
    run(state, { type: 'setManager', propertyId: property.id, manager: { kindId: 'quan-ly', sign: false, adId: null, events: false } });
    expect(managerPay(property)).toBe(8_000_000);
    live(state, 60);
    expect(roomsOf(property).every(({ room }) => room.contract === null)).toBe(true);
    expect(state.ledger.some(({ expense }) => expense.ads)).toBe(false);
    run(state, { type: 'setManager', propertyId: property.id, manager: null });
    expect(managerPay(property)).toBe(0);
    refuse(state, { type: 'setManager', propertyId: property.id, manager: { ...HELPER, kindId: 'robot' } }, /Không có kiểu quản lý/);
    refuse(state, { type: 'setManager', propertyId: property.id, manager: { ...HELPER, adId: 'nguoi-quen' } }, /Không có kênh/);
  });

  it('người khéo nói thì khách dễ nhận lời hơn; công ty lấy phần trăm tiền phòng', () => {
    const state = start(), property = state.properties[0]!;
    while (!property.applicants.length) { if (!property.ads.length) run(state, { type: 'buyAd', propertyId: property.id, channelId: 'trang-dang-tin' }); live(state); }
    const spot = findRoom(state, roomsOf(property)[0]!.room.id)!, offer = { prices: spot.room.listed, months: 12, depositMonths: 1 };
    expect(offerChance(spot, property.applicants[0]!, offer, 0.03)).toBeGreaterThan(offerChance(spot, property.applicants[0]!, offer));
    const { wage, revenueShare } = managers.find(({ id }) => id === 'cong-ty')!;
    settle(state, 40);
    const rent = roomsOf(property).reduce((sum, { room }) => sum + (room.contract?.prices.rent ?? 0), 0);
    expect(managerPay(property, 'cong-ty')).toBe(Math.round((wage + rent * revenueShare) / 1000) * 1000);
  });
});
