import { describe, expect, it } from 'vitest';
import { BUILDERS, play } from '../scripts/bot';
import { economy, events, findEvent, floors, seasons, type GameEvent } from '../src/data';
import { dateOf, monthIndex, WEEKS_PER_YEAR } from '../src/sim/clock';
import { execute } from '../src/sim/commands';
import { choiceBlocker, eventDemand, fillText, outlook, startEvent, targetsOf } from '../src/sim/events';
import { findProblems } from '../src/sim/invariants';
import { closingCash } from '../src/sim/ledger';
import { roomFactors } from '../src/sim/satisfaction';
import { fromJson, toJson } from '../src/sim/save';
import { newGame, roomsOf, splitHousehold, tenantsOf, type GameState } from '../src/sim/state';
import { tick } from '../src/sim/tick';
import { changeWeather, seasonOf } from '../src/sim/weather';
import { live } from './giup';

const start = (seed = 1): GameState => newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });

/** Khu trọ đã chơi 8 năm, đủ kiểu phòng và gia đình. */
const grown = (() => {
  const state = start(3);
  play(state, BUILDERS.find(({ name }) => name === 'Pha trộn')!, 8 * WEEKS_PER_YEAR);
  state.pending = [];
  state.properties[0]!.modifiers = [];
  state.properties[0]!.buildings[0]!.hasElevator = true;
  return state;
})();

/** Bản sao của khu trọ trên, chỉnh cho đủ điều kiện của sự kiện. */
function stage(event: GameEvent): GameState {
  const state = structuredClone(grown), property = state.properties[0]!, rooms = roomsOf(property).filter(({ room }) => room.contract);
  const moveTo = (fits: (week: number) => boolean) => { while (!fits(state.week)) state.week++; };
  moveTo((week) => { const { month, weekOfYear } = dateOf(week); return (!event.months || event.months.includes(month)) && (!event.weeksOfYear || (weekOfYear >= event.weeksOfYear[0] && weekOfYear <= event.weeksOfYear[1])); });
  state.ledger = [{ month: monthIndex(state.week), opening: state.cash, income: {}, expense: {}, shares: {} }];
  for (const { room } of rooms) room.contract!.endWeek = state.week + 24;
  if (event.weathers) property.weather = event.weathers[0]!;
  if (event.electricityAbove !== undefined) rooms[0]!.room.contract!.prices.electricity = event.electricityAbove + 1000;
  if (event.room?.debt) rooms[0]!.room.contract!.debt = 2_000_000;
  if (event.room?.person === 'freshman') {
    const family = rooms.map(({ room }) => splitHousehold(tenantsOf(state, room.contract!))).find(({ children }) => children.length)!;
    Object.assign(family.children[0]!, { birthWeek: state.week - 18 * WEEKS_PER_YEAR, jobId: 'sinh-vien', income: 5_000_000 });
    for (const parent of family.adults) parent.birthWeek = Math.min(parent.birthWeek, state.week - 40 * WEEKS_PER_YEAR);
  }
  if (event.room?.person === 'newlywed') {
    const pair = rooms.map(({ room }) => tenantsOf(state, room.contract!)).find((people) => people[0]!.partner && people.some((p) => p.id === people[0]!.partner!.id))!;
    for (const p of pair.filter((x) => x.partner)) Object.assign(p, { partner: { ...p.partner!, married: true, since: state.week }, history: [{ week: state.week, text: 'Kết hôn.' }] });
  }
  if (event.room?.freeAdult && !targetsOf(state, property, event).length) for (const { room } of rooms) room.level = floors.maxRoomLevel;
  return state;
}

describe('dữ liệu sự kiện', () => {
  it('có 34 sự kiện, mỗi sự kiện 2-3 cách, luôn có cách không tốn tiền', () => {
    expect(events).toHaveLength(34);
    for (const { choices } of events) {
      expect(choices.length).toBeGreaterThanOrEqual(2);
      expect(new Set(choices.map(({ label }) => label)).size).toBe(choices.length);
    }
  });
});

