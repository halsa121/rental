import { describe, expect, it } from 'vitest';
import { BOTS, play } from '../scripts/bot';
import { economy } from '../src/data';
import { withDebugTower } from '../src/debug';
import { createRng, pickWeighted, poisson } from '../src/sim/rng';
import { execute, type Command } from '../src/sim/commands';
import { billRoom, currentBill, evictionCost, offerBlocker, offerChance, offerCost, roomBlocker, sign } from '../src/sim/contracts';
import { residents } from '../src/sim/people';
import { findProblems } from '../src/sim/invariants';
import { book, closeMonth, closingCash, mergeMonths, totalExpense, totalIncome } from '../src/sim/ledger';
import { acceptance, costRatio, fairRent, feltRatio, listedRatio, usualPrices } from '../src/sim/pricing';
import { roomFactors } from '../src/sim/satisfaction';
import { fromJson, pack, toJson } from '../src/sim/save';
import { roomsOf, takeId, tenantsOf, type Applicant, type GameState, type Person } from '../src/sim/state';
import { tick } from '../src/sim/tick';
import { live, smallStart } from './giup';

const start = (seed = 1): GameState => smallStart({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });
const run = (state: GameState, command: Command) => {
  const result = execute(state, command);
  expect(result).toMatchObject({ ok: true });
  return result;
};

function person(state: GameState, more: Partial<Person> = {}): Person {
  return {
    id: takeId(state), name: 'Trần Thị Lan', gender: 'nu', birthWeek: state.week - 20 * 48, jobId: 'sinh-vien', income: 8_000_000, traitIds: ['dung-hen'],
    satisfaction: 60, look: 'coToc', status: 'nguoiNgoai', leftWeek: null, partner: null, parentIds: [], childIds: [], friendIds: [], bedroom: null, history: [], ...more,
  };
}
function applicant(state: GameState, people: Person[] = [person(state)], more: Partial<Applicant> = {}): Applicant {
  const found: Applicant = { id: takeId(state), channelId: 'to-roi', segmentId: 'sinh-vien', people, minLevel: 1, minUnits: 1, months: 6, arrivedWeek: state.week, leaveWeek: state.week + 6, offersLeft: 2, ...more };
  state.properties[0]!.applicants.push(found);
  return found;
}
const rooms = (state: GameState) => roomsOf(state.properties[0]!);
/** Phòng 201 có người thuê sẵn. */
function rented(depositMonths = 1, traits = ['dung-hen']) {
  const state = start(), spot = rooms(state)[0]!, guest = applicant(state, [person(state, { traitIds: traits })]);
  sign(state, spot, guest, { prices: spot.room.listed, months: 6, depositMonths });
  return { state, spot, contract: spot.room.contract! };
}

