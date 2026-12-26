import type { GameState } from '../engine/types';
import { occupancy, residents, usableRooms } from '../engine/economy';

export interface Mission {
  title: string;
  desc: string;
  reward: number;
  exp: number;
  progress: (s: GameState) => [number, number];
}
const best = (s: GameState, f: (b: GameState['buildings'][number]) => number) => Math.max(...s.buildings.map(f));
const rooms = (s: GameState) => s.buildings.reduce((n, b) => n + usableRooms(b).length, 0);
const tenants = (s: GameState) => s.buildings.reduce((n, b) => n + residents(s, b).length, 0);

export const MISSIONS: Mission[] = [
  { title: 'Khách đầu tiên', desc: 'Đăng tin tìm khách rồi ký hợp đồng với một người trong mục Khách thuê.', reward: 3e6, exp: 20, progress: (s) => [s.stats.signed, 1] },
  { title: 'Kín phòng', desc: 'Lấp đầy cả hai phòng ban đầu.', reward: 5e6, exp: 25, progress: (s) => [best(s, (b) => occupancy(b).used), 2] },
  { title: 'Chỉnh trang', desc: 'Nâng một phòng bất kỳ lên cấp 3.', reward: 6e6, exp: 30, progress: (s) => [best(s, (b) => Math.max(...usableRooms(b).map((r) => r.room.level))), 3] },
  { title: 'Thêm phòng mới', desc: 'Xây thêm phòng ở các ô trống Tầng 1, đạt 4 phòng.', reward: 10e6, exp: 40, progress: (s) => [rooms(s), 4] },
  { title: 'Tầng trệt tươm tất', desc: 'Nâng Cổng, Nhà Xe hoặc Khu Rác lên cấp 3.', reward: 8e6, exp: 40, progress: (s) => [best(s, (b) => Math.max(b.gate, b.parking, b.trash)), 3] },
  { title: 'Kín tầng đầu', desc: 'Xây đủ 6 phòng ở Tầng 1.', reward: 15e6, exp: 60, progress: (s) => [rooms(s), 6] },
  { title: 'Vươn cao', desc: 'Xây thêm một tầng mới, chọn 1 trong 5 kiểu sàn.', reward: 20e6, exp: 80, progress: (s) => [best(s, (b) => b.floors.length), 2] },
  { title: 'Tiếng lành đồn xa', desc: 'Đạt uy tín 70.', reward: 15e6, exp: 80, progress: (s) => [Math.round(best(s, (b) => b.reputation)), 70] },
  { title: 'Khu trọ nhỏ, chợ nhỏ', desc: 'Xây tiện ích đầu tiên cạnh tòa nhà.', reward: 18e6, exp: 90, progress: (s) => [best(s, (b) => b.amenities.filter(Boolean).length), 1] },
  { title: 'Tiếng khóc chào đời', desc: 'Một em bé được sinh ra trong khu trọ.', reward: 12e6, exp: 90, progress: (s) => [s.stats.births, 1] },
  { title: 'Hai mươi cư dân', desc: 'Có 20 người cùng sống trong các khu trọ của bạn.', reward: 25e6, exp: 110, progress: (s) => [tenants(s), 20] },
  { title: 'Khỏi leo thang', desc: 'Lắp thang máy cho một tòa nhà.', reward: 25e6, exp: 120, progress: (s) => [s.buildings.some((b) => b.elevator) ? 1 : 0, 1] },
  { title: 'Chi nhánh thứ hai', desc: 'Mua đất và mở khu trọ ở khu vực khác.', reward: 50e6, exp: 160, progress: (s) => [s.buildings.length, 2] },
  { title: 'Cao cấp thật sự', desc: 'Nâng một phòng lên cấp 10.', reward: 40e6, exp: 160, progress: (s) => [best(s, (b) => Math.max(...usableRooms(b).map((r) => r.room.level))), 10] },
  { title: 'Năm tầng lầu', desc: 'Sở hữu tòa nhà 5 tầng phòng.', reward: 80e6, exp: 200, progress: (s) => [best(s, (b) => b.floors.length), 5] },
  { title: 'Đời con nối tiếp', desc: 'Con của khách thuê kết hôn và ký hợp đồng phòng mới trong khu trọ.', reward: 100e6, exp: 300, progress: (s) => [s.stats.generations, 1] },
  { title: 'Trùm nhà trọ', desc: 'Tổng cộng 100 cư dân trên mọi chi nhánh.', reward: 300e6, exp: 500, progress: (s) => [tenants(s), 100] },
];

export const SKILLS = {
  negotiate: { name: 'Thương lượng', desc: 'Khách chấp nhận mức giá cao hơn 2% mỗi cấp' },
  handy: { name: 'Khéo tay', desc: 'Giảm 5% chi phí nâng cấp, 8% chi phí sửa chữa mỗi cấp' },
  social: { name: 'Giao tiếp', desc: 'Tăng hài lòng của mọi khách thuê' },
  marketing: { name: 'Tiếp thị', desc: 'Thêm 12% khách ứng tuyển mỗi cấp' },
  finance: { name: 'Tài chính', desc: 'Giảm 4% chi phí xây dựng và lãi vay mỗi cấp' },
} as const;
export const SKILL_MAX = 5;
