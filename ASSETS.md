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
| Quán ăn, tạp hoá / giặt ủi | rộng 259 / 137, cao 252 (mái 54, trong nhà 166, hiên 32) |
| Bãi xe | 243 × 166 |
| Sân chơi | 86 × 104 |

## Các file nguồn

| File | Nội dung |
|---|---|
| `phong.ts`, `do-dac.ts` | khung phòng, các mẫu đã duyệt, đồ đạc cơ bản |
| `phong-cap.ts`, `noi-that.ts` | `paintRoom` cho mọi hạng, Phòng Rất Nhỏ mọi cấp, nội thất của phòng đã nâng cấp |
| `phong-con.ts` | nôi, giường, kệ đồ chơi, ba kiểu trang trí phòng con |
| `don-nha.ts` | xe tải chở đồ và các món thợ khuân trên tay (`do-*`) |
| `can-ho.ts` | năm hạng chia phòng ngủ và phòng khách, mọi cấp |
| `khu-giat.ts` | khu giặt phơi chung mọi cấp |
| `khung-nha.ts` | hành lang, lan can, cầu thang, thang máy, sảnh, tầng trệt, mái, ô chưa xây |
| `canh.ts`, `cay.ts`, `xe.ts` | sân, đường, cổng, cây, xe |
| `nguoi.ts`, `trang-phuc.ts`, `phu-kien.ts`, `mau-nguoi.ts` | nhân vật, 25 bộ quần áo, nón mũ và đồ đeo, danh sách người |
| `hang-rong.ts` | xe máy và xe đạp có người, gánh tàu hũ, xe trái cây, quán trà đá |
| `tien-ich.ts` | quán ăn, tạp hoá, giặt ủi, bãi xe, sân chơi, mỗi thứ ba cấp |
| `thoi-tiet.ts` | ô che mưa, rào chắn, hố đào, chậu mai đào quất, lồng đèn, mèo, dấu chấm than |
| `px.ts` và các file còn lại | bộ vẽ, chất liệu, tóc, dáng người, chép từ repo `halsa121/school` |

## Phòng

Tên hình là `phong-<hạng>-<cấp>`, hạng là `ratNho`, `nho`, `nhoRong`, `vua`, `toVua`, `lon`. Khu giặt phơi chung theo cùng cách: `giat-phoi-<cấp>`. Đã đủ 10 cấp. Đồ đạc hiện theo điều kiện `L >= cấp`, nên thêm món cho một cấp là thêm một dòng. Năm hạng chia phòng dùng chung hàm `paintFlat`; chỗ đặt tường, cửa, đồ và cấp bắt đầu có đồ của từng hạng nằm trong bảng `FLATS`.

Các hình trong `APPROVED` là mẫu đã duyệt, sửa bộ đồ dùng chung thì các hình này phải giữ nguyên từng byte.

Phòng trống và đồ của khách vẽ từ cùng một hàm, để dọn tới đâu hiện tới đó:

- Đồ gắn liền (bếp, nhà vệ sinh, máy lạnh, tủ lạnh, máy giặt) khai báo bằng `at(...)`, lúc nào cũng có.
- Đồ khách mang tới khai báo bằng `bring(đợt, ...)`: 1 là giường nệm, 2 là tủ và bàn làm việc, 3 là bàn ghế phòng khách, 4 là đồ lặt vặt (`own(...)` là đợt 4).
- `phong-trong-<hạng>-<cấp>` là phòng chưa có món nào; `cho-thue-<hạng>-<cấp>` là chổi và biển "Cho thuê" đặt chồng lên.
- `do-dac-<hạng>-<cấp>` gộp bốn miếng của bốn đợt, chỗ cắt và chỗ đặt nằm ở `loads` trong manifest.

- Nhà vệ sinh nằm ở góc sau phải, vách lửng cao ngang ngực.
- Rất Nhỏ, Nhỏ và Nhỏ+ chỉ có giỏ đồ bẩn. Từ Phòng Vừa có góc giặt phơi riêng.
- Phòng ngủ là phòng kín: tường ngăn cao tới trần, tường trước cắt thấp ngang ngực, cửa gỗ đủ khung. Phòng ngủ chính mở cửa, phòng ngủ phụ để thô và đóng cửa cho tới khi có con ở.
- Đồ sắm cho con là miếng hình đặt chồng: `noi-<hạng>-<cấp>` là nôi, `phong-con-<phòng phụ>-<kiểu>-<hạng>-<cấp>` là phòng riêng, có ba kiểu (sao, lá, nắng) chọn theo mã của đứa bé. `patches` vẽ cả phòng hai lần, có và không có món đồ, rồi cắt phần khác nhau. Góc trên trái nằm ở `at` trong manifest. Cấp nào giống hệt cấp dưới thì không xuất.

## Tiện ích

Tên hình là `tien-ich-<mã>-<cấp>`, mã lấy từ `data/amenities.json`; cấp 0 là mặt bằng chưa mở quán. Chỗ đặt ở `amenitySpots` trong `src/game/layout.ts`. Quán vẽ hai phần: bên trong (`eatery`, `grocery`, `laundromat`), rồi `shopHouse` ghép thêm mái, biển, mái hiên và hiên trước. Giữa các quán là hẻm (`hem-<tên>`, 44 × 192, hàm `alley`), hai bên lấn 8 đơn vị dưới mái nhà bên cạnh để không hở mép. Hai đầu sân và đầu dãy quán có tường hông (`tuong-hong`, 14 × 192). Chỗ đặt hẻm ở `alleys` trong `layout.ts`, test kiểm tra không còn khe hở. Mái hiên che 14 đơn vị trên cùng của tường, nên đèn và điều hoà phải treo thấp hơn. Chỗ người bán đứng và ghế khách khai báo ở `shopSpots`, xuất ra `shop` trong manifest. Người bán của từng quán chọn ở `SHOPKEEPERS` trong `WorldScene.ts`.