describe('giá', () => {
  it('giá hợp lý theo hạng, cấp, chỗ giặt và tầng', () => {
    const state = withDebugTower(start()), property = state.properties[0]!;
    const rent = (number: string) => { const spot = roomsOf(property).find((r) => r.number === number)!; return Math.round(fairRent(spot, spot.room)); };
    expect(rent('201')).toBe(1_800_000 * 0.7);
    expect(rent('301')).toBe(1_800_000);
    expect(rent('403')).toBe(Math.round(1_800_000 * 2 * 1.08 * 0.96));
    expect(rent('501')).toBe(Math.round(1_800_000 * 1.5 * 0.92));
    property.buildings[0]!.hasElevator = true;
    expect(rent('501')).toBe(1_800_000 * 1.5);
    const spot = roomsOf(property).find((r) => r.number === '301')!, { room } = spot;
    expect(fairRent(spot, { ...room, level: 10 })).toBeCloseTo(1_800_000 * (1 + 9 * 0.12));
    expect(usualPrices(spot, room)).toEqual({ rent: 1_800_000, electricity: 3800, water: 18_000, service: 100_000 });
  });

  it('xác suất nhận thuê đúng bảng trong PLAN.md', () => {
    expect([0.9, 1, 1.1, 1.3].map((r) => Math.round(acceptance(r) * 100))).toEqual([83, 69, 50, 17]);
  });

  it('tăng giá điện cũng làm phòng đắt hơn mặt bằng', () => {
    const state = start(), spot = rooms(state)[0]!, { room } = spot, people = [person(state)];
    expect(costRatio(spot, room, room.listed, people)).toBeCloseTo(1);
    expect(costRatio(spot, room, { ...room.listed, electricity: 9000 }, people)).toBeGreaterThan(1.1);
  });

  it('cùng cấp, cùng tầng thì mỗi hạng phòng một giá, phòng rộng hơn đắt hơn', () => {
    const state = withDebugTower(start()), place = rooms(state)[0]!, rents = (['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon'] as const).map((size) => usualPrices(place, { size, level: 1 }).rent);
    rents.slice(1).forEach((rent, i) => expect(rent).toBeGreaterThan(rents[i]! * 1.15));
  });

  it('cùng đòi thêm 20% tiền thuê, phòng càng nhỏ càng khó có người nhận', () => {
    const state = withDebugTower(start()), [property] = state.properties;
    const odds = (['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon'] as const).map((size) => {
      const spot = rooms(state).find(({ room }) => room.size === size)!, { room } = spot;
      return acceptance(feltRatio(property!, size, listedRatio(spot, room, { ...room.listed, rent: room.listed.rent * 1.2 })));
    });
    odds.slice(1).forEach((chance, i) => expect(chance).toBeGreaterThan(odds[i]!));
    expect(odds[0]).toBeLessThan(odds.at(-1)! * 0.75);
  });

  it('đổi giá mọi phòng cùng hạng thì hạng khác giữ nguyên', () => {
    const state = withDebugTower(start()), [first] = rooms(state), before = rooms(state).map(({ room }) => room.listed.rent);
    run(state, { type: 'setPrices', roomId: first!.room.id, prices: { ...first!.room.listed, rent: 1_390_000 }, scope: 'size' });
    rooms(state).forEach(({ room }, i) => expect(room.listed.rent).toBe(room.size === 'ratNho' ? 1_390_000 : before[i]));
  });

  it('đổi giá niêm yết không đụng hợp đồng đang chạy; áp dụng tất cả giữ cùng mức giá', () => {
    const { state, spot, contract } = rented();
    run(state, { type: 'setPrices', roomId: spot.room.id, prices: { rent: 900_000, electricity: 3000, water: 15_000, service: 50_000 }, scope: 'all' });
    expect(contract.prices.rent).toBe(1_800_000);
    expect(rooms(state)[1]!.room.listed).toEqual({ rent: 900_000, electricity: 3000, water: 15_000, service: 50_000 });

    const tower = withDebugTower(start()), [first] = rooms(tower);
    run(tower, { type: 'setPrices', roomId: first!.room.id, prices: { ...first!.room.listed, rent: 1_390_000 }, scope: 'all' });
    for (const spot of rooms(tower)) expect(spot.room.listed.rent / fairRent(spot, spot.room)).toBeCloseTo(1.1, 1);
  });

  it('giá âm, lẻ hoặc quá lớn thì bị từ chối', () => {
    const state = start(), { room } = rooms(state)[0]!, before = structuredClone(state);
    for (const bad of [-1, 1.5, NaN, 60_000_000]) expect(execute(state, { type: 'setPrices', roomId: room.id, prices: { ...room.listed, rent: bad }, scope: 'room' }).ok).toBe(false);
    expect(state).toEqual(before);
  });
});

