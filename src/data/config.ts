/**
 * BẢNG CẤU HÌNH TẬP TRUNG
 * 5 kiểu sàn, 5 hạng phòng (10 cấp), Khu Giặt Phơi Chung (10 cấp), Tầng Trệt (3 hạng mục × 10 cấp).
 * Nguồn: docs/floors-rooms-master-spec.md, docs/ground-floor-spec.md, docs/game-v1-spec.md
 */

export const TILE = 16;
export const UNIT_CELLS = 6; // 1 đơn vị phòng = 6 ô
export const ROOMS_CELLS = 36; // khối phòng rộng 6 đơn vị
export const COLUMN_CELLS = 6; // trục cầu thang + lô gia
export const BUILDING_CELLS = COLUMN_CELLS + ROOMS_CELLS; // 42 ô = 672px
export const MAX_FLOORS = 8;

export type GradeId = 'small' | 'smallPlus' | 'medium' | 'mediumLarge' | 'large';
export type FloorTypeId = 'f6' | 'f4' | 'f3a' | 'f3b' | 'f2';

export interface RoomGrade {
  id: GradeId;
  name: string;
  cells: number;
  areaCoef: number;
  hasPrivateBathroom: true;
  hasPrivateLaundry: boolean;
  baseCapacity: number;
  maxCapacity: number;
  /** cấp bắt đầu đạt sức chứa tối đa */
  loftLevel: number;
  maxChildren: number;
}

export const ROOM_GRADES: Record<GradeId, RoomGrade> = {
  small: {
    id: 'small', name: 'Phòng Nhỏ', cells: 6, areaCoef: 1.0,
    hasPrivateBathroom: true, hasPrivateLaundry: false,
    baseCapacity: 1, maxCapacity: 2, loftLevel: 5, maxChildren: 1,
  },
  smallPlus: {
    id: 'smallPlus', name: 'Phòng Nhỏ+', cells: 9, areaCoef: 1.5,
    hasPrivateBathroom: true, hasPrivateLaundry: false,
    baseCapacity: 1, maxCapacity: 2, loftLevel: 4, maxChildren: 1,
  },
  medium: {
    id: 'medium', name: 'Phòng Vừa', cells: 12, areaCoef: 2.0,
    hasPrivateBathroom: true, hasPrivateLaundry: true,
    baseCapacity: 2, maxCapacity: 2, loftLevel: 1, maxChildren: 2,
  },
  mediumLarge: {
    id: 'mediumLarge', name: 'Phòng To Vừa', cells: 15, areaCoef: 2.5,
    hasPrivateBathroom: true, hasPrivateLaundry: true,
    baseCapacity: 3, maxCapacity: 3, loftLevel: 1, maxChildren: 2,
  },
  large: {
    id: 'large', name: 'Phòng Lớn', cells: 18, areaCoef: 3.0,
    hasPrivateBathroom: true, hasPrivateLaundry: true,
    baseCapacity: 3, maxCapacity: 3, loftLevel: 1, maxChildren: 3,
  },
};

export function capacityOf(grade: GradeId, level: number): number {
  const g = ROOM_GRADES[grade];
  return level >= g.loftLevel ? g.maxCapacity : g.baseCapacity;
}

export interface FloorType {
  id: FloorTypeId;
  name: string;
  short: string;
  rooms: GradeId[];
  buildCoef: number;
  /** ô đầu tầng: khu giặt chung hay sảnh ban công */
  column: 'laundry' | 'lounge';
  blurb: string;
}

export const FLOOR_TYPES: Record<FloorTypeId, FloorType> = {
  f6: {
    id: 'f6', name: 'Sàn 6 phòng', short: '6 phòng',
    rooms: ['small', 'small', 'small', 'small', 'small', 'small'],
    buildCoef: 1.0, column: 'laundry',
    blurb: 'Mật độ cao, rẻ nhất. Sáu phòng nhỏ dùng chung khu giặt nên dễ phải xếp hàng.',
  },
  f4: {
    id: 'f4', name: 'Sàn 4 phòng', short: '4 phòng',
    rooms: ['small', 'small', 'medium', 'medium'],
    buildCoef: 1.6, column: 'laundry',
    blurb: 'Cân bằng: hai phòng nhỏ gần cầu thang, hai phòng vừa có giặt phơi riêng.',
  },
  f3a: {
    id: 'f3a', name: 'Sàn 3A (1 to, 2 nhỏ)', short: '3A',
    rooms: ['smallPlus', 'smallPlus', 'large'],
    buildCoef: 1.95, column: 'laundry',
    blurb: 'Hai phòng Nhỏ+ rộng rãi và một studio lớn cuối tầng.',
  },
  f3b: {
    id: 'f3b', name: 'Sàn 3B (2 to, 1 nhỏ)', short: '3B',
    rooms: ['small', 'mediumLarge', 'mediumLarge'],
    buildCoef: 2.15, column: 'laundry',
    blurb: 'Một phòng nhỏ sát cầu thang, hai studio gọn cho gia đình nhỏ.',
  },
  f2: {
    id: 'f2', name: 'Sàn 2 phòng', short: '2 phòng',
    rooms: ['large', 'large'],
    buildCoef: 2.5, column: 'lounge',
    blurb: 'Cao cấp nhất. Đầu tầng là sảnh ban công thư giãn, tăng uy tín khu trọ.',
  },
};

