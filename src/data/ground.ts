import type { AmenityId, FacilityId } from '../engine/types';

export interface FacilityDef {
  name: string;
  desc: string;
  base: number;
  levels: [string, string][];
}
export const PARKING_CAPACITY = [6, 9, 13, 16, 20, 25, 31, 38, 46, 56];
export const TRASH_CAPACITY = [7, 13, 17, 22, 40, 48, 58, 70, 84, 100];

export const FACILITIES: Record<FacilityId, FacilityDef> = {
  gate: {
    name: 'Cổng Trọ & Hàng rào', desc: 'An ninh, giờ giấc tự do, sức hút khách mới, nhận hàng Shipper.', base: 4e6,
    levels: [
      ['Cổng sắt cũ khóa móc', 'Khóa cổng sau 23h, tờ giấy "CHO THUÊ PHÒNG TRỌ" viết tay'],
      ['Sơn sửa & Đèn cổng', 'Sơn xanh trầm, đèn tròn đỉnh trụ, chuông cơ, biển tôn'],
      ['Bậc dốc xe & Hộp thư', 'Dốc xi măng chống trượt, hộp thư, tường rào kem sáng'],
      ['Mái che & Cổng phụ', 'Mái che cổng, cổng phụ đi bộ, bảng nội quy'],
      ['Camera & Đèn cảm biến', 'Camera đầu tiên, giảm mạnh trộm vặt'],
      ['Khóa vân tay 24/24', 'Mốc lớn: giờ giấc tự do, khách ca đêm hết phàn nàn'],
      ['Cổng thép & Kệ Shipper', 'Nan thép xám than, kệ nhận bưu kiện, hộp đèn tên khu trọ'],
      ['Cổng trượt êm', 'Trụ ốp đá, lam gỗ, cổng trượt bán tự động, 2 chậu cây'],
      ['Chuông hình & Bảng LED', 'Intercom từng phòng, LED báo CÒN PHÒNG / HẾT PHÒNG'],
      ['Cổng căn hộ mini cao cấp', 'Xanh than + lam gỗ + chỉ đồng, nhận diện khuôn mặt'],
    ],
  },
  parking: {
    name: 'Nhà Để Xe', desc: 'Sức chứa phương tiện, an toàn PCCC, sạc xe điện.', base: 4.5e6,
    levels: [
      ['Sân để xe sơ khai', 'Nền xi măng loang, chưa kẻ vạch, 1 đèn tuýp mờ'],
      ['Sáng sủa & Gọn áo mưa', 'Vá nền, thêm đèn tuýp, móc treo áo mưa'],
      ['Kẻ ô đỗ xe', 'Vạch trắng chia ô, gương cầu lồi, tăng sức chứa'],
      ['PCCC cơ bản', 'Bình chữa cháy + tiêu lệnh, kệ mũ bảo hiểm'],
      ['Chống trượt & Camera', 'Gạch nhám, camera nhà xe, phân khu xe đạp'],
      ['Trạm sạc xe điện', 'Mốc lớn: khoang sạc tách biệt, quạt thông gió'],
      ['Chuẩn PCCC & Epoxy', 'Nền epoxy, mũi tên dẫn hướng, tủ vòi chữa cháy, báo khói'],
      ['Locker & Đèn cảm biến', 'Tủ locker theo phòng, LED sáng theo chuyển động'],
      ['Chuẩn hầm xe', 'Chặn bánh vằn vàng–đen, góc bơm hơi, còi báo cháy'],
      ['Gara căn hộ đỉnh cao', 'Epoxy 2 tông đánh số, trụ sạc nhanh vách chống cháy'],
    ],
  },
  trash: {
    name: 'Khu Tập Kết Rác', desc: 'Sức chứa rác, mùi hôi, mỹ quan và thu nhập tái chế.', base: 3e6,
    levels: [
      ['Góc đổ rác tự phát', 'Khoảng sàn xi măng trống, rất nhanh tràn'],
      ['Thùng rác nắp đậy', 'Thùng nhựa xanh lá có nắp, chổi tre + ky hốt'],
      ['Nền dốc & Vòi xịt rửa', 'Gạch nhám có rãnh thoát, vòi rửa chân tường'],
      ['Mái che chống mưa', 'Mái che gọn, biển nhắc đậy kín nắp'],
      ['Thùng xe đẩy lớn', '3 thùng có bánh xe, tăng gấp đôi sức chứa'],
      ['Vách kín mùi & Phân loại', 'Mốc lớn: 3 thùng theo màu, bán đồ tái chế'],
      ['Thông gió & Chiếu sáng', 'Quạt hút mùi, gạch men trắng, đèn đêm'],
      ['Thùng đạp chân', 'Không chạm tay, tủ túi rác dự phòng'],
      ['Góc tái chế & Carton', 'Khung xếp carton, hộp pin thải, vòi khử mùi'],
      ['Phòng rác chuẩn xanh', 'Vách kính mờ, khử mùi 24/24, bồn cây che mặt đường'],
    ],
  },
};
export const FACILITY_IDS = Object.keys(FACILITIES) as FacilityId[];

