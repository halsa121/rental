import { ads, findLook, floors, life, maxAdults, segments } from '../data';
import { ageOf, WEEKS_PER_YEAR } from './clock';
import { roomBlocker, settleAndLeave } from './contracts';
import { giveBedrooms, hasCrib } from './home';
import { befriend, breakUp, chooseLook, createPerson, depart, markBirth, newJob, newTraits, relativesOf, remember, residents, settleIn, takeSurname, tiesOf } from './people';
import { chance, pick, random, randomInt } from './rng';
import { addNews, roomsOf, splitHousehold, takeId, tenantsOf, type Applicant, type Contract, type GameState, type Person, type Property, type RoomSpot } from './state';

const STREAM = 'lifecycle';
const ADULT = 18;

const weekly = (yearly: number): number => 1 - (1 - yearly) ** (1 / WEEKS_PER_YEAR);
const ODDS = { love: weekly(life.yearly.love), marry: weekly(life.yearly.marry), birth: weekly(life.yearly.birth), changeJob: weekly(life.yearly.changeJob), leaveHome: weekly(life.yearly.leaveHome), makeFriend: weekly(life.yearly.makeFriend), inviteFriend: weekly(life.yearly.inviteFriend) };

/** Xác suất qua đời trong một năm. */
export function deathChance(age: number): number {
  const next = life.death.findIndex(([from]) => from > age);
  if (next === 0) return 0;
  const [a, low] = life.death[next < 0 ? life.death.length - 1 : next - 1]!;
  if (next < 0) return low;
  const [b, high] = life.death[next]!;
  return low + ((age - a) / (b - a)) * (high - low);
}

/** Phòng của từng người đang ở trọ. Phải lập lại mỗi khi có người đổi phòng. */
type Homes = Map<number, RoomSpot>;
function locate(state: GameState): Homes {
  const homes: Homes = new Map();
  for (const property of state.properties) for (const spot of roomsOf(property)) for (const id of spot.room.contract?.tenantIds ?? []) homes.set(id, spot);
  return homes;
}

/** Một tuần trong đời mọi người đang ở trọ: lớn lên, kết bạn, yêu, cưới, sinh con, đổi việc, ra riêng, qua đời. */
export function liveLives(state: GameState): void {
  let homes = locate(state);
  /** Chạy một việc có thể làm người ta đổi phòng. */
  const move = (change: () => void) => { change(); homes = locate(state); };
  for (const person of residents(state)) {
    // Người này có thể vừa dọn đi vì chuyện của người khác trong cùng tuần
    if (person.status !== 'dangO') continue;
    const age = ageOf(person.birthWeek, state.week), grown = age >= ADULT;
    const luck = (odds: number) => chance(state.rng, STREAM, odds);
    if ((state.week - person.birthWeek) % WEEKS_PER_YEAR === 0) growOlder(state, person, age);
    if (age >= life.death[0]![0] && luck(weekly(deathChance(age)))) { move(() => passAway(state, person, homes.get(person.id)!)); continue; }
    if (!grown) continue;
    if (person.jobId !== life.retire.job.id && person.jobId !== life.study.jobId && luck(ODDS.changeJob)) changeJob(state, person);
    const { partner } = person;
    if (!partner) {
      if (age >= life.love.age[0] && age <= life.love.age[1] && luck(ODDS.love)) fallInLove(state, person, homes);
    } else {
      const other = state.people[partner.id];
      // Mỗi đôi chỉ xét một lần: người có mã nhỏ hơn, hoặc người duy nhất đang ở trọ
      const first = other && (other.status !== 'dangO' || person.id < other.id);
      if (!partner.married && first && ready(state, person, other) && luck(ODDS.marry)) { move(() => marry(state, person, other, homes)); continue; }
      if (partner.married && other && person.gender === 'nu') haveChild(state, person, other, homes, luck);
    }
    const parents = person.parentIds.some((id) => homes.get(id) !== undefined && homes.get(id) === homes.get(person.id));
    if (parents && !person.partner?.married && age >= life.leaveHome.from && (age >= life.leaveHome.latest || luck(ODDS.leaveHome))) move(() => leaveHome(state, person, homes.get(person.id)!));
  }
  for (const person of residents(state)) if (ageOf(person.birthWeek, state.week) >= ADULT) {
    if (chance(state.rng, STREAM, ODDS.makeFriend)) makeFriend(state, person, homes);
    if (chance(state.rng, STREAM, ODDS.inviteFriend)) inviteFriend(state, person, homes.get(person.id)!);
  }
  for (const property of state.properties) for (const spot of roomsOf(property)) if (spot.room.contract) giveBedrooms(state, spot, spot.room.contract, true);
}

