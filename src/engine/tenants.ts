import { AREA_TYPES, areaOf } from '../data/locations';
import { AD } from '../data/ground';
import { adultCap, ROOM_KINDS } from '../data/floors';
import { GIVEN, JOB, JOBS, MIDDLE, SURNAMES } from '../data/people';
import type { Applicant, Building, Gender, GameState, GroupId, Person, Room, TraitId, VehicleKind } from './types';
import { demandNow, fairRent, monthlyBill, MARKET, people, personLoad, priceCheck, skill, usableRooms, usage, roundK } from './economy';
import { between, chance, clamp, int, pick, poisson, rand, uid, weighted } from './rng';
import { log } from './log';

export function makeName(s: GameState, g: Gender, surname?: string) {
  return `${surname ?? pick(s, SURNAMES)} ${pick(s, MIDDLE[g])} ${pick(s, GIVEN[g])}`;
}
export const givenName = (p: Person) => p.name.split(' ').at(-1)!;

export function makeLook(s: GameState, parents?: [Person | undefined, Person | undefined]) {
  const from = (k: 'skin' | 'hairColor', n: number) => {
    const p = parents?.filter(Boolean) as Person[] | undefined;
    return p?.length && chance(s, 0.85) ? pick(s, p).look[k] : int(s, 0, n);
  };
  return { skin: from('skin', 3), hairColor: from('hairColor', 4), hair: int(s, 0, 5), top: int(s, 0, 5), topColor: int(s, 0, 11), bottom: int(s, 0, 2), bottomColor: int(s, 0, 5), acc: int(s, 0, 7) };
}
const TRAIT_POOL: [TraitId, number][] = [['tidy', 3], ['messy', 1.6], ['quiet', 2], ['nightowl', 2], ['noisy', 1.3], ['frugal', 2], ['friendly', 2.4], ['cook', 2], ['pet', 0.9], ['punctual', 2]];
export function makeTraits(s: GameState): TraitId[] {
  const out: TraitId[] = [];
  while (out.length < 2) {
    const [t] = weighted(s, TRAIT_POOL, (x) => x[1]);
    if (out.includes(t) || (t === 'messy' && out.includes('tidy')) || (t === 'tidy' && out.includes('messy')) || (t === 'quiet' && out.includes('noisy')) || (t === 'noisy' && out.includes('quiet'))) continue;
    out.push(t);
  }
  return out;
}
export function pickVehicle(s: GameState, job: string, age: number): VehicleKind {
  if (age < 16 || age > 74) return 'none';
  if (job === 'shipper' || job === 'driver') return 'motorbike';
  const r = rand(s);
  if (job.startsWith('student') || job === 'pupil') return r < 0.32 ? 'bicycle' : r < 0.55 ? 'ebike' : r < 0.85 ? 'motorbike' : 'none';
  return r < 0.42 ? 'motorbike' : r < 0.74 ? 'scooter' : r < 0.88 ? 'ebike' : 'none';
}
export function makePerson(s: GameState, o: Partial<Person> & { age: number; gender?: Gender; surname?: string }): Person {
  const gender = o.gender ?? (chance(s, 0.5) ? 'M' : 'F');
  const job = o.job ?? 'office';
  const [lo, hi] = JOB[job].income;
  const { surname, ...rest } = o;
  return {
    id: uid(s, 'p'), name: makeName(s, gender, surname), birthWeek: int(s, 0, 47), income: roundK(between(s, lo, hi), 100_000), traits: makeTraits(s), mood: 62, health: clamp(Math.round(98 - Math.max(0, o.age - 30) * 0.5 - rand(s) * 8), 30, 100),
    relation: 'single', parents: [], children: [], alive: true, look: makeLook(s), vehicle: pickVehicle(s, job, o.age), ...rest, gender, job,
  };
}

export function couple(s: GameState, a: Person, b: Person, relation: 'dating' | 'married') {
  a.partnerId = b.id;
  b.partnerId = a.id;
  a.relation = b.relation = relation;
  a.relationSince = b.relationSince = s.week;
}

/* ───────── Ứng viên ───────── */

