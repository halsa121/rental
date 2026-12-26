/** Sự kiện ngẫu nhiên kèm lựa chọn xử lý của chủ trọ */
import { ROOM_GRADES } from '../data/config';
import { locationById } from '../data/locations';
import { allRooms, findRoom } from './building';
import { log } from './log';
import { chance, newId, pick, randInt } from './rng';
import { adultsIn, moveOut, residents } from './tenants';
import { dateOf, isRainy } from './time';
import { parkingCapacity } from './building';
import { trashPct, vehicleCount } from './economy';
import type { Branch, EventChoice, GameEvent, GameState } from './types';

const choice = (label: string, hint: string, action: string, cost?: number): EventChoice => ({ label, hint, action, cost });

type Draft = Omit<GameEvent, 'id' | 'branchId'> | null;

function occupiedRoom(s: GameState, b: Branch) {
  const list = allRooms(b).filter((x) => x.room.tenantIds.length && !x.room.issue);
  return list.length ? pick(s, list) : undefined;
}

const repair = (roomId: string, title: string, body: string, label: string, cost: number): Draft => ({
  kind: 'repair', title, body, roomId, data: { label },
  choices: [
    choice('Gọi thợ sửa ngay', 'Tốn tiền, khách yên tâm.', 'fix', cost),
    choice('Vá tạm', 'Rẻ hơn nhưng khách bớt hài lòng.', 'patch', Math.round(cost * 0.3)),
    choice('Để tính sau', 'Phòng bị ảnh hưởng tới khi sửa.', 'ignore'),
  ],
});