// ---- Bạn bè ---------------------------------------------------------------

/** Quen một người hợp tuổi ở phòng khác trong xóm. */
function makeFriend(state: GameState, person: Person, homes: Homes): void {
  const { maxGap, limit } = life.friends, home = homes.get(person.id)!;
  if (person.friendIds.length >= limit) return;
  const near = residents(state).filter((other) => {
    const there = homes.get(other.id);
    return there?.property === home.property && there !== home && ageOf(other.birthWeek, state.week) >= ADULT && Math.abs(other.birthWeek - person.birthWeek) <= maxGap * WEEKS_PER_YEAR
      && other.friendIds.length < limit && !person.friendIds.includes(other.id) && person.partner?.id !== other.id && !isKin(person, other);
  });
  if (!near.length) return;
  const friend = pick(state.rng, STREAM, near);
  befriend(person, friend);
  for (const [a, b] of [[person, friend], [friend, person]] as const) remember(state, a, `Kết bạn với ${b.name}${at(homes, b)}.`);
}

/** Người đứng tên còn độc thân mà phòng còn chỗ thì rủ bạn ở ngoài về ở chung cho đỡ tiền nhà. */
function inviteFriend(state: GameState, person: Person, { property, room, number }: RoomSpot): void {
  const contract = room.contract!, people = tenantsOf(state, contract), { adults, children } = splitHousehold(people), age = ageOf(person.birthWeek, state.week);
  if (contract.signerId !== person.id || person.partner || age > life.friends.inviteUntil || children.length || adults.length >= maxAdults(room.size, room.level)) return;
  if (adults.some((p) => p !== person && !person.friendIds.includes(p.id))) return;
  const fitting = segments.filter((segment) => age >= segment.age[0] && age <= segment.age[1]);
  if (!fitting.length) return;
  const friend = createPerson(state, STREAM, new Set(residents(state).map((p) => p.look)), { age, segment: pick(state.rng, STREAM, fitting), gender: person.gender });
  settleIn(state, friend, number);
  contract.tenantIds.push(friend.id);
  for (const p of adults) {
    befriend(p, friend);
    remember(state, p, `Ở chung phòng với bạn là ${friend.name}.`);
  }
  remember(state, friend, `Ở chung phòng với bạn là ${adults.map(({ name }) => name).join(' và ')}.`);
  cheer(adults, life.mood.invite);
  addNews(state, property, 'good', `${person.name} ở phòng ${number} rủ bạn là ${friend.name} về ở chung.`);
}

// ---- Lớn lên và đi làm ----------------------------------------------------

function growOlder(state: GameState, person: Person, age: number): void {
  const { study, retire } = life, look = findLook(person.look);
  if (age < look.ages[0] || age > look.ages[1]) person.look = chooseLook(state, STREAM, new Set(residents(state).map((p) => p.look)), { gender: person.gender, age, skin: look.skin });
  if (age >= study.from && person.jobId === null) {
    const college = chance(state.rng, STREAM, study.chance), work = newJob(state, STREAM, college ? ['sinh-vien'] : study.workSegments);
    Object.assign(person, work, { traitIds: newTraits(state, STREAM) }, college ? { jobId: study.jobId } : {});
    remember(state, person, college ? 'Vào đại học.' : `Đi làm, ${jobName(person).toLowerCase()}.`);
  } else if (age >= study.until && segments.find(({ id }) => id === 'sinh-vien')!.jobs.some(({ id }) => id === person.jobId)) {
    Object.assign(person, newJob(state, STREAM, study.graduateSegments));
    remember(state, person, `Tốt nghiệp, đi làm ${jobName(person).toLowerCase()}.`);
  } else if (age >= retire.from && person.jobId !== retire.job.id) {
    Object.assign(person, { jobId: retire.job.id, income: Math.round((person.income * retire.incomeShare) / 100_000) * 100_000 });
    remember(state, person, 'Nghỉ hưu.');
  }
}

const JOBS = segments.flatMap(({ jobs }) => jobs);
const jobName = ({ jobId }: Person): string => JOBS.find(({ id }) => id === jobId)!.name;

