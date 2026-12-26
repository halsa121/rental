import type { LayoutId, RoomKind } from '../engine/types';

/**
 * BẢNG CẤU HÌNH TẬP TRUNG: 5 kiểu sàn, 5 hạng phòng (10 cấp), Khu Giặt Phơi Chung (10 cấp).
 * Engine, renderer và UI đều đọc từ đây.
 */
export interface RoomKindDef {
  name: string;
  short: string;
  unit: number;
  cells: number;
  hasPrivateBathroom: true;
  hasPrivateLaundry: boolean;
  maxChildren: number;
  /** Sức chứa người lớn trước/sau khi mở rộng, và cấp mở rộng. */
  adults: [number, number, number];
  /** Bề rộng WC và lô gia giặt phơi riêng (ô). */
  wc: number;
  loggia: number;
  rentFactor: number;
}
export const ROOM_KINDS: Record<RoomKind, RoomKindDef> = {
  small: { name: 'Phòng Nhỏ', short: 'Nhỏ', unit: 1, cells: 6, hasPrivateBathroom: true, hasPrivateLaundry: false, maxChildren: 1, adults: [1, 2, 5], wc: 2.5, loggia: 0, rentFactor: 1 },
  smallPlus: { name: 'Phòng Nhỏ+', short: 'Nhỏ+', unit: 1.5, cells: 9, hasPrivateBathroom: true, hasPrivateLaundry: false, maxChildren: 1, adults: [1, 2, 4], wc: 3, loggia: 0, rentFactor: 1.42 },
  medium: { name: 'Phòng Vừa', short: 'Vừa', unit: 2, cells: 12, hasPrivateBathroom: true, hasPrivateLaundry: true, maxChildren: 2, adults: [2, 2, 1], wc: 3, loggia: 2, rentFactor: 2.02 },
  mediumPlus: { name: 'Phòng To Vừa', short: 'To Vừa', unit: 2.5, cells: 15, hasPrivateBathroom: true, hasPrivateLaundry: true, maxChildren: 2, adults: [3, 3, 1], wc: 3.5, loggia: 2.5, rentFactor: 2.5 },
  large: { name: 'Phòng Lớn', short: 'Lớn', unit: 3, cells: 18, hasPrivateBathroom: true, hasPrivateLaundry: true, maxChildren: 3, adults: [3, 3, 1], wc: 4, loggia: 3, rentFactor: 3 },
};
export const ROOM_KIND_IDS = Object.keys(ROOM_KINDS) as RoomKind[];
export const adultCap = (k: RoomKind, level: number) => {
  const [a, b, at] = ROOM_KINDS[k].adults;
  return level >= at ? b : a;
};

export interface LayoutDef {
  id: LayoutId;
  name: string;
  tag: string;
  factor: number;
  rooms: RoomKind[];
  sharedLaundry: boolean;
  desc: string;
}
export const LAYOUTS: Record<LayoutId, LayoutDef> = {
  F6: { id: 'F6', name: 'Sàn 6 phòng', tag: 'Mật độ cao', factor: 1, rooms: ['small', 'small', 'small', 'small', 'small', 'small'], sharedLaundry: true, desc: '6 Phòng Nhỏ. Rẻ nhất, khu giặt chung dễ quá tải.' },
  F4: { id: 'F4', name: 'Sàn 4 phòng', tag: 'Cân bằng', factor: 1.6, rooms: ['small', 'small', 'medium', 'medium'], sharedLaundry: true, desc: '2 Phòng Nhỏ gần cầu thang, 2 Phòng Vừa cuối tầng.' },
  F3A: { id: 'F3A', name: 'Sàn 3A', tag: '1 To, 2 Nhỏ', factor: 1.95, rooms: ['smallPlus', 'smallPlus', 'large'], sharedLaundry: true, desc: '2 Phòng Nhỏ+ và 1 Phòng Lớn yên tĩnh cuối tầng.' },
  F3B: { id: 'F3B', name: 'Sàn 3B', tag: '2 To, 1 Nhỏ', factor: 2.15, rooms: ['small', 'mediumPlus', 'mediumPlus'], sharedLaundry: true, desc: '1 Phòng Nhỏ sát cầu thang, 2 Phòng To Vừa.' },
  F2: { id: 'F2', name: 'Sàn 2 phòng', tag: 'Cao cấp nhất', factor: 2.5, rooms: ['large', 'large'], sharedLaundry: false, desc: '2 Phòng Lớn. Đầu tầng là Sảnh Ban Công Thư Giãn.' },
};
export const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];

