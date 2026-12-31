import { describe, expect, it } from 'vitest';
import { life } from '../src/data';
import { withDebugTower } from '../src/debug';
import { createPerson, befriend, residents } from '../src/sim/people';
import { ageOf, WEEKS_PER_YEAR } from '../src/sim/clock';
import { evict, sign } from '../src/sim/contracts';
import { describeHousehold } from '../src/sim/applicants';
import { hasCrib } from '../src/sim/home';
import { findProblems } from '../src/sim/invariants';
import { forgetStrangers, liveLives } from '../src/sim/lifecycle';
import { roomFactors } from '../src/sim/satisfaction';
import { fromJson } from '../src/sim/save';
import { newGame, roomsOf, takeId, tenantsOf, type Applicant, type GameState, type Person } from '../src/sim/state';
import { live } from './giup';

/** Toà 6 tầng đủ kiểu phòng: 301-306 nhỏ, 403-404 vừa (một phòng ngủ phụ), 701-702 lớn (hai phòng ngủ phụ). */
const start = (seed = 1): GameState => withDebugTower(newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }));
const room = (state: GameState, number: string) => roomsOf(state.properties[0]!).find((spot) => spot.number === number)!;
const person = (state: GameState, age = 28, gender: 'nam' | 'nu' = 'nam'): Person =>
  Object.assign(createPerson(state, 'misc', new Set(), { age, gender, segment: null }), age >= 18 ? { jobId: 'ke-toan', income: 15_000_000 } : {});
const applicant = (state: GameState, people: Person[]): Applicant => ({ id: takeId(state), channelId: 'to-roi', segmentId: 'sinh-vien', people, minLevel: 1, minUnits: 0.7, months: 12, arrivedWeek: state.week, leaveWeek: state.week + 6, offersLeft: 2 });
function moveIn(state: GameState, number: string, ...people: Person[]) {
  const spot = room(state, number);
  sign(state, spot, applicant(state, people), { prices: spot.room.listed, months: 12, depositMonths: 1 });
  return spot.room.contract!;
}
/** Bố, mẹ và các con ở độ tuổi này. */
function family(state: GameState, ...ages: number[]) {
  const eldest = Math.max(0, ...ages), father = person(state, Math.max(38, eldest + 24)), mother = person(state, Math.max(36, eldest + 22), 'nu');
  father.partner = { id: mother.id, married: true, since: -200 };
  mother.partner = { id: father.id, married: true, since: -200 };
  const kids = ages.map((age) => { const kid = person(state, age); kid.parentIds = [father.id, mother.id]; father.childIds.push(kid.id); mother.childIds.push(kid.id); return kid; });
  return { father, mother, kids, all: [father, mother, ...kids] };
}
const week = (state: GameState) => { state.week++; for (const { room: r } of roomsOf(state.properties[0]!)) if (r.contract) r.contract.endWeek = state.week + 40; liveLives(state); };
const problems = (state: GameState) => findProblems({ ...state, ledger: [{ ...state.ledger[0]!, month: Math.floor(state.week / 4) }] });
const news = (state: GameState) => state.news.map(({ text }) => text).join('\n');

describe('phòng cho con', () => {
  it('mới sinh thì có nôi trong phòng bố mẹ, đủ tuổi thì được mua giường và có phòng riêng', () => {
    const state = start(2), { all, mother } = family(state), contract = moveIn(state, '403', ...all);
    mother.birthWeek = -24 * WEEKS_PER_YEAR;
    expect(hasCrib(state, contract)).toBe(false);
    for (let i = 0; i < 600 && !mother.childIds.length; i++) week(state);
    const child = state.people[mother.childIds[0]!]!;
    expect(news(state)).toMatch(/có em bé mới sinh: .*\. Bố mẹ đang đi mua nôi\./);
    expect(hasCrib(state, contract)).toBe(true);
    while (ageOf(child.birthWeek, state.week + 1) < life.ownRoom.from) { week(state); expect(child.bedroom).toBeNull(); }
    week(state);
    expect(child.bedroom).toBe(0);
    expect(hasCrib(state, contract)).toBe(false);
    expect(news(state)).toMatch(/mua giường, trang trí phòng riêng cho con/);
    expect(child.history.at(-1)!.text).toBe('Có phòng ngủ riêng.');
    expect(problems(state)).toEqual([]);
  });

  it('dọn tới cùng con lớn thì con có phòng ngay mà không phải đi mua', () => {
    const state = start(), { all, kids } = family(state, 6, 9);
    moveIn(state, '701', ...all);
    // Đứa lớn chọn trước
    expect(kids.map((kid) => kid.bedroom)).toEqual([1, 0]);
    expect(news(state)).not.toMatch(/mua giường/);
    expect(problems(state)).toEqual([]);
  });

  it('hết phòng ngủ phụ thì ngủ cùng bố mẹ, anh chị ra riêng thì được phòng', () => {
    const state = start(), { all, kids: [big, small] } = family(state, 24, 6);
    const contract = moveIn(state, '701', ...all);
    // Căn Lớn có hai phòng phụ, nên lấp bớt một phòng để thử
    small!.bedroom = null;
    big!.bedroom = 0;
    const cot = moveIn(state, '304', person(state));
    expect(tenantsOf(state, cot)[0]!.bedroom).toBeNull();
    for (let i = 0; i < 200 && contract.tenantIds.includes(big!.id); i++) week(state);
    expect(big!.bedroom).toBeNull();
    expect(small!.bedroom).toBe(1);
    expect(problems(state)).toEqual([]);
  });

  it('dọn đi thì trả lại phòng riêng', () => {
    const state = start(), { all, kids } = family(state, 8), spot = room(state, '403');
    evict(state, spot, moveIn(state, '403', ...all));
    expect(kids[0]!.bedroom).toBeNull();
    expect(findProblems(state)).toEqual([]);
  });

  it('phát hiện hai con một phòng, và người lớn chiếm phòng con', () => {
    const state = start(), { all, kids, father } = family(state, 6, 9);
    moveIn(state, '701', ...all);
    kids[0]!.bedroom = 0;
    expect(findProblems(state).join()).toMatch(/Phòng 701 chia phòng ngủ riêng sai/);
    kids[0]!.bedroom = null;
    father.bedroom = 1;
    expect(findProblems(state).join()).toMatch(/Phòng 701 chia phòng ngủ riêng sai/);
  });
});

