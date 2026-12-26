/** Vòng đời khách thuê: yêu đương, cưới, sinh con, con lớn, tuổi già và qua đời. */
import { ROOM_GRADES, capacityOf } from '../data/config';
import { allRooms, fairRent, vacantRooms } from './building';
import { adultsIn, childrenIn, fits, incomeFor, jobFor, makeChild, makePerson, moveOut, residents, roomOf } from './tenants';
import { chance, newId, pick, randInt } from './rng';
import { log } from './log';
import type { Branch, GameState, Person, Room } from './types';

const isSingle = (s: GameState, p: Person) => !p.partnerId || !s.people[p.partnerId]?.alive;
const related = (a: Person, b: Person) =>
  a.parentIds.includes(b.id) || b.parentIds.includes(a.id) || a.parentIds.some((id) => b.parentIds.includes(id));

/** Tìm phòng trống chứa được hộ gia đình, ưu tiên phòng nhỏ nhất vừa đủ */
export function findRoomFor(b: Branch, adults: number, kids: number) {
  return vacantRooms(b)
    .filter((x) => fits(x.room, adults, kids))
    .sort((a, c) => ROOM_GRADES[a.room.grade].areaCoef - ROOM_GRADES[c.room.grade].areaCoef)[0];
}

export function monthlyLife(s: GameState, b: Branch) {
  for (const { room, code } of allRooms(b).map((x) => ({ room: x.room, code: x.room.code }))) {
    if (!room.tenantIds.length) continue;
    for (const p of adultsIn(s, room)) {
      if (!room.tenantIds.includes(p.id)) continue;
      // hẹn hò
      if (isSingle(s, p) && p.age <= 42 && chance(s, 0.025)) startDating(s, b, room, p);
      const partner = p.partnerId ? s.people[p.partnerId] : undefined;
      if (partner?.alive && !p.married) {
        p.datingMonths = (p.datingMonths ?? 0) + 1;
        if (p.datingMonths >= 6 && chance(s, 0.07)) marry(s, b, room, p, partner);
      }
    }
    // sinh con
    const adults = adultsIn(s, room);
    const couple = adults.find((p) => p.married && p.gender === 'f' && p.partnerId && room.tenantIds.includes(p.partnerId));
    const g = ROOM_GRADES[room.grade];
    if (couple && couple.age >= 20 && couple.age <= 42 && !couple.dueWeek) {
      const kids = childrenIn(s, room).length;
      if (kids < g.maxChildren && chance(s, kids === 0 ? 0.05 : 0.02)) {
        couple.dueWeek = s.week + 36;
        log(s, `${couple.name} ở ${code} có tin vui, gia đình sắp đón em bé.`, 'good');
      }
    }
    for (const p of adultsIn(s, room)) {
      if (p.dueWeek && s.week >= p.dueWeek) {
        p.dueWeek = undefined;
        const father = p.partnerId ? s.people[p.partnerId] : undefined;
        const child = makeChild(s, p, father, 0);
        s.people[child.id] = child;
        room.tenantIds.push(child.id);
        log(s, `Phòng ${code} đón thêm em bé ${child.name}.`, 'good');
      }
    }
  }
}

function startDating(s: GameState, b: Branch, room: Room, p: Person) {
  const neighbors = allRooms(b)
    .filter((x) => x.room !== room)
    .flatMap((x) => adultsIn(s, x.room))
    .filter((q) => q.gender !== p.gender && isSingle(s, q) && Math.abs(q.age - p.age) <= 8 && !related(p, q));
  let q: Person;
  let how: string;
  if (neighbors.length && chance(s, 0.5)) {
    q = pick(s, neighbors);
    how = 'hàng xóm';
  } else {
    q = makePerson(s, p.group === 'family' ? 'office' : p.group, {
      gender: p.gender === 'm' ? 'f' : 'm',
      age: Math.max(18, p.age + randInt(s, -4, 4)),
    });
    s.people[q.id] = q;
    how = 'một người bạn ngoài khu trọ';
  }
  p.partnerId = q.id;
  q.partnerId = p.id;
  p.datingMonths = q.datingMonths = 0;
  p.married = q.married = false;
  log(s, `${p.name} (${room.code}) đang hẹn hò với ${q.name}, ${how}.`, 'info');
}

/** Cưới: ưu tiên ở chung phòng hiện tại, rồi phòng trống khác trong tòa nhà, không có thì chuyển đi */
function marry(s: GameState, b: Branch, room: Room, p: Person, partner: Person) {
  p.married = partner.married = true;
  const partnerHome = roomOf(s, partner.id);
  log(s, `${p.name} và ${partner.name} tổ chức đám cưới.`, 'good');
  if (partnerHome?.room === room) return;

  const household = residents(s, room);
  const isGrownChild = household.some((q) => p.parentIds.includes(q.id));
  const kids = childrenIn(s, room).filter((k) => k.parentIds.includes(p.id));

  if (isGrownChild) {
    offerChildRoom(s, b, room, p, partner);
    return;
  }
  const adultsNow = adultsIn(s, room).length;
  if (adultsNow + 1 <= capacityOf(room.grade, room.level)) {
    if (partnerHome) partnerHome.room.tenantIds = partnerHome.room.tenantIds.filter((id) => id !== partner.id);
    room.tenantIds.push(partner.id);
    s.people[partner.id] = partner;
    log(s, `${partner.name} dọn về ${room.code} ở cùng ${p.name}.`, 'info');
    return;
  }
  const bigger = findRoomFor(b, 2, kids.length);
  if (bigger) {
    bigger.room.tenantIds = [p.id, partner.id, ...kids.map((k) => k.id)];
    bigger.room.contract = { startWeek: s.week, months: 12, deposit: bigger.room.rent };
    s.money += bigger.room.rent;
    [p.id, ...kids.map((k) => k.id), partner.id].forEach((id) => {
      room.tenantIds = room.tenantIds.filter((x) => x !== id);
    });
    if (partnerHome) partnerHome.room.tenantIds = partnerHome.room.tenantIds.filter((id) => id !== partner.id);
    if (!adultsIn(s, room).length) moveOut(s, room);
    log(s, `Vợ chồng ${p.name} chuyển sang phòng ${bigger.room.code} rộng hơn.`, 'good');
  } else {
    moveOut(s, room);
    log(s, `${p.name} trả phòng ${room.code} vì không đủ chỗ cho gia đình mới.`, 'bad');
  }
}