export const FLOOR_ORDER: FloorTypeId[] = ['f6', 'f4', 'f3a', 'f3b', 'f2'];

/** Hệ số giá thuê theo cấp phòng */
export const levelRentMult = (level: number) => 1 + 0.16 * (level - 1);

/** Chi phí nâng từ cấp (i) lên (i+1), tính theo phòng 6 ô, đơn vị: đồng */
export const ROOM_UPGRADE_BASE = [
  0, 2_500_000, 3_500_000, 4_500_000, 7_000_000, 10_000_000, 11_000_000, 13_000_000, 16_000_000, 24_000_000,
];
export const LAUNDRY_UPGRADE_COST = [
  0, 2_000_000, 8_000_000, 6_000_000, 8_000_000, 14_000_000, 9_000_000, 18_000_000, 16_000_000, 26_000_000,
];
export const GATE_UPGRADE_COST = [
  0, 2_000_000, 3_000_000, 5_000_000, 8_000_000, 12_000_000, 14_000_000, 22_000_000, 24_000_000, 36_000_000,
];
export const PARKING_UPGRADE_COST = [
  0, 3_000_000, 5_000_000, 6_000_000, 8_000_000, 18_000_000, 20_000_000, 22_000_000, 26_000_000, 40_000_000,
];
export const TRASH_UPGRADE_COST = [
  0, 1_000_000, 2_500_000, 4_000_000, 7_000_000, 10_000_000, 9_000_000, 11_000_000, 12_000_000, 22_000_000,
];

export const PARKING_CAPACITY = [6, 7, 10, 11, 13, 16, 19, 24, 29, 36];
export const TRASH_CAPACITY = [30, 40, 48, 52, 90, 105, 115, 125, 140, 170];
export const WASHERS_AT_LEVEL = [0, 0, 2, 2, 3, 3, 3, 3, 3, 4];
export const DRYERS_AT_LEVEL = [0, 0, 0, 0, 0, 2, 2, 2, 2, 3];

export const FLOOR_BASE_COST = 110_000_000;
export const ROOM_SLOT_COST = 14_000_000; // xây phòng vào ô sàn trống
export const ELEVATOR_COST = 220_000_000;
export const ELEVATOR_UPKEEP = 1_800_000;

export interface Level {
  name: string;
  items: string;
}

const L = (name: string, items: string): Level => ({ name, items });