export const MAX_FLOORS = 10;
export const ELEVATOR_REQUIRED_FROM = 7;

/** Hệ số giá thuê theo cấp phòng 1–10. */
export const LEVEL_RENT = [1, 1.13, 1.27, 1.43, 1.62, 1.84, 2.07, 2.33, 2.62, 3];

const N = 99;
/**
 * Cấp mà mỗi món nội thất xuất hiện, theo thứ tự [Nhỏ, Nhỏ+, Vừa, To Vừa, Lớn]. 99 = không có.
 * Renderer vẽ theo bảng này, engine tính tiện nghi/miễn nhiễm thời tiết theo cùng bảng.
 */
const F = {
  steelBed: [4, 1, 1, 1, N], woodBed: [N, N, 6, 5, 1], loft: [5, 4, N, N, N],
  fabricWardrobe: [2, 2, 1, 1, N], woodWardrobe: [7, 6, 3, 2, 1], glassWardrobe: [N, N, N, N, 9],
  shoeRack: [2, 2, 2, 2, 2], curtain: [2, 2, 2, 2, 2], curtain2: [10, 8, 7, 6, 7],
  kitchen: [3, 1, 1, 1, 1], stove: [3, 3, 2, 1, 1], induction: [6, 5, 4, 3, 2], upperCabinet: [9, 9, 9, 6, 3], microwave: [9, 9, 9, 6, 6], hood: [N, N, 9, 6, 6], coffee: [N, N, N, 10, 10],
  bottle: [3, 3, 2, 2, 2], dispenser: [N, N, N, 8, 6], ricecooker: [3, 3, 2, 1, 2], kettle: [7, 6, 2, 2, 2],
  desk: [5, 3, 3, 1, 1], lamp: [3, 3, 3, 4, 3], officeChair: [8, 8, 10, 8, 5], bookshelf: [4, 6, 8, 7, 5],
  standFan: [4, 4, 1, 1, 1], ac: [6, 5, 5, 4, 3], heater: [6, 5, 5, 4, 3], fridge: [7, 6, 4, 3, 2],
  tile: [2, 2, 2, 1, 1], woodFloor: [8, 8, 8, 7, 7], rug: [8, 7, 6, 5, 4], mirror: [8, 7, 3, 2, 2], pegboard: [8, 7, N, N, N], plant: [8, 7, 7, 7, 8],
  beanbag: [N, 7, N, N, N], sofa: [N, N, 6, 5, 4], tv: [N, N, 7, 5, 4], coffeeTable: [N, N, 6, 5, 4], dining: [N, 9, 4, 3, 1],
  slatWall: [10, 10, 8, 9, 7], partition: [N, N, 9, 7, 6], floorLamp: [N, N, 8, 7, 7], painting: [N, N, 8, 8, 8], ledStrip: [10, 10, 10, 9, 9], purifier: [N, N, 10, 9, 9], wifi: [7, 6, 5, 4, 3],
  wcMirror: [2, 2, 2, 1, 1], wcShower: [3, 3, 3, 2, 1], wcTile: [4, 3, 3, 2, 1], wcGlass: [N, 8, 9, 8, 8],
  washerTop: [N, N, 4, 3, 2], washerFront: [N, N, 7, 6, 5], dryer: [N, N, 10, 9, 8], loggiaRoof: [N, N, 5, 4, 4], smartRack: [N, N, 6, 6, 4],
  loftCurtain: [9, 9, N, N, N], brass: [N, N, N, 10, 10], smartLock: [N, N, N, 9, 9], soundproof: [10, 10, 10, 10, 10],
} as const satisfies Record<string, readonly number[]>;
export type Feature = keyof typeof F;
export const FEATURE_LEVEL: Record<Feature, readonly number[]> = F;
export const has = (k: RoomKind, level: number, f: Feature) => level >= F[f][ROOM_KIND_IDS.indexOf(k)];