/** Lương đổi, và sang nghề khác nếu mức lương mới hợp với nghề khác. */
function changeJob(state: GameState, person: Person): void {
  const { incomeChange: [low, high], maxIncome } = life.work;
  const income = Math.min(maxIncome, Math.round((person.income * (1 + low + random(state.rng, STREAM) * (high - low))) / 100_000) * 100_000);
  const student = new Set(segments.find(({ id }) => id === 'sinh-vien')!.jobs.map(({ id }) => id));
  const open = JOBS.filter((job) => !student.has(job.id) && job.id !== person.jobId && income >= job.income[0] && income <= job.income[1]);
  if (open.length) person.jobId = pick(state.rng, STREAM, open).id;
  remember(state, person, `${open.length ? `Chuyển sang làm ${jobName(person).toLowerCase()}` : 'Đổi chỗ làm'}, lương ${income >= person.income ? 'cao hơn' : 'thấp hơn'}.`);
  person.income = income;
}

// ---- Yêu và cưới ----------------------------------------------------------

const cheer = (people: readonly Person[], by: number): void => { for (const p of people) p.satisfaction = Math.min(100, Math.max(0, Math.round((p.satisfaction + by) * 10) / 10)); };
const at = (homes: Homes, person: Person): string => { const home = homes.get(person.id); return home ? ` phòng ${home.number}` : ''; };

/** Bố mẹ, con cái hoặc anh chị em. */
const isKin = (a: Person, b: Person): boolean => relativesOf(a).includes(b.id) || a.parentIds.some((id) => b.parentIds.includes(id));

function fallInLove(state: GameState, person: Person, homes: Homes): void {
  const { age: [low, high], maxGap, neighbour } = life.love, age = ageOf(person.birthWeek, state.week), { property } = homes.get(person.id)!;
  const near = residents(state).filter((other) => {
    const years = ageOf(other.birthWeek, state.week);
    return other.gender !== person.gender && !other.partner && years >= low && years <= high && Math.abs(years - age) <= maxGap && homes.get(other.id)?.property === property && homes.get(other.id) !== homes.get(person.id) && !isKin(person, other);
  });
  let other: Person;
  if (near.length && chance(state.rng, STREAM, neighbour)) other = pick(state.rng, STREAM, near);
  else {
    const years = Math.min(high, Math.max(low, age + randomInt(state.rng, STREAM, -3, 3)));
    const fitting = segments.filter((segment) => years >= segment.age[0] && years <= segment.age[1]);
    other = createPerson(state, STREAM, new Set(residents(state).map((p) => p.look)), { age: years, segment: pick(state.rng, STREAM, fitting), gender: person.gender === 'nam' ? 'nu' : 'nam' });
    state.people[other.id] = other;
  }
  for (const [a, b] of [[person, other], [other, person]] as const) {
    a.partner = { id: b.id, married: false, since: state.week };
    remember(state, a, `Bắt đầu yêu ${b.name}.`);
  }
  cheer([person, other], life.mood.love);
  addNews(state, property, 'good', `${person.name}${at(homes, person)} và ${other.name}${at(homes, other)} đang hẹn hò.`);
}

function ready(state: GameState, a: Person, b: Person): boolean {
  return b.status !== 'daMat' && state.week - a.partner!.since >= life.marry.afterWeeks && [a, b].every((p) => ageOf(p.birthWeek, state.week) >= life.marry.minAge);
}

function marry(state: GameState, a: Person, b: Person, homes: Homes): void {
  const homeA = homes.get(a.id), homeB = homes.get(b.id), { property } = (homeA ?? homeB)!;
  const couple = `${a.name}${at(homes, a)} và ${b.name}${at(homes, b)} đã cưới`;
  for (const [x, y] of [[a, b], [b, a]] as const) {
    x.partner = { id: y.id, married: true, since: state.week };
    remember(state, x, `Kết hôn với ${y.name}.`);
  }
  cheer([a, b], life.mood.marry);
  if (homeA === homeB) return addNews(state, property, 'good', `${couple}.`);

  // Con riêng đang ở cùng thì đi theo
  const family = [a, b].flatMap((parent) => [parent, ...household(state, homes.get(parent.id)).filter((p) => p.parentIds.includes(parent.id))]);
  const host = [homeA, homeB]
    .filter((home): home is RoomSpot => home !== undefined && canHost(state, home, family))
    .sort((x, y) => floors.roomSizes[y.room.size].units - floors.roomSizes[x.room.size].units || y.room.level - x.room.level)[0];
  if (host) {
    const joining = family.filter((p) => homes.get(p.id) !== host);
    leaveRooms(state, joining, homes);
    for (const p of joining) { settleIn(state, p, host.number); host.room.contract!.tenantIds.push(p.id); }
    return addNews(state, property, 'good', `${couple}, về ở chung phòng ${host.number}.`);
  }
  leaveRooms(state, family, homes);
  askForRoom(state, property, family, life.newlywedSegment, couple);
}