export const ROOM_LEVELS: Record<GradeId, Level[]> = {
  small: [
    L('Trọ thô sơ', 'Tường vôi cũ, nền xi măng, nệm gấp và chiếu cói, bàn gấp, quạt hộp, đèn tuýp, giỏ đồ bẩn, WC khép kín cơ bản.'),
    L('Sạch sẽ cơ bản', 'Sơn tường sáng, gạch men, tủ vải khung sắt, kệ giày, rèm mỏng, thùng rác, gương WC.'),
    L('Bếp mini và học tập', 'Bệ bếp ốp gạch, bếp ga mini, nồi cơm, bình nước 20L, đèn bàn, vòi sen và lavabo.'),
    L('Giường sắt và làm mát', 'Giường sắt sơn tĩnh điện, quạt treo, kệ sách, WC ốp gạch nửa tường.'),
    L('Gác lửng', 'Gác lửng gỗ và thang sắt, bàn chân chữ K, ghế tựa. Ở ghép được 2 người.'),
    L('Điều hòa và nóng lạnh', 'Điều hòa treo tường, bình nóng lạnh, bếp từ đơn.'),
    L('Tủ lạnh và tủ gỗ', 'Tủ lạnh mini, ấm siêu tốc, tủ gỗ, Wi-Fi, giỏ mây.'),
    L('Chỉnh trang ấm cúng', 'Sàn giả gỗ, ghế đệm, thảm nhỏ, gương toàn thân, pegboard, chậu cây.'),
    L('Tối ưu công năng', 'Rèm gác và đèn ngủ, tủ bếp trên dưới, lò vi sóng, bàn gấp gắn tường, đèn LED WC.'),
    L('Phòng Nhỏ cao cấp', 'Lam gỗ ấm, cửa cách âm, điều hòa êm, dây đèn LED, tủ kịch tường.'),
  ],
  smallPlus: [
    L('Cơ bản rộng rãi', 'Tường vôi sáng, giường sắt đơn, bàn gỗ nhỏ, quạt hộp, bếp mini, WC khép kín rộng.'),
    L('Hoàn thiện cơ bản', 'Gạch men sáng, tủ vải lớn, kệ giày 3 tầng, rèm, kệ úp chén, gương WC.'),
    L('Bếp và góc làm việc', 'Bệ bếp ốp gạch, nồi cơm, bình 20L, bàn chữ K rộng, vòi sen, lavabo sứ.'),
    L('Gác lửng rộng', 'Gác lửng gỗ rộng và thang sắt, góc làm việc lớn phía dưới. Ở ghép được 2 người.'),
    L('Điều hòa sớm', 'Điều hòa, bình nóng lạnh, bếp từ đơn, đèn sáng đều.'),
    L('Tủ lạnh 2 cánh', 'Tủ lạnh 2 cánh, ấm siêu tốc, tủ gỗ 2 cánh, Wi-Fi riêng.'),
    L('Góc đọc sách', 'Ghế lười, bàn phụ, thảm họa tiết, gương toàn thân, pegboard, cây xanh.'),
    L('Sàn gỗ', 'Sàn giả gỗ ấm, ghế đệm êm, rèm 2 lớp, WC ốp gạch sáng.'),
    L('Tiện nghi hiện đại', 'Rèm gác, đèn ngủ, tủ bếp trên dưới, lò vi sóng, bàn ăn 2 ghế, đèn LED.'),
    L('Căn hộ nhỏ', 'Lam gỗ, cửa cách âm, điều hòa êm, dây đèn LED, giỏ mây lớn.'),
  ],
  medium: [
    L('Rộng cơ bản', 'Giường sắt đôi, bàn gỗ và 2 ghế nhựa, tủ vải, WC khép kín, góc giặt phơi riêng.'),
    L('Gọn sạch', 'Gạch men sáng, rèm 2 cánh, bệ bếp dài, bình 20L, sào inox đôi.'),
    L('Góc làm việc đôi', 'Tủ gỗ 2 cánh, bàn dài 2 người, gương toàn thân, vòi sen, lavabo sứ.'),
    L('Máy giặt riêng', 'Tủ lạnh, bếp từ, bàn ăn 2 ghế, máy giặt cửa trên.'),
    L('Điều hòa và nóng lạnh', 'Điều hòa, bình nóng lạnh, cửa kính chắn mưa cho góc phơi.'),
    L('Góc thư giãn', 'Giường gỗ hộc kéo, sofa 2 chỗ, bàn trà, thảm, giàn phơi thông minh.'),
    L('Giải trí', 'TV treo tường, máy giặt lồng ngang, rèm 2 lớp, cây xanh.'),
    L('Sàn gỗ', 'Sàn gỗ, lam đầu giường, đèn cây, kệ sách, tranh canvas.'),
    L('Bếp hiện đại', 'Tủ bếp, hút mùi, lò vi sóng, vách nan, vách kính tắm, kệ đồ giặt.'),
    L('Phòng Vừa cao cấp', 'Ghế công thái học, lọc không khí, máy giặt sấy, đèn LED hắt trần.'),
  ],
  mediumLarge: [
    L('Studio cơ bản', 'Giường đôi, bàn làm việc và bàn ăn, tủ vải lớn, bếp thẳng, lô gia giặt phơi riêng.'),
    L('Nội thất gỗ', 'Tủ gỗ lớn, kệ bếp dài, gương, tủ giày, WC thiết bị sứ.'),
    L('Máy giặt riêng', 'Tủ lạnh lớn, bếp từ đôi, bàn ăn gỗ, máy giặt cửa trên.'),
    L('Điều hòa và nóng lạnh', 'Điều hòa công suất lớn, góc làm việc rộng, cửa kính lô gia.'),
    L('Phòng khách', 'Giường gỗ hộc kéo, sofa, bàn trà, thảm lớn, TV.'),
    L('Máy giặt lồng ngang', 'Máy giặt lồng ngang, giàn phơi 2 tầng, tủ bếp, hút mùi.'),
    L('Phân tách không gian', 'Sàn gỗ, vách nan ngăn khu ngủ, đèn cây, cây xanh.'),
    L('Góc làm việc tại nhà', 'Vách kính tắm, bàn chữ L, ghế công thái học, cây nước.'),
    L('Căn hộ thông minh', 'Khóa thẻ, lam gỗ, máy sấy xếp tầng, lọc không khí.'),
    L('Studio hạng sang', 'Gỗ ấm, kem, chỉ đồng, góc cà phê, lô gia cây rủ.'),
  ],
  large: [
    L('Studio lớn', 'Giường gỗ đôi, bàn ăn, bàn làm việc, tủ gỗ lớn, bếp chữ L, ban công giặt phơi riêng.'),
    L('Máy giặt riêng', 'Tủ lạnh lớn, bếp từ đôi, rèm, gương, tủ giày, máy giặt cửa trên.'),
    L('Điều hòa lớn', 'Điều hòa, bình nóng lạnh, tủ bếp trên dưới, bàn ăn 4 ghế.'),
    L('Phòng khách hoàn chỉnh', 'Sofa chữ L, bàn trà, kệ TV, thảm lớn, giàn phơi thông minh.'),
    L('Góc làm việc sâu', 'Máy giặt lồng ngang, bàn gấp đồ, bàn chữ L, kệ sách lớn.'),
    L('Tách phòng ngủ', 'Vách kính khung mảnh, lò vi sóng, hút mùi, cây lọc nước.'),
    L('Sàn gỗ và đèn ấm', 'Sàn gỗ cao cấp, rèm kịch trần, lam gỗ, đèn thả.'),
    L('Đá kính và máy sấy', 'WC ốp đá, gương LED, máy sấy xếp tầng, cây ban công.'),
    L('Căn hộ thông minh', 'Khóa vân tay, TV lớn, lọc không khí, tủ cánh kính, đèn hắt tường.'),
    L('Penthouse', 'Chỉ đồng, máy rửa bát, góc cà phê, giặt sấy khép kín, vườn ban công.'),
  ],
};

