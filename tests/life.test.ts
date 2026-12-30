import { describe, expect, it } from 'vitest';
import { life } from '../src/data';
import { withDebugTower } from '../src/debug';
import { ageOf, WEEKS_PER_YEAR } from '../src/sim/clock';
import { execute } from '../src/sim/commands';
import { sign } from '../src/sim/contracts';
import { findProblems } from '../src/sim/invariants';
import { deathChance, forgetStrangers, liveLives } from '../src/sim/lifecycle';
import { createPerson, findPerson } from '../src/sim/people';
import { roomFactors } from '../src/sim/satisfaction';
import { newGame, roomsOf, takeId, type Applicant, type GameState, type Person } from '../src/sim/state';

/** Toà 6 tầng đủ kiểu phòng, chưa có ai: 201-209 rất nhỏ, 301-306 nhỏ, 403-404 vừa, 701-702 lớn. */
const start = (seed = 1): GameState => withDebugTower(newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }));
const room = (state: GameState, number: string) => roomsOf(state.properties[0]!).find((spot) => spot.number === number)!;
const person = (state: GameState, more: Partial<Person> & { age?: number } = {}): Person => {
  const { age = 25, gender = 'nam', ...rest } = more;
  const made = createPerson(state, 'misc', new Set(), { age, gender, segment: null });
  return Object.assign(made, { jobId: 'ke-toan', income: 15_000_000 }, rest);
};
function moveIn(state: GameState, number: string, ...people: Person[]) {
  const spot = room(state, number);
  const applicant: Applicant = { id: takeId(state), channelId: 'to-roi', segmentId: 'van-phong', people, minLevel: 1, minUnits: 0.7, months: 12, arrivedWeek: state.week, leaveWeek: state.week + 6, offersLeft: 2 };
  sign(state, spot, applicant, { prices: spot.room.listed, months: 12, depositMonths: 1 });
}
function pair(a: Person, b: Person, married: boolean, since = -WEEKS_PER_YEAR * 2): void {
  a.partner = { id: b.id, married, since };
  b.partner = { id: a.id, married, since };
}
function parentOf(child: Person, ...parents: Person[]): void {
  child.parentIds = parents.map((p) => p.id);
  for (const parent of parents) parent.childIds.push(child.id);
}
/** Sống từng tuần, không hết hạn hợp đồng, tới khi `done`. */
function until(state: GameState, done: () => boolean, years = 40): void {
  for (let i = 0; i < years * WEEKS_PER_YEAR && !done(); i++) {
    state.week++;
    for (const { room: r } of roomsOf(state.properties[0]!)) if (r.contract) r.contract.endWeek = state.week + 40;
    liveLives(state);
    expect(findProblems({ ...state, ledger: [{ ...state.ledger[0]!, month: Math.floor(state.week / 4) }] })).toEqual([]);
  }
  expect(done()).toBe(true);
}
const news = (state: GameState) => state.news.map(({ text }) => text).join('\n');