describe('quảng cáo và ứng viên', () => {
  it('khách đang chờ thấy giá niêm yết quá đắt thì bỏ đi trước hẹn, giá đúng thì không', () => {
    const waited = (level: number) => {
      let left = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const state = start(seed), guest = applicant(state, [person(state, { income: 90_000_000 })]);
        for (const { room } of rooms(state)) room.listed.rent = Math.round(room.listed.rent * level);
        live(state);
        if (!state.properties[0]!.applicants.some(({ id }) => id === guest.id)) { left++; expect(state.news.some(({ text }) => text.includes('chê giá phòng cao'))).toBe(true); }
        expect(findProblems(state)).toEqual([]);
      }
      return left;
    };
    expect(waited(1)).toBe(0);
    expect(waited(1.5)).toBeGreaterThan(20);
  });

  it('mua quảng cáo thì trừ tiền, chạy đủ hạn rồi thôi, không mua chồng', () => {
    const state = start(), id = state.properties[0]!.id;
    run(state, { type: 'buyAd', propertyId: id, channelId: 'to-roi' });
    expect(state.cash).toBe(49_700_000);
    for (const channelId of ['to-roi', 'nguoi-quen', 'khong-co']) expect(execute(state, { type: 'buyAd', propertyId: id, channelId }).ok).toBe(false);
    tick(state);
    expect(state.properties[0]!.ads).toHaveLength(1);
    tick(state);
    expect(state.properties[0]!.ads).toHaveLength(0);
    state.cash = 0;
    expect(execute(state, { type: 'buyAd', propertyId: id, channelId: 'to-roi' })).toEqual({ ok: false, reason: 'Không đủ tiền.' });
  });

  it('có quảng cáo thì đông khách hơn, giá cao thì vắng', () => {
    const visitors = (ad: boolean, rent: number) => {
      let count = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const state = start(seed), property = state.properties[0]!;
        for (const { room } of rooms(state)) room.listed.rent = rent;
        for (let i = 0; i < 8; i++) {
          if (ad) execute(state, { type: 'buyAd', propertyId: property.id, channelId: 'hoi-nhom' });
          tick(state);
          count += property.applicants.length;
          property.applicants = [];
        }
      }
      return count;
    };
    const normal = visitors(true, 1_800_000);
    expect(normal).toBeGreaterThan(visitors(false, 1_800_000) * 3);
    expect(normal).toBeGreaterThan(visitors(true, 2_600_000) * 2);
  });

  it('hồ sơ nào cũng hợp lệ, đủ các kiểu hộ', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const state = withDebugTower(start(seed)), property = state.properties[0]!;
      for (let i = 0; i < 12; i++) { execute(state, { type: 'buyAd', propertyId: property.id, channelId: 'trang-dang-tin' }); live(state); }
      expect(findProblems(state)).toEqual([]);
      for (const { people } of property.applicants) {
        kinds.add(`${people.length}${people.some((p) => p.partner) ? ' đôi' : ''}${people.some((p) => p.parentIds.length) ? ' con' : ''}`);
        for (const p of people) if (p.parentIds.length) expect(p.income).toBe(0); else expect(p.income).toBeGreaterThan(0);
      }
    }
    expect([...kinds].sort()).toEqual(['1', '2', '2 con', '2 đôi', '3 đôi con']);
  });

  it('giá hợp lý thì đợt quảng cáo nào cũng có người hỏi, hết hạn thì báo tin', () => {
    const visits = (seed: number, rent: number) => {
      const state = start(seed), property = state.properties[0]!;
      for (const { room } of rooms(state)) room.listed.rent = rent;
      execute(state, { type: 'buyAd', propertyId: property.id, channelId: 'to-roi' });
      const [ad] = property.ads;
      for (let i = 0; i < 2; i++) tick(state);
      expect(state.news.some((n) => n.text === 'Hết hạn quảng cáo: dán tờ rơi.')).toBe(true);
      return ad!.visits;
    };
    const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
    expect(Math.min(...seeds.map((seed) => visits(seed, 1_800_000)))).toBeGreaterThan(0);
    expect(seeds.filter((seed) => visits(seed, 2_700_000) === 0).length).toBeGreaterThan(30);
  });

  it('chỉ dừng game khi có khách ở được phòng đang trống', () => {
    let stops = 0, passes = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const state = start(seed), property = state.properties[0]!;
      execute(state, { type: 'buyAd', propertyId: property.id, channelId: 'trang-dang-tin' });
      tick(state);
      if (!property.applicants.length) continue;
      const suited = property.applicants.some((who) => rooms(state).some(({ room }) => !roomBlocker(room, who)));
      expect(state.news.at(-1)!.stop, `seed ${seed}`).toBe(suited ? 'visitors' : null);
      if (suited) stops++; else passes++;
    }
    expect(stops).toBeGreaterThan(5);
    expect(passes).toBeGreaterThan(0);
  });

  it('chọn theo trọng số và Poisson cho đúng trung bình', () => {
    const rng = createRng(9), count = { a: 0, b: 0 };
    for (let i = 0; i < 4000; i++) count[pickWeighted(rng, 'misc', [['a', 3], ['b', 1]] as const)!]++;
    expect(count.a / 4000).toBeCloseTo(0.75, 1);
    expect(pickWeighted(rng, 'misc', [['a', 0]])).toBeNull();
    let total = 0;
    for (let i = 0; i < 4000; i++) total += poisson(rng, 'misc', 1.5);
    expect(total / 4000).toBeCloseTo(1.5, 1);
  });
});