const NOTES: Record<GroupId, string[]> = {
  student: ['Cần chỗ gần trường, yên tĩnh để ôn thi.', 'Bố mẹ hỗ trợ tiền phòng, mong chủ trọ dễ tính.', 'Sắp nhập học, muốn dọn vào ngay trong tuần.'],
  worker: ['Hay tăng ca, mong giờ giấc thoải mái.', 'Ăn ở gọn, chỉ cần phòng sạch và chỗ để xe.', 'Mới lên thành phố, ở lâu dài.'],
  office: ['Thích phòng sáng, Wi-Fi ổn định.', 'Chuyển chỗ làm nên tìm phòng gần hơn.', 'Ưu tiên nơi an ninh tốt.'],
  family: ['Có con nhỏ, cần phòng rộng và chỗ giặt phơi.', 'Muốn ở ổn định vài năm, gần trường học.', 'Vợ chồng trẻ, nấu ăn tại nhà mỗi ngày.'],
  freelance: ['Làm việc tại nhà, cần bàn rộng và mạng mạnh.', 'Nhận nhiều đơn hàng, cần chỗ nhận bưu kiện.', 'Thức khuya làm dự án, không ồn ào.'],
  service: ['Đi làm theo ca, hay về muộn.', 'Cần phòng gọn, dọn vào được ngay.', 'Nấu ăn ngon, sẽ mời hàng xóm.'],
};

export function makeApplicant(s: GameState, b: Building, target?: { room: Room; fi: number }): Applicant {
  const type = AREA_TYPES[areaOf(b.areaId).type];
  const groups = Object.entries(type.groups) as [GroupId, number][];
  const k = target ? ROOM_KINDS[target.room.kind] : ROOM_KINDS.small;
  const cap = target ? adultCap(target.room.kind, target.room.level) : 1;
  const [group] = weighted(s, groups, ([g, w]) => w * (g === 'family' ? (cap < 2 ? 0.1 : k.unit) : 1));
  const job = pick(s, JOBS.filter((j) => j.group === group)).id;
  const ps: Person[] = [];
  const age = group === 'student' ? int(s, 18, 22) : group === 'family' ? int(s, 24, 36) : int(s, 20, 34);
  const main = makePerson(s, { age, job });
  ps.push(main);
  const wantTwo = group === 'family' ? 0.95 : group === 'student' ? 0.4 : 0.34;
  if (cap >= 2 && chance(s, wantTwo)) {
    const romantic = group === 'family' || (group !== 'student' && chance(s, 0.6));
    const mateGroup = group === 'family' ? pick(s, ['family', 'office', 'worker'] as const) : group;
    const pg = JOBS.filter((j) => j.group === mateGroup);
    const mate = makePerson(s, { age: clamp(age + int(s, -3, 3), 18, 45), job: pick(s, pg).id, gender: romantic ? (main.gender === 'M' ? 'F' : 'M') : main.gender });
    ps.push(mate);
    if (romantic) {
      couple(s, main, mate, group === 'family' ? 'married' : 'dating');
      if (group === 'family') {
        const kids = chance(s, 0.62) ? int(s, 1, Math.max(1, k.maxChildren - 1)) : 0;
        const dad = main.gender === 'M' ? main : mate;
        for (let i = 0; i < kids; i++) {
          const kidAge = clamp(int(s, 0, Math.max(0, age - 23)), 0, 12);
          const kid = makePerson(s, { age: kidAge, job: kidAge < 3 ? 'baby' : 'pupil', surname: dad.name.split(' ')[0], look: makeLook(s, [main, mate]), parents: [main.id, mate.id], vehicle: 'none' });
          main.children.push(kid.id);
          mate.children.push(kid.id);
          ps.push(kid);
        }
      }
    }
  }
  const load = ps.reduce((a, p) => a + personLoad(p), 0);
  let budget: number;
  if (target) {
    const u = usage(target.room, load, s.week);
    const fair = monthlyBill({ ...MARKET, waterMode: 'm3' }, fairRent(s, b, target.fi, target.room), u.kwh, u.m3, ps.length).total;
    budget = fair * between(s, 0.9, 1.24) * (b.ad?.id === 'agent' ? 1.05 : 1) * (main.traits.includes('frugal') ? 0.95 : 1);
  } else budget = 2.6e6;
  budget = roundK(budget, 50_000);
  const income = ps.reduce((a, p) => a + p.income, 0);
  if (income < budget * 1.9) for (const p of ps) if (p.age >= 18) p.income = roundK(p.income * ((budget * between(s, 1.9, 2.8)) / Math.max(1, income)), 100_000);
  return { id: uid(s, 'a'), people: ps, group, budget, months: pick(s, [6, 6, 12, 12, 12, 24]), note: pick(s, NOTES[group]), expires: s.week + int(s, 2, 4) };
}

