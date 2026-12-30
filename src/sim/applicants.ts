import { ads, economy, findAd, findArea, findSegment, looks, names, segments, traits, type Gender, type HouseholdKind, type Segment } from '../data';
import { ageOf, dateOf, WEEKS_PER_YEAR } from './clock';
import { roomBlocker, unsuited } from './contracts';
import { acceptance, listedRatio } from './pricing';
import { chance, pick, pickWeighted, poisson, randomInt } from './rng';
import { addNews, roomsOf, splitHousehold, takeId, type Applicant, type GameState, type Person, type Property, type RoomSpot } from './state';

const STREAM = 'applicants';
const rules = economy.applicants;

/** Phòng đang trống, hoặc sắp trống vì chủ trọ không cho gia hạn. */
export function openRooms(state: GameState, property: Property): RoomSpot[] {
  return roomsOf(property).filter(({ room: { contract } }) => !contract || (!contract.renew && contract.endWeek - state.week <= economy.contract.noticeWeeks));
}

/** Giá niêm yết của các phòng trống hút khách tới mức nào: 1 là đúng mặt bằng. */
export function priceInterest(state: GameState, property: Property): number {
  const open = openRooms(state, property);
  if (open.length === 0) return rules.interestWhenFull;
  const total = open.reduce((sum, { floor, room }) => sum + Math.min(1.25, acceptance(listedRatio(property, floor, room, room.listed)) / acceptance(1)), 0);
  return total / open.length;
}

/** Nhu cầu của khu vực trong tháng: 1 là bình thường. */
export function monthDemand(property: Property, week: number): number {
  const { area } = findArea(property.regionId, property.areaId);
  return area.demand * area.demandByMonth[dateOf(week).month - 1]!;
}

/**
 * Khu vực chỉ có chừng ấy người muốn ở phòng cỡ này, trong nhóm này. Đang ở trọ nhiều rồi thì khó kiếm thêm,
 * nên xây toàn một cỡ phòng sẽ dần ế.
 */
function unitWeights(property: Property, segment: Segment): [number, number][] {
  const { capacity } = findArea(property.regionId, property.areaId).area.segments[segment.id]!;
  const living = roomsOf(property).flatMap(({ room }) => (room.contract?.segmentId === segment.id ? [room.contract.minUnits] : []));
  return Object.entries(segment.minUnits).map(([units, part]) => [Number(units), part * Math.max(0, 1 - living.filter((u) => u === Number(units)).length / (capacity * part))]);
}

function segmentWeights(property: Property, channelId: string): [Segment, number][] {
  const { area } = findArea(property.regionId, property.areaId);
  return segments.map((segment) => {
    const local = area.segments[segment.id];
    if (!local) return [segment, 0];
    return [segment, (findAd(channelId).segments[segment.id] ?? 0) * local.weight * unitWeights(property, segment).reduce((sum, [, weight]) => sum + weight, 0)];
  });
}

/** Khách cũ rời đi, tin hết hạn, khách mới tới. */
export function updateApplicants(state: GameState, property: Property): void {
  property.applicants = property.applicants.filter((applicant) => applicant.leaveWeek > state.week);

  const interest = priceInterest(state, property);
  const pull = monthDemand(property, state.week) * (0.5 + property.reputation / 100) * interest;
  const running = [...ads.filter((ad) => ad.weeks === 0).map((ad) => ({ channelId: ad.id, endWeek: Infinity, visits: 0 })), ...property.ads];
  let arrived = 0, suited = false;
  for (const ad of running) {
    const { channelId } = ad;
    const weights = segmentWeights(property, channelId);
    // Nhóm nào gần kín trần thì tổng trọng số giảm, số người tới cũng giảm theo
    const { area } = findArea(property.regionId, property.areaId);
    const reach = weights.reduce((sum, [, weight]) => sum + weight, 0) / Object.values(area.segments).reduce((sum, { weight }) => sum + weight, 0);
    // Giá hợp lý thì một đợt quảng cáo mất tiền không bao giờ trắng tay
    const owed = ad.endWeek <= state.week && ad.visits === 0 && interest >= rules.sureVisitFrom ? 1 : 0;
    const count = Math.max(owed, poisson(state.rng, STREAM, findAd(channelId).perWeek * pull * reach));
    for (let i = 0; i < count; i++) {
      const segment = pickWeighted(state.rng, STREAM, weights);
      if (!segment || property.applicants.length >= rules.maxWaiting) break;
      const applicant = createApplicant(state, property, segment, channelId);
      property.applicants.push(applicant);
      ad.visits++;
      suited ||= roomsOf(property).some(({ room }) => !roomBlocker(room, applicant));
      arrived++;
    }
  }
  const over = property.ads.filter((ad) => ad.endWeek <= state.week);
  property.ads = property.ads.filter((ad) => ad.endWeek > state.week);
  if (over.length > 0) {
    // Không còn tin, không còn khách mà phòng vẫn trống: để người chơi quyết định tiếp
    const idle = property.ads.length === 0 && property.applicants.length === 0 && roomsOf(property).some(({ room }) => !room.contract);
    addNews(state, 'plain', `Hết hạn quảng cáo: ${over.map((ad) => findAd(ad.channelId).name.toLowerCase()).join(', ')}.`, idle ? 'visitors' : null);
  }
  if (arrived > 0) {
    const text = arrived === 1 ? 'Có một khách tới hỏi phòng.' : `Có ${arrived} khách tới hỏi phòng.`;
    addNews(state, 'plain', text, suited ? 'visitors' : null);
  }
}