describe('hợp đồng', () => {
  it('phòng quá chật, cấp thấp, quá ngân sách thì không mời được và không mất lượt', () => {
    const state = start(), { room } = rooms(state)[0]!;
    const couple = [person(state), person(state, { gender: 'nam', look: 'namSinh' })];
    const cases: [Applicant, RegExp][] = [
      [applicant(state, couple), /đủ chỗ cho 1 người lớn/],
      [applicant(state, [person(state)], { minLevel: 3 }), /từ cấp 3/],
      [applicant(state, [person(state, { income: 3_000_000 })]), /quá sức khách/],
    ];
    for (const [who, reason] of cases) {
      expect(offerBlocker(room, who, room.listed)).toMatch(reason);
      expect(execute(state, { type: 'offerContract', applicantId: who.id, roomId: room.id, offer: { prices: room.listed, months: 6, depositMonths: 1 } }).ok).toBe(false);
      expect(who.offersLeft).toBe(2);
    }
  });

  /** Mời khách nhiều tiền vào phòng 201 với giá gấp `level` lần mặt bằng, trả về lời từ chối, hoặc `undefined` nếu ký được. */
  const ask = (state: GameState, who: Applicant, level: number) => {
    const { room } = rooms(state)[0]!;
    const result = run(state, { type: 'offerContract', applicantId: who.id, roomId: room.id, offer: { prices: { ...room.listed, rent: Math.round((room.listed.rent * level) / 1000) * 1000 }, months: 6, depositMonths: 1 } });
    return result.ok ? result.refusal : undefined;
  };
  it('giá đúng mặt bằng thì từ chối hai lần mới đi, giá quá đắt thì thường bỏ đi ngay', () => {
    let twice = 0, walked = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const fair = start(seed), guest = applicant(fair, [person(fair, { income: 90_000_000 })]), first = ask(fair, guest, 1);
      if (first !== undefined) {
        expect(first).toContain('mời thêm 1 lần');
        const second = ask(fair, guest, 1);
        if (second !== undefined) { twice++; expect(second).toContain('tìm chỗ khác'); expect(fair.properties[0]!.applicants).toEqual([]); }
      }
      const dear = start(seed), rich = applicant(dear, [person(dear, { income: 90_000_000 })]);
      if (ask(dear, rich, 3)?.includes('tìm chỗ khác')) walked++;
      expect(rooms(dear)[0]!.room.contract).toBeNull();
    }
    expect(twice).toBeGreaterThan(0);
    expect(walked).toBeGreaterThan(45);
  });

  it('chê đắt thì nói rõ tiền ấy thuê được hạng phòng nào', () => {
    const state = start();
    expect(ask(state, applicant(state, [person(state, { income: 90_000_000 })]), 3)).toMatch(/giá này thuê được Phòng .* ở chỗ khác/);
  });

  it('cọc nhiều, sai thời hạn, giá cao đều làm khách ngại hơn', () => {
    const state = start(), spot = rooms(state)[0]!, who = applicant(state), base = { prices: spot.room.listed, months: 6, depositMonths: 1 };
    const odds = (change: object) => offerChance(spot, who, { ...base, ...change });
    expect(odds({})).toBeCloseTo(0.69, 1);
    expect(odds({ depositMonths: 2 })).toBeLessThan(odds({}));
    expect(odds({ depositMonths: 0 })).toBeGreaterThan(odds({}));
    expect(odds({ months: 12 })).toBeLessThan(odds({}));
    expect(odds({ prices: { ...spot.room.listed, rent: 2_200_000 } })).toBeLessThan(0.35);
  });

  it('ở một tháng: hoá đơn đủ bốn khoản, sổ ghi cả phần chủ trọ trả', () => {
    const { state, spot, contract } = rented();
    expect(state.cash).toBe(economy.startCash);
    for (let i = 0; i < 3; i++) tick(state);
    const estimate = currentBill(contract, state.week);
    expect(estimate.rent).toBe(1_350_000);
    tick(state);
    const bill = contract.lastBill!, [month] = state.ledger;
    expect(bill).toMatchObject({ rent: 1_800_000, service: 100_000, paid: true });
    expect(bill.total).toBe(bill.rent + bill.electricity + bill.water + bill.service);
    expect(Math.abs(bill.total - offerCost(spot.room, contract.prices, tenantsOf(state, contract)))).toBeLessThan(40_000);
    expect(totalIncome(month!)).toBe(bill.total);
    expect(month!.expense).toMatchObject({ landRent: 2_000_000, serviceCost: 40_000, maintenance: 134_000 + 80_000 });
    expect(month!.expense.electricityCost! / bill.electricity).toBeCloseTo(2500 / 3800, 1);
    expect(state.cash).toBe(closingCash(month!));
  });

  it('khách trễ tiền thì ghi nợ, tháng sau trả dồn; đi thì trừ vào cọc', () => {
    const { state, spot, contract } = rented(1, ['hay-tre-tien']);
    contract.weeks = 4;
    while (contract.debt === 0) { contract.weeks = 4; billRoom(state, spot, contract); }
    const owed = contract.debt, income = totalIncome(state.ledger[0]!);
    expect(owed).toBe(1_900_000);
    expect(contract.lastBill!.paid).toBe(false);
    expect(contract.debt).toBe(owed);
    run(state, { type: 'endContract', roomId: spot.room.id });
    expect(totalIncome(state.ledger[0]!) - income).toBe(1_800_000);
    expect(spot.room.contract).toBeNull();
    expect(residents(state)).toEqual([]);
    expect(findProblems(state)).toEqual([]);
  });

  it('chấm dứt sớm thì đền bằng tiền cọc, trừ khi khách nợ từ 2 tháng', () => {
    const { contract } = rented();
    expect(evictionCost(contract)).toBe(1_800_000);
    contract.debt = 3_600_000;
    expect(evictionCost(contract)).toBe(0);
  });

  it('hết hạn: chủ không cho ở tiếp thì trống phòng, khách vui thì ở lại với giá niêm yết mới', () => {
    const { state, spot } = rented();
    run(state, { type: 'setRenewal', roomId: spot.room.id, renew: false });
    live(state, 24);
    expect(spot.room.contract).toBeNull();

    let stayed = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const game = rented();
      game.state.rng = createRng(seed);
      run(game.state, { type: 'setPrices', roomId: game.spot.room.id, prices: { ...game.spot.room.listed, rent: 1_850_000 }, scope: 'room' });
      live(game.state, 24);
      const now = game.spot.room.contract;
      if (now?.id !== game.contract.id) continue;
      stayed++;
      expect(now).toMatchObject({ prices: { rent: 1_850_000 }, startWeek: 24, endWeek: 48 });
    }
    expect(stayed).toBeGreaterThan(12);
    expect(stayed).toBeLessThan(36);
  });

  it('giá đắt làm khách buồn, phàn nàn rồi bỏ đi', () => {
    const { state, spot, contract } = rented();
    contract.prices = { ...contract.prices, rent: 3_600_000 };
    expect(roomFactors(state, spot, contract)).toContainEqual({ label: 'Giá cao hơn mặt bằng', value: -25 });
    contract.minLevel = 3;
    contract.endWeek = 400;
    contract.months = 100;
    for (let i = 0; i < 100 && spot.room.contract; i++) live(state);
    expect(spot.room.contract).toBeNull();
    expect(state.news.map((n) => n.text).join()).toMatch(/phàn nàn[\s\S]*bỏ đi trước hạn, mất tiền cọc/);
    expect(state.ledger.some((m) => m.income.depositKept === 1_800_000)).toBe(true);
  });
});

