export type Group = 'student' | 'worker' | 'office' | 'family' | 'freelancer';

export const GROUP_NAMES: Record<Group, string> = {
  student: 'Sinh viên',
  worker: 'Công nhân',
  office: 'Nhân viên văn phòng',
  family: 'Gia đình trẻ',
  freelancer: 'Lao động tự do',
};

export interface Location {
  id: string;
  city: string;
  area: string;
  demand: number; // 1-100
  groups: Partial<Record<Group, number>>;
  /** giá thuê hợp lý của Phòng Nhỏ cấp 1 */
  baseRent: number;
  landPrice: number;
  buildCoef: number;
  nearby: string[];
  climate: 'north' | 'central' | 'south';
}

const loc = (
  id: string, city: string, area: string, demand: number, groups: Location['groups'],
  baseRent: number, landPrice: number, buildCoef: number, climate: Location['climate'], nearby: string[],
): Location => ({ id, city, area, demand, groups, baseRent, landPrice, buildCoef, climate, nearby });

export const LOCATIONS: Location[] = [
  loc('hn-caugiay', 'Hà Nội', 'Khu Đại học Cầu Giấy', 88, { student: 6, office: 2, freelancer: 2 }, 1_900_000, 420_000_000, 1.15, 'north', ['ĐH Quốc gia', 'Chợ Nhà Xanh', 'Trạm xe buýt', 'Công viên Cầu Giấy']),
  loc('hn-thanglong', 'Hà Nội', 'KCN Thăng Long', 72, { worker: 7, family: 2, freelancer: 1 }, 1_500_000, 230_000_000, 0.95, 'north', ['Khu công nghiệp', 'Chợ công nhân', 'Trạm xe buýt']),
  loc('hn-mydinh', 'Hà Nội', 'Trung tâm văn phòng Mỹ Đình', 80, { office: 6, family: 2, freelancer: 2 }, 2_500_000, 600_000_000, 1.3, 'north', ['Tòa nhà văn phòng', 'Bến xe', 'Siêu thị lớn', 'Bệnh viện']),
  loc('hn-hadong', 'Hà Nội', 'Ven đô Hà Đông', 58, { family: 4, worker: 3, student: 3 }, 1_400_000, 180_000_000, 0.9, 'north', ['Chợ dân sinh', 'Trường cấp 2', 'Ga đường sắt đô thị']),
  loc('hcm-thuduc', 'TP. Hồ Chí Minh', 'Làng Đại học Thủ Đức', 90, { student: 7, freelancer: 2, worker: 1 }, 1_800_000, 380_000_000, 1.1, 'south', ['Làng đại học', 'Chợ đêm', 'Trạm metro', 'Thư viện trung tâm']),
  loc('hcm-tanbinh', 'TP. Hồ Chí Minh', 'KCN Tân Bình', 78, { worker: 6, family: 3, freelancer: 1 }, 1_900_000, 340_000_000, 1.05, 'south', ['Khu công nghiệp', 'Chợ dân sinh', 'Phòng khám']),
  loc('hcm-binhthanh', 'TP. Hồ Chí Minh', 'Bình Thạnh gần trung tâm', 85, { office: 5, freelancer: 3, student: 2 }, 3_000_000, 720_000_000, 1.35, 'south', ['Văn phòng', 'Bệnh viện', 'Công viên bờ sông', 'Siêu thị']),
  loc('hcm-nhabe', 'TP. Hồ Chí Minh', 'Ven đô Nhà Bè', 50, { family: 5, worker: 4, freelancer: 1 }, 1_500_000, 170_000_000, 0.9, 'south', ['Chợ dân sinh', 'Trường tiểu học']),
  loc('dn-lienchieu', 'Đà Nẵng', 'Đại học Bách khoa Liên Chiểu', 66, { student: 6, worker: 3, freelancer: 1 }, 1_400_000, 200_000_000, 0.92, 'central', ['ĐH Bách khoa', 'Chợ Hòa Khánh', 'Biển Xuân Thiều']),
  loc('dn-haichau', 'Đà Nẵng', 'Hải Châu văn phòng', 70, { office: 5, freelancer: 3, family: 2 }, 2_200_000, 450_000_000, 1.15, 'central', ['Chợ Cồn', 'Bệnh viện', 'Công viên']),
  loc('hp-trangdue', 'Hải Phòng', 'KCN Tràng Duệ', 64, { worker: 7, family: 3 }, 1_300_000, 170_000_000, 0.88, 'north', ['Khu công nghiệp', 'Chợ công nhân']),
  loc('ct-ninhkieu', 'Cần Thơ', 'Đại học Cần Thơ, Ninh Kiều', 68, { student: 6, office: 2, freelancer: 2 }, 1_300_000, 190_000_000, 0.88, 'south', ['ĐH Cần Thơ', 'Chợ đêm', 'Bến Ninh Kiều']),
  loc('bd-vsip', 'Bình Dương', 'KCN VSIP Thuận An', 82, { worker: 7, family: 2, office: 1 }, 1_500_000, 220_000_000, 0.95, 'south', ['KCN VSIP', 'Siêu thị', 'Trạm xe buýt']),
  loc('bn-yenphong', 'Bắc Ninh', 'KCN Yên Phong', 84, { worker: 8, family: 2 }, 1_400_000, 190_000_000, 0.9, 'north', ['KCN Yên Phong', 'Chợ Chờ', 'Xe đưa đón công nhân']),
];

export const locationById = (id: string) => LOCATIONS.find((l) => l.id === id)!;
export const CITIES = [...new Set(LOCATIONS.map((l) => l.city))];
export const demandWord = (d: number) => (d >= 80 ? 'Rất cao' : d >= 65 ? 'Cao' : d >= 45 ? 'Trung bình' : 'Thấp');
