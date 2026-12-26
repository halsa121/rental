import { has, LAUNDRY_LEVELS, LAYOUTS } from '../data/floors';
import { areaOf } from '../data/locations';
import type { Building, Floor, GameState, PendingEvent, Person, Room } from './types';
import { findRoom, fmtShort, laundryStat, parkingStat, people, residents, roundK, skill, trashStat, usableRooms } from './economy';
import { between, chance, clamp, pick, weighted } from './rng';
import { queueEvent } from './queue';
import { departCouple, liveWithParents, settleCouple } from './life';
import { dateOf, isEnrollment, isTet } from './time';
import { givenName, leaveRoom } from './tenants';
import { log } from './log';

export interface Ctx {
  s: GameState;
  b: Building;
  room?: Room;
  floor?: Floor;
  fi?: number;
  p?: Person;
  o?: Person;
}
export interface Choice {
  label: string;
  hint: (c: Ctx) => string;
  run: (c: Ctx) => string;
}
export interface EventDef {
  id: string;
  title: string;
  category: 'Sự cố kỹ thuật' | 'Đời sống cư dân' | 'Biến động khu vực' | 'Gia đình';
  icon: string;
  /** 0 = không tự phát sinh. */
  weight: (s: GameState, b: Building) => number;
  /** Chọn phòng/nhân vật liên quan; trả về null nếu không có đối tượng hợp lệ. */
  target?: (s: GameState, b: Building) => Partial<PendingEvent> | null;
  text: (c: Ctx) => string;
  choices: Choice[];
  /** Lựa chọn mặc định của quản gia. */
  auto: number;
}

const pay = (c: Ctx, amount: number) => {
  c.s.cash -= amount;
  return fmtShort(amount);
};
const fix = (c: Ctx, amount: number) => roundK(amount * (1 - skill(c.s, 'handy') * 0.08), 10_000);
const mood = (c: Ctx, who: 'room' | 'all' | 'floor', d: number) => {
  const list = who === 'room' ? people(c.s, c.room?.tenants ?? []) : who === 'floor' ? c.floor?.rooms.flatMap((r) => people(c.s, r.tenants)) ?? [] : residents(c.s, c.b);
  for (const p of list) p.mood = clamp(p.mood + d, 1, 100);
};
const rep = (c: Ctx, d: number) => (c.b.reputation = clamp(c.b.reputation + d, 0, 100));
const roomWhere = (f: (r: Room, fi: number, s: GameState) => boolean) => (s: GameState, b: Building) => {
  const list = usableRooms(b).filter((r) => r.room.tenants.length && !r.room.issue && f(r.room, r.fi, s));
  return list.length ? { roomId: pick(s, list).room.id } : null;
};
const personWhere = (f: (p: Person, s: GameState) => boolean) => (s: GameState, b: Building) => {
  const list = residents(s, b).filter((p) => p.age >= 18 && f(p, s));
  if (!list.length) return null;
  const p = pick(s, list);
  return { roomId: p.roomId, personId: p.id };
};
const code = (c: Ctx) => c.room?.code ?? '';
const setIssue = (c: Ctx, id: string, label: string, cost: number, penalty: number) => c.room && (c.room.issue = { id, label, cost, penalty });
const rainy = (s: GameState) => ['rain', 'storm', 'drizzle'].includes(s.weather);

