import { adultCap, ROOM_KINDS } from '../data/floors';
import { JOB, JOBS } from '../data/people';
import type { Building, GameState, Person, Room } from './types';
import { findRoom, people, residents, usableRooms, usage, personLoad, moodTarget, roundK } from './economy';
import { between, chance, clamp, int, pick, rand } from './rng';
import { couple, givenName, leaveRoom, makeLook, makePerson, pickVehicle, signContract } from './tenants';
import { queueEvent } from './queue';
import { dateOf, isTet, WEEKS_PER_YEAR } from './time';
import { log } from './log';

export const stageOf = (age: number) => (age < 3 ? 'baby' : age < 13 ? 'child' : age < 18 ? 'teen' : age < 60 ? 'adult' : 'elder');
export const STAGE_NAMES = { baby: 'Sơ sinh', child: 'Trẻ em', teen: 'Thiếu niên', adult: 'Trưởng thành', elder: 'Cao tuổi' } as const;

/** Số con tối đa theo diện tích phòng: Phòng Nhỏ và Nhỏ+ chỉ 1 con. */
export const canHaveChild = (s: GameState, room: Room) => people(s, room.tenants).filter((p) => p.age < 18).length < ROOM_KINDS[room.kind].maxChildren;

export const liveWithParents = (s: GameState, p: Person) => p.parents.some((id) => s.people[id]?.alive && s.people[id].roomId === p.roomId && p.roomId);

export function vacantFor(b: Building, adults: number, kids = 0) {
  return usableRooms(b)
    .filter((r) => !r.room.tenants.length && adultCap(r.room.kind, r.room.level) >= adults && ROOM_KINDS[r.room.kind].maxChildren >= kids)
    .sort((a, c) => ROOM_KINDS[a.room.kind].unit - ROOM_KINDS[c.room.kind].unit)[0];
}

function moveOut(s: GameState, b: Building, room: Room, reason: string) {
  const ps = people(s, room.tenants);
  if (!ps.length) return;
  log(s, 'people', `${ps[0].name}${ps.length > 1 ? ` và ${ps.length - 1} người nữa` : ''} rời phòng ${room.code}: ${reason}.`, b.id);
  leaveRoom(s, b, room, [...room.tenants]);
}

export function kill(s: GameState, b: Building, p: Person, cause = 'tuổi già') {
  p.alive = false;
  p.deathYear = dateOf(s.week).year;
  s.stats.deaths++;
  const partner = p.partnerId ? s.people[p.partnerId] : undefined;
  if (partner) partner.relation = 'widowed';
  const r = findRoom(b, p.roomId);
  log(s, 'people', `${p.name} (${p.age} tuổi) đã qua đời vì ${cause}. Cả khu trọ thắp nén hương tiễn biệt.`, b.id);
  if (r) {
    const code = r.room.code;
    leaveRoom(s, b, r.room, [p.id]);
    if (!r.room.tenants.length) log(s, 'info', `Phòng ${code} được bàn giao lại sau khi gia đình dọn đồ.`, b.id);
    for (const m of people(s, r.room.tenants)) m.mood = clamp(m.mood - 18, 5, 100);
  }
}

