# Hình ảnh

Nguồn vẽ nằm trong `art/ve/`, viết bằng code. `npm run art` xuất ra `public/assets/*.png` và `manifest.json`. Game gọi hình theo tên trong `manifest.json`. `npm run mau` xuất bảng mẫu để duyệt, xem ở `art/mau/bang-mau.png`.

## Quy tắc chung

- Đơn vị cảnh: 16 đơn vị là một ô sàn. Mỗi đơn vị có 2 × 2 điểm ảnh. Kích thước trong tài liệu này và trong `sprites` của manifest tính bằng đơn vị cảnh; phần `character` tính bằng điểm ảnh.
- Nhìn chếch từ trên: thấy tường sau và mặt sàn. Đồ đạc và người vẽ theo thứ tự chân từ sau ra trước.
- Ánh sáng từ trên bên trái. Chỗ sáng ngả ấm, chỗ tối ngả tím.
- Không dùng `#000000`, `#FFFFFF`. Viền pha nâu than `#382D2B`. Không chuyển màu mềm, không tô bóng viền đều quanh hình.
- Vết bẩn, vân, chấm phải thành mảng liền, không rắc điểm lẻ.

## Kích thước khung

| Phần | Đơn vị cảnh |
|---|---|
| Rất Nhỏ / Nhỏ / Nhỏ+ / Vừa / To Vừa / Lớn | rộng 96 / 144 / 216 / 288 / 360 / 432, cao 166 (tường sau 70, sàn 96) |
| Đầu tầng | 96 × 166, cầu thang 40 × 160 đặt đè lên bên trái |
| Hành lang và mặt tấm sàn | 960 × 42 |
| Mái | 972 × 146 |
| Thang máy | một đốt 48 × 208, tầng trệt 48 × 166, phòng máy trên nóc 56 × 44 |
| Dải đất, đường | 256 × 128 |

## Các file nguồn

| File | Nội dung |
|---|---|
| `phong.ts`, `do-dac.ts` | khung phòng, các mẫu đã duyệt, đồ đạc cơ bản |
| `phong-cap.ts`, `noi-that.ts` | `paintRoom` cho mọi hạng, Phòng Rất Nhỏ mọi cấp, nội thất của phòng đã nâng cấp |
| `can-ho.ts` | năm hạng chia phòng ngủ và phòng khách, mọi cấp |
| `khu-giat.ts` | khu giặt phơi chung mọi cấp |
| `khung-nha.ts` | hành lang, lan can, cầu thang, thang máy, sảnh, tầng trệt, mái, ô chưa xây |
| `canh.ts`, `cay.ts`, `xe.ts` | sân, đường, cổng, cây, xe |
| `nguoi.ts`, `phu-kien.ts`, `mau-nguoi.ts` | nhân vật, nón mũ và đồ đeo, danh sách người |
| `hang-rong.ts` | xe máy và xe đạp có người, gánh tàu hũ, xe trái cây, quán trà đá |
| `px.ts` và các file còn lại | bộ vẽ, chất liệu, tóc, dáng người, chép từ repo `halsa121/school` |

## Phòng

Tên hình là `phong-<hạng>-<cấp>`, hạng là `ratNho`, `nho`, `nhoRong`, `vua`, `toVua`, `lon`. Khu giặt phơi chung theo cùng cách: `giat-phoi-<cấp>`. Đã đủ 10 cấp. Đồ đạc hiện theo điều kiện `L >= cấp`, nên thêm món cho một cấp là thêm một dòng. Năm hạng chia phòng dùng chung hàm `paintFlat`; chỗ đặt tường, cửa, đồ và cấp bắt đầu có đồ của từng hạng nằm trong bảng `FLATS`.

Các hình trong `APPROVED` là mẫu đã duyệt, sửa bộ đồ dùng chung thì các hình này phải giữ nguyên từng byte.

Mỗi hình phòng có thêm bản trống `phong-trong-<hạng>-<cấp>`, vẽ từ cùng một hàm. Trong mã vẽ, đồ khách mang tới khai báo bằng `own(...)`, đồ gắn liền bằng `at(...)`; phòng trống bỏ hết `own` và thêm chổi, biển "Cho thuê".

- Nhà vệ sinh nằm ở góc sau phải, vách lửng cao ngang ngực.
- Rất Nhỏ, Nhỏ và Nhỏ+ chỉ có giỏ đồ bẩn. Từ Phòng Vừa có góc giặt phơi riêng.
- Phòng ngủ là phòng kín: tường ngăn cao tới trần, tường trước cắt thấp ngang ngực, cửa gỗ đủ khung. Phòng ngủ chính mở cửa, phòng ngủ phụ để thô và đóng cửa.

## Nhân vật

Vẽ gốc ở khung 44 × 70, thu còn 80% (`fitPerson`, cao khoảng 38) để hai người nằm vừa giường đôi. Mỗi người một dải 40 khung hình, nhìn chếch sang phải, quay trái bằng cách lật hình.

| Hoạt ảnh | Khung hình | Tốc độ |
|---|---|---|
| `idle` | 0-7 | 3 hình/giây |
| `walk` | 8-15 | 10 hình/giây |
| `sleep` | 16-19 | 1 hình/giây |
| `up` (lên cầu thang, vào phòng, nhìn từ lưng) | 20-27 | 10 hình/giây |
| `down` (xuống cầu thang, ra khỏi phòng) | 28-35 | 10 hình/giây |
| `sit` (ngồi ghế nhựa) | 36-39 | 2 hình/giây |

Khi ngủ, người nằm ngửa, đầu quay vào tường sau (nệm trải sàn thì đầu quay sang trái), chăn vẽ đè từ ngực xuống.

Đã có 20 người trong `EVERYONE`: 4 mẫu đã duyệt, 13 người trong xóm và khách qua đường (2 trẻ em), 3 người bán. Đổi bộ vẽ thì 4 mẫu này phải giữ nguyên từng điểm ảnh.

Người đi cùng xe hoặc gánh hàng (`ON_THE_MOVE`) vẽ liền một hình với xe, mỗi loại một dải riêng, khai báo ở `movers()` trong `hang-rong.ts` và ở mục `movers` của manifest.

## Người đi lại trong cảnh

- `src/game/routes.ts` tính đường: phòng → hành lang → cầu thang từng tầng (hoặc thang máy nếu toà đó đã lắp) → sân chung → cổng → vỉa hè. Vị trí cửa phòng lấy từ `door` trong manifest.
- `src/game/Town.ts` quyết định ai đi đâu, xe nào chạy. Chỉ để ngắm, không đọc hay ghi gì vào mô phỏng ngoài việc xem phòng nào đã xây.
- Người ra vào phòng là khách thuê thật trong ván đang chơi.