export const EVENTS: EventDef[] = [
  /* Sự cố kỹ thuật */
  {
    id: 'pipe', title: 'Vỡ ống nước', category: 'Sự cố kỹ thuật', icon: 'drop', weight: () => 1.3, target: roomWhere(() => true), auto: 0,
    text: (c) => `Ống nước trong WC phòng ${code(c)} bung khớp, nước chảy lênh láng ra tận hành lang.`,
    choices: [
      { label: 'Gọi thợ thay ống', hint: (c) => `−${fmtShort(fix(c, 850_000))}, khách yên tâm`, run: (c) => (mood(c, 'room', 4), `Thợ xử lý xong trong buổi sáng, hết ${pay(c, fix(c, 850_000))}.`) },
      { label: 'Tự quấn băng tan', hint: () => 'Miễn phí, nhưng có thể hỏng nặng hơn', run: (c) => {
        if (chance(c.s, 0.45 + skill(c.s, 'handy') * 0.1)) return 'Bạn xắn tay sửa và nó thật sự khô ráo. Khách phục lăn.';
        setIssue(c, 'pipe', 'Rò nước trong WC', 1_300_000, 12);
        return 'Băng tan bung sau một đêm. Phòng vẫn rò nước, cần gọi thợ sớm.';
      } },
    ],
  },
  {
    id: 'electric', title: 'Chập điện', category: 'Sự cố kỹ thuật', icon: 'bolt', weight: (s, b) => 1 + (dateOf(s.week).season === 1 ? 1 : 0) - b.parking * 0.05, target: roomWhere(() => true), auto: 0,
    text: (c) => `Ổ cắm phòng ${code(c)} tóe lửa rồi sập aptomat cả tầng.`,
    choices: [
      { label: 'Thay dây và aptomat', hint: (c) => `−${fmtShort(fix(c, 1_200_000))}, an toàn`, run: (c) => (mood(c, 'floor', 2), rep(c, 1), `Đã thay dây chuẩn 2.5mm, hết ${pay(c, fix(c, 1_200_000))}.`) },
      { label: 'Đóng lại aptomat', hint: () => 'Miễn phí, khách lo lắng', run: (c) => (mood(c, 'floor', -6), rep(c, -2), setIssue(c, 'electric', 'Điện chập chờn', 1_500_000, 10), 'Điện có lại nhưng ai cũng nơm nớp. Lỗi vẫn còn đó.') },
    ],
  },
  {
    id: 'acbroken', title: 'Hỏng điều hòa', category: 'Sự cố kỹ thuật', icon: 'snow', weight: (s) => (dateOf(s.week).season === 1 ? 2.4 : 0.4), target: roomWhere((r) => has(r.kind, r.level, 'ac')), auto: 0,
    text: (c) => `Điều hòa phòng ${code(c)} chỉ thổi ra gió nóng đúng đợt oi bức.`,
    choices: [
      { label: 'Nạp gas, vệ sinh máy', hint: (c) => `−${fmtShort(fix(c, 650_000))}`, run: (c) => (mood(c, 'room', 5), `Mát lạnh trở lại, hết ${pay(c, fix(c, 650_000))}.`) },
      { label: 'Cho mượn quạt', hint: () => 'Tạm thời, khách khó chịu', run: (c) => (setIssue(c, 'ac', 'Điều hòa hỏng', 800_000, 11), 'Khách nhận cái quạt với nụ cười gượng.') },
    ],
  },
  {
    id: 'leak', title: 'Thấm dột mùa mưa', category: 'Sự cố kỹ thuật', icon: 'drop', weight: (s) => (rainy(s) ? 2.2 : 0), target: roomWhere(() => true), auto: 0,
    text: (c) => `Mưa dai dẳng, tường sau phòng ${code(c)} loang một mảng thấm to.`,
    choices: [
      { label: 'Chống thấm triệt để', hint: (c) => `−${fmtShort(fix(c, 1_800_000))}, uy tín +2`, run: (c) => (mood(c, 'room', 6), rep(c, 2), `Quét hai lớp chống thấm, hết ${pay(c, fix(c, 1_800_000))}.`) },
      { label: 'Sơn đè lên', hint: () => `−${fmtShort(250_000)}, dễ tái phát`, run: (c) => {
        pay(c, 250_000);
        if (chance(c.s, 0.5)) return 'Lớp sơn mới tạm che được vết ố.';
        setIssue(c, 'leak', 'Tường thấm dột', 2_000_000, 9);
        return 'Ba hôm sau vết ố lại hiện lên qua lớp sơn mới.';
      } },
    ],
  },
  {
    id: 'liftstuck', title: 'Kẹt thang máy', category: 'Sự cố kỹ thuật', icon: 'lift', weight: (_, b) => (b.elevator ? 1.2 : 0), target: personWhere(() => true), auto: 0,
    text: (c) => `${c.p?.name} bị kẹt trong thang máy gần 20 phút.`,
    choices: [
      { label: 'Bảo trì khẩn cấp', hint: (c) => `−${fmtShort(fix(c, 2_500_000))}`, run: (c) => (mood(c, 'all', 2), rep(c, 1), `Kỹ thuật viên thay cảm biến cửa, hết ${pay(c, fix(c, 2_500_000))}.`) },
      { label: 'Xin lỗi và tặng giỏ trái cây', hint: () => `−${fmtShort(200_000)}, cư dân vẫn lo`, run: (c) => (pay(c, 200_000), mood(c, 'all', -4), mood(c, 'room', 5), 'Khách nguôi giận, nhưng mọi người bắt đầu đi thang bộ.') },
    ],
  },
  {
    id: 'theft', title: 'Trộm đêm', category: 'Sự cố kỹ thuật', icon: 'lock', weight: (_, b) => Math.max(0, 1.9 - b.gate * 0.32), target: personWhere((p) => p.vehicle !== 'none'), auto: 0,
    text: (c) => `Camera hàng xóm ghi lại cảnh kẻ gian lẻn qua cổng, lấy mất đồ trên xe của ${c.p?.name}.`,
    choices: [
      { label: 'Hỗ trợ bồi thường', hint: () => `−${fmtShort(1_500_000)}, giữ uy tín`, run: (c) => (mood(c, 'room', 6), rep(c, 1), `Bạn chia sẻ ${pay(c, 1_500_000)} cùng khách. Nên nâng cấp Cổng Trọ sớm.`) },
      { label: 'Báo công an phường', hint: () => 'Miễn phí, kết quả hên xui', run: (c) => {
        if (chance(c.s, 0.3)) return (rep(c, 2), 'Hai hôm sau công an bắt được kẻ trộm, đồ được trả lại.');
        return (mood(c, 'all', -5), rep(c, -3), 'Hồ sơ được ghi nhận, nhưng đồ không tìm lại được.');
      } },
    ],
  },
  {
    id: 'parkfire', title: 'Xe điện sạc bốc khói', category: 'Sự cố kỹ thuật', icon: 'fire', auto: 0,
    weight: (s, b) => (residents(s, b).some((p) => p.vehicle === 'ebike') ? Math.max(0, 1 - b.parking * 0.16) : 0),
    text: () => 'Một chiếc xe điện sạc qua đêm bằng ổ cắm kéo dài bốc khói khét lẹt trong nhà xe.',
    choices: [
      { label: 'Dập lửa, thay ổ sạc chuẩn', hint: (c) => `−${fmtShort(fix(c, 2_200_000))}`, run: (c) => (mood(c, 'all', 2), rep(c, 1), `May mà kịp. Hết ${pay(c, fix(c, 2_200_000))}. Nâng Nhà Để Xe lên cấp 6 để có khoang sạc riêng.`) },
      { label: 'Cấm sạc xe điện', hint: () => 'Khách đi xe điện buồn', run: (c) => (residents(c.s, c.b).filter((p) => p.vehicle === 'ebike').forEach((p) => (p.mood = clamp(p.mood - 14, 1, 100))), 'Biển cấm được dán lên. Vài người bắt đầu tìm chỗ trọ khác.') },
    ],
  },
  /* Đời sống cư dân */
  {
    id: 'noise', title: 'Hát karaoke nửa đêm', category: 'Đời sống cư dân', icon: 'note', weight: () => 1.5, auto: 0,
    target: (s, b) => personWhere((p) => p.traits.includes('noisy') || p.traits.includes('nightowl'))(s, b),
    text: (c) => `Phòng ${code(c)} hát karaoke tới 1 giờ sáng. Hàng xóm nhắn tin than phiền tới tấp.`,
    choices: [
      { label: 'Nhắc nhở nhẹ nhàng', hint: () => 'Hàng xóm vui, khách ngại', run: (c) => (mood(c, 'floor', 3), mood(c, 'room', -6), `${c.p ? givenName(c.p) : 'Khách'} xin lỗi cả tầng và cất loa.`) },
      { label: 'Lên hát cùng', hint: () => 'Vui cả làng hoặc mất lòng', run: (c) => (chance(c.s, 0.4 + skill(c.s, 'social') * 0.1) ? (mood(c, 'floor', 6), 'Bài nhạc vàng của bạn gom cả tầng lại. Không ai giận nữa!') : (mood(c, 'floor', -6), rep(c, -1), 'Giọng bạn khiến tình hình tệ hơn.')) },
      { label: 'Phạt theo nội quy', hint: () => `+${fmtShort(300_000)}, khách bực`, run: (c) => ((c.s.cash += 300_000), mood(c, 'room', -14), mood(c, 'floor', 2), 'Đã thu phạt 300k theo nội quy khu trọ.') },
    ],
  },
  {
    id: 'latepay', title: 'Xin khất tiền trọ', category: 'Đời sống cư dân', icon: 'coin', weight: () => 1.4, auto: 0,
    target: (s, b) => { const r = usableRooms(b).filter((x) => x.room.contract && !x.room.contract.owedMonths && !people(s, x.room.tenants).some((p) => p.traits.includes('punctual'))); return r.length ? (() => { const x = pick(s, r); return { roomId: x.room.id, personId: x.room.contract!.holderId }; })() : null; },
    text: (c) => `${c.p?.name} (${code(c)}) gặp khó khăn, xin khất tiền trọ tháng này và trả gộp vào tháng sau.`,
    choices: [
      { label: 'Đồng ý cho khất', hint: () => 'Tháng này chưa thu, khách biết ơn', run: (c) => (c.room?.contract && (c.room.contract.owedMonths = 1), mood(c, 'room', 12), rep(c, 1), 'Khách rối rít cảm ơn và hứa trả đủ tháng sau.') },
      { label: 'Yêu cầu trả đúng hạn', hint: () => 'Thu đủ, khách buồn', run: (c) => (mood(c, 'room', -14), 'Khách vay bạn bè để trả. Không khí hơi nặng nề.') },
      { label: 'Miễn một nửa tháng này', hint: (c) => `−${fmtShort((c.room?.rent ?? 0) / 2)}, uy tín +3`, run: (c) => (pay(c, (c.room?.rent ?? 0) / 2), mood(c, 'room', 22), rep(c, 3), 'Câu chuyện về chủ trọ tốt bụng lan khắp khu phố.') },
    ],
  },
  {
    id: 'promotion', title: 'Thăng chức, mở tiệc', category: 'Đời sống cư dân', icon: 'star', weight: () => 1.2, auto: 0, target: personWhere((p) => !['retired', 'student'].includes(p.job)),
    text: (c) => `${c.p?.name} vừa được tăng lương, muốn làm lẩu mời cả tầng.`,
    choices: [
      { label: 'Góp thùng nước ngọt', hint: () => `−${fmtShort(180_000)}, cả tầng vui`, run: (c) => (pay(c, 180_000), mood(c, 'floor', 8), c.p && (c.p.income = roundK(c.p.income * 1.18, 100_000)), 'Nồi lẩu nghi ngút, cả tầng thân nhau hơn hẳn.') },
      { label: 'Dặn giữ yên tĩnh', hint: () => 'Không tốn gì', run: (c) => (mood(c, 'floor', 2), c.p && (c.p.income = roundK(c.p.income * 1.18, 100_000)), 'Tiệc gọn nhẹ, 10 giờ đã dọn sạch.') },
    ],
  },
  {
    id: 'neighborLove', title: 'Chuyện tình hàng xóm', category: 'Đời sống cư dân', icon: 'heart', weight: () => 0, auto: 0,
    text: (c) => `${c.p?.name} và ${c.o?.name} thành một đôi. Cả khu trọ bàn tán rôm rả.`,
    choices: [
      { label: 'Chúc mừng đôi trẻ', hint: () => 'Hai người vui', run: (c) => ([c.p, c.o].forEach((p) => p && (p.mood = clamp(p.mood + 8, 0, 100))), 'Hai người đỏ mặt cảm ơn.') },
      { label: 'Tặng cặp vé xem phim', hint: () => `−${fmtShort(220_000)}, tình cảm bền hơn`, run: (c) => (pay(c, 220_000), [c.p, c.o].forEach((p) => p && ((p.mood = clamp(p.mood + 15, 0, 100)), (p.relationSince = (p.relationSince ?? c.s.week) - 10))), 'Họ về muộn, tay trong tay.') },
    ],
  },
  {
    id: 'cat', title: 'Mèo hoang trước cổng', category: 'Đời sống cư dân', icon: 'paw', weight: () => 0.7, auto: 0,
    text: () => 'Một con mèo mướp ngồi trước cổng ba hôm nay, trẻ con trong khu trọ xin nuôi.',
    choices: [
      { label: 'Nhận làm mèo khu trọ', hint: () => `−${fmtShort(350_000)}, ai cũng vui`, run: (c) => (pay(c, 350_000), mood(c, 'all', 5), 'Mèo Mướp chính thức nhận chức trưởng ban diệt chuột.') },
      { label: 'Tìm nhà mới cho mèo', hint: () => 'Miễn phí', run: (c) => (mood(c, 'all', 1), 'Một gia đình cuối phố đã đón Mướp về.') },
    ],
  },
  {
    id: 'garden', title: 'Xin trồng rau ban công', category: 'Đời sống cư dân', icon: 'leaf', weight: () => 0.8, auto: 0, target: personWhere((p) => p.age >= 25),
    text: (c) => `${c.p?.name} muốn đặt mấy thùng xốp trồng rau thơm ở hành lang.`,
    choices: [
      { label: 'Ủng hộ, mua thêm chậu', hint: () => `−${fmtShort(250_000)}, tầng vui hơn`, run: (c) => (pay(c, 250_000), mood(c, 'floor', 6), 'Hành lang xanh mướt, nhà nào cũng có rau ăn.') },
      { label: 'Không cho để hành lang', hint: () => 'Lối thoát hiểm thông thoáng', run: (c) => (mood(c, 'room', -5), rep(c, 1), 'Lối đi vẫn thoáng, PCCC khen.') },
    ],
  },
  {
    id: 'sick', title: 'Khách sốt cao', category: 'Đời sống cư dân', icon: 'heart', weight: (s) => (dateOf(s.week).season === 3 || rainy(s) ? 1.4 : 0.6), auto: 0, target: personWhere(() => true),
    text: (c) => `${c.p?.name} ở phòng ${code(c)} sốt cao, không có người thân bên cạnh.`,
    choices: [
      { label: 'Đưa đi khám', hint: () => `−${fmtShort(500_000)}, khách nhớ mãi`, run: (c) => (pay(c, 500_000), mood(c, 'room', 16), rep(c, 2), c.p && (c.p.health = clamp(c.p.health + 6, 0, 100)), 'Khám xong về còn được bạn nấu cháo hành.') },
      { label: 'Nhờ hàng xóm để ý', hint: () => 'Miễn phí, sức khỏe giảm', run: (c) => (c.p && (c.p.health = clamp(c.p.health - 10, 5, 100)), mood(c, 'room', -3), 'Mấy hôm sau khách đỡ, nhưng gầy đi trông thấy.') },
    ],
  },
  {
    id: 'laundryqueue', title: 'Cãi nhau vì máy giặt', category: 'Đời sống cư dân', icon: 'shirt', auto: 0,
    weight: (s, b) => (b.floors.some((f) => !f.building && laundryStat(s, b, f).fill > 1) ? 2 : 0),
    text: () => 'Khu giặt chung quá đông, hai phòng to tiếng vì giành nhau sào phơi.',
    choices: [
      { label: 'Lập lịch giặt theo phòng', hint: () => 'Miễn phí, tạm ổn', run: (c) => (mood(c, 'all', 1), 'Tờ lịch dán ngay cửa. Nên nâng cấp Khu Giặt Phơi Chung.') },
      { label: 'Trả tiền giặt ngoài một tuần', hint: () => `−${fmtShort(600_000)}`, run: (c) => (pay(c, 600_000), mood(c, 'all', 5), 'Cả tầng thơm phức mùi nước xả.') },
    ],
  },
  /* Biến động khu vực */
  {
    id: 'season', title: 'Mùa cao điểm thuê phòng', category: 'Biến động khu vực', icon: 'people', weight: (s) => (isEnrollment(s.week) ? 2.6 : 0), auto: 0,
    text: (c) => (areaOf(c.b.areaId).type === 'industrial' ? 'Nhà máy trong vùng tuyển ồ ạt. Người tìm phòng đứng kín cổng.' : 'Tân sinh viên đổ về nhập học. Người tìm phòng đứng kín cổng.'),
    choices: [
      { label: 'Treo băng rôn chào đón', hint: () => `−${fmtShort(400_000)}, nhu cầu +25 trong 6 tuần`, run: (c) => (pay(c, 400_000), (c.b.boost += 25), (c.b.boostWeeks = 6), 'Điện thoại reo không ngớt.') },
      { label: 'Cứ để tự nhiên', hint: () => 'Nhu cầu +10 trong 4 tuần', run: (c) => ((c.b.boost += 10), (c.b.boostWeeks = 4), 'Khách vẫn đều đều hỏi thăm.') },
    ],
  },
  {
    id: 'inspection', title: 'Kiểm tra PCCC & tạm trú', category: 'Biến động khu vực', icon: 'shield', weight: () => 0.9, auto: 0,
    text: (c) => `Đoàn liên ngành ghé kiểm tra. Nhà Để Xe đang ở cấp ${c.b.parking}${c.b.parking >= 4 ? ', có đủ bình chữa cháy.' : ', chưa có thiết bị chữa cháy.'}`,
    choices: [
      { label: 'Phối hợp kiểm tra', hint: (c) => (c.b.parking >= 4 ? 'Đủ điều kiện, uy tín +4' : `Bị phạt ${fmtShort(3_000_000)}`), run: (c) => (c.b.parking >= 4 ? (rep(c, 4), 'Đoàn khen khu trọ gương mẫu.') : (rep(c, -3), (c.b.alert = undefined), `Lập biên bản, nộp phạt ${pay(c, 3_000_000)}. Nâng Nhà Để Xe lên cấp 4 để đạt chuẩn.`)) },
      { label: 'Mua gấp bình chữa cháy', hint: () => `−${fmtShort(1_400_000)}, qua đợt này`, run: (c) => (pay(c, 1_400_000), rep(c, 1), 'Bình đỏ dựng ngay ngắn trước khi đoàn tới tầng 1.') },
    ],
  },
  {
    id: 'blackout', title: 'Mất điện luân phiên', category: 'Biến động khu vực', icon: 'bolt', weight: (s) => (s.weather === 'hot' ? 2.4 : 0), auto: 0,
    text: () => 'Nắng nóng kỷ lục, điện lực cắt luân phiên cả khu phố từ sáng tới tối.',
    choices: [
      { label: 'Thuê máy phát điện', hint: () => `−${fmtShort(1_600_000)}, khách biết ơn`, run: (c) => (pay(c, 1_600_000), mood(c, 'all', 9), rep(c, 2), 'Cả khu phố tối om, chỉ khu trọ của bạn sáng đèn.') },
      { label: 'Phát nước đá', hint: () => `−${fmtShort(150_000)}`, run: (c) => (pay(c, 150_000), mood(c, 'all', -3), 'Ai cũng ra hành lang hóng gió, kể chuyện ma.') },
      { label: 'Chờ có điện', hint: () => 'Hài lòng giảm mạnh', run: (c) => (mood(c, 'all', -10), 'Một ngày dài lê thê và nhễ nhại mồ hôi.') },
    ],
  },
  {
    id: 'newshop', title: 'Khu vực có tiện ích mới', category: 'Biến động khu vực', icon: 'shop', weight: (_, b) => (b.extraAmenities.length < 4 ? 0.6 : 0), auto: 0,
    text: () => 'Đầu phố sắp khai trương một địa điểm mới, dân cư kéo về đông hơn.',
    choices: [{ label: 'Ghé chúc mừng khai trương', hint: () => 'Sức hút khu vực tăng vĩnh viễn', run: (c) => {
      const n = pick(c.s, ['Nhà sách', 'Phòng khám', 'Trạm xe buýt mới', 'Quán bún bò', 'Trung tâm Anh ngữ', 'Cửa hàng tiện lợi'].filter((x) => !c.b.extraAmenities.includes(x)));
      c.b.extraAmenities.push(n);
      return `${n} đã mở cửa. Khu trọ của bạn đắt giá hơn một chút.`;
    } }],
  },
  {
    id: 'trashfine', title: 'Tổ dân phố nhắc nhở', category: 'Biến động khu vực', icon: 'trash', weight: (_, b) => (trashStat(b).fill > 0.9 && b.trash < 10 ? 3 : 0), auto: 0,
    text: () => 'Túi rác tràn ra vỉa hè, bác tổ trưởng dân phố xuống tận nơi nhắc nhở.',
    choices: [
      { label: 'Thuê xe gom ngay', hint: () => `−${fmtShort(450_000)}, sạch bong`, run: (c) => (pay(c, 450_000), (c.b.trashFill = 0), 'Khu rác sạch trơn, vỉa hè được rửa thơm tho.') },
      { label: 'Hứa sẽ dọn', hint: () => 'Uy tín −3', run: (c) => (rep(c, -3), mood(c, 'all', -2), 'Bác tổ trưởng lắc đầu ghi vào sổ.') },
    ],
  },
  {
    id: 'overpark', title: 'Kẹt xe trong nhà xe', category: 'Biến động khu vực', icon: 'bike', weight: (s, b) => (parkingStat(s, b).fill > 1 ? 2.4 : 0), auto: 0,
    text: (c) => { const p = parkingStat(c.s, c.b); return `${p.used} xe chen nhau trong ${p.cap} chỗ. Sáng nay cả dãy xe đổ như domino.`; },
    choices: [
      { label: 'Gửi bớt xe ra ngoài', hint: () => `−${fmtShort(500_000)}, tạm ổn`, run: (c) => (pay(c, 500_000), mood(c, 'all', 2), 'Tạm thông thoáng. Nên nâng cấp Nhà Để Xe.') },
      { label: 'Ai về sau tự lo', hint: () => 'Khách bực mình', run: (c) => (mood(c, 'all', -6), 'Xe dựng tràn ra vỉa hè, ai cũng cau có.') },
    ],
  },
  {
    id: 'tet', title: 'Tết đến xuân về', category: 'Biến động khu vực', icon: 'star', weight: (s) => (isTet(s.week) ? 14 : 0), auto: 1,
    text: () => 'Khu trọ thơm mùi bánh chưng. Khách lục tục về quê, vài người ở lại đón giao thừa.',
    choices: [
      { label: 'Lì xì cả khu trọ', hint: (c) => `−${fmtShort(residents(c.s, c.b).length * 200_000)}, hài lòng +12`, run: (c) => (pay(c, residents(c.s, c.b).length * 200_000), mood(c, 'all', 12), rep(c, 4), 'Phong bao đỏ trao tay, tiếng cười rộn khắp hành lang.') },
      { label: 'Tặng mỗi phòng cặp bánh chưng', hint: (c) => `−${fmtShort(usableRooms(c.b).filter((r) => r.room.tenants.length).length * 180_000)}, hài lòng +6`, run: (c) => (pay(c, usableRooms(c.b).filter((r) => r.room.tenants.length).length * 180_000), mood(c, 'all', 6), rep(c, 2), 'Bánh chưng xanh, câu đối đỏ, ai cũng hẹn năm sau ở tiếp.') },
      { label: 'Chúc Tết bằng lời', hint: () => 'Miễn phí', run: () => 'Một lời chúc chân thành cũng đủ ấm lòng.' },
    ],
  },
  /* Gia đình */
  {
    id: 'newlywed', title: 'Đôi vợ chồng mới xin thuê phòng', category: 'Gia đình', icon: 'heart', weight: () => 0, auto: 0,
    text: (c) => {
      const next = [c.p, c.o].some((x) => x && liveWithParents(c.s, x));
      return `${c.p?.name} và ${c.o?.name} vừa kết hôn. ${next ? 'Lớn lên trong khu trọ này, họ muốn ở gần bố mẹ' : 'Phòng cũ quá chật, họ muốn ở lại khu trọ'} và xin ký hợp đồng phòng ${code(c)} (${fmtShort(c.room?.rent ?? 0)}/tháng).`;
    },
    choices: [
      { label: 'Ký hợp đồng 12 tháng', hint: (c) => `Nhận cọc ${fmtShort(c.room?.rent ?? 0)}`, run: (c) => {
        if (!c.p || !c.o || !c.room) return 'Đôi trẻ đã đổi ý.';
        settleCouple(c.s, c.b, c.p, c.o, c.room.id);
        return `Gia đình mới dọn vào phòng ${code(c)}. Mối dây với bố mẹ vẫn còn nguyên trong gia phả.`;
      } },
      { label: 'Tặng kèm quà cưới', hint: () => `−${fmtShort(1_000_000)}, uy tín +3`, run: (c) => {
        if (!c.p || !c.o || !c.room) return 'Đôi trẻ đã đổi ý.';
        pay(c, 1_000_000);
        settleCouple(c.s, c.b, c.p, c.o, c.room.id);
        [c.p, c.o].forEach((p) => (p.mood = clamp(p.mood + 12, 0, 100)));
        rep(c, 3);
        return 'Bộ nồi mới và lời chúc trăm năm hạnh phúc.';
      } },
      { label: 'Từ chối', hint: () => 'Họ sẽ rời khu trọ', run: (c) => {
        if (c.p && c.o) departCouple(c.s, c.b, c.p, c.o);
        rep(c, -2);
        return 'Đôi trẻ ngậm ngùi dọn đi nơi khác.';
      } },
    ],
  },
];
export const EVENT = Object.fromEntries(EVENTS.map((e) => [e.id, e])) as Record<string, EventDef>;