export interface AmenityDef {
  id: AmenityId;
  name: string;
  desc: string;
  cost: number;
  income: number;
  perHead: number;
  attract: number;
  mood: number;
}
export const AMENITIES: Record<AmenityId, AmenityDef> = {
  minimart: { id: 'minimart', name: 'Siêu thị mini', desc: 'Mua đồ ngay dưới nhà, bán cho cả khu phố.', cost: 85e6, income: 2.4e6, perHead: 90_000, attract: 5, mood: 3 },
  parkinglot: { id: 'parkinglot', name: 'Bãi đỗ xe mở rộng', desc: 'Thêm chỗ để xe, cho người ngoài gửi tháng.', cost: 48e6, income: 1.7e6, perHead: 20_000, attract: 3, mood: 1 },
  laundromat: { id: 'laundromat', name: 'Tiệm giặt là', desc: 'Giảm tải khu giặt chung các tầng.', cost: 62e6, income: 1.9e6, perHead: 60_000, attract: 3, mood: 2 },
  cafe: { id: 'cafe', name: 'Quán ăn – Cà phê', desc: 'Chỗ tụ họp của cả khu trọ.', cost: 110e6, income: 3.3e6, perHead: 110_000, attract: 6, mood: 4 },
  gym: { id: 'gym', name: 'Phòng Gym', desc: 'Khách khỏe hơn, hút dân văn phòng.', cost: 160e6, income: 4.6e6, perHead: 120_000, attract: 7, mood: 4 },
  playground: { id: 'playground', name: 'Sân chơi mini', desc: 'Không thu phí nhưng gia đình có trẻ rất thích.', cost: 36e6, income: 0, perHead: 0, attract: 5, mood: 5 },
};
export const AMENITY_IDS = Object.keys(AMENITIES) as AmenityId[];
export const AMENITY_SLOTS = 6;
export const AMENITY_MAX_LEVEL = 3;

export interface AdDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  weeks: number;
  power: number;
}
export const ADS: AdDef[] = [
  { id: 'poster', name: 'Dán giấy cột điện', desc: 'Tờ A4 viết tay quanh khu phố.', cost: 0, weeks: 2, power: 1.0 },
  { id: 'group', name: 'Đăng hội nhóm', desc: 'Bài đăng trong các nhóm tìm phòng trọ.', cost: 400_000, weeks: 3, power: 2.1 },
  { id: 'featured', name: 'Tin nổi bật', desc: 'Ghim đầu trang trên web nhà đất.', cost: 1_500_000, weeks: 4, power: 3.6 },
  { id: 'agent', name: 'Môi giới chuyên nghiệp', desc: 'Dẫn khách có thu nhập tốt tới tận nơi.', cost: 4_000_000, weeks: 4, power: 4.4 },
];
export const AD = Object.fromEntries(ADS.map((x) => [x.id, x]));