const GENERATORS: ((s: GameState, b: Branch) => Draft)[] = [
  (s, b) => {
    const x = occupiedRoom(s, b);
    return x ? repair(x.room.id, 'Vỡ ống nước', `Ống nước trong WC phòng ${x.room.code} bị vỡ, nước tràn ra sàn.`, 'Ống nước đang hỏng', 900_000) : null;
  },
  (s, b) => {
    const x = occupiedRoom(s, b);
    return x && x.room.level >= 6 ? repair(x.room.id, 'Điều hòa hỏng', `Điều hòa phòng ${x.room.code} chảy nước và không mát.`, 'Điều hòa đang hỏng', 1_200_000) : null;
  },
  (s, b) => {
    const x = occupiedRoom(s, b);
    return x ? repair(x.room.id, 'Chập điện', `Ổ cắm phòng ${x.room.code} bị chập, khách phải rút cầu dao.`, 'Điện đang chập chờn', 700_000) : null;
  },
  (s, b) => {
    const x = occupiedRoom(s, b);
    return x && isRainy(s.week, locationById(b.locationId).climate) && x.room.level < 8
      ? repair(x.room.id, 'Thấm dột mùa mưa', `Tường phòng ${x.room.code} thấm nước, loang ố cả mảng.`, 'Tường đang thấm dột', 1_500_000)
      : null;
  },
  (s, b) =>
    b.elevator
      ? {
          kind: 'elevator', title: 'Kẹt thang máy', body: 'Thang máy kẹt giữa hai tầng, khách gọi cứu hộ.',
          choices: [
            choice('Gọi đội bảo trì', 'Xử lý nhanh, giữ uy tín.', 'payRep', 2_500_000),
            choice('Tự xử lý', 'Không tốn tiền, khách hoảng.', 'allUnhappy'),
          ],
        }
      : null,
  (s, b) => {
    const x = occupiedRoom(s, b);
    return x
      ? {
          kind: 'noise', title: 'Ồn ào ban đêm', roomId: x.room.id,
          body: `Hàng xóm phàn nàn phòng ${x.room.code} mở nhạc to lúc nửa đêm.`,
          choices: [
            choice('Nhắc nhở nhẹ nhàng', 'Hai bên đều tạm hài lòng.', 'noiseTalk'),
            choice('Cảnh cáo nghiêm khắc', 'Uy tín tăng, khách bị nhắc buồn.', 'noiseWarn'),
            choice('Mặc kệ', 'Cả tầng bực mình.', 'allUnhappy'),
          ],
        }
      : null;
  },
  (s, b) => {
    const x = occupiedRoom(s, b);
    if (!x) return null;
    const p = adultsIn(s, x.room)[0];
    return {
      kind: 'delay', title: 'Xin khất tiền trọ', roomId: x.room.id, personId: p?.id,
      body: `${p?.name} ở ${x.room.code} gặp khó khăn, xin khất tiền phòng vài tuần.`,
      choices: [
        choice('Đồng ý cho khất', 'Khách biết ơn, uy tín tăng.', 'delayOk'),
        choice('Bớt luôn 30% tháng này', 'Mất tiền, được lòng cả xóm.', 'delayDiscount', Math.round(x.room.rent * 0.3)),
        choice('Yêu cầu đóng đúng hạn', 'Giữ dòng tiền, khách có thể dọn đi.', 'delayNo'),
      ],
    };
  },
  (s, b) => {
    const x = occupiedRoom(s, b);
    if (!x) return null;
    const p = adultsIn(s, x.room)[0];
    return p && p.age >= 22
      ? {
          kind: 'party', title: 'Liên hoan tăng lương', roomId: x.room.id, personId: p.id,
          body: `${p.name} được thăng chức và muốn mời cả xóm liên hoan ở hành lang.`,
          choices: [
            choice('Góp thêm mâm cỗ', 'Cả xóm vui, uy tín tăng.', 'partyJoin', 600_000),
            choice('Chúc mừng', 'Vui vừa phải.', 'partyOk'),
          ],
        }
      : null;
  },
  (s) => {
    const { month } = dateOf(s.week);
    return month === 8 || month === 9
      ? {
          kind: 'enroll', title: 'Mùa nhập học', body: 'Tân sinh viên và lao động mới đổ về, nhu cầu thuê trọ tăng vọt.',
          choices: [
            choice('Treo băng rôn đón khách', 'Các phòng trống có ứng viên ngay.', 'enroll', 500_000),
            choice('Để khách tự tìm đến', 'Không tốn gì.', 'none'),
          ],
        }
      : null;
  },
  (s, b) => ({
    kind: 'inspect', title: 'Kiểm tra PCCC và tạm trú',
    body: b.ground.parking >= 4 ? 'Đoàn phường đến kiểm tra. Nhà xe đã có bình chữa cháy và tiêu lệnh.' : 'Đoàn phường đến kiểm tra. Nhà xe chưa có bình chữa cháy (cần Nhà xe cấp 4).',
    choices: b.ground.parking >= 4
      ? [choice('Mời đoàn kiểm tra', 'Đạt yêu cầu, uy tín tăng.', 'inspectPass')]
      : [choice('Nộp phạt', 'Mất tiền và uy tín.', 'inspectFine', 2_000_000), choice('Sắm bình tạm', 'Đối phó đợt này.', 'none', 1_200_000)],
  }),
  (s) =>
    dateOf(s.week).season === 'Hạ'
      ? {
          kind: 'power', title: 'Cắt điện luân phiên', body: 'Nắng nóng, phường thông báo cắt điện cả chiều.',
          choices: [
            choice('Thuê máy phát', 'Khách vẫn có quạt và đèn.', 'payRep', 1_500_000),
            choice('Chịu nóng cùng nhau', 'Khách mệt và cáu.', 'allUnhappy'),
          ],
        }
      : null,
  (s, b) =>
    b.ground.gate < 5 && vehicleCount(s, b) > 0 && chance(s, (6 - b.ground.gate) / 6)
      ? {
          kind: 'theft', title: 'Mất trộm ở nhà xe', body: 'Đêm qua có người lạ lẻn vào lấy gương xe và mấy đôi giày. Nâng Cổng trọ lên cấp 5 để giảm trộm.',
          choices: [
            choice('Đền cho khách', 'Giữ được lòng tin.', 'payRep', 1_000_000),
            choice('Chỉ xin lỗi', 'Khách mất niềm tin.', 'theftSorry'),
          ],
        }
      : null,
  (_s, b) =>
    b.ground.trash < 6 && trashPct(b) > 0.7
      ? {
          kind: 'trash', title: 'Tổ dân phố nhắc vệ sinh', body: 'Rác tràn ra cổng, hàng xóm phản ánh mùi hôi.',
          choices: [
            choice('Thuê dọn gấp', 'Sạch ngay.', 'trashClean', 500_000),
            choice('Nộp phạt sau', 'Mất tiền và uy tín.', 'trashFine', 1_200_000),
          ],
        }
      : null,
  (s, b) =>
    vehicleCount(s, b) > parkingCapacity(b)
      ? {
          kind: 'crowd', title: 'Kẹt xe giờ sáng', body: 'Xe dựng tràn lối đi, khách đi làm trễ. Hãy nâng Nhà để xe.',
          choices: [choice('Sắp xếp lại xe', 'Đỡ tạm thời.', 'none'), choice('Gửi tạm bãi ngoài', 'Trả phí hộ khách.', 'payRep', 800_000)],
        }
      : null,
  () => ({
    kind: 'area', title: 'Khu vực mở tiện ích mới', body: 'Một siêu thị tiện lợi vừa khai trương gần khu trọ, khu vực đông vui hơn.',
    choices: [choice('Tin vui', 'Uy tín khu trọ tăng nhẹ.', 'areaNice')],
  }),
];

export function rollEvent(s: GameState, b: Branch, force = false) {
  if (!force && (s.events.length >= 2 || !chance(s, 0.11))) return;
  for (let i = 0; i < 8; i++) {
    const d = pick(s, GENERATORS)(s, b);
    if (d) {
      s.events.push({ id: newId(s, 'e'), branchId: b.id, ...d });
      return;
    }
  }
}