const household = (state: GameState, home: RoomSpot | undefined): Person[] => (home?.room.contract ? tenantsOf(state, home.room.contract) : []);

/** Phòng chỉ có người trong nhà mình và còn đủ chỗ cho cả nhà mới. */
function canHost(state: GameState, home: RoomSpot, family: readonly Person[]): boolean {
  if (!household(state, home).every((p) => family.includes(p))) return false;
  const { adults, children } = splitHousehold(family), { room } = home;
  return adults.length <= maxAdults(room.size, room.level) && children.length <= floors.roomSizes[room.size].maxChildren;
}

/** Xin thuê phòng khác trong khu trọ, đứng đầu hàng chờ. Không còn phòng hợp thì dọn đi luôn. `people` phải đã ra khỏi phòng cũ. */
function askForRoom(state: GameState, property: Property, people: Person[], segmentId: string, what: string): void {
  const applicant: Applicant = {
    id: takeId(state), channelId: ads.find((ad) => ad.weeks === 0)!.id, segmentId, people, minLevel: 1, minUnits: Math.min(...Object.values(floors.roomSizes).map(({ units }) => units)),
    months: 12, arrivedWeek: state.week, leaveWeek: state.week + life.marry.waitWeeks, offersLeft: 2,
  };
  if (!roomsOf(property).some(({ room }) => !roomBlocker(room, applicant))) {
    for (const person of people) state.people[person.id] = person;
    depart(state, people);
    return addNews(state, property, 'plain', `${what}, dọn đi vì khu trọ không còn phòng trống nào hợp.`);
  }
  for (const person of people) {
    delete state.people[person.id];
    person.status = 'nguoiNgoai';
    person.leftWeek = null;
  }
  property.applicants.unshift(applicant);
  addNews(state, property, 'good', `${what}, muốn thuê một phòng trong khu trọ.`, property.manager?.sign ? null : 'visitors');
}

// ---- Con cái --------------------------------------------------------------

function haveChild(state: GameState, mother: Person, father: Person, homes: Homes, luck: (odds: number) => boolean): void {
  const { motherAge: [low, high], gapWeeks } = life.birth, age = ageOf(mother.birthWeek, state.week);
  if (age < low || age > high || !luck(ODDS.birth)) return;
  const home = homes.get(mother.id)!, { property, room, number } = home, contract = room.contract!;
  const { children } = splitHousehold(household(state, home));
  const recent = mother.childIds.some((id) => state.week - (state.people[id]?.birthWeek ?? -Infinity) < gapWeeks);
  if (homes.get(father.id) !== home || recent || children.length >= floors.roomSizes[room.size].maxChildren) return;
  const parents = [mother, father], skin = findLook(pick(state.rng, STREAM, parents).look).skin;
  const child = createPerson(state, STREAM, new Set(residents(state).map((p) => p.look)), { age: 0, segment: null, skin });
  child.birthWeek = state.week;
  child.parentIds = parents.map((p) => p.id);
  child.status = 'dangO';
  const crib = hasCrib(state, contract);
  takeSurname(child, parents);
  markBirth(state, child, number);
  state.people[child.id] = child;
  for (const parent of parents) {
    parent.childIds.push(child.id);
    remember(state, parent, `Sinh ${child.gender === 'nam' ? 'con trai' : 'con gái'}, ${child.name}.`);
  }
  contract.tenantIds.push(child.id);
  cheer(parents, life.mood.birth);
  addNews(state, property, 'good', `Phòng ${number} có em bé mới sinh: ${child.name}.${crib ? '' : ' Bố mẹ đang đi mua nôi.'}`);
}