/** Con của khách thuê kết hôn: đề nghị thuê phòng mới trong tòa nhà nếu còn phòng */
export function offerChildRoom(s: GameState, b: Branch, parentRoom: Room, child: Person, partner: Person) {
  const target = findRoomFor(b, 2, 0);
  if (!target) {
    parentRoom.tenantIds = parentRoom.tenantIds.filter((id) => id !== child.id);
    log(s, `${child.name} lập gia đình và rời khu trọ vì không còn phòng trống phù hợp.`, 'bad');
    return;
  }
  s.events.push({
    id: newId(s, 'e'),
    branchId: b.id,
    kind: 'childRoom',
    title: 'Con của khách muốn thuê phòng',
    body: `${child.name} vừa cưới ${partner.name} và muốn thuê phòng ${target.room.code} để sống gần bố mẹ (${parentRoom.code}). Giá đang niêm yết ${(target.room.rent / 1e6).toFixed(2)} triệu/tháng.`,
    roomId: target.room.id,
    personId: child.id,
    data: { parentRoomId: parentRoom.id, partnerId: partner.id },
    choices: [
      { label: 'Ký hợp đồng cho thuê', hint: 'Gia đình thế hệ mới ở lại khu trọ, uy tín tăng.', action: 'childRent' },
      { label: 'Giảm 10% mừng cưới', hint: 'Họ rất vui, uy tín tăng nhiều hơn.', action: 'childRentDiscount' },
      { label: 'Từ chối', hint: 'Đôi trẻ chuyển đi nơi khác.', action: 'childLeave' },
    ],
  });
}

export function yearlyLife(s: GameState) {
  for (const p of Object.values(s.people)) {
    if (!p.alive) continue;
    p.age++;
    if (p.age === 3) p.job = 'Đi mẫu giáo';
    if (p.age === 6) p.job = 'Học sinh tiểu học';
    if (p.age === 12) p.job = 'Học sinh cấp 2';
    if (p.age === 15) p.job = 'Học sinh cấp 3';
    if (p.age === 18) {
      p.group = 'student';
      p.job = 'Sinh viên năm nhất';
      p.income = 3_000_000;
    }
    if (p.age === 22 && p.parentIds.length) {
      p.group = chance(s, 0.5) ? 'office' : 'freelancer';
      p.job = jobFor(s, p.group);
      p.income = incomeFor(s, p.group);
      log(s, `${p.name} đã đi làm: ${p.job}.`, 'info');
    }
    if (p.age === 62) {
      p.job = 'Nghỉ hưu';
      p.income = Math.round(p.income * 0.5);
    }
    if (p.age >= 58) p.health = Math.max(0, p.health - randInt(s, 1, 4 + Math.floor((p.age - 58) / 6)));
    const deathP = p.age < 60 ? 0.001 : (p.age - 58) * 0.006 + Math.max(0, 50 - p.health) * 0.006;
    if (chance(s, deathP) || p.age >= 100) die(s, p);
    else if (p.age >= 20 && p.age <= 30) grownChildLeaves(s, p);
  }
}

function grownChildLeaves(s: GameState, p: Person) {
  const home = roomOf(s, p.id);
  if (!home || p.married || p.age < 23) return;
  if (!residents(s, home.room).some((q) => p.parentIds.includes(q.id))) return;
  if (chance(s, 0.2)) {
    home.room.tenantIds = home.room.tenantIds.filter((id) => id !== p.id);
    log(s, `${p.name} đã tự lập và chuyển khỏi phòng ${home.room.code}.`, 'info');
  }
}

function die(s: GameState, p: Person) {
  p.alive = false;
  p.health = 0;
  const home = roomOf(s, p.id);
  const partner = p.partnerId ? s.people[p.partnerId] : undefined;
  if (partner) partner.married = false;
  if (!home) return;
  log(s, `${p.name} (${p.age} tuổi, phòng ${home.room.code}) đã qua đời. Khu trọ gửi lời chia buồn.`, 'bad');
  home.room.tenantIds = home.room.tenantIds.filter((id) => id !== p.id);
  if (!adultsIn(s, home.room).length) {
    const kids = childrenIn(s, home.room);
    moveOut(s, home.room);
    log(s, kids.length ? `Người thân đã đón các cháu ở ${home.room.code} về quê. Phòng được bàn giao.` : `Phòng ${home.room.code} đã được bàn giao lại.`, 'info');
  }
}

/** Gợi ý hiển thị: tên quan hệ */
export function relationsOf(s: GameState, p: Person) {
  return {
    partner: p.partnerId ? s.people[p.partnerId] : undefined,
    parents: p.parentIds.map((id) => s.people[id]).filter(Boolean),
    children: p.childIds.map((id) => s.people[id]).filter(Boolean),
  };
}

export const rentFairFor = fairRent;