/** [tên cấp, điểm mới] cho từng hạng phòng, cấp 1–10. */
export const ROOM_LEVELS: Record<RoomKind, [string, string][]> = {
  small: [
    ['Trọ thô sơ', 'Tường vôi cũ, nền xi măng, nệm gấp + chiếu cói, quạt hộp, WC khép kín cơ bản'],
    ['Sạch sẽ cơ bản', 'Sơn tường sáng, gạch men, tủ vải, kệ giày, rèm cửa sổ'],
    ['Bếp mini & Học tập', 'Bệ bếp có bồn rửa, nồi cơm, bình nước 20L, đèn bàn, WC có vòi sen'],
    ['Giường sắt & Làm mát', 'Giường sắt sơn tĩnh điện, quạt đứng, kệ sách, WC ốp gạch nửa tường'],
    ['Gác lửng', 'Gác lửng gỗ + thang sắt, bàn học chữ K. Ở ghép được 2 người'],
    ['Điều hòa & Nóng lạnh', 'Điều hòa, bình nóng lạnh, bếp từ đơn. Hết sợ nắng nóng, rét'],
    ['Tủ lạnh & Tủ gỗ', 'Tủ lạnh mini, ấm siêu tốc, tủ gỗ, Wi-Fi ổn định'],
    ['Chỉnh trang ấm cúng', 'Sàn giả gỗ, ghế đệm, thảm, gương toàn thân, cây xanh'],
    ['Tối ưu công năng', 'Rèm gác riêng tư, tủ bếp trên–dưới, lò vi sóng, đèn LED trần'],
    ['Phòng Nhỏ Cao Cấp', 'Lam gỗ ấm, kính cách âm, dây đèn LED, tủ kịch tường'],
  ],
  smallPlus: [
    ['Cơ bản rộng rãi', 'Giường sắt đơn, bàn gỗ nhỏ, bệ bếp mini, WC rộng hơn'],
    ['Hoàn thiện cơ bản', 'Gạch men sáng, tủ vải lớn, kệ giày 3 tầng, rèm mỏng'],
    ['Bếp & Góc làm việc', 'Bếp ốp gạch có bồn rửa, bàn chữ K rộng, WC vòi sen + lavabo'],
    ['Gác lửng rộng thoáng', 'Gác lửng gỗ rộng, quạt đứng. Ở ghép được 2 người'],
    ['Điều hòa & Nóng lạnh sớm', 'Điều hòa, bình nóng lạnh, bếp từ đơn'],
    ['Tủ lạnh & Tủ gỗ', 'Tủ lạnh 2 cánh nhỏ, tủ gỗ 2 cánh, Wi-Fi riêng'],
    ['Góc đọc sách', 'Ghế lười, thảm họa tiết, gương, pegboard, cây xanh'],
    ['Sàn gỗ & Cải tạo WC', 'Sàn giả gỗ, ghế đệm tựa, rèm 2 lớp, WC vách kính'],
    ['Tiện nghi hiện đại', 'Rèm gác, tủ bếp trên–dưới, lò vi sóng, bàn ăn gấp'],
    ['Chuẩn căn hộ nhỏ', 'Lam gỗ, cửa cách âm, điều hòa êm, dây đèn LED ấm'],
  ],
  medium: [
    ['Rộng cơ bản', 'Giường sắt đôi, bệ bếp, WC + góc giặt phơi riêng'],
    ['Nội thất gọn sạch', 'Gạch men sáng, rèm 2 cánh, bếp ga đơn, kệ giày'],
    ['Tủ gỗ & Bàn đôi', 'Tủ gỗ 2 cánh, bàn làm việc 2 người, gương toàn thân'],
    ['Tủ lạnh & Máy giặt riêng', 'Tủ lạnh 2 cánh, bếp từ, bàn ăn, máy giặt cửa trên'],
    ['Điều hòa & Nóng lạnh', 'Điều hòa, bình nóng lạnh, mái che lô gia'],
    ['Góc thư giãn', 'Giường gỗ hộc kéo, sofa 2 chỗ, bàn trà, giàn phơi thông minh'],
    ['Giải trí', 'TV treo tường, máy giặt lồng ngang, rèm 2 lớp, cây xanh'],
    ['Sàn gỗ & Ánh sáng ấm', 'Sàn gỗ, lam gỗ đầu giường, đèn cây, kệ sách, tranh'],
    ['Bếp hiện đại', 'Tủ bếp trên–dưới, hút mùi, vách nan gỗ, WC vách kính'],
    ['Phòng Vừa Cao Cấp', 'Ghế công thái học, lọc không khí, máy giặt sấy, LED hắt trần'],
  ],
  mediumPlus: [
    ['Studio gọn cơ bản', 'Giường sắt đôi, bếp thẳng, WC rộng + lô gia giặt phơi riêng'],
    ['Nội thất gỗ', 'Tủ gỗ lớn, ấm siêu tốc, rèm lớn, gương, WC đủ thiết bị'],
    ['Tủ lạnh & Máy giặt', 'Tủ lạnh, bếp từ đôi, bàn ăn gỗ, máy giặt cửa trên'],
    ['Điều hòa & Nước nóng', 'Điều hòa công suất lớn, bình nóng lạnh, mái che lô gia'],
    ['Phòng khách & Giải trí', 'Giường gỗ, sofa, bàn trà, thảm lớn, TV treo tường'],
    ['Bếp đủ món', 'Máy giặt lồng ngang, giàn phơi thông minh, tủ bếp trên, vi sóng'],
    ['Phân tách không gian', 'Sàn gỗ, vách nan gỗ, đèn cây, kệ sách, cây xanh'],
    ['Góc làm việc tại nhà', 'WC vân đá vách kính, ghế công thái học, cây nước nóng lạnh'],
    ['Căn hộ thông minh', 'Khóa thẻ từ, máy sấy xếp chồng, lọc không khí, đèn hắt'],
    ['Studio Hạng Sang', 'Gỗ ấm – kem – chỉ đồng, góc cà phê, cách âm chuẩn'],
  ],
  large: [
    ['Mặt bằng studio lớn', 'Giường gỗ đôi, bàn ăn + bàn làm việc, bếp, ban công giặt phơi'],
    ['Điện gia dụng', 'Tủ lạnh lớn, bếp từ đôi, máy giặt cửa trên riêng'],
    ['Điều hòa & Tủ bếp', 'Điều hòa lớn, bình nóng lạnh, tủ bếp trên–dưới'],
    ['Phòng khách hoàn chỉnh', 'Sofa 3 chỗ, bàn trà, TV, thảm lớn, giàn phơi thông minh'],
    ['Góc làm việc sâu', 'Máy giặt lồng ngang, ghế xoay êm, kệ sách lớn, Wi-Fi tốc độ cao'],
    ['Tách phòng', 'Vách ngăn phòng ngủ, lò vi sóng, hút mùi, cây lọc nước'],
    ['Sàn gỗ & Đèn ấm', 'Sàn gỗ cao cấp, rèm kịch trần, lam gỗ, đèn cây'],
    ['WC đá kính & Máy sấy', 'WC vân đá vách kính, máy sấy xếp chồng, cây xanh'],
    ['Căn hộ thông minh', 'Khóa vân tay, lọc không khí, tủ cánh kính, đèn hắt tường'],
    ['Penthouse Đỉnh Cao', 'Gỗ ấm – kem – chỉ đồng, góc cà phê, vườn nhỏ ban công'],
  ],
};

