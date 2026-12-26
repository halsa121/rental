import { AD_PACKAGES, ROOM_GRADES, capacityOf, type AdId } from '../data/config';
import { locationById, type Group } from '../data/locations';
import { FEMALE_NAMES, MALE_NAMES, SURNAMES, TRAITS } from '../data/names';
import { allRooms, fairRent, findRoom, roundK, type BuildResult } from './building';
import { chance, newId, pick, rand, randInt } from './rng';
import type { Applicant, Branch, Gender, GameState, Person, Room } from './types';

const JOBS: Record<Group, string[]> = {
  student: ['Sinh viên năm nhất', 'Sinh viên kinh tế', 'Sinh viên y', 'Sinh viên CNTT', 'Sinh viên sư phạm'],
  worker: ['Công nhân lắp ráp', 'Công nhân may', 'Kỹ thuật viên nhà máy', 'Thủ kho', 'Công nhân ca đêm'],
  office: ['Kế toán', 'Nhân viên kinh doanh', 'Lập trình viên', 'Nhân viên ngân hàng', 'Thiết kế đồ họa'],
  family: ['Giáo viên', 'Y tá', 'Thợ điện', 'Buôn bán nhỏ', 'Tài xế công nghệ'],
  freelancer: ['Shipper', 'Bán hàng online', 'Thợ ảnh', 'Viết nội dung tự do', 'Pha chế'],
};
const INCOME: Record<Group, [number, number]> = {
  student: [3, 6], worker: [7, 12], office: [10, 25], family: [10, 20], freelancer: [6, 18],
};
const AGE: Record<Group, [number, number]> = {
  student: [18, 23], worker: [19, 38], office: [22, 40], family: [24, 38], freelancer: [20, 40],
};

export const jobFor = (s: GameState, g: Group) => pick(s, JOBS[g]);
export const incomeFor = (s: GameState, g: Group) => randInt(s, INCOME[g][0], INCOME[g][1]) * 1_000_000;

export function givenName(s: GameState, gender: Gender) {
  return pick(s, gender === 'm' ? MALE_NAMES : FEMALE_NAMES);
}

/** Họ tên chưa ai trong xóm hay trong hồ sơ đang chờ dùng, để người chơi không nhầm */
function freshName(s: GameState, gender: Gender, surname?: string) {
  const waiting = s.branches.flatMap((b) => b.applicants.flatMap((a) => [a.person, ...a.extras]));
  const taken = new Set([...Object.values(s.people), ...waiting].filter((p) => p.alive).map((p) => p.name));
  let name = '';
  for (let i = 0; i < 8; i++) {
    name = `${surname ?? pick(s, SURNAMES)} ${givenName(s, gender)}`;
    if (!taken.has(name)) break;
  }
  return name;
}

export function makePerson(s: GameState, group: Group, opts: Partial<Person> = {}): Person {
  const gender: Gender = opts.gender ?? (chance(s, 0.5) ? 'm' : 'f');
  const traits = [pick(s, TRAITS)];
  const second = pick(s, TRAITS);
  if (second !== traits[0]) traits.push(second);
  return {
    id: newId(s, 'p'),
    name: opts.name ?? freshName(s, gender),
    gender,
    age: randInt(s, AGE[group][0], AGE[group][1]),
    group,
    job: jobFor(s, group),
    income: incomeFor(s, group),
    traits,
    happiness: 70,
    health: randInt(s, 82, 100),
    alive: true,
    seed: randInt(s, 1, 1_000_000_000),
    parentIds: [],
    childIds: [],
    ...opts,
  };
}

export function makeChild(s: GameState, a: Person, b: Person | undefined, age: number): Person {
  const gender: Gender = chance(s, 0.5) ? 'm' : 'f';
  const surname = (a.gender === 'm' ? a : (b ?? a)).name.split(' ')[0];
  const child = makePerson(s, 'family', {
    gender,
    name: freshName(s, gender, surname),
    age,
    job: age < 6 ? 'Em bé ở nhà' : 'Học sinh',
    income: 0,
    traits: [pick(s, TRAITS)],
    parentIds: b ? [a.id, b.id] : [a.id],
  });
  a.childIds.push(child.id);
  b?.childIds.push(child.id);
  return child;
}

function weightedGroup(s: GameState, weights: Partial<Record<Group, number>>): Group {
  const entries = Object.entries(weights) as [Group, number][];
  let r = rand(s) * entries.reduce((a, [, w]) => a + w, 0);
  for (const [g, w] of entries) if ((r -= w) <= 0) return g;
  return entries[0][0];
}

export const roomOf = (s: GameState, personId: string) => {
  for (const b of s.branches) {
    const x = allRooms(b).find((y) => y.room.tenantIds.includes(personId));
    if (x) return { ...x, branch: b };
  }
  return undefined;
};

export const residents = (s: GameState, room: Room) => room.tenantIds.map((id) => s.people[id]).filter(Boolean);
export const adultsIn = (s: GameState, room: Room) => residents(s, room).filter((p) => p.age >= 18);
export const childrenIn = (s: GameState, room: Room) => residents(s, room).filter((p) => p.age < 18);

export const branchResidents = (s: GameState, b: Branch) => allRooms(b).flatMap((x) => residents(s, x.room));

/** Phòng này có chứa được hộ (người lớn, trẻ em) không */
export function fits(room: Room, adults: number, kids: number) {
  return adults <= capacityOf(room.grade, room.level) && kids <= ROOM_GRADES[room.grade].maxChildren;
}

