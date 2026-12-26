import type { AreaType, GroupId } from '../engine/types';

export interface AreaTypeDef {
  name: string;
  baseRent: number;
  land: number;
  build: number;
  demand: number;
  groups: Partial<Record<GroupId, number>>;
}
/** baseRent: giá thuê hợp lý/tháng của 1 Phòng Nhỏ cấp 1. */
export const AREA_TYPES: Record<AreaType, AreaTypeDef> = {
  uni: { name: 'Khu Đại học', baseRent: 1_900_000, land: 95e6, build: 1.0, demand: 78, groups: { student: 0.66, freelance: 0.14, office: 0.12, service: 0.08 } },
  industrial: { name: 'Khu Công nghiệp', baseRent: 1_550_000, land: 60e6, build: 0.86, demand: 84, groups: { worker: 0.64, family: 0.2, service: 0.1, office: 0.06 } },
  office: { name: 'Trung tâm Văn phòng', baseRent: 2_550_000, land: 190e6, build: 1.22, demand: 66, groups: { office: 0.56, freelance: 0.22, family: 0.12, service: 0.1 } },
  suburb: { name: 'Khu Dân cư ven đô', baseRent: 1_650_000, land: 52e6, build: 0.9, demand: 50, groups: { family: 0.45, office: 0.22, worker: 0.18, student: 0.08, freelance: 0.07 } },
  tourist: { name: 'Khu Du lịch – Dịch vụ', baseRent: 2_200_000, land: 140e6, build: 1.12, demand: 61, groups: { service: 0.5, freelance: 0.26, office: 0.14, family: 0.1 } },
};

export interface Area {
  id: string;
  name: string;
  type: AreaType;
  demand: number;
  amenities: string[];
  note: string;
}
export interface Province {
  id: string;
  name: string;
  region: 'N' | 'C' | 'S';
  /** Kinh/vĩ độ để cắm ghim trên bản đồ. */
  lon: number;
  lat: number;
  price: number;
  land: number;
  areas: Area[];
}

const a = (id: string, name: string, type: AreaType, demand: number, amenities: string[], note: string): Area => ({ id, name, type, demand, amenities, note });