/** Khu Giặt Phơi Chung 1–10: [tên, mô tả, số máy giặt, số lượt đồ/tuần]. */
export const LAUNDRY_LEVELS: { name: string; desc: string; washers: number; capacity: number; roof: boolean; dryer: boolean }[] = [
  { name: 'Sơ khai lộ thiên', desc: 'Bệ giặt tay 2 vòi, chậu nhựa, dây kẽm phơi đồ', washers: 0, capacity: 3, roof: false, dryer: false },
  { name: 'Chỉnh trang gọn', desc: 'Nền chống trơn, 2 sào phơi inox, đèn tuýp', washers: 0, capacity: 4, roof: false, dryer: false },
  { name: 'Máy giặt chung đầu tiên', desc: 'Máy giặt cửa trên thu xu, gạch chống trượt', washers: 1, capacity: 6, roof: false, dryer: false },
  { name: 'Mái che chống mưa', desc: 'Mái nhựa lấy sáng che kín khu phơi', washers: 1, capacity: 7, roof: true, dryer: false },
  { name: 'Tăng công suất', desc: '2 máy giặt, đánh số vị trí phơi theo phòng', washers: 2, capacity: 9, roof: true, dryer: false },
  { name: 'Máy sấy', desc: 'Máy sấy xếp tầng, hết lo đồ ẩm mùa nồm', washers: 2, capacity: 11, roof: true, dryer: true },
  { name: 'Giàn phơi 2 tầng', desc: 'Giàn phơi kéo 2 tầng, lưới chống bụi', washers: 2, capacity: 13, roof: true, dryer: true },
  { name: 'Máy giặt lồng ngang', desc: 'Dãy máy cửa kính tròn, gạch thẻ sáng, đèn LED', washers: 3, capacity: 15, roof: true, dryer: true },
  { name: 'Tự động hóa', desc: 'Thu phí bằng QR, bảng báo máy trống, góc ủi đồ', washers: 3, capacity: 17, roof: true, dryer: true },
  { name: 'Khu giặt sấy kiểu mẫu', desc: 'Khung xanh than, lam gỗ, mái kính, bồn cây', washers: 3, capacity: 20, roof: true, dryer: true },
];
