import type { GroupId, TraitId } from '../engine/types';

export const SURNAMES = ['Nguyễn', 'Nguyễn', 'Nguyễn', 'Trần', 'Trần', 'Lê', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đinh', 'Mai', 'Trịnh', 'Lương', 'Tạ'];
export const MIDDLE = {
  M: ['Văn', 'Minh', 'Đức', 'Quốc', 'Hữu', 'Thanh', 'Gia', 'Tuấn', 'Hoàng', 'Công', 'Anh', 'Nhật', 'Xuân', 'Bảo'],
  F: ['Thị', 'Thị Thu', 'Ngọc', 'Thanh', 'Thùy', 'Khánh', 'Minh', 'Phương', 'Bảo', 'Mai', 'Hồng', 'Thảo', 'Kim', 'Quỳnh'],
};
export const GIVEN = {
  M: ['An', 'Bình', 'Cường', 'Dũng', 'Duy', 'Đạt', 'Hải', 'Hiếu', 'Hùng', 'Huy', 'Khang', 'Khoa', 'Kiên', 'Lâm', 'Long', 'Mạnh', 'Nam', 'Nghĩa', 'Phong', 'Phúc', 'Quân', 'Quang', 'Sơn', 'Tài', 'Thắng', 'Thịnh', 'Tiến', 'Toàn', 'Trung', 'Tú', 'Việt', 'Vinh'],
  F: ['Anh', 'Chi', 'Châu', 'Diệp', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hiền', 'Hoa', 'Hương', 'Lan', 'Linh', 'Loan', 'Ly', 'Mai', 'My', 'Nga', 'Ngân', 'Ngọc', 'Nhi', 'Nhung', 'Oanh', 'Phương', 'Quyên', 'Tâm', 'Thảo', 'Thư', 'Trang', 'Trâm', 'Tuyết', 'Uyên', 'Vân', 'Vy', 'Yến'],
};

export interface Job {
  id: string;
  name: string;
  group: GroupId | 'none';
  income: [number, number];
  /** Giờ rời nhà – về nhà; bỏ trống nếu ở nhà. */
  hours?: [number, number];
}
export const JOBS: Job[] = [
  { id: 'student', name: 'Sinh viên', group: 'student', income: [4.2e6, 7e6], hours: [6.5, 15] },
  { id: 'student-pt', name: 'Sinh viên làm thêm', group: 'student', income: [5.5e6, 9e6], hours: [7.5, 18] },
  { id: 'worker', name: 'Công nhân may', group: 'worker', income: [7.5e6, 11e6], hours: [5.5, 16] },
  { id: 'worker-e', name: 'Công nhân điện tử', group: 'worker', income: [8.5e6, 13e6], hours: [6, 16.5] },
  { id: 'worker-n', name: 'Công nhân ca đêm', group: 'worker', income: [9.5e6, 14e6], hours: [19, 5] },
  { id: 'office', name: 'Nhân viên văn phòng', group: 'office', income: [11e6, 19e6], hours: [6.5, 16] },
  { id: 'accountant', name: 'Kế toán', group: 'office', income: [12e6, 20e6], hours: [6.5, 16] },
  { id: 'dev', name: 'Lập trình viên', group: 'office', income: [17e6, 36e6], hours: [7.5, 17] },
  { id: 'teacher', name: 'Giáo viên', group: 'family', income: [9e6, 15e6], hours: [6, 15] },
  { id: 'nurse', name: 'Điều dưỡng', group: 'family', income: [9e6, 16e6], hours: [5.5, 15.5] },
  { id: 'driver', name: 'Tài xế công nghệ', group: 'family', income: [9e6, 16e6], hours: [6, 18] },
  { id: 'mechanic', name: 'Thợ sửa xe', group: 'family', income: [9e6, 15e6], hours: [6.5, 16.5] },
  { id: 'freelancer', name: 'Thiết kế tự do', group: 'freelance', income: [12e6, 28e6] },
  { id: 'seller', name: 'Bán hàng online', group: 'freelance', income: [9e6, 24e6] },
  { id: 'writer', name: 'Biên dịch viên', group: 'freelance', income: [10e6, 20e6] },
  { id: 'shipper', name: 'Shipper', group: 'service', income: [8e6, 14e6], hours: [7, 18] },
  { id: 'barista', name: 'Pha chế', group: 'service', income: [7e6, 11e6], hours: [13, 21] },
  { id: 'hotel', name: 'Lễ tân khách sạn', group: 'service', income: [8e6, 14e6], hours: [6, 15.5] },
  { id: 'cook', name: 'Đầu bếp', group: 'service', income: [10e6, 18e6], hours: [9, 20] },
  { id: 'baby', name: 'Em bé', group: 'none', income: [0, 0] },
  { id: 'pupil', name: 'Học sinh', group: 'none', income: [0, 0], hours: [6.5, 14.5] },
  { id: 'retired', name: 'Hưu trí', group: 'none', income: [3e6, 6e6] },
];
export const JOB = Object.fromEntries(JOBS.map((j) => [j.id, j])) as Record<string, Job>;

export const TRAITS: Record<TraitId, { name: string; hint: string }> = {
  tidy: { name: 'Gọn gàng', hint: 'Ít rác, giữ phòng sạch' },
  messy: { name: 'Bừa bộn', hint: 'Xả rác nhiều hơn' },
  quiet: { name: 'Thích yên tĩnh', hint: 'Khó chịu khi hàng xóm ồn' },
  nightowl: { name: 'Hay thức khuya', hint: 'Cần giờ giấc tự do, tốn điện' },
  noisy: { name: 'Ồn ào', hint: 'Dễ làm phiền hàng xóm' },
  frugal: { name: 'Tiết kiệm', hint: 'Nhạy cảm với giá' },
  friendly: { name: 'Hòa đồng', hint: 'Lan tỏa niềm vui cho cả tầng' },
  cook: { name: 'Mê nấu ăn', hint: 'Tốn điện nước, nhiều rác hữu cơ' },
  pet: { name: 'Nuôi mèo', hint: 'Cả nhà mèo cùng dọn vào' },
  punctual: { name: 'Đúng hẹn', hint: 'Luôn trả tiền đúng kỳ' },
};
