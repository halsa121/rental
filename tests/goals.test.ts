import { describe, expect, it } from 'vitest';
import { frequencyOf, songLength, songNotes } from '../src/audio/score';
import { findGoal, goals } from '../src/data';
import { withDebugTower } from '../src/debug';
import { WEEKS_PER_YEAR } from '../src/sim/clock';
import { sign } from '../src/sim/contracts';
import { checkGoals, goalProgress, monthProfit, wealth } from '../src/sim/goals';
import { findProblems } from '../src/sim/invariants';
import { book } from '../src/sim/ledger';
import { createPerson, depart, markBirth, settleIn, stayStart } from '../src/sim/people';
import { fromJson } from '../src/sim/save';
import { newGame, roomsOf, SAVE_VERSION, takeId, type GameState, type Person } from '../src/sim/state';
import { tick } from '../src/sim/tick';
import { currentStep, STEPS } from '../src/ui/guide';
import { live } from './giup';

const fresh = (seed = 1): GameState => newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });
const tower = (): GameState => withDebugTower(fresh());
const spots = (state: GameState) => roomsOf(state.properties[0]!);
const adult = (state: GameState, age = 30): Person => Object.assign(createPerson(state, 'misc', new Set(), { age, segment: null }), { jobId: 'ke-toan', income: 15_000_000 });
function moveIn(state: GameState, at: number, ...people: Person[]) {
  const spot = spots(state)[at]!;
  sign(state, spot, { id: takeId(state), channelId: 'to-roi', segmentId: 'van-phong', people, minLevel: 1, minUnits: 0.7, months: 12, arrivedWeek: state.week, leaveWeek: state.week + 6, offersLeft: 2 }, { prices: spot.room.listed, months: 12, depositMonths: 1 });
}
const value = (state: GameState, id: string) => goalProgress(state, findGoal(id));

describe('mục tiêu', () => {
  it('ván mới chưa đạt gì', () => {
    const state = fresh();
    checkGoals(state);
    expect(state.goals.done).toEqual({});
    expect(findProblems(state)).toEqual([]);
  });

  it('đạt thì ghi tuần, thưởng một lần, có tin và sổ vẫn khớp', () => {
    const state = tower();
    for (let i = 0; i < 6; i++) moveIn(state, i, adult(state));
    state.week = 1;
    const goal = findGoal('sau-phong');
    checkGoals(state);
    const paid = state.cash;
    expect(state.goals.done[goal.id]).toBe(1);
    expect(state.ledger.at(-1)!.income.goalReward).toBeGreaterThanOrEqual(goal.reward);
    expect(state.news.some(({ text }) => text.includes(goal.name))).toBe(true);
    checkGoals(state);
    expect(state.cash).toBe(paid);
    expect(findProblems(state)).toEqual([]);
  });

  it('lãi tháng không tính tiền xây, tiền vay và tiền thưởng', () => {
    const state = fresh();
    book(state, state.properties[0]!, 'rent', 12_000_000);
    book(state, state.properties[0]!, 'building', 9_000_000);
    book(state, null, 'loan', 30_000_000);
    book(state, null, 'goalReward', 5_000_000);
    book(state, state.properties[0]!, 'ads', 1_000_000);
    expect(monthProfit(state.ledger.at(-1)!)).toBe(11_000_000);
    expect(wealth(state)).toBe(state.cash + 9_000_000);
  });

  it('cả xóm phải vui đủ một năm liền, đứt quãng thì đếm lại', () => {
    const state = tower(), person = adult(state);
    moveIn(state, 0, person);
    const { target } = findGoal('ca-xom-vui');
    person.satisfaction = 90;
    for (let i = 0; i < target - 1; i++) checkGoals(state);
    person.satisfaction = 80;
    checkGoals(state);
    expect(state.goals.happyWeeks).toBe(0);
    expect(state.goals.done['ca-xom-vui']).toBeUndefined();
    person.satisfaction = 90;
    for (let i = 0; i < target; i++) checkGoals(state);
    expect(state.goals.done['ca-xom-vui']).toBeDefined();
  });

  it('ba thế hệ cùng ở, em bé chào đời, và em bé quay lại thuê phòng', () => {
    const state = tower(), old = adult(state, 62), parent = adult(state, 38), child = adult(state, 19);
    for (const [young, elder] of [[parent, old], [child, parent]] as const) { young.parentIds = [elder.id]; elder.childIds = [young.id]; }
    moveIn(state, 0, old);
    moveIn(state, 1, parent);
    expect(value(state, 'ba-the-he')).toBe(2);
    expect(value(state, 'em-be-dau')).toBe(0);
    markBirth(state, child, '201');
    moveIn(state, 2, child);
    expect(value(state, 'ba-the-he')).toBe(3);
    expect(value(state, 'em-be-dau')).toBe(1);
    expect(value(state, 've-lai-xom')).toBe(1);
  });

  it('khách quen: đổi phòng vẫn tính tiếp, dọn đi rồi quay lại thì tính lại', () => {
    const state = tower(), person = adult(state);
    moveIn(state, 0, person);
    state.week = 5 * WEEKS_PER_YEAR;
    settleIn(state, person, '202');
    expect(stayStart(person)).toBe(0);
    expect(value(state, 'hai-muoi-nam')).toBe(5);
    depart(state, [person]);
    state.week = 6 * WEEKS_PER_YEAR;
    settleIn(state, person, '201');
    expect(stayStart(person)).toBe(6 * WEEKS_PER_YEAR);
  });

  it('toà kín khách phải đủ ô, đủ người', () => {
    const state = tower(), rooms = spots(state);
    rooms.slice(1).forEach((_, i) => moveIn(state, i + 1, adult(state)));
    expect(value(state, 'toa-nha-kin')).toBe(0);
    moveIn(state, 0, adult(state));
    expect(value(state, 'toa-nha-kin')).toBe(state.properties[0]!.buildings[0]!.floors.length);
  });

  it('đã phá sản thì không trao thưởng', () => {
    const state = tower();
    state.finance.status = 'bankrupt';
    const { cash } = state;
    tick(state);
    expect(state.finance.status).toBe('bankrupt');
    expect(state.cash).toBe(cash);
    expect(state.goals.done).toEqual({});
  });

  it('đọc được file lưu bản 8, việc đã làm được thì tuần sau nhận thưởng', () => {
    const { goals: _goals, ...old } = tower();
    const loaded = fromJson(JSON.stringify({ ...old, version: 8 }));
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.state.version).toBe(SAVE_VERSION);
    expect(loaded.state.goals).toEqual({ done: {}, happyWeeks: 0 });
    live(loaded.state);
    expect(loaded.state.goals.done['hai-tang']).toBe(1);
    expect(findProblems(loaded.state)).toEqual([]);
  });

  it('phát hiện mục tiêu lạ trong ván', () => {
    const state = fresh();
    state.goals.done['khong-co'] = 0;
    expect(findProblems(state).join()).toMatch(/Mục tiêu khong-co/);
  });

  it('mã không trùng', () => expect(new Set(goals.map(({ id }) => id)).size).toBe(goals.length));
});