describe('phá sản', () => {
  const broke = (cash: number) => { const state = start(); book(state, state.properties[0]!, 'ads', state.cash - cash); return state; };

  it('âm tiền 3 lần chốt tháng liên tiếp thì thua, có lãi lại thì đếm từ đầu', () => {
    const state = broke(-1_000_000);
    closeMonth(state);
    closeMonth(state);
    expect(state.finance).toMatchObject({ negativeMonths: 2, status: 'playing' });
    book(state, state.properties[0]!, 'rent', 2_000_000);
    closeMonth(state);
    expect(state.finance.negativeMonths).toBe(0);
    book(state, state.properties[0]!, 'ads', 5_000_000);
    for (let i = 0; i < 3; i++) closeMonth(state);
    expect(state.finance.status).toBe('bankrupt');
    const frozen = structuredClone(state);
    tick(state);
    expect(state).toEqual(frozen);
  });

  it('nợ quá sâu thì thua ngay', () => {
    const state = broke(-21_000_000);
    closeMonth(state);
    expect(state.finance.status).toBe('bankrupt');
  });

  it('vay gia đình một lần, trả góp 12 tháng', () => {
    const state = broke(-1_000_000);
    run(state, { type: 'takeFamilyLoan' });
    expect(state.cash).toBe(29_000_000);
    for (let i = 0; i < 12; i++) closeMonth(state);
    expect(state.finance.loan).toBeNull();
    expect(state.cash).toBe(-1_000_000);
    expect(execute(state, { type: 'takeFamilyLoan' }).ok).toBe(false);
  });
});