/** Kết hôn: trả về mô tả kết quả. Con của khách thuê luôn cần một phòng mới. */
export function marry(s: GameState, b: Building, a: Person, c: Person) {
  couple(s, a, c, 'married');
  s.people[a.id] = a;
  s.people[c.id] = c;
  s.stats.weddings++;
  s.landlord.exp += 15;
  const both = `${a.name} và ${c.name}`;
  const child = liveWithParents(s, a) || liveWithParents(s, c);
  if (!child) {
    for (const [stay, move] of [[a, c], [c, a]] as const) {
      const r = findRoom(b, stay.roomId);
      if (!r) continue;
      if (move.roomId === stay.roomId) {
        log(s, 'people', `${both} kết hôn, cùng ở phòng ${r.room.code}.`, b.id);
        return;
      }
      const mates = people(s, r.room.tenants);
      const own = mates.every((m) => m.id === stay.id || m.parents.includes(stay.id));
      const adults = mates.filter((m) => m.age >= 18).length;
      if (own && adults + 1 <= adultCap(r.room.kind, r.room.level)) {
        const old = findRoom(b, move.roomId);
        const kids = old ? people(s, old.room.tenants).filter((m) => m.age < 18 && m.parents.includes(move.id)) : [];
        const moving = [move, ...kids];
        if (old) leaveRoom(s, b, old.room, moving.map((m) => m.id));
        for (const m of moving) {
          m.buildingId = b.id;
          m.roomId = r.room.id;
          m.since ??= s.week;
          r.room.tenants.push(m.id);
        }
        log(s, 'people', `${both} kết hôn và dọn về chung phòng ${r.room.code}.`, b.id);
        return;
      }
    }
  }
  // Ưu tiên kiểm tra phòng trống trong tòa nhà; hết phòng thì buộc phải rời đi.
  const v = vacantFor(b, 2);
  if (v) queueEvent(s, { defId: 'newlywed', buildingId: b.id, roomId: v.room.id, personId: a.id, otherId: c.id }, true);
  else {
    log(s, 'people', `${both} kết hôn nhưng khu trọ không còn phòng phù hợp nên đành dọn đi nơi khác.`, b.id);
    departCouple(s, b, a, c);
  }
}
export function departCouple(s: GameState, b: Building, a: Person, c: Person) {
  for (const p of [a, c]) {
    const r = findRoom(b, p.roomId);
    if (!r) continue;
    const kids = people(s, r.room.tenants).filter((m) => m.age < 18 && m.parents.includes(p.id));
    leaveRoom(s, b, r.room, [p.id, ...kids.map((x) => x.id)]);
  }
}
export function settleCouple(s: GameState, b: Building, a: Person, c: Person, roomId: string) {
  const target = findRoom(b, roomId) ?? vacantFor(b, 2);
  if (!target || target.room.tenants.length) return departCouple(s, b, a, c);
  const next = a.parents.some((id) => s.people[id]?.buildingId === b.id) || c.parents.some((id) => s.people[id]?.buildingId === b.id);
  departCouple(s, b, a, c);
  const ps = [a, c];
  const mood = [a.mood, c.mood];
  signContract(s, b, target.fi, target.room, ps, 12);
  ps.forEach((p, i) => (p.mood = clamp(mood[i] + 8, 0, 100)));
  if (next) {
    s.stats.generations++;
    s.landlord.exp += 40;
  }
}

export function giveBirth(s: GameState, b: Building, room: Room, mom: Person): Person {
  const dad = mom.partnerId ? s.people[mom.partnerId] : undefined;
  const baby = makePerson(s, { age: 0, job: 'baby', surname: (dad ?? mom).name.split(' ')[0], look: makeLook(s, [mom, dad]), vehicle: 'none', parents: [mom.id, ...(dad ? [dad.id] : [])] });
  baby.birthWeek = dateOf(s.week).weekOfYear;
  baby.buildingId = b.id;
  baby.roomId = room.id;
  baby.since = s.week;
  baby.bornHere = true;
  baby.mood = 80;
  s.people[baby.id] = baby;
  mom.children.push(baby.id);
  dad?.children.push(baby.id);
  mom.pregnant = undefined;
  room.tenants.push(baby.id);
  s.stats.births++;
  s.landlord.exp += 20;
  for (const p of [mom, dad]) if (p) p.mood = clamp(p.mood + 10, 0, 100);
  log(s, 'people', `Phòng ${room.code} đón bé ${baby.name} chào đời!`, b.id);
  return baby;
}

function birthday(s: GameState, b: Building, p: Person) {
  p.age++;
  if (p.age === 3) p.job = 'pupil';
  if (p.age === 18) {
    const uni = chance(s, 0.5);
    p.job = uni ? 'student' : pick(s, JOBS.filter((j) => ['worker', 'service', 'office'].includes(j.group))).id;
    const [lo, hi] = JOB[p.job].income;
    p.income = roundK(between(s, lo, hi), 100_000);
    p.vehicle = pickVehicle(s, p.job, p.age);
    log(s, 'people', `${p.name} tròn 18 tuổi, bắt đầu ${uni ? 'vào đại học' : `đi làm ${JOB[p.job].name.toLowerCase()}`}.`, b.id);
  }
  if (p.age === 23 && p.job.startsWith('student')) {
    p.job = pick(s, JOBS.filter((j) => ['office', 'freelance', 'service', 'family'].includes(j.group))).id;
    const [lo, hi] = JOB[p.job].income;
    p.income = roundK(between(s, lo, hi), 100_000);
  }
  if (p.age >= 18 && p.age < 60) p.income = roundK(p.income * between(s, 1.0, 1.07), 100_000);
  if (p.age === 61) {
    p.job = 'retired';
    p.income = roundK(p.income * 0.55, 100_000);
    log(s, 'people', `${p.name} nghỉ hưu, bắt đầu những ngày thảnh thơi.`, b.id);
  }
  if (p.age > 45) p.health = clamp(p.health - between(s, 0, p.age > 70 ? 6 : p.age > 60 ? 3.6 : 1.6), 1, 100);
  if (p.age >= 60 && chance(s, Math.pow(Math.max(0, p.age - 58) / 38, 2.4) + (100 - p.health) / 900)) {
    kill(s, b, p);
    return;
  }
  // Con đã trưởng thành có thể tự lập.
  if (p.age >= 20 && p.relation === 'single' && liveWithParents(s, p) && chance(s, 0.13)) {
    const r = findRoom(b, p.roomId)!;
    log(s, 'people', `${p.name} đủ lông đủ cánh, rời phòng ${r.room.code} để tự lập.`, b.id);
    leaveRoom(s, b, r.room, [p.id]);
  }
}