describe('mỗi sự kiện chạy đủ mọi lựa chọn', () => {
  it.each(events.map((event) => [event.title, event] as const))('%s', (_title, event) => {
    const base = stage(event), property = base.properties[0]!, targets = targetsOf(base, property, event);
    expect(targets.length, 'phải có nơi xảy ra').toBeGreaterThan(0);
    startEvent(base, property, event, targets[0]!);
    expect(base.pending).toHaveLength(1);
    expect(findProblems(base)).toEqual([]);
    expect(fillText(base, base.pending[0]!, event.text)).not.toMatch(/[{}]|undefined| {2}/);
    // Lưu lúc đang chờ quyết định rồi mở lại vẫn còn nguyên
    const saved = fromJson(toJson(base));
    expect(saved.ok && saved.state).toEqual(base);

    event.choices.forEach((choice, index) => {
      const { sure, risk } = outlook(base, base.pending[0]!, choice), endings = new Set<string>();
      expect([...sure, ...(risk ? [...risk.win, ...risk.lose] : [])].join()).not.toMatch(/undefined|NaN|phòng (,|$)/);
      const wanted = choice.effects.some((effect) => effect.type === 'gamble') ? 2 : 1;
      for (let seed = 0; seed < 60 && endings.size < wanted; seed++) {
        const state = structuredClone(base);
        state.rng.events = seed * 7919;
        expect(execute(state, { type: 'chooseEvent', choice: index, remember: false })).toEqual({ ok: true });
        endings.add(state.news.at(-1)!.text);
        expect(state.pending).toEqual([]);
        expect(findProblems(state)).toEqual([]);
        expect(closingCash(state.ledger.at(-1)!)).toBe(state.cash);
        live(state, 4);
        expect(findProblems(state)).toEqual([]);
      }
      expect(endings.size, `${choice.label}: đủ các kết cục`).toBe(wanted);
    });
  });
});

describe('quy tắc sự kiện', () => {
  const waiting = (id: string): GameState => { const event = findEvent(id), state = stage(event); startEvent(state, state.properties[0]!, event, targetsOf(state, state.properties[0]!, event)[0]!); return state; };

  it('còn sự kiện chờ thì thời gian đứng yên', () => {
    const state = waiting('tac-cong'), before = structuredClone(state);
    tick(state);
    expect(state).toEqual(before);
  });

  it('dặn cách xử lý rồi thì lần sau tự làm, quên đi thì lại hỏi, hết tiền thì hỏi', () => {
    const state = waiting('tac-cong'), property = state.properties[0]!, event = findEvent('tac-cong'), target = { side: null, roomId: null, personId: null };
    execute(state, { type: 'chooseEvent', choice: 0, remember: true });
    startEvent(state, property, event, target);
    expect(state.pending).toEqual([]);
    expect(state.news.at(-1)!.stop).toBeNull();
    const poor = structuredClone(state);
    poor.ledger.at(-1)!.opening -= poor.cash;
    poor.cash = 0;
    startEvent(poor, poor.properties[0]!, event, target);
    expect(poor.pending).toHaveLength(1);
    expect(choiceBlocker(poor, poor.pending[0]!, event.choices[0]!)).toBe('Không đủ tiền.');
    expect(execute(poor, { type: 'chooseEvent', choice: 0, remember: false }).ok).toBe(false);
    expect(poor.pending).toHaveLength(1);
    expect(execute(state, { type: 'forgetHabit', eventId: 'tac-cong' }).ok).toBe(true);
    expect(execute(state, { type: 'forgetHabit', eventId: 'tac-cong' }).ok).toBe(false);
    startEvent(state, property, event, target);
    expect(state.pending).toHaveLength(1);
  });

  it('đuổi khách trong lúc sự kiện đang chờ thì vẫn xử lý được', () => {
    for (const id of ['hong-ong-nuoc', 'mat-viec', 'tra-phong-som', 'o-ghep']) for (const choice of [0, 1, 2]) {
      const state = waiting(id);
      expect(execute(state, { type: 'endContract', roomId: state.pending[0]!.roomId! }).ok).toBe(true);
      expect(findProblems(state)).toEqual([]);
      expect(execute(state, { type: 'chooseEvent', choice, remember: false }).ok).toBe(true);
      expect(findProblems(state)).toEqual([]);
    }
  });

  it('dư âm có hạn: làm đường thì ít khách, hết hạn thì trở lại như cũ', () => {
    const state = waiting('lam-duong'), property = state.properties[0]!;
    execute(state, { type: 'chooseEvent', choice: 2, remember: false });
    expect(eventDemand(property)).toBe(0.6);
    live(state, 7);
    expect(property.modifiers.some(({ eventId }) => eventId === 'lam-duong')).toBe(false);
  });

  it('dư âm cộng dồn không vượt khung', () => {
    const state = structuredClone(grown), property = state.properties[0]!, spot = roomsOf(property).find(({ room }) => room.contract)!;
    for (let i = 0; i < 5; i++) property.modifiers.push({ eventId: 'tac-cong', roomIds: null, mood: -8, demand: 1, scene: null, endWeek: state.week + 4 });
    const total = roomFactors(state, spot, spot.room.contract!).filter(({ label }) => label === 'Tắc cống').reduce((sum, { value }) => sum + value, 0);
    expect(total).toBe(economy.satisfaction.eventRange[0]);
  });
});