export const LAUNDRY_LEVELS: Level[] = [
  L('Sơ khai lộ thiên', 'Bệ giặt tay 2 vòi, chậu nhựa, dây kẽm. Mưa là đồ ướt.'),
  L('Chỉnh trang gọn', 'Nền chống trơn, sào inox, đèn tuýp, kệ bột giặt.'),
  L('Máy giặt chung đầu tiên', '2 máy giặt cửa trên, nền gạch chống trượt.'),
  L('Mái che chống mưa', 'Mái tôn lấy sáng, gạch men nửa tường.'),
  L('Tăng công suất', '3 máy giặt, biển số vị trí phơi, móc treo giày.'),
  L('Máy sấy', 'Máy sấy xếp tầng và quạt thông gió. Hết đồ ẩm mùa mưa.'),
  L('Giàn phơi 2 tầng', 'Giàn kéo 2 tầng, lưới chống bụi, bàn gấp đồ.'),
  L('Máy giặt lồng ngang', 'Dãy máy cửa tròn, gạch thẻ sáng, đèn LED dài.'),
  L('Tự động hóa', 'Thu phí QR, bảng đèn báo máy, góc ủi hơi nước. Có thêm thu nhập.'),
  L('Kiểu mẫu', 'Khung thép xanh than, lam gỗ, mái kính chống UV, cây xanh lan can.'),
];

export const GATE_LEVELS: Level[] = [
  L('Cổng sắt cũ', 'Khóa móc, đóng cổng sau 23h, giấy cho thuê viết tay.'),
  L('Sơn sửa và đèn cổng', 'Sơn xanh trầm, đèn trụ, chuông bấm, biển tôn.'),
  L('Dốc xe và hộp thư', 'Bậc dốc chống trượt, hộp thư, tường rào kem.'),
  L('Mái che và cổng phụ', 'Mái che, cổng đi bộ, bảng nội quy.'),
  L('Camera và cảm biến', 'Camera an ninh, hàng rào cao, đèn cảm biến.'),
  L('Khóa vân tay 24/24', 'Vân tay và thẻ từ. Khách về khuya tự do.'),
  L('Cổng thép và kệ Shipper', 'Nan thép xám than, kệ bưu kiện, hộp đèn tên trọ.'),
  L('Cổng trượt', 'Trụ ốp đá và lam gỗ, cổng trượt, 2 camera, cây cảnh.'),
  L('Chuông hình và bảng LED', 'Intercom, bảng CÒN PHÒNG / HẾT PHÒNG.'),
  L('Cổng căn hộ mini', 'Xanh than, chỉ đồng, nhận diện khuôn mặt, bồn hoa.'),
];