export function resolveEvent(s: GameState, eventId: string, action: string): { ok: boolean; reason?: string } {
  const ev = s.events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, reason: 'Sự kiện đã qua.' };
  const b = s.branches.find((x) => x.id === ev.branchId)!;
  const c = ev.choices.find((x) => x.action === action)!;
  if (c.cost && s.money < c.cost) return { ok: false, reason: 'Chưa đủ tiền cho lựa chọn này. Chọn cách khác.' };
  if (c.cost) s.money -= c.cost;
  const x = ev.roomId ? findRoom(b, ev.roomId) : undefined;
  const mood = (ids: string[], d: number) =>
    ids.forEach((id) => {
      const p = s.people[id];
      if (p) p.happiness = Math.max(0, Math.min(100, p.happiness + d));
    });
  const everyone = () => allRooms(b).flatMap((r) => r.room.tenantIds);
  const rep = (d: number) => (b.reputation = Math.max(0, Math.min(100, b.reputation + d)));
  const inRoom = x?.room.tenantIds ?? [];

  switch (action) {
    case 'fix': mood(inRoom, 4); rep(1); break;
    case 'patch': mood(inRoom, -5); break;
    case 'ignore': if (x) x.room.issue = { kind: 'repair', label: String(ev.data?.label ?? 'Đang hỏng') }; rep(-2); break;
    case 'payRep': rep(2); mood(everyone(), 2); break;
    case 'allUnhappy': mood(everyone(), -6); rep(-2); break;
    case 'noiseTalk': mood(inRoom, -2); break;
    case 'noiseWarn': mood(inRoom, -8); mood(everyone(), 2); rep(2); break;
    case 'delayOk': mood(inRoom, 10); rep(2); if (x) s.money -= Math.round(x.room.rent * 0.05); break;
    case 'delayDiscount': mood(inRoom, 15); rep(3); break;
    case 'delayNo':
      mood(inRoom, -14); rep(-2);
      if (x && chance(s, 0.3)) { log(s, `Phòng ${x.room.code} trả phòng vì khó khăn.`, 'bad'); moveOut(s, x.room); }
      break;
    case 'partyJoin': mood(everyone(), 5); rep(3); break;
    case 'partyOk': mood(inRoom, 4); break;
    case 'enroll':
      allRooms(b).filter((r) => r.room.built && !r.room.tenantIds.length && !b.ads.some((a) => a.roomId === r.room.id))
        .forEach((r) => b.ads.push({ roomId: r.room.id, kind: 'group', week: s.week }));
      break;
    case 'inspectPass': rep(4); break;
    case 'inspectFine': rep(-5); break;
    case 'theftSorry': mood(everyone(), -6); rep(-4); break;
    case 'trashClean': b.ground.trashFill = 0; break;
    case 'trashFine': rep(-4); b.ground.trashFill = 0; break;
    case 'areaNice': rep(2); break;
    case 'childRent':
    case 'childRentDiscount': {
      const child = ev.personId ? s.people[ev.personId] : undefined;
      const partner = s.people[String(ev.data?.partnerId)];
      const parent = findRoom(b, String(ev.data?.parentRoomId));
      if (!child?.alive || !partner || !x || x.room.tenantIds.length) break;
      if (parent) parent.room.tenantIds = parent.room.tenantIds.filter((id) => id !== child.id);
      for (const r of allRooms(b)) r.room.tenantIds = r.room.tenantIds.filter((id) => id !== partner.id);
      s.people[partner.id] = partner;
      x.room.tenantIds = [child.id, partner.id];
      if (action === 'childRentDiscount') x.room.rent = Math.round((x.room.rent * 0.9) / 50_000) * 50_000;
      x.room.contract = { startWeek: s.week, months: 12, deposit: x.room.rent };
      s.money += x.room.rent;
      mood([child.id, partner.id], action === 'childRentDiscount' ? 20 : 8);
      rep(action === 'childRentDiscount' ? 5 : 3);
      log(s, `${child.name} và ${partner.name} thuê phòng ${x.room.code}: thế hệ mới của xóm trọ.`, 'good');
      break;
    }
    case 'childLeave': {
      const parent = findRoom(b, String(ev.data?.parentRoomId));
      if (parent) parent.room.tenantIds = parent.room.tenantIds.filter((id) => id !== ev.personId);
      break;
    }
  }
  s.events = s.events.filter((e) => e.id !== eventId);
  return { ok: true };
}

/** Sửa lại phòng đang hỏng do trước đó chọn "Để tính sau" */
export function repairRoom(s: GameState, b: Branch, roomId: string): { ok: boolean; reason?: string } {
  const x = findRoom(b, roomId);
  if (!x?.room.issue) return { ok: false, reason: 'Phòng không có gì cần sửa.' };
  const cost = Math.round(900_000 * ROOM_GRADES[x.room.grade].areaCoef);
  if (s.money < cost) return { ok: false, reason: 'Chưa đủ tiền sửa.' };
  s.money -= cost;
  x.room.issue = undefined;
  residents(s, x.room).forEach((p) => (p.happiness = Math.min(100, p.happiness + 5)));
  return { ok: true };
}

export const eventDelayWeeks = (s: GameState) => randInt(s, 2, 4);
