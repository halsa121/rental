import { economy, findSegment, looks, names, traits, type Gender, type Segment, type SkinTone } from '../data';
import { WEEKS_PER_YEAR } from './clock';
import { chance, pick, randomInt, type RngStream } from './rng';
import { takeId, type GameState, type Person, type Status } from './state';

export const residents = (state: GameState): Person[] => Object.values(state.people).filter((person) => person.status === 'dangO');

/** Tìm cả trong những khách đang hỏi phòng. */
export function findPerson(state: GameState, id: number): Person | undefined {
  return state.people[id] ?? state.properties.flatMap(({ applicants }) => applicants.flatMap(({ people }) => people)).find((person) => person.id === id);
}

/** Mã của người yêu hoặc vợ chồng, bố mẹ và con cái. */
export const relativesOf = ({ partner, parentIds, childIds }: Person): number[] => [...(partner ? [partner.id] : []), ...parentIds, ...childIds];
/** Người nhà và bạn bè. */
export const tiesOf = (person: Person): number[] => [...relativesOf(person), ...person.friendIds];

/** Hai người thành bạn. */
export function befriend(a: Person, b: Person): void {
  if (a.id === b.id || a.friendIds.includes(b.id)) return;
  a.friendIds.push(b.id);
  b.friendIds.push(a.id);
}

export const remember = (state: GameState, person: Person, text: string): void => { person.history.push({ week: state.week, text }); };

const MOVED_IN = 'Dọn vào phòng', MOVED_OUT = 'Dọn đi nơi khác.', BORN = 'Chào đời ở phòng';
/** Sinh ra trong khu trọ. */
export const bornHere = ({ history }: Person): boolean => history[0]?.text.startsWith(BORN) ?? false;
export const markBirth = (state: GameState, child: Person, number: string): void => remember(state, child, `${BORN} ${number}.`);
/** Tuần dọn vào của lần ở này, kể cả sau đó có đổi phòng. */
export function stayStart({ history, birthWeek }: Person): number {
  const back = history.slice(history.findLastIndex(({ text }) => text === MOVED_OUT) + 1);
  return back.find(({ text }) => text.startsWith(MOVED_IN))?.week ?? birthWeek;
}

/** Người này về ở một phòng trong khu trọ. */
export function settleIn(state: GameState, person: Person, number: string): void {
  person.status = 'dangO';
  person.leftWeek = null;
  person.bedroom = null;
  state.people[person.id] = person;
  remember(state, person, `${MOVED_IN} ${number}.`);
}

/** Cả nhóm rời khu trọ. Ai có con mà người yêu không đi cùng thì chia tay, để không bỏ con lại. */
export function depart(state: GameState, group: readonly Person[], status: Status = 'daChuyenDi'): void {
  for (const person of group) {
    person.status = status;
    person.leftWeek = state.week;
    person.bedroom = null;
    remember(state, person, MOVED_OUT);
    const { partner } = person;
    if (partner && !partner.married && person.childIds.length && !group.some(({ id }) => id === partner.id)) breakUp(state, person, 'Chia tay');
  }
}

export function breakUp(state: GameState, person: Person, why: string): void {
  const other = person.partner && findPerson(state, person.partner.id);
  person.partner = null;
  if (!other) return;
  other.partner = null;
  remember(state, person, `${why} ${other.name}.`);
  remember(state, other, `${why} ${person.name}.`);
}

/** Khách không thuê được phòng. Có người thân trong ván thì giữ lại hồ sơ và trả về `true`, còn khách lạ thì quên luôn. */
export function sendAway(state: GameState, people: readonly Person[]): boolean {
  const known = people.some((person) => person.history.length > 0 || tiesOf(person).some((id) => state.people[id]));
  if (!known) return false;
  for (const person of people) state.people[person.id] = person;
  depart(state, people);
  return true;
}

// ---- Tạo người ------------------------------------------------------------

export interface Wanted {
  age: number;
  /** null là trẻ em, chưa có nghề. */
  segment: Segment | null;
  gender?: Gender;
  /** Con cái thì cùng màu da với bố mẹ. */
  skin?: SkinTone;
}

/** Bộ hình hợp tuổi. Ưu tiên cùng màu da, rồi tới bộ chưa ai trong xóm mặc. */
export function chooseLook(state: GameState, stream: RngStream, used: ReadonlySet<string>, { gender, age, skin }: { gender: Gender; age: number; skin?: SkinTone | undefined }): string {
  const suited = looks.filter((look) => look.gender === gender && age >= look.ages[0] && age <= look.ages[1]);
  const kin = skin ? suited.filter((look) => look.skin === skin) : [], pool = kin.length ? kin : suited;
  const fresh = pool.filter((look) => !used.has(look.id));
  return pick(state.rng, stream, fresh.length ? fresh : pool).id;
}

export function createPerson(state: GameState, stream: RngStream, used: ReadonlySet<string>, want: Wanted): Person {
  const { rng } = state, { age, segment, skin } = want;
  const gender = want.gender ?? pick(rng, stream, ['nam', 'nu'] as const);
  const { family, [gender]: given } = names;
  const work = segment ? newJob(state, stream, [segment.id]) : { jobId: null, income: 0 };
  return {
    id: takeId(state),
    name: `${pick(rng, stream, family)} ${pick(rng, stream, given.middle)} ${pick(rng, stream, given.given)}`,
    gender,
    birthWeek: state.week - age * WEEKS_PER_YEAR - randomInt(rng, stream, 0, WEEKS_PER_YEAR - 1),
    ...work,
    traitIds: segment ? newTraits(state, stream) : [],
    satisfaction: economy.satisfaction.base,
    look: chooseLook(state, stream, used, { gender, age, skin }),
    status: 'nguoiNgoai',
    leftWeek: null,
    partner: null,
    parentIds: [],
    childIds: [],
    friendIds: [],
    bedroom: null,
    history: [],
  };
}

export const newTraits = (state: GameState, stream: RngStream): string[] => (chance(state.rng, stream, 0.75) ? [pick(state.rng, stream, traits).id] : []);

/** Một nghề bất kỳ trong các nhóm khách này, kèm thu nhập. */
export function newJob(state: GameState, stream: RngStream, segmentIds: readonly string[]): { jobId: string; income: number } {
  const job = pick(state.rng, stream, segmentIds.flatMap((id) => findSegment(id).jobs));
  return { jobId: job.id, income: randomInt(state.rng, stream, job.income[0] / 100_000, job.income[1] / 100_000) * 100_000 };
}

/** Con mang họ của bố, không rõ bố thì theo họ người còn lại. */
export function takeSurname(child: Person, parents: readonly Person[]): void {
  const from = parents.find((parent) => parent.gender === 'nam') ?? parents[0]!;
  child.name = `${from.name.split(' ')[0]} ${child.name.split(' ').slice(1).join(' ')}`;
}