describe('yêu và cưới', () => {
  it('hai người độc thân trong xóm yêu nhau, một năm sau mới cưới và về ở chung', () => {
    const state = start(3), a = person(state), b = person(state, { gender: 'nu', age: 24 });
    moveIn(state, '403', a);
    moveIn(state, '201', b);
    let since = 0;
    // Có khi yêu người ngoài trước, nên ép thành đôi để thử chuyện cưới
    pair(a, b, false, state.week);
    since = state.week;
    until(state, () => a.partner!.married);
    expect(state.week - since).toBeGreaterThanOrEqual(life.marry.afterWeeks);
    // Phòng 201 cấp 1 chỉ đủ một người nên về phòng 403
    expect(room(state, '403').room.contract!.tenantIds.sort()).toEqual([a.id, b.id].sort());
    expect(room(state, '201').room.contract).toBeNull();
    expect(news(state)).toMatch(/đã cưới, về ở chung phòng 403/);
    expect(b.history.at(-1)!.text).toBe('Dọn vào phòng 403.');
  });

  it('chỉ yêu người hợp tuổi, khác giới, không phải họ hàng', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const state = start(seed), father = person(state, { age: 44 }), daughter = person(state, { age: 20, gender: 'nu' }), old = person(state, { age: 70, gender: 'nu' });
      parentOf(daughter, father);
      moveIn(state, '701', father, daughter);
      moveIn(state, '702', old);
      until(state, () => father.partner !== null || ageOf(father.birthWeek, state.week) > 46 || father.status !== 'dangO', 3);
      expect(old.partner).toBeNull();
      if (father.partner) expect(father.partner.id).not.toBe(daughter.id);
    }
  });

  it('không phòng nào đủ chỗ thì đôi mới cưới lên đầu hàng chờ thuê phòng', () => {
    const state = start(4), a = person(state), b = person(state, { gender: 'nu', age: 24 });
    moveIn(state, '201', a);
    moveIn(state, '202', b);
    pair(a, b, false);
    until(state, () => a.partner!.married);
    const [first] = state.properties[0]!.applicants;
    expect(first!.people.map((p) => p.id)).toEqual([a.id, b.id]);
    expect([room(state, '201').room.contract, room(state, '202').room.contract]).toEqual([null, null]);
    expect(state.people[a.id]).toBeUndefined();
    expect(findPerson(state, a.id)).toBe(a);
    // Chủ trọ duyệt thì vào phòng mới
    state.ledger[0]!.month = Math.floor(state.week / 4);
    const spot = room(state, '403');
    sign(state, spot, first!, { prices: spot.room.listed, months: 12, depositMonths: 1 });
    expect([a.status, b.status]).toEqual(['dangO', 'dangO']);
    expect(findProblems(state)).toEqual([]);
  });

  it('chủ trọ không nhận thì đôi mới cưới dọn đi, vẫn xem lại được', () => {
    const state = start(4), a = person(state), b = person(state, { gender: 'nu', age: 24 });
    moveIn(state, '201', a);
    moveIn(state, '202', b);
    pair(a, b, false);
    until(state, () => a.partner!.married);
    expect(execute(state, { type: 'dismissApplicant', applicantId: state.properties[0]!.applicants[0]!.id })).toEqual({ ok: true });
    expect([state.people[a.id]!.status, state.people[b.id]!.status]).toEqual(['daChuyenDi', 'daChuyenDi']);
    expect(news(state)).toMatch(/không thuê được phòng nên đã dọn đi/);
  });

  it('hết phòng trống thì đôi mới cưới dọn đi ngay', () => {
    const state = start(4), a = person(state), b = person(state, { gender: 'nu', age: 24 });
    for (const floor of state.properties[0]!.buildings[0]!.floors) if (floor.level > 2) floor.slots = floor.slots.map((r, i) => (i < 2 ? r : null));
    moveIn(state, '201', a);
    moveIn(state, '202', b);
    for (const spot of roomsOf(state.properties[0]!)) if (!spot.room.contract && spot.floor.level > 2) moveIn(state, spot.number, person(state, { age: 50 }));
    pair(a, b, false);
    until(state, () => a.partner!.married);
    expect(a.status).toBe('daChuyenDi');
    expect(news(state)).toMatch(/khu trọ không còn phòng trống nào hợp/);
  });

  it('con riêng đi theo khi bố hoặc mẹ cưới', () => {
    const state = start(5), a = person(state, { age: 36 }), kid = person(state, { age: 8, jobId: null, income: 0 }), b = person(state, { gender: 'nu', age: 34 });
    parentOf(kid, a);
    moveIn(state, '301', a, kid);
    moveIn(state, '701', b);
    pair(a, b, false);
    until(state, () => a.partner!.married);
    expect(new Set(room(state, '701').room.contract!.tenantIds)).toEqual(new Set([a.id, kid.id, b.id]));
  });
});