export function eventCtx(s: GameState, e: PendingEvent): Ctx | null {
  const b = s.buildings.find((x) => x.id === e.buildingId);
  if (!b) return null;
  const r = findRoom(b, e.roomId);
  return { s, b, room: r?.room, floor: r?.floor, fi: r?.fi, p: e.personId ? s.people[e.personId] : undefined, o: e.otherId ? s.people[e.otherId] : undefined };
}
/** Sự kiện còn hợp lệ không (người liên quan có thể đã rời đi khi sự kiện đang chờ). */
export function eventValid(s: GameState, e: PendingEvent): boolean {
  const c = eventCtx(s, e);
  if (!c) return false;
  if (e.roomId && !c.room) return false;
  if (e.defId === 'newlywed') return !!c.p?.alive && !!c.o?.alive && !!c.room && !c.room.tenants.length;
  if (e.personId && !c.p) return false;
  return true;
}
export function resolveEvent(s: GameState, e: PendingEvent, choice: number): string {
  s.events = s.events.filter((x) => x.uid !== e.uid);
  const c = eventCtx(s, e);
  const def = EVENT[e.defId];
  if (!c || !def) return '';
  if (!eventValid(s, e)) {
    if (e.defId === 'newlywed' && c.p && c.o) departCouple(s, c.b, c.p, c.o);
    return 'Tình hình đã thay đổi, sự việc tự khép lại.';
  }
  const text = def.choices[choice].run(c);
  s.stats.events++;
  s.landlord.exp += 8;
  log(s, 'event', `${def.title}: ${text}`, c.b.id);
  return text;
}

export function tickEvents(s: GameState, b: Building) {
  if (!residents(s, b).length) return;
  if (isTet(s.week) && !s.cooldown['tet' + b.id]) {
    s.cooldown['tet' + b.id] = s.week + 40;
    queueEvent(s, { defId: 'tet', buildingId: b.id }, true);
    return;
  }
  const rate = 0.13 + Math.min(0.12, usableRooms(b).length * 0.006);
  if (s.events.some((e) => e.buildingId === b.id) || !chance(s, rate)) return;
  const pool = EVENTS.filter((e) => e.id !== 'tet' && !(s.cooldown[e.id + b.id] > s.week) && e.weight(s, b) > 0);
  if (!pool.length) return;
  const def = weighted(s, pool, (e) => e.weight(s, b));
  const target = def.target ? def.target(s, b) : {};
  if (!target) return;
  s.cooldown[def.id + b.id] = s.week + Math.round(between(s, 10, 20));
  queueEvent(s, { defId: def.id, buildingId: b.id, ...target });
}
export { LAUNDRY_LEVELS, LAYOUTS, leaveRoom };
