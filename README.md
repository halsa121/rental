# Xóm Trọ

Game tycoon kiêm mô phỏng đời sống: quản lý một khu trọ ở Việt Nam, vẽ pixel art trên Canvas 2D, chạy hoàn toàn trong trình duyệt. Giao diện tiếng Việt.

## Chạy game

```bash
npm install
```

```bash
npm run dev
```

`npm run build` tạo một file duy nhất `dist/index.html`, mở trực tiếp bằng trình duyệt là chơi được. `npm test` chạy kiểm thử phần mô phỏng.

## Cách chơi nhanh

- Chọn tỉnh thành và khu vực. Bạn bắt đầu với 150 triệu, Tầng trệt (cổng, nhà xe, khu rác) và Tầng 1 có 2 phòng, 4 ô sàn trống.
- Bấm vào phòng trống để đăng tin, chọn ứng viên rồi ký hợp đồng.
- Thanh dưới đáy:
  - **Xóm trọ:** tình hình chung và phòng trống.
  - **Xây dựng:** xây tầng, thang máy, xây và nâng cấp phòng, khu giặt, tiện ích, cổng, nhà xe, khu rác.
  - **Quản lý:** danh sách khách đang thuê kèm chân dung và độ vui; bấm **Tìm** để camera bay tới người đó.
  - **Sổ sách:** bảng giá và thu chi.
  - **Thêm:** chi nhánh, thử nghiệm, chơi ván mới.
- Bấm vào phòng, người, khu giặt, cổng, nhà xe, khu rác hoặc thang máy trên bản đồ để xem chi tiết.
- Kéo để di chuyển, lăn chuột để cuộn, `Ctrl` + lăn chuột hoặc chụm hai ngón để phóng to.
- Phím tắt: `Space` tạm dừng, `1`–`5` đổi tốc độ, `Esc` đóng bảng.
- Một tuần dài 12 giây ở tốc độ x1. Game tự lưu vào `localStorage`.
- **Thêm → Thử nghiệm**: dựng nhanh tòa 5 tầng, kéo cấp 1–10, ép mưa hoặc đêm, chạy hoạt cảnh.

## Cấu trúc mã

| Thư mục | Nội dung |
| --- | --- |
| `src/data` | Cấu hình 5 kiểu sàn, 5 hạng phòng, giá, khu vực, tên |
| `src/engine` | Thời gian, kinh tế, xây dựng, khách thuê, vòng đời, sự kiện |
| `src/renderer` | Vẽ pixel, nhân vật, nội thất, mặt cắt phòng và tầng trệt, hành vi đi lại |
| `src/store` | Trạng thái game và lưu/tải |
| `src/ui` | Giao diện React |
| `docs` | Ba bản đặc tả gốc |

## Chỗ các đặc tả khác nhau và cách đã chọn

- **Kiểu sàn:** dùng 5 kiểu, lưới 36 ô (đặc tả tầng phòng), thay cho 4 kiểu, lưới 12 đơn vị (đặc tả V1).
- **Tầng trệt:** là Tầng G riêng (đặc tả tầng trệt), nên tầng phòng đầu tiên là Tầng 1 chứ không phải Tầng 2.
- **Máy giặt phòng nhỏ:** không bao giờ có, kể cả cấp 7–9.
- **Tường trước:** đặc tả V1 cắt bỏ tường trước; bản này dựng tường thấp có cửa và cửa sổ theo ảnh mẫu mới hơn.
- **Số con tối đa:** Nhỏ và Nhỏ+ 1 con, Vừa và To Vừa 2 con, Lớn 3 con.

## Chưa làm hoặc còn đơn giản

- Cân bằng kinh tế chưa được chỉnh qua chơi thử dài. Phòng để cấp 1 thì khách trả phòng khá nhiều.
- Khu giặt chung cấp 10 tính 4 máy nhưng chỉ vẽ được 3 do chỗ hẹp.
- Mưa có gợn nước trên đường nhưng chưa có hạt nảy trên mái che cổng và mái khu rác.
