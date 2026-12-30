# Hình ảnh

Nguồn vẽ nằm trong `art/`, viết bằng code. `npm run art` xuất ra:

- `public/assets/*.png` và `manifest.json` cho game;
- `art/xuat/*.lua` cho trang dự án [Khu Trọ - mẫu nhân vật](https://pixelart.studio/app/p/c336fc03b2a0/sprites) trên pixelart.studio.

Hai bản giống nhau từng pixel. Game gọi hình theo tên trong `manifest.json`; thiếu hình phòng thì tự vẽ ô tạm, nên thay hình không phải sửa logic.

## Quy tắc chung

- 1 pixel hình = 1 pixel thế giới. Không nửa trong suốt, không làm mượt cạnh. Game chỉ phóng theo số nguyên.
- Ánh sáng từ trên bên trái. Chỗ sáng ngả ấm, chỗ tối ngả tím.
- Bảng màu cảnh vật: `art/bang-mau.mjs`, mỗi chất liệu 4 bậc (viền, tối, giữa, sáng). Viền lấy bậc tối nhất của chính chất liệu, không dùng đen đặc.
- Bảng màu nhân vật: lấy từ mẫu đã duyệt `art/girl-goc.lua`, dải đổi màu ở `RAMPS` trong `art/nhan-vat.mjs`.
- Vết bẩn, vân, chấm phải thành mảng liền, không rắc điểm lẻ.
- Hình lặp (`dat`, `duong`, `nha-xa`) phải có cạnh là luỹ thừa của 2.

## Kích thước khung

| Phần | Pixel |
|---|---|
| Một tầng | cao 112: phòng 88, hành lang trước 12, mép sàn 12 |
| Trong phòng | tường 74, nền gạch 14, vách mỗi bên 2 |
| Phòng nhỏ / vừa / lớn / lớn nhất | rộng 96 / 144 / 192 / 288 |
| Buồng thang / hố thang máy | rộng 64 / 48 |
| Cầu thang nối hai tầng | 64 × 112 |
| Hình lặp mặt đất | 128 × 64 |

## Nhân vật

Khung 48 × 64, chân ở (24, 61), cao khoảng 58. Mỗi lớp là một dải 16 frame. Quay trái bằng cách lật hình. Bóng dưới chân do game vẽ.

| Hoạt ảnh | Frame | Tốc độ | Hướng |
|---|---|---|---|
| `idle` | 0-7, frame 7 chớp mắt | 3 hình/giây | chính diện |
| `walk` | 8-15 | 10 hình/giây | nhìn ngang, sang phải |

Thứ tự lớp từ sau ra trước: `quan`, `giay`, `than` (đầu, mặt, bàn tay), `ao`, `toc`.

| Lớp | Kiểu đã có | Màu đã có |
|---|---|---|
| `than` | `nguoi-lon` | `sang`, `ngam` |
| `toc` | `dai`, `bob`, `ngan`, `bui` | `nau`, `den`, `hung`, `bac` |
| `ao` | `raglan`, `tay-ngan` | `trang`, `xanh-la`, `vang-nghe`, `hoa-ca` (tay áo đổi màu riêng) |
| `quan` | `jean` | `jean`, `kaki`, `den`, `tim-than` |
| `giay` | `bup` | `den`, `nau` |

Còn thiếu, làm ở giai đoạn 4: thân trẻ em và người già, thêm kiểu tóc và áo quần, hoạt ảnh leo cầu thang, ngủ, nấu ăn, học/làm việc, trò chuyện, chuyển đồ.

## Phòng

Tên file là `phong-<loại>-<mốc cấp>`, mốc là 1, 4, 7, 10. Đã có `phong-nho-1`, còn 15 hình.

## Hình tạm

Các hình có `"temp": true` trong `manifest.json` đúng kích thước nhưng vẽ nhanh, sẽ vẽ kỹ lại sau khi mẫu phòng được duyệt: `o-trong-1`, `hanh-lang`, `buong-thang`, `cau-thang`, `ho-thang-may`, `tang-tret`, `mai`, `dat`, `duong`, `tuong-rao`, `cong`, `cay`, `xe-may-*`, `xe-banh-mi`, `chau-cay`, `cot-dien`, `nha-xa`, `may`.


## Mẫu mới đang chờ duyệt

Chủ dự án chê mẫu phòng đầu tiên quá cứng và gửi hình mẫu nhân vật từ repo `halsa121/school`. Mẫu làm lại nằm ở `art/ve/`, xem bằng `npm run mau` (ra `art/mau/bang-mau.png`). Game vẫn dùng hình cũ cho tới khi mẫu này được duyệt.

- `px.ts`, `materials.ts`, `ramps.ts`, `seal.ts`, `hair.ts`, `hairAdult.ts`, `looks.ts`, `looksAdult.ts` chép từ repo `school`; `nguoi.ts` rút gọn từ đó, thêm quần áo khách trọ.
- Nhân vật: vẽ gốc ở khung 44 × 70, chân ở (21, 67), nhìn chếch sang phải cả khi đứng lẫn khi đi, quay trái thì lật hình. Vào phòng thì thu còn 80% (`fitPerson`, cao khoảng 38) để hai người nằm vừa giường đôi; mắt vẽ lại ở lưới mịn. So hai cỡ ở `art/mau/so-co-nguoi.png`.
- Ngủ: người nằm ngửa, đầu quay vào tường sau (nệm trải sàn thì đầu quay sang trái), chăn vẽ đè lên từ ngực xuống.
- Phòng (`do-dac.ts`, `phong.ts`) làm lại theo tài liệu "5 kiểu sàn, 5 hạng phòng" của chủ dự án: nhìn chếch từ trên, ba tường, sàn chia ô 16 × 16 và sâu 6 ô (96), tường sau cao 70. Phòng Nhỏ ngang 96, Phòng Vừa ngang 192. Mỗi đơn vị 2 × 2 điểm ảnh.
- Nhà vệ sinh nằm ở góc sau phải, vách lửng cao ngang ngực. Phòng 6 và 9 ô chỉ có giỏ đồ bẩn; phòng từ 12 ô có góc giặt phơi riêng.
- Không dùng `#000000`, `#FFFFFF`; viền pha nâu than `#382D2B`; sáng từ trên bên trái. Đồ đạc và người vẽ theo thứ tự chân từ sau ra trước.
- Mới có ba mẫu: Phòng Nhỏ cấp 1, Phòng Nhỏ cấp 5, Phòng Vừa cấp 1.