export function applicantFit(s: GameState, b: Building, fi: number, room: Room, a: Applicant): { ok: boolean; reasons: string[]; total: number } {
  const reasons: string[] = [];
  const adults = a.people.filter((p) => p.age >= 18).length;
  const kids = a.people.length - adults;
  if (room.tenants.length) reasons.push('Phòng đang có người ở');
  if (adults > adultCap(room.kind, room.level)) reasons.push('Quá số người lớn cho phép');
  if (kids > ROOM_KINDS[room.kind].maxChildren) reasons.push('Không đủ chỗ cho các con');
  const total = priceCheck(s, b, fi, room, a.people).asked;
  if (total > a.budget) reasons.push('Vượt ngân sách của khách');
  return { ok: !reasons.length, reasons, total };
}

export function tickAds(s: GameState, b: Building) {
  b.applicants = b.applicants.filter((a) => a.expires > s.week);
  const vacant = usableRooms(b).filter((r) => !r.room.tenants.length);
  const power = b.ad ? AD[b.ad.id].power : 0.22;
  if (b.ad && --b.ad.weeks <= 0) b.ad = undefined;
  if (!vacant.length || b.applicants.length >= 12) return;
  const ratio = vacant.reduce((a, r) => a + priceCheck(s, b, r.fi, r.room).ratio, 0) / vacant.length;
  const price = clamp(1.9 - ratio * 0.9 - Math.max(0, ratio - 1.1) * 3.2, 0.03, 1.5);
  const mean = power * (demandNow(s, b) / 70) * price * (0.6 + b.reputation / 125) * (1 + b.gate * 0.02) * (1 + skill(s, 'marketing') * 0.12) * (vacant.length > 2 ? 1.3 : 1);
  const n = Math.min(6, poisson(s, mean));
  for (let i = 0; i < n; i++) {
    const t = pick(s, vacant);
    b.applicants.push(makeApplicant(s, b, t));
  }
  if (n) log(s, 'people', `${n} khách mới hỏi thuê phòng tại ${b.name}.`, b.id);
}

export function signContract(s: GameState, b: Building, fi: number, room: Room, ps: Person[], months: number, depositMonths = 1) {
  const deposit = room.rent * depositMonths;
  for (const p of ps) {
    s.people[p.id] = p;
    p.buildingId = b.id;
    p.roomId = room.id;
    p.since = s.week;
    p.mood = clamp(60 + room.level, 0, 80);
  }
  room.tenants = ps.map((p) => p.id);
  room.vacant = 0;
  room.kwh = room.m3 = 0;
  room.lastBill = undefined;
  room.contract = { holderId: ps.find((p) => p.age >= 18)!.id, start: s.week, end: s.week + months * 4, deposit, rentAtSign: room.rent, owedMonths: 0, owed: 0 };
  s.cash += deposit;
  s.stats.signed++;
  s.landlord.exp += 12;
  void fi;
}

/** Đưa một nhóm người ra khỏi phòng; nếu phòng không còn người lớn thì trả phòng. */
export function leaveRoom(s: GameState, b: Building, room: Room, ids: string[], refund = true) {
  for (const id of ids) {
    const p = s.people[id];
    if (p) p.buildingId = p.roomId = undefined;
  }
  room.tenants = room.tenants.filter((t) => !ids.includes(t));
  const rest = people(s, room.tenants);
  const adults = rest.filter((p) => p.age >= 18);
  if (!adults.length) {
    for (const p of rest) p.buildingId = p.roomId = undefined;
    if (room.contract && refund) {
      const back = Math.max(0, room.contract.deposit - room.contract.owed);
      s.cash -= back;
    }
    room.tenants = [];
    room.contract = undefined;
    room.kwh = room.m3 = 0;
    room.vacant = 0;
  } else if (room.contract && !adults.some((p) => p.id === room.contract!.holderId)) room.contract.holderId = adults[0].id;
}