describe('hướng dẫn', () => {
  const at = (state: GameState, seen: string[] = []) => STEPS[currentStep(state, state.properties[0]!, new Set(seen))]?.title;
  it('đi đúng thứ tự theo ván, và quay lại khi khách bỏ đi', () => {
    const state = tower(), [property] = state.properties, start = fresh();
    expect(at(start)).toBe('Tìm khách');
    property!.ads.push({ channelId: 'to-roi', endWeek: 2, visits: 0 });
    expect(at(state)).toBe('Cho thời gian chạy');
    const asking = (minLevel: number) => ({ id: takeId(state), channelId: 'to-roi', segmentId: 'van-phong', people: [adult(state)], minLevel, minUnits: 0.7, months: 12, arrivedWeek: 0, leaveWeek: 6, offersLeft: 2 });
    property!.applicants = [asking(9)];
    expect(at(state)).toBe('Cho thời gian chạy');
    property!.applicants = [asking(1)];
    expect(at(state)).toBe('Ký hợp đồng');
    property!.applicants = [];
    property!.ads = [];
    expect(at(state)).toBe('Tìm khách');
    moveIn(state, 0, adult(state));
    expect(at(state)).toBe('Chờ tiền nhà');
    book(state, property!, 'rent', 1_000_000);
    expect(at(state)).toBe('Xem lãi lỗ');
    expect(at(state, ['so'])).toBe('Hỏi thăm khách');
    expect(at(state, ['so', 'phong', 'muc-tieu'])).toBeUndefined();
  });
  it('bước xây phòng ghi rõ còn thiếu bao nhiêu', () => {
    const state = fresh();
    state.cash = 0;
    expect(STEPS.at(-1)!.text(state, state.properties[0]!)).toMatch(/còn thiếu [\d.]+đ/);
  });
});

describe('nhạc', () => {
  it('đúng cao độ, nốt nào cũng nằm trong bài và xếp theo thứ tự', () => {
    expect(frequencyOf('a4')).toBeCloseTo(440);
    expect(frequencyOf('c5')).toBeCloseTo(523.25, 1);
    expect(() => frequencyOf('h2')).toThrow();
    songNotes.forEach((note, i) => {
      expect(note.at + note.length).toBeLessThanOrEqual(songLength + 1);
      expect(note.at).toBeGreaterThanOrEqual(songNotes[i - 1]?.at ?? 0);
    });
  });
});