describe('con cái', () => {
  const family = (state: GameState, number = '701') => {
    const father = person(state, { age: 27 }), mother = person(state, { gender: 'nu', age: 25 });
    pair(father, mother, true);
    moveIn(state, number, father, mother);
    return { father, mother };
  };

  it('vợ chồng sinh con cách nhau ít nhất một năm và không quá sức chứa', () => {
    const state = start(2), { father, mother } = family(state);
    until(state, () => mother.childIds.length === 2);
    const [first, second] = mother.childIds.map((id) => state.people[id]!);
    expect(second!.birthWeek - first!.birthWeek).toBeGreaterThanOrEqual(life.birth.gapWeeks);
    expect(father.childIds).toEqual(mother.childIds);
    expect(first!.name.split(' ')[0]).toBe(father.name.split(' ')[0]);
    expect(first!.history[0]!.text).toBe('Chào đời ở phòng 701.');
    for (let i = 0; i < 200; i++) { state.week++; liveLives(state); }
    expect(mother.childIds).toHaveLength(2);
  });

  it('người yêu chưa cưới thì chưa có con', () => {
    const state = start(2), a = person(state, { age: 18 }), b = person(state, { gender: 'nu', age: 18 });
    pair(a, b, false, 0);
    moveIn(state, '701', a, b);
    until(state, () => a.partner!.married);
    expect(b.childIds).toEqual([]);
  });

  it('con lớn lên thì đổi hình, học hoặc đi làm từ 18 tuổi, và ra riêng trước 26 tuổi', () => {
    const state = start(6), father = person(state, { age: 40 }), kid = person(state, { age: 10, jobId: null, income: 0, look: 'beTrai' });
    parentOf(kid, father);
    moveIn(state, '701', father, kid);
    until(state, () => kid.status !== 'dangO' || !room(state, '701').room.contract!.tenantIds.includes(kid.id));
    const age = ageOf(kid.birthWeek, state.week);
    expect(age).toBeGreaterThanOrEqual(18);
    expect(age).toBeLessThanOrEqual(25);
    expect(kid.look).not.toBe('beTrai');
    expect(kid.jobId).not.toBeNull();
    expect(room(state, '701').room.contract!.tenantIds).not.toContain(kid.id);
    expect(news(state)).toMatch(/đã lớn/);
  });
});

describe('qua đời', () => {
  it('xác suất theo tuổi, nội suy giữa các mốc', () => {
    expect([59, 60, 70, 80, 90].map(deathChance)).toEqual([0, 0.01, 0.025, 0.07, 0.18]);
    expect(deathChance(65)).toBeCloseTo(0.0175);
    expect(deathChance(110)).toBe(0.5);
  });

  it('người đứng tên mất thì vợ hoặc chồng giữ hợp đồng', () => {
    const state = start(1), a = person(state, { age: 96 }), b = person(state, { gender: 'nu', age: 50 });
    pair(a, b, true);
    moveIn(state, '701', a, b);
    until(state, () => a.status === 'daMat');
    const { contract } = room(state, '701').room;
    expect(contract).toMatchObject({ signerId: b.id, tenantIds: [b.id] });
    expect(b.partner).toMatchObject({ id: a.id, married: true });
    expect(b.history.at(-1)!.text).toMatch(/^Chồng là .+ qua đời\.$/);
  });

  it('chỉ còn trẻ em thì họ hàng đón về và phòng trả lại', () => {
    const state = start(1), a = person(state, { age: 60 }), kid = person(state, { age: 3, jobId: null, income: 0 });
    a.birthWeek = state.week - 97 * WEEKS_PER_YEAR;
    parentOf(kid, a);
    moveIn(state, '701', a, kid);
    until(state, () => a.status === 'daMat', 14);
    expect(room(state, '701').room.contract).toBeNull();
    expect(kid.status).toBe('daChuyenDi');
    expect(kid.history.map(({ text }) => text)).toContain('Được họ hàng đón về nuôi.');
  });
});

describe('hồ sơ', () => {
  it('có người yêu ở phòng khác thì vui hơn', () => {
    const state = start(), a = person(state), b = person(state, { gender: 'nu' });
    moveIn(state, '301', a);
    moveIn(state, '302', b);
    const labels = () => roomFactors(state, room(state, '301'), room(state, '301').room.contract!).map(({ label }) => label);
    expect(labels()).not.toContain('Có người thân trong xóm');
    pair(a, b, false);
    expect(labels()).toContain('Có người thân trong xóm');
  });

  it('người đã đi giữ 10 năm rồi quên, người thân của ai còn ở thì giữ mãi', () => {
    const state = start(), a = person(state), b = person(state, { age: 50 }), kid = person(state, { age: 22 });
    parentOf(kid, b);
    moveIn(state, '301', a);
    moveIn(state, '302', kid);
    moveIn(state, '303', b);
    for (const number of ['301', '303']) execute(state, { type: 'endContract', roomId: room(state, number).room.id });
    expect([a.status, b.status]).toEqual(['daChuyenDi', 'daChuyenDi']);
    state.week += life.forgetAfterWeeks;
    forgetStrangers(state);
    expect(state.people[a.id]).toBe(a);
    state.week += 1;
    forgetStrangers(state);
    expect(state.people[a.id]).toBeUndefined();
    expect(state.people[b.id]).toBe(b);
  });
});