export function tickLife(s: GameState, b: Building) {
  const d = dateOf(s.week);
  for (const p of residents(s, b)) if (p.alive && p.birthWeek === d.weekOfYear && p.since !== s.week) birthday(s, b, p);

  for (const { room, fi } of usableRooms(b)) {
    const ps = people(s, room.tenants);
    if (!ps.length) {
      room.vacant++;
      continue;
    }
    // Công tơ điện nước.
    const load = ps.reduce((a, p) => a + personLoad(p) * (p.traits.includes('cook') ? 1.12 : 1), 0);
    const u = usage(room, load, s.week - 1, ps.filter((p) => p.traits.includes('nightowl')).length);
    const away = isTet(s.week - 1) ? 0.4 : 1;
    room.kwh += (u.kwh / 4) * away * between(s, 0.9, 1.1);
    room.m3 += (u.m3 / 4) * away * between(s, 0.92, 1.08);

    for (const p of ps) {
      const target = moodTarget(s, b, fi, room, p);
      p.mood = clamp(p.mood + (target - p.mood) * 0.16 + between(s, -1.5, 1.5), 1, 100);
      if (p.age < 60) p.health = clamp(p.health + between(s, -0.6, 0.75), 20, 100);
    }

    for (const p of ps) {
      if (!p.alive || p.roomId !== room.id) continue;
      if (p.pregnant !== undefined && --p.pregnant <= 0) giveBirth(s, b, room, p);
      if (p.relation === 'married' && p.gender === 'F' && p.age >= 20 && p.age <= 41 && p.pregnant === undefined) {
        const partner = p.partnerId ? s.people[p.partnerId] : undefined;
        if (partner?.roomId === room.id && canHaveChild(s, room) && p.children.length < 3 && chance(s, 0.011 * (p.mood / 65) * (p.age > 35 ? 0.5 : 1))) {
          p.pregnant = 36;
          log(s, 'people', `${p.name} (${room.code}) báo tin vui: sắp có em bé!`, b.id);
        }
      }
      if (p.relation === 'dating' && p.partnerId) {
        const o = s.people[p.partnerId];
        if (!o) p.relation = 'single';
        else if (p.id < o.id || o.roomId === undefined) {
          const since = s.week - (p.relationSince ?? s.week);
          if (p.wedding !== undefined) {
            if (s.week >= p.wedding) {
              p.wedding = undefined;
              marry(s, b, p, o);
            }
          } else if (since > 20 && p.age >= 21 && o.age >= 21 && chance(s, 0.028)) {
            p.wedding = s.week + 6;
            const kid = liveWithParents(s, p) || liveWithParents(s, o);
            log(s, 'people', `${p.name} và ${o.name} sẽ cưới sau 6 tuần.${kid ? ' Hãy chừa một phòng trống ở được 2 người, nếu không họ phải rời khu trọ.' : ''}`, b.id);
          } else if (since > 6 && chance(s, 0.004)) {
            p.relation = o.relation = 'single';
            p.partnerId = o.partnerId = undefined;
            p.mood = clamp(p.mood - 12, 1, 100);
            log(s, 'people', `${givenName(p)} và ${givenName(o)} đã chia tay.`, b.id);
          }
        }
      }
    }
  }
  tickRomance(s, b);
  tickMoving(s, b);
}