describe('mùa và thời tiết', () => {
  it('miền Nam mưa nhiều tháng 5 tới 11, khô tháng 12 tới 4, không bao giờ rét', () => {
    const state = start(9), property = state.properties[0]!, rainy = { mua: 0, kho: 0 };
    for (state.week = 0; state.week < 100 * WEEKS_PER_YEAR; state.week++) {
      changeWeather(state, property);
      const season = seasonOf(property, state.week);
      expect(season.id).toBe(dateOf(state.week).month >= 5 && dateOf(state.week).month < 12 ? 'mua' : 'kho');
      expect(season.weathers[property.weather]).toBeGreaterThan(0);
      if (seasons.weathers[property.weather].wet) rainy[season.id as 'mua' | 'kho']++;
    }
    expect(rainy.mua / (100 * 28)).toBeGreaterThan(0.4);
    expect(rainy.kho / (100 * 20)).toBeLessThan(0.08);
  });

  it('mưa làm ướt đồ ở khu giặt chung chưa có mái, phòng giặt riêng thì không sao', () => {
    const state = structuredClone(grown), property = state.properties[0]!, rooms = roomsOf(property).filter(({ room }) => room.contract);
    const shared = rooms.find(({ floor, room }) => floor.laundryLevel !== null && !floors.roomSizes[room.size].hasPrivateLaundry)!, own = rooms.find(({ room }) => floors.roomSizes[room.size].hasPrivateLaundry)!;
    const isWet = (spot: typeof shared) => roomFactors(state, spot, spot.room.contract!).some(({ label }) => label === 'Đồ phơi bị ướt');
    property.weather = 'mua';
    shared.floor.laundryLevel = floors.sharedLaundry.coveredFrom - 1;
    expect([isWet(shared), isWet(own)]).toEqual([true, false]);
    shared.floor.laundryLevel = floors.sharedLaundry.coveredFrom;
    expect(isWet(shared)).toBe(false);
    shared.floor.laundryLevel = 1;
    property.weather = 'dep';
    expect(isWet(shared)).toBe(false);
  });

  it('trời nóng thì tốn điện hơn', () => {
    const used = (weather: 'nong' | 'mua') => { const state = structuredClone(grown), property = state.properties[0]!; property.weather = weather; for (const { room } of roomsOf(property)) if (room.contract) Object.assign(room.contract, { kwh: 0, weeks: 0 }); if ((state.week + 1) % 4 === 0) state.week--; tick(state); return roomsOf(property).reduce((sum, { room }) => sum + (room.contract?.kwh ?? 0), 0); };
    expect(used('nong')).toBeGreaterThan(used('mua') * 1.1);
  });
});
