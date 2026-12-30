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
| Phòng 6 / 9 / 12 / 15 / 18 ô | rộng 96 / 144 / 192 / 240 / 288, cao 166 (tường sau 70, sàn 96) |
| Đầu tầng | 96 × 166, cầu thang 40 × 160 đặt đè lên bên trái |
| Hành lang và mặt tấm sàn | 672 × 42 |
| Mái | 684 × 146 |
| Dải đất, đường | 256 × 128 |

## Các file nguồn

| File | Nội dung |
|---|---|
| `phong.ts`, `do-dac.ts` | phòng và bộ đồ đạc dùng chung |
| `khung-nha.ts` | hành lang, lan can, cầu thang, khu giặt phơi, sảnh, tầng trệt, mái, ô chưa xây |
| `canh.ts`, `cay.ts`, `xe.ts` | sân, đường, cổng, cây, xe |
| `nguoi.ts`, `mau-nguoi.ts` | nhân vật và 4 người mẫu |
| `px.ts` và các file còn lại | bộ vẽ, chất liệu, tóc, dáng người, chép từ repo `halsa121/school` |

## Phòng

Tên hình là `phong-<hạng>-<cấp>`, hạng là `nho`, `nhoRong`, `vua`, `toVua`, `lon`. Cấp chưa vẽ thì game dùng hình của cấp gần nhất bên dưới. Khu giặt phơi chung theo cùng cách: `giat-phoi-<cấp>`.

Đã có cấp 1 của 5 hạng, cấp 5 của Phòng Nhỏ, cấp 1 của khu giặt. Mẫu đã duyệt là Phòng Nhỏ cấp 1 và 5, Phòng Vừa cấp 1; các hình còn lại vẽ theo cùng nét.

- Nhà vệ sinh nằm ở góc sau phải, vách lửng cao ngang ngực.
- Phòng 6 và 9 ô chỉ có giỏ đồ bẩn. Phòng từ 12 ô có góc giặt phơi riêng.

## Nhân vật

Vẽ gốc ở khung 44 × 70, thu còn 80% (`fitPerson`, cao khoảng 38) để hai người nằm vừa giường đôi. So hai cỡ ở `art/mau/so-co-nguoi.png`. Mỗi người một dải 20 khung hình, nhìn chếch sang phải, quay trái bằng cách lật hình.

| Hoạt ảnh | Khung hình | Tốc độ |
|---|---|---|
| `idle` | 0-7 | 3 hình/giây |
| `walk` | 8-15 | 10 hình/giây |
| `sleep` | 16-19 | 1 hình/giây |

Khi ngủ, người nằm ngửa, đầu quay vào tường sau (nệm trải sàn thì đầu quay sang trái), chăn vẽ đè từ ngực xuống.