function tickRomance(s: GameState, b: Building) {
  const singles = residents(s, b).filter((p) => p.alive && (p.relation === 'single' || (p.relation === 'widowed' && p.age < 50)) && p.age >= 19 && p.age <= 48);
  for (const p of singles) {
    if (p.relation === 'dating' || !chance(s, 0.007)) continue;
    const local = singles.filter((o) => o.id !== p.id && o.relation !== 'dating' && o.gender !== p.gender && Math.abs(o.age - p.age) <= 8 && !o.parents.some((x) => p.parents.includes(x)) && !p.parents.includes(o.id) && !o.parents.includes(p.id));
    if (local.length && chance(s, 0.6)) {
      const o = pick(s, local);
      couple(s, p, o, 'dating');
      queueEvent(s, { defId: 'neighborLove', buildingId: b.id, roomId: p.roomId, personId: p.id, otherId: o.id });
      log(s, 'people', `${p.name} và ${o.name} bắt đầu hẹn hò sau nhiều lần gặp ở nhà xe.`, b.id);
    } else {
      const o = makePerson(s, { age: clamp(p.age + int(s, -4, 4), 19, 50), gender: p.gender === 'M' ? 'F' : 'M', job: pick(s, JOBS.filter((j) => j.group !== 'none' && j.group !== 'student')).id });
      s.people[o.id] = o;
      couple(s, p, o, 'dating');
      log(s, 'people', `${p.name} có người yêu mới: ${o.name}.`, b.id);
    }
    p.mood = clamp(p.mood + 8, 0, 100);
  }
}

function tickMoving(s: GameState, b: Building) {
  const d = dateOf(s.week);
  for (const { room } of usableRooms(b)) {
    const ps = people(s, room.tenants);
    const c = room.contract;
    if (!ps.length || !c) continue;
    const adults = ps.filter((p) => p.age >= 18);
    const mood = adults.reduce((a, p) => a + p.mood, 0) / Math.max(1, adults.length);
    // Gia đình có con hoặc đã gắn bó trên 4 năm rất ít khi dọn đi khi đang hài lòng.
    const rooted = mood > 52 && (ps.some((p) => p.parents.some((id) => room.tenants.includes(id))) || ps.some((p) => p.relation === 'married' && s.week - (p.since ?? s.week) > 48) || s.week - (ps[0].since ?? s.week) > 192);
    const roam = rooted ? 0.12 : 1;
    const tooSmall = adults.length > adultCap(room.kind, room.level) + 1;
    if (s.week >= c.end) {
      const stay = rooted ? 0.996 : clamp((mood - 22) / 48, 0.03, 0.96);
      if (rand(s) < stay) {
        c.start = s.week;
        c.end = s.week + 48;
        c.rentAtSign = room.rent;
        log(s, 'info', `Phòng ${room.code} gia hạn hợp đồng thêm 12 tháng.`, b.id);
      } else moveOut(s, b, room, mood < 45 ? 'hết hợp đồng và không hài lòng' : 'hết hợp đồng, đổi chỗ làm');
      continue;
    }
    if (mood < 30 && chance(s, 0.03 + (30 - mood) * 0.008)) {
      moveOut(s, b, room, room.rent > c.rentAtSign * 1.12 ? 'giá thuê tăng quá cao' : 'quá chán nản nên chấm dứt hợp đồng sớm');
      continue;
    }
    if (tooSmall && chance(s, 0.03)) moveOut(s, b, room, 'phòng quá chật cho cả nhà');
    else if ((d.month === 12 || d.month === 1) && chance(s, 0.0035 * roam)) moveOut(s, b, room, 'về quê lập nghiệp sau Tết');
    else if (chance(s, 0.0009 * roam)) moveOut(s, b, room, 'chuyển công tác sang tỉnh khác');
  }
}

/** Dọn hồ sơ của những người không còn liên hệ với ai trong các khu trọ để file lưu không phình to. */
export function prunePeople(s: GameState) {
  const keep = new Set<string>();
  const add = (id?: string) => id && keep.add(id);
  for (const p of Object.values(s.people)) if (p.roomId) keep.add(p.id);
  for (const id of [...keep]) {
    const p = s.people[id];
    add(p.partnerId);
    p.children.forEach(add);
    p.parents.forEach((q) => {
      add(q);
      s.people[q]?.parents.forEach(add);
      s.people[q]?.children.forEach(add);
    });
  }
  for (const e of s.events) [e.personId, e.otherId].forEach(add);
  for (const id of Object.keys(s.people)) if (!keep.has(id)) delete s.people[id];
}
export { WEEKS_PER_YEAR };