// ---- Tạo người ------------------------------------------------------------

/** Tin đăng có ghi giá và loại phòng, nên cho thử lại vài lần để hộ tới hỏi vừa với một phòng đang trống. */
const FIT_TRIES = 4;

function createApplicant(state: GameState, property: Property, segment: Segment, channelId: string): Applicant {
  const open = openRooms(state, property).map(({ room }) => room);
  const sizes = unitWeights(property, segment);
  let people: Person[] = [], minLevel = 1, minUnits = 1;
  for (let i = 0; i < FIT_TRIES; i++) {
    const kind = pickWeighted(state.rng, STREAM, Object.entries(segment.households) as [HouseholdKind, number][])!;
    minLevel = pickWeighted(state.rng, STREAM, segment.minLevels.map((weight, level) => [level + 1, weight] as const))!;
    minUnits = pickWeighted(state.rng, STREAM, sizes)!;
    people = createHousehold(state, property, segment, kind);
    if (open.length === 0 || open.some((room) => unsuited(room, { people, minLevel, minUnits }, room.listed) === null)) break;
  }
  const months = Number(pickWeighted(state.rng, STREAM, Object.entries(segment.termMonths))!);
  const [shortest, longest] = rules.waitWeeks;
  return {
    id: takeId(state),
    channelId,
    segmentId: segment.id,
    people,
    minLevel,
    minUnits,
    months,
    arrivedWeek: state.week,
    leaveWeek: state.week + randomInt(state.rng, STREAM, shortest, longest),
    offersLeft: rules.offers,
  };
}

const ADULTS: Record<HouseholdKind, number> = { single: 1, singleParent: 1, roommates: 2, couple: 2, family: 2 };
const hasChild = (kind: HouseholdKind): boolean => kind === 'singleParent' || kind === 'family';

function createHousehold(state: GameState, property: Property, segment: Segment, kind: HouseholdKind): Person[] {
  const used = new Set([...state.people, ...property.applicants.flatMap((a) => a.people)].map((p) => p.look));
  const add = (person: Person): Person => { used.add(person.look); return person; };
  const [minAge, maxAge] = segment.age;
  // Ít nhất 22 tuổi mới có con đi cùng
  const first = add(createPerson(state, used, { age: randomInt(state.rng, STREAM, hasChild(kind) ? Math.max(22, minAge) : minAge, maxAge), segment }));
  const people = [first];
  const age = ageOf(first.birthWeek, state.week);
  if (ADULTS[kind] === 2) {
    const together = kind !== 'roommates';
    const gender: Gender = together ? (first.gender === 'nam' ? 'nu' : 'nam') : first.gender;
    const otherAge = Math.min(maxAge, Math.max(minAge, age + randomInt(state.rng, STREAM, -3, 3)));
    const second = add(createPerson(state, used, { age: otherAge, segment, gender }));
    if (together) { first.partnerId = second.id; second.partnerId = first.id; }
    people.push(second);
  }
  if (hasChild(kind)) {
    const youngest = Math.min(...people.map((p) => ageOf(p.birthWeek, state.week)));
    const child = add(createPerson(state, used, { age: randomInt(state.rng, STREAM, 0, Math.min(14, youngest - 20)), segment: null }));
    child.name = `${first.name.split(' ')[0]} ${child.name.split(' ').slice(1).join(' ')}`;
    child.parentIds = people.map((p) => p.id);
    for (const parent of people) parent.childIds = [child.id];
    people.push(child);
  }
  return people;
}

function createPerson(state: GameState, used: ReadonlySet<string>, want: { age: number; segment: Segment | null; gender?: Gender }): Person {
  const { rng } = state;
  const gender = want.gender ?? pick(rng, STREAM, ['nam', 'nu'] as const);
  const { family, [gender]: given } = names;
  const job = want.segment && pick(rng, STREAM, want.segment.jobs);
  const suited = looks.filter((look) => look.gender === gender && want.age >= look.ages[0] && want.age <= look.ages[1]);
  const fresh = suited.filter((look) => !used.has(look.id));
  return {
    id: takeId(state),
    name: `${pick(rng, STREAM, family)} ${pick(rng, STREAM, given.middle)} ${pick(rng, STREAM, given.given)}`,
    gender,
    birthWeek: state.week - want.age * WEEKS_PER_YEAR - randomInt(rng, STREAM, 0, WEEKS_PER_YEAR - 1),
    jobId: job?.id ?? null,
    income: job ? randomInt(rng, STREAM, job.income[0] / 100_000, job.income[1] / 100_000) * 100_000 : 0,
    traitIds: want.segment && chance(rng, STREAM, 0.75) ? [pick(rng, STREAM, traits).id] : [],
    satisfaction: economy.satisfaction.base,
    look: pick(rng, STREAM, fresh.length ? fresh : suited).id,
    partnerId: null,
    parentIds: [],
    childIds: [],
  };
}

/** "Sinh viên, đi một mình", "Gia đình trẻ, 2 người lớn và 1 trẻ em". */
export function describeHousehold(applicant: Applicant): string {
  const { adults, children } = splitHousehold(applicant.people);
  const who = applicant.people.length === 1 ? 'đi một mình' : `${adults.length} người lớn${children.length ? ` và ${children.length} trẻ em` : ''}`;
  return `${findSegment(applicant.segmentId).name}, ${who}`;
}