## Nhân vật

Dáng người, khuôn mặt, tóc và quần áo theo bảng mẫu của chủ dự án: tóc nâu đậm, mi mắt đậm, má hồng, đồng phục xanh. Quần áo chọn bằng `wear(bộ, giới tính, chỗ muốn đổi)` ở `trang-phuc.ts`.

Vẽ gốc ở khung 44 × 70 rồi thu nhỏ theo lứa tuổi (`fitPerson`), để hai người lớn nằm vừa giường đôi:

| Lứa | `size` | Thu còn | Cao khoảng |
|---|---|---|---|
| Em bé dưới 2 tuổi | vẽ riêng, quấn khăn | | 16 |
| 2-3 tuổi | `be` | 48% | 19 |
| 4-6 tuổi | `mau-giao` | 57% | 22 |
| 7-12 tuổi | `tieu-hoc` | 66% | 27 |
| 13-17 tuổi | `thieu-nien` | 72% | 35 |
| Người lớn | | 76% | 40 |

Khung hình và chỗ bàn chân của mọi lứa bằng nhau, nên đổi lứa không phải đổi chỗ đứng. Mỗi người 68 khung hình, xếp lưới 17 cột, nhìn chếch sang phải, quay trái bằng cách lật hình. Thứ tự và tốc độ từng tư thế nằm ở `character.anims` trong manifest.

| Tư thế | Dùng khi |
|---|---|
| `idle`, `walk` | đứng, đi |
| `up`, `down` | lên xuống cầu thang, vào và ra phòng |
| `sit` | ngồi ghế nhựa ở quán nước |
| `hold` | bê giỏ đồ (`gio-do`), thùng đồ (`thung-do`), nôi, giường, nệm, tủ, quạt (`do-*`) |
| `work`, `hang` | nấu ăn hoặc giặt đồ; phơi đồ (nhìn từ lưng) |
| `desk`, `study` | ngồi bàn hoặc sofa (nhìn từ lưng); ngồi đất đọc sách |
| `talk` | trò chuyện |
| `lie` | ngủ, có sẵn gối và chăn |

Có 77 người trong `EVERYONE`: 4 mẫu, người trong xóm và khách qua đường, khách thuê đủ lứa tuổi, 3 người bán, 2 thợ khuân đồ. Mã người nằm trong file lưu, nên đổi hình thì được nhưng đừng bỏ hay đổi mã. `data/looks.json` ghi ai dùng cho tuổi, giới tính và màu da nào; tuổi nào cũng phải có hình, test sẽ báo nếu thiếu.

Người đi cùng xe hoặc gánh hàng (`ON_THE_MOVE`) vẽ liền một hình với xe, mỗi loại một dải riêng, khai báo ở `movers()` trong `hang-rong.ts` và ở mục `movers` của manifest.

## Người đi lại trong cảnh

- `src/game/routes.ts` tính đường: phòng → hành lang → cầu thang từng tầng (hoặc thang máy nếu toà đó đã lắp) → sân chung → cổng → vỉa hè. Vị trí cửa phòng lấy từ `door` trong manifest.
- Chỗ ngủ, nấu ăn, học, xem tivi, giặt, phơi khai báo ở `spots` cạnh hình phòng (`flatSpots` trong `can-ho.ts`, `tinySpots` trong `phong-cap.ts`, `laundrySpots` trong `khu-giat.ts`), xuất ra manifest. Dời đồ đạc thì dời cả chỗ này.
- `src/game/Town.ts` quyết định ai đi đâu, xe nào chạy. Chỉ để ngắm, không đọc hay ghi gì vào mô phỏng ngoài việc xem phòng nào đã xây.
- `src/game/Haulage.ts` diễn cảnh dọn nhà: xe tải đỗ sát lề cạnh cổng, hai thợ khuân đồ vào phòng hoặc ra xe. Khi khách mua đồ cho con, một người lớn trong phòng ra xe đi mua rồi về cùng xe; đồ chỉ hiện sau khi khuân tới nơi.
- Trời mưa thì ai ở ngoài che ô, khách ở nhà, khu giặt chưa lợp mái không ai phơi. Ngập thì chân người có vòng nước. Mấy tuần giữa Tết, hai phần ba số phòng về quê.
- Người ra vào phòng là khách thuê thật trong ván đang chơi.

## Thời tiết và cảnh đặc biệt

`src/game/Weather.ts` vẽ bằng code: ba mức mưa, trời xám dần, chớp khi bão, nước ngập, ánh nến khi cúp điện. Mưa có hai lớp, sau nhà và trước sân, nên trong phòng không bao giờ có mưa. Cảnh của sự kiện (`cup-dien`, `ngap`, `lam-duong`, `meo`) bật bằng hậu quả `scene` trong `data/events.json`. Máy đặt chế độ giảm chuyển động thì không có chớp.

## Âm thanh

Không có file âm thanh nào: nhạc, tiếng mưa, xe máy, chim, dế, tắc kè và hiệu ứng đều tổng hợp lúc chạy, mã ở `src/audio/`. Nhạc nền viết riêng cho game ở `score.ts`, dài khoảng 104 giây, ngũ cung C D F G A, hết bài nghỉ 25 giây rồi mới chơi lại.