export function startAd(s: GameState, b: Branch, roomId: string, kind: AdId): BuildResult {
  const x = findRoom(b, roomId);
  const pkg = AD_PACKAGES.find((p) => p.id === kind)!;
  if (!x || !x.room.built || x.room.tenantIds.length) return { ok: false, reason: 'Chỉ đăng tin cho phòng đang trống.' };
  if (b.ads.some((a) => a.roomId === roomId)) return { ok: false, reason: 'Phòng này đang có tin chờ phản hồi.' };
  if (s.money < pkg.cost) return { ok: false, reason: 'Chưa đủ tiền đăng tin. Chọn gói rẻ hơn.' };
  s.money -= pkg.cost;
  b.ads.push({ roomId, kind, week: s.week });
  return { ok: true };
}

/** Sinh ứng viên cho một tin đăng; trả về số người hỏi thuê */
export function generateApplicants(s: GameState, b: Branch, roomId: string, kind: AdId): number {
  const x = findRoom(b, roomId);
  const pkg = AD_PACKAGES.find((p) => p.id === kind)!;
  if (!x || x.room.tenantIds.length) return 0;
  const l = locationById(b.locationId);
  const fair = fairRent(b, x.room, x.floorNo);
  const ratio = x.room.rent / fair;
  const priceFactor = Math.max(0, Math.min(1.5, 1 - (ratio - 1) * 2.2));
  const repFactor = 0.6 + b.reputation / 125;
  const demandFactor = Math.min(1.4, (l.demand + (b.amenities.length ? 8 : 0)) / 75);
  let n = Math.round(randInt(s, pkg.min, pkg.max) * priceFactor * repFactor * demandFactor);
  if (ratio <= 1.05) n = Math.max(1, n);
  const g = ROOM_GRADES[x.room.grade];
  const cap = capacityOf(x.room.grade, x.room.level);
  for (let i = 0; i < n; i++) {
    let group = weightedGroup(s, l.groups);
    if (g.areaCoef >= 2.5 && chance(s, 0.45)) group = 'family';
    if (g.areaCoef <= 1 && group === 'family') group = 'freelancer';
    const person = makePerson(s, group);
    if (pkg.quality && chance(s, 0.3 * pkg.quality)) person.income = Math.round(person.income * 1.3);
    const extras: Person[] = [];
    if (cap >= 2 && chance(s, group === 'family' ? 0.9 : 0.35)) {
      const partner = makePerson(s, group === 'student' ? 'student' : group, {
        gender: person.gender === 'm' ? 'f' : 'm',
        age: Math.max(18, person.age + randInt(s, -3, 3)),
      });
      person.partnerId = partner.id;
      partner.partnerId = person.id;
      person.married = partner.married = group === 'family';
      extras.push(partner);
      if (group === 'family' && g.areaCoef >= 2 && chance(s, 0.5)) {
        const child = makeChild(s, person, partner, randInt(s, 1, 9));
        extras.push(child);
      }
    }
    const payers = [person, ...extras.filter((e) => e.age >= 18)];
    const income = payers.reduce((a, p) => a + p.income, 0);
    const budget = roundK(Math.max(fair * (0.85 + rand(s) * 0.4), Math.min(income * 0.3, fair * 1.35)));
    b.applicants.push({ id: newId(s, 'a'), roomId, person, extras, budget, expiresWeek: s.week + 4 });
  }
  return n;
}

export interface ContractTerms {
  rent: number;
  months: number;
  depositMonths: number;
}

export function signContract(s: GameState, b: Branch, applicantId: string, terms: ContractTerms): BuildResult {
  const a: Applicant | undefined = b.applicants.find((x) => x.id === applicantId);
  if (!a) return { ok: false, reason: 'Ứng viên đã rút hồ sơ.' };
  const x = findRoom(b, a.roomId);
  if (!x || x.room.tenantIds.length) return { ok: false, reason: 'Phòng này không còn trống.' };
  if (terms.rent > a.budget) return { ok: false, reason: `${a.person.name} chỉ trả được tối đa ${(a.budget / 1e6).toFixed(2)} triệu. Giảm giá phòng rồi ký lại.` };
  const people = [a.person, ...a.extras];
  people.forEach((p) => {
    p.happiness = 75;
    s.people[p.id] = p;
  });
  x.room.tenantIds = people.map((p) => p.id);
  x.room.rent = terms.rent;
  x.room.contract = { startWeek: s.week, months: terms.months, deposit: terms.rent * terms.depositMonths };
  s.money += x.room.contract.deposit;
  b.applicants = b.applicants.filter((y) => y.roomId !== a.roomId);
  b.ads = b.ads.filter((y) => y.roomId !== a.roomId);
  return { ok: true };
}

/** Trả phòng: hoàn cọc, cả hộ rời khu trọ */
export function moveOut(s: GameState, room: Room) {
  if (room.contract) s.money -= room.contract.deposit;
  room.tenantIds = [];
  room.contract = undefined;
  room.lastBill = undefined;
}

export function removeFromRoom(s: GameState, room: Room, personId: string) {
  room.tenantIds = room.tenantIds.filter((id) => id !== personId);
  if (!room.tenantIds.some((id) => (s.people[id]?.age ?? 0) >= 18)) moveOut(s, room);
}