export const PARKING_LEVELS: Level[] = [
  L('Sân xe sơ khai', 'Nền xi măng, xe dựng xiên, một đèn mờ.'),
  L('Sáng sủa', 'Vá nền, đèn tuýp, móc áo mưa.'),
  L('Kẻ ô đỗ', 'Vạch chia ô, lối dắt xe, gương cầu lồi.'),
  L('PCCC cơ bản', 'Bình chữa cháy, tiêu lệnh, kệ mũ bảo hiểm.'),
  L('Camera nhà xe', 'Gạch nhám, camera, chia khu xe đạp và xe máy.'),
  L('Trạm sạc xe điện', 'Khu sạc tách biệt, quạt thông gió.'),
  L('Nền epoxy', 'Sơn epoxy, mũi tên dẫn hướng, tủ vòi chữa cháy, đầu báo khói.'),
  L('Locker và đèn cảm biến', 'Tủ locker, đèn LED theo chuyển động.'),
  L('Chuẩn hầm xe', 'Thanh chặn bánh, góc bơm lốp, còi báo cháy.'),
  L('Gara căn hộ', 'Epoxy 2 tông đánh số ô, trụ sạc nhanh, dải LED dầm trần.'),
];

export const TRASH_LEVELS: Level[] = [
  L('Đổ rác tự phát', 'Túi nilon chất đống dưới đất, nhanh tràn, có ruồi.'),
  L('Thùng nắp đậy', 'Thùng nhựa xanh có nắp, chổi và ky.'),
  L('Vòi xịt rửa', 'Nền gạch nhám, rãnh thoát, vòi xịt.'),
  L('Mái che', 'Mái che mưa, biển nhắc đậy nắp.'),
  L('Thùng xe đẩy', '3 thùng 240L có bánh xe.'),
  L('Phân loại và vách ngăn', 'Vách lam, 3 thùng phân loại. Hết mùi, bán được đồ tái chế.'),
  L('Thông gió và đèn đêm', 'Quạt hút, gạch men trắng, đèn tự sáng.'),
  L('Thùng đạp chân', 'Thùng đạp chân, tủ túi rác, xịt khử mùi.'),
  L('Góc tái chế', 'Khung carton, hộp pin thải, vòi khử mùi.'),
  L('Phòng rác xanh', 'Vách kính mờ, hút mùi 24/24, bồn cây che.'),
];

export interface Amenity {
  id: string;
  name: string;
  cost: number;
  income: number;
  demand: number;
  rentBonus: number;
  blurb: string;
}

export const AMENITIES: Amenity[] = [
  { id: 'mart', name: 'Siêu thị mini', cost: 120_000_000, income: 4_500_000, demand: 6, rentBonus: 0.04, blurb: 'Khách mua đồ ngay dưới nhà.' },
  { id: 'parkingExt', name: 'Bãi đỗ xe mở rộng', cost: 60_000_000, income: 1_500_000, demand: 3, rentBonus: 0.01, blurb: 'Thêm 12 chỗ để xe.' },
  { id: 'laundryShop', name: 'Tiệm giặt là', cost: 90_000_000, income: 3_200_000, demand: 3, rentBonus: 0.02, blurb: 'Thu thêm từ khách ngoài.' },
  { id: 'cafe', name: 'Quán cơm và cà phê', cost: 150_000_000, income: 5_500_000, demand: 6, rentBonus: 0.04, blurb: 'Đông vui, hút khách trẻ.' },
  { id: 'gym', name: 'Phòng gym', cost: 220_000_000, income: 7_000_000, demand: 5, rentBonus: 0.06, blurb: 'Nâng trần giá thuê.' },
  { id: 'playground', name: 'Sân chơi mini', cost: 50_000_000, income: 0, demand: 4, rentBonus: 0.02, blurb: 'Gia đình có con hài lòng hơn.' },
];

export const AD_PACKAGES = [
  { id: 'poster', name: 'Dán giấy cột điện', cost: 100_000, min: 1, max: 2, quality: 0 },
  { id: 'group', name: 'Đăng hội nhóm thuê trọ', cost: 500_000, min: 2, max: 4, quality: 1 },
  { id: 'featured', name: 'Tin nổi bật trên sàn thuê', cost: 1_500_000, min: 4, max: 6, quality: 2 },
] as const;

export type AdId = (typeof AD_PACKAGES)[number]['id'];

/** Giá vốn điện, nước chủ trọ phải trả */
export const WHOLESALE = { elec: 2_600, water: 14_000, servicePerPerson: 70_000 };
export const DEFAULT_PRICING = { elec: 3_500, water: 22_000, service: 150_000 };