function leaveHome(state: GameState, person: Person, home: RoomSpot): void {
  const { property } = home, what = `${person.name}, con nhà phòng ${home.number}, đã lớn`;
  leaveRooms(state, [person], new Map([[person.id, home]]));
  remember(state, person, 'Ra ở riêng.');
  const segment = segments.find(({ jobs }) => jobs.some(({ id }) => id === person.jobId)) ?? segments[0]!;
  if (chance(state.rng, STREAM, life.leaveHome.rentNearby)) return askForRoom(state, property, [person], segment.id, what);
  depart(state, [person]);
  addNews(state, property, 'plain', `${what}, dọn ra ở riêng.`);
}

// ---- Rời phòng và qua đời -------------------------------------------------

/** Đưa những người này ra khỏi phòng cũ, trả lại phòng ngủ riêng. Người ở lại giữ hợp đồng; chỉ còn trẻ em thì họ hàng đón về và phòng trả lại. */
function leaveRooms(state: GameState, leaving: readonly Person[], homes: Homes): void {
  for (const person of leaving) person.bedroom = null;
  for (const home of new Set(leaving.flatMap((p) => homes.get(p.id) ?? []))) {
    const contract = home.room.contract!;
    contract.tenantIds = contract.tenantIds.filter((id) => !leaving.some((p) => p.id === id));
    keepOrClose(state, home, contract);
  }
}

function keepOrClose(state: GameState, home: RoomSpot, contract: Contract): void {
  const left = tenantsOf(state, contract), grown = left.filter((p) => ageOf(p.birthWeek, state.week) >= ADULT);
  if (grown.length) {
    // Bố mẹ không còn ở đây thì con đã lớn dùng phòng ngủ chính
    const { children } = splitHousehold(left);
    for (const p of left) if (!children.includes(p)) p.bedroom = null;
    // Người lớn tuổi nhất không thể là con của ai trong phòng, nên luôn đứng tên được
    if (!contract.tenantIds.includes(contract.signerId)) contract.signerId = grown.reduce((a, b) => (b.birthWeek < a.birthWeek ? b : a)).id;
    return;
  }
  for (const child of left) remember(state, child, 'Được họ hàng đón về nuôi.');
  settleAndLeave(state, home, contract);
}

function passAway(state: GameState, person: Person, home: RoomSpot): void {
  const { property } = home, age = ageOf(person.birthWeek, state.week), family = new Set(relativesOf(person));
  if (person.partner && !person.partner.married) breakUp(state, person, 'Chia xa');
  else if (person.partner) { const widowed = state.people[person.partner.id]; if (widowed && widowed.status !== 'daMat') remember(state, widowed, `${person.gender === 'nam' ? 'Chồng' : 'Vợ'} là ${person.name} qua đời.`); }
  person.status = 'daMat';
  person.leftWeek = state.week;
  remember(state, person, `Qua đời, thọ ${age} tuổi.`);
  cheer(residents(state).filter((p) => family.has(p.id)), life.mood.grief);
  addNews(state, property, 'bad', `${person.name} ở phòng ${home.number} qua đời, thọ ${age} tuổi.`);
  leaveRooms(state, [person], new Map([[person.id, home]]));
}

// ---- Dọn hồ sơ cũ ---------------------------------------------------------

/** Quên những người đã đi lâu, trừ người thân trong hai đời gần nhất và bạn bè của ai đó đang ở hoặc đang hỏi phòng. */
export function forgetStrangers(state: GameState): void {
  const present = [...residents(state), ...state.properties.flatMap(({ applicants }) => applicants.flatMap(({ people }) => people))];
  const near = new Set(present.map((p) => p.id));
  let edge = present;
  for (let step = 0; step < 2; step++) {
    const next = edge.flatMap(step ? relativesOf : tiesOf).filter((id) => !near.has(id));
    for (const id of next) near.add(id);
    edge = [...new Set(next)].flatMap((id) => state.people[id] ?? []);
  }
  const gone = Object.values(state.people).filter((p) => !near.has(p.id) && (p.leftWeek === null || state.week - p.leftWeek > life.forgetAfterWeeks));
  if (gone.length === 0) return;
  for (const { id } of gone) delete state.people[id];
  const lost = new Set(gone.map((p) => p.id));
  for (const person of Object.values(state.people)) {
    if (!tiesOf(person).some((id) => lost.has(id))) continue;
    person.friendIds = person.friendIds.filter((id) => !lost.has(id));
    person.parentIds = person.parentIds.filter((id) => !lost.has(id));
    person.childIds = person.childIds.filter((id) => !lost.has(id));
    if (person.partner && lost.has(person.partner.id)) person.partner = null;
  }
}