describe('bạn bè', () => {
  const pals = (state: GameState, count: number) => { const group = Array.from({ length: count }, () => person(state, 20)); for (const a of group) for (const b of group) befriend(a, b); return group; };

  it('nhóm bạn thuê chung một phòng, ở chung thì vui hơn', () => {
    const state = start(), group = pals(state, 2), who = applicant(state, group);
    expect(describeHousehold(who)).toBe('Sinh viên, 2 người bạn ở chung');
    const contract = moveIn(state, '403', ...group), factor = () => roomFactors(state, room(state, '403'), contract).find(({ label }) => /bạn/.test(label));
    expect(group[0]!.friendIds).toEqual([group[1]!.id]);
    expect(group[0]!.history.at(-1)!.text).toBe(`Thuê chung phòng với bạn là ${group[1]!.name}.`);
    expect(factor()).toEqual({ label: 'Ở chung với bạn', value: 4 });
    expect(findProblems(state)).toEqual([]);
  });

  it('người độc thân rủ bạn về ở chung khi phòng còn chỗ, người cùng xóm thì kết bạn', () => {
    const state = start(6), host = person(state, 22), contract = moveIn(state, '403', host);
    const full = moveIn(state, '201', person(state, 23)), near = residents(state).find((p) => full.tenantIds.includes(p.id))!;
    for (let i = 0; i < 2000 && contract.tenantIds.length < 2 && !host.partner; i++) week(state);
    expect(contract.tenantIds).toHaveLength(2);
    expect(news(state)).toMatch(/rủ bạn là .* về ở chung/);
    expect(host.friendIds).toContain(contract.tenantIds[1]);
    // Phòng 201 cấp 1 chỉ đủ một người
    expect(full.tenantIds).toHaveLength(1);
    for (let i = 0; i < 1000 && !/Kết bạn/.test(near.history.map(({ text }) => text).join()); i++) week(state);
    expect(near.history.map(({ text }) => text).join()).toMatch(/Kết bạn với .* phòng \d+/);
    expect(problems(state)).toEqual([]);
  });

  it('có phòng cho ba người lớn thì có nhóm ba người bạn tới hỏi', () => {
    const groups = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const state = start(seed);
      for (const { room: r } of roomsOf(state.properties[0]!)) r.level = 5;
      for (let i = 0; i < 30; i++) {
        live(state);
        for (const { people } of state.properties[0]!.applicants) if (people[0]!.friendIds.length) groups.add(people.length);
      }
      expect(findProblems(state)).toEqual([]);
    }
    expect([...groups].sort()).toEqual([2, 3]);
  });

  it('bạn đã đi xa lâu thì quên, không còn mã người không có thật', () => {
    const state = start(), [a, b] = pals(state, 2) as [Person, Person];
    moveIn(state, '403', a);
    const contract = moveIn(state, '404', b);
    evict(state, room(state, '404'), contract);
    state.week += life.forgetAfterWeeks + 1;
    forgetStrangers(state);
    // Vẫn còn người nhớ
    expect(a.friendIds).toEqual([b.id]);
    evict(state, room(state, '403'), room(state, '403').room.contract!);
    state.week += life.forgetAfterWeeks + 1;
    forgetStrangers(state);
    expect(state.people).toEqual({});
  });

  it('file lưu bản 9: người lớn ở chung mà không phải người nhà thì thành bạn, con lớn có phòng riêng từ tuần sau', () => {
    const state = start(), group = pals(state, 2), { all, kids: [kid], father } = family(state, 7);
    moveIn(state, '403', ...group);
    moveIn(state, '404', ...all);
    const strip = ({ friendIds: _f, bedroom: _b, ...rest }: Person) => rest;
    const loaded = fromJson(JSON.stringify({ ...state, version: 9, people: Object.fromEntries(Object.entries(state.people).map(([id, p]) => [id, strip(p)])) }));
    if (!loaded.ok) throw new Error(loaded.reason);
    const { people } = loaded.state;
    expect(people[group[0]!.id]!.friendIds).toEqual([group[1]!.id]);
    expect(people[father.id]!.friendIds).toEqual([]);
    expect(people[kid!.id]!.bedroom).toBeNull();
    live(loaded.state);
    expect(people[kid!.id]!.bedroom).toBe(0);
  });
});