describe('chơi dài', () => {
  it('3 năm: đặt giá đúng thì có lãi, hét giá thì phá sản', () => {
    const results = Object.fromEntries(BOTS.map((bot) => [bot.name, Array.from({ length: 12 }, (_, seed) => play(start(seed + 1), bot, 144))]));
    for (const name of ['Thận trọng', 'Đúng giá']) for (const r of results[name]!) expect(r.cash, name).toBeGreaterThan(economy.startCash);
    for (const r of results['Tham lam']!) expect(r.bankruptWeek).not.toBeNull();
    for (const r of results['Phá giá']!) expect(r.cash).toBeLessThan(economy.startCash);
  });

  it('dữ liệu luôn đúng mỗi tuần, lưu giữa chừng rồi chơi tiếp ra cùng kết quả', () => {
    const bot = BOTS[1]!, check = (state: GameState) => expect(findProblems(state)).toEqual([]);
    const state = withDebugTower(start(77));
    play(state, bot, 100, check);
    expect(residents(state).length).toBeGreaterThan(8);
    const loaded = fromJson(toJson(state));
    if (!loaded.ok) throw new Error(loaded.reason);
    play(state, bot, 100, check);
    play(loaded.state, bot, 100);
    expect(loaded.state).toEqual(state);
    expect(pack(state).length * 2).toBeLessThan(60_000);
  });

  it('gộp 12 tháng vào sổ năm không lệch đồng nào', () => {
    const state = start(3);
    play(state, BOTS[1]!, 48);
    const year = mergeMonths(state.ledger.slice(0, 12));
    expect(year.opening + totalIncome(year) - totalExpense(year)).toBe(state.ledger[12]!.opening);
  });
});