export const PROVINCES: Province[] = [
  { id: 'hn', name: 'Hà Nội', region: 'N', lon: 105.84, lat: 21.02, price: 1.14, land: 1.45, areas: [
    a('hn-caugiay', 'Cầu Giấy', 'uni', 88, ['Trường đại học', 'Trạm xe buýt', 'Công viên', 'Chợ dân sinh'], 'Dày đặc trường đại học, mùa nhập học luôn cháy phòng.'),
    a('hn-donganh', 'Bắc Thăng Long', 'industrial', 82, ['Khu công nghiệp', 'Chợ dân sinh', 'Trạm xe buýt'], 'Công nhân tăng ca nhiều, thích giờ giấc tự do.'),
    a('hn-dongda', 'Đống Đa', 'office', 74, ['Bệnh viện', 'Ga tàu điện', 'Trung tâm thương mại', 'Trường đại học'], 'Đất đắt nhưng khách trả giá cao.'),
    a('hn-hadong', 'Hà Đông', 'suburb', 58, ['Ga tàu điện', 'Chợ dân sinh', 'Trường tiểu học'], 'Gia đình trẻ tìm chỗ ở lâu dài.'),
  ] },
  { id: 'hcm', name: 'TP. Hồ Chí Minh', region: 'S', lon: 106.68, lat: 10.78, price: 1.2, land: 1.5, areas: [
    a('hcm-thuduc', 'Làng Đại học Thủ Đức', 'uni', 90, ['Trường đại học', 'Ga metro', 'Trạm xe buýt', 'Chợ dân sinh'], 'Hàng vạn sinh viên, nhu cầu gần như quanh năm.'),
    a('hcm-tanbinh', 'Tân Bình', 'industrial', 80, ['Khu công nghiệp', 'Bệnh viện', 'Chợ dân sinh'], 'Xưởng may, kho vận và nhiều lao động trẻ.'),
    a('hcm-quan1', 'Quận 1 – Bến Nghé', 'office', 76, ['Trung tâm thương mại', 'Ga metro', 'Công viên', 'Bệnh viện'], 'Mặt bằng giá cao nhất cả nước.'),
    a('hcm-binhchanh', 'Bình Chánh', 'suburb', 57, ['Chợ dân sinh', 'Trường tiểu học', 'Trạm xe buýt'], 'Đất rộng, hợp xây phòng lớn cho gia đình.'),
  ] },
  { id: 'dn', name: 'Đà Nẵng', region: 'C', lon: 108.2, lat: 16.05, price: 0.98, land: 1.0, areas: [
    a('dn-hoakhanh', 'Hòa Khánh', 'uni', 74, ['Trường đại học', 'Khu công nghiệp', 'Chợ dân sinh'], 'Vừa gần trường vừa gần khu công nghiệp.'),
    a('dn-mykhe', 'Biển Mỹ Khê', 'tourist', 70, ['Bãi biển', 'Trung tâm thương mại', 'Công viên'], 'Nhân viên khách sạn và dân làm việc từ xa.'),
    a('dn-haichau', 'Hải Châu', 'office', 64, ['Bệnh viện', 'Chợ dân sinh', 'Công viên'], 'Trung tâm hành chính, khách ổn định.'),
  ] },
  { id: 'hp', name: 'Hải Phòng', region: 'N', lon: 106.69, lat: 20.85, price: 0.92, land: 0.86, areas: [
    a('hp-trangdue', 'Tràng Duệ', 'industrial', 83, ['Khu công nghiệp', 'Trạm xe buýt', 'Chợ dân sinh'], 'Nhà máy điện tử tuyển công nhân liên tục.'),
    a('hp-lechan', 'Lê Chân', 'suburb', 52, ['Chợ dân sinh', 'Bệnh viện', 'Trường tiểu học'], 'Khu dân cư lâu đời, hàng xóm thân thiện.'),
    a('hp-haian', 'Hải An', 'office', 58, ['Trung tâm thương mại', 'Cảng biển'], 'Văn phòng logistics và hãng tàu.'),
  ] },
  { id: 'ct', name: 'Cần Thơ', region: 'S', lon: 105.77, lat: 10.03, price: 0.85, land: 0.72, areas: [
    a('ct-ninhkieu', 'Ninh Kiều', 'uni', 76, ['Trường đại học', 'Bến Ninh Kiều', 'Bệnh viện', 'Chợ dân sinh'], 'Thủ phủ sinh viên miền Tây, đất còn mềm.'),
    a('ct-cairang', 'Cái Răng', 'suburb', 48, ['Chợ nổi', 'Công viên', 'Trường tiểu học'], 'Yên bình, chi phí thấp, khách ở lâu.'),
  ] },
  { id: 'bd', name: 'Bình Dương', region: 'S', lon: 106.65, lat: 11.0, price: 0.95, land: 0.84, areas: [
    a('bd-vsip', 'VSIP Thuận An', 'industrial', 91, ['Khu công nghiệp', 'Chợ dân sinh', 'Siêu thị'], 'Nhu cầu công nhân cao nhất nước.'),
    a('bd-thudaumot', 'Thủ Dầu Một', 'office', 60, ['Trung tâm thương mại', 'Công viên', 'Bệnh viện'], 'Thành phố mới, chuyên gia nước ngoài nhiều.'),
  ] },
  { id: 'bn', name: 'Bắc Ninh', region: 'N', lon: 106.07, lat: 21.18, price: 0.93, land: 0.82, areas: [
    a('bn-yenphong', 'Yên Phong', 'industrial', 89, ['Khu công nghiệp', 'Chợ dân sinh', 'Trạm xe buýt'], 'Công nhân điện tử, thu nhập khá.'),
    a('bn-tuson', 'Từ Sơn', 'suburb', 54, ['Làng nghề', 'Trường tiểu học', 'Chợ dân sinh'], 'Làng nghề sung túc, nhiều gia đình trẻ.'),
  ] },
  { id: 'hue', name: 'Huế', region: 'C', lon: 107.59, lat: 16.46, price: 0.82, land: 0.7, areas: [
    a('hue-anhoa', 'An Cựu', 'uni', 71, ['Trường đại học', 'Bệnh viện', 'Chợ dân sinh'], 'Thành phố học đường, nhịp sống chậm.'),
    a('hue-phohoi', 'Phố Hội', 'tourist', 56, ['Di tích', 'Công viên', 'Bến sông'], 'Khách du lịch và nhân viên homestay.'),
  ] },
];

export const AREAS = new Map(PROVINCES.flatMap((p) => p.areas.map((ar) => [ar.id, { ...ar, province: p }] as const)));
export const areaOf = (id: string) => AREAS.get(id)!;

/** Các số liệu khu vực dùng chung cho bảng số liệu và engine kinh tế. */
export function areaStats(id: string) {
  const ar = areaOf(id);
  const t = AREA_TYPES[ar.type];
  const base = Math.round((t.baseRent * ar.province.price) / 10_000) * 10_000;
  return {
    area: ar,
    type: t,
    baseRent: base,
    landCost: Math.round((t.land * ar.province.land) / 1e6) * 1e6,
    buildFactor: t.build * (0.8 + ar.province.price * 0.2),
    demand: ar.demand,
    avgSpend: Math.round((base * 1.35 + 520_000) / 10_000) * 10_000,
  };
}
export const demandLabel = (d: number) => (d >= 80 ? 'Rất cao' : d >= 65 ? 'Cao' : d >= 50 ? 'Trung bình' : 'Thấp');
export const GROUP_NAMES: Record<GroupId, string> = {
  student: 'Sinh viên', worker: 'Công nhân', office: 'Nhân viên văn phòng', family: 'Hộ gia đình trẻ', freelance: 'Freelancer', service: 'Lao động dịch vụ',
};
