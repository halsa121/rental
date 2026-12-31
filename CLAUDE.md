# Khu Trọ

Game tycoon quản lý khu trọ, chạy trên trình duyệt. Thiết kế và công thức ở `PLAN.md`, hình ảnh ở `ASSETS.md`.

## Lệnh

- `npm run dev`: chạy game. Ở chế độ này có `window.khuTro` (session, scene, game) để gỡ lỗi.
- `npm test`: toàn bộ test. `npm run check`: kiểm tra kiểu. `npm run build`: kiểm tra kiểu và đóng gói.
- `npm run sim -- --years 3 --runs 50`: người chơi máy chơi thử để cân bằng, kiểm tra dữ liệu mỗi tuần. Thêm `--toa` để thử toà 6 tầng, `--xay` để so các cách xây (dùng với `--years 20 --runs 6`), `--khu-vuc` để so các khu vực. Đổi số trong `data/economy.json` thì chạy lại lệnh này.
- `npm run art`: xuất lại `public/assets/` từ nguồn vẽ trong `art/ve/`. Không sửa tay file đã xuất.
- `npm run artifact`: đóng gói vào `dist-artifact/` để đăng thành trang claude.ai (hình gộp thành vài file JSON). Bản này nhận biết bằng `IS_ARTIFACT`; địa chỉ hình luôn lấy qua `assetUrl`.
- `npm run mau`: xuất bảng mẫu để duyệt ra `art/mau/`.

## Cách làm việc với chủ dự án

- Trả lời bằng tiếng Việt. Làm từng giai đoạn ở `PLAN.md` mục 10, xong thì tóm tắt, chỉ cách chơi thử rồi dừng chờ duyệt.
- Commit sau mỗi giai đoạn. Repo này công khai.
- Chưa duyệt mẫu hình thì chưa vẽ hàng loạt.

## Quy ước code

- Tên biến, hàm, khoá JSON bằng tiếng Anh. Mã định danh dữ liệu là tiếng Việt không dấu (`nho`, `lonNhat`, `hong-ong-nuoc`). Chữ người chơi đọc và chú thích bằng tiếng Việt có dấu.
- `src/sim` là logic thuần: không Phaser, DOM, `Date`, `Math.random` (`tests/purity.test.ts` chặn). Ngẫu nhiên đi qua `sim/rng.ts`, mỗi mảng một luồng.
- Giao diện không sửa `state`, chỉ gọi `session.run(command)`. Lệnh lỗi trả về lý do tiếng Việt và giữ nguyên `state`.
- Mọi con số cân bằng nằm trong `data/*.json`, có schema zod ở `src/data/index.ts`. Kích thước hình nằm ở `src/game/layout.ts`.
- Tiền là số nguyên đồng. Mọi khoản thu chi đi qua `book()` ở `sim/ledger.ts`, không cộng trừ thẳng vào `state.cash`, nếu không sổ sẽ lệch.
- `book` và `addNews` nhận khu trọ (hoặc `null` nếu là chuyện chung). Khu đang xem là `session.property`, đổi bằng `session.view`; giao diện không dùng `properties[0]`.
- Thêm khu vực: thêm một file `data/regions/<tỉnh>.json`, `id` trùng với `data/provinces.json`. Không sửa code.
- Đổi cấu trúc `GameState` thì sửa schema ở `sim/save.ts`, tăng `SAVE_VERSION` và thêm một mục `migrations`.
- `state.people` giữ cả người đã đi và đã mất, tra bằng `findPerson`; người đang ở lấy từ `residents`. Quan hệ luôn ghi hai chiều, đổi tình trạng qua các hàm ở `sim/people.ts`.
- Tin có `stop` làm game tự dừng: `money` và `event` luôn dừng, `visitors` thì người chơi tắt được.
- Sự kiện chỉ khai báo ở `data/events.json`; có `room` thì mới dùng được {phong}, {ten}. Thêm sự kiện thì `tests/events.test.ts` tự chạy đủ mọi lựa chọn; nếu điều kiện lạ thì thêm cách dựng cảnh vào `stage()`.
- Khoảng nghỉ giữa hai sự kiện nằm ở `events.gapWeeks` (`data/economy.json`) và `eventRestSeconds` (`data/time.json`, giờ thật, `session.ts` đổi ra tuần theo tốc độ).
- Còn `state.pending` thì `tick` không làm gì. Vòng lặp `tick` trong test phải dùng `live()` ở `tests/giup.ts`, nếu không ván sẽ đứng yên mà test không báo.
- Thêm quy tắc dữ liệu mới thì thêm kiểm tra vào `sim/invariants.ts`.
- Mục tiêu khai báo ở `data/goals.json`; `kind` mới thì thêm cách đo vào `MEASURES` (`sim/goals.ts`) và chữ tiến độ vào `TEXTS` (`ui/goals.ts`). Thưởng ghi dòng `goalReward`, là của chung nên không nằm trong phần của khu trọ nào.
- Âm thanh tổng hợp bằng Web Audio ở `src/audio` (`score.ts` là nốt nhạc, `synth.ts` là cách tạo tiếng, `Sound.ts` là máy phát), không có file thu sẵn. Tiếng của lệnh khai báo ở `COMMAND_SOUNDS`, của tin tức ở `NEWS_SOUNDS` trong `main.ts`.
- Thanh trên: nút có hình 12 x 12 ở `ui/icons.ts`, nhãn và công dụng ở `TOOLS` (`ui/info.ts`). Từ 1240px trở xuống dải nút nằm sát đáy; thẻ nổi đặt theo `--top` và `--bottom`, đừng ghi số cứng.
- Thẻ hướng dẫn mở đầu (`ui/guide.ts`) nằm thẳng trên màn hình chính, không thu vào nút i. Lời giải thích chung khác thì nằm trong bảng của nút i (`ui/info.ts`), không rải ở menu hay cài đặt.
- Bước hướng dẫn (`ui/guide.ts`) tính thẳng từ `state`, chỉ lưu những bảng đã mở. Lựa chọn của người chơi như âm lượng nằm ở `storage.ts`, không thuộc ván.
- Chữ đưa vào DOM qua `ui/dom.ts` (`el`), không ghép chuỗi HTML.

## Bẫy đã gặp

- Khoá JSON là số (`6`, `4`, `2`) luôn bị đẩy lên trước, nên duyệt kiểu sàn thì dùng `floorTypeList`, không dùng `Object.keys`.
- Bơm tiền để thử thì cộng cả vào `ledger.at(-1).opening`, nếu không sổ lệch và file lưu bị từ chối.
- Phaser khoá ở 3.90.0. `npm i phaser` mặc định cài bản 4.
- Không dùng `delta` của Phaser cho đồng hồ: nó được làm mượt nên máy yếu chạy chậm hơn giờ thật.
- `tileSprite` của Phaser 3 làm nhoè hình có cạnh không phải luỹ thừa của 2. Hình lặp thì đặt nhiều tấm cạnh nhau.
- Hình có 2 điểm ảnh mỗi đơn vị, nên chỉ zoom 1, 2, 4. Ở zoom 1 phải lọc LINEAR, nếu không nét mảnh bị rụng.
- Đừng xoá cả thư mục `public/assets/` khi `npm run dev` đang chạy: Vite sẽ trả về trang HTML thay cho hình.
- Đồ của con là miếng hình đặt chồng lên hình phòng (`noi-*`, `phong-con-*`), cắt bằng `patches` ở `art/ve/phong-cap.ts`, có toạ độ `at` và `spots` riêng trong manifest. Hình phòng gốc đổi thì chạy lại `npm run art` là khớp.
- Cảnh xe chở đồ và thợ khuân ở `src/game/Haulage.ts` chỉ hoãn lúc đồ hiện hình: `loads(room)` là phòng đã có mấy đợt đồ (0-4), chỗ nằm ngồi của đồ chưa tới thì mang `waiting`. Đông quá, chờ lâu, bão, ngập, đào đường thì bỏ cảnh và đồ hiện ngay.
- Kịch bản thử hoạt ảnh thì đọc `khuTro.scene.town.locals`: `walker.pose`, `walker.load`, `plan`.
- Tốc độ đi của người theo `paceOf(speed)` ở `Town.ts`; thêm tốc độ game thì xem lại hàm này và `MAX_STRIDE` ở `Walker.ts`.
- `Phaser.Math.RND` chỉ có sau khi game khởi tạo, nên đọc lúc cần, đừng gán ở đầu file.
- `src/debug.ts` chỉ được gọi sau `import.meta.env.DEV`.
- Chữ trong canvas phải qua `createPixelText`; điểm của VT323 không vuông nên cần kéo ngang 1,25 lần.
- Camera đặt gốc ở (0, 0), nên toạ độ màn hình là `(x - scrollX) * zoom`.

## Quyết định đã chốt

- 6 kiểu sàn (9, 6, 4, 3A, 3B, 2 phòng) và 6 hạng phòng (`ratNho` là phòng liền, năm hạng còn lại chia phòng ngủ và phòng khách), số liệu ở `data/floors.json`, giải thích ở `PLAN.md` mục 1. `width` là bề ngang, `units` là hệ số giá.
- Căn từ 2 phòng ngủ: phòng ngủ phụ để thô tới khi khách cho con ở. Con sinh ra nằm nôi trong phòng ngủ chính, từ `ownRoom.from` tuổi (`data/life.json`) thì bố mẹ sắm giường và trang trí một phòng phụ còn trống (`Person.bedroom`, `sim/home.ts`). Chủ trọ không tốn tiền.
- Bạn bè là `friendIds`, tách khỏi họ hàng (`relativesOf` không gồm bạn, `tiesOf` thì có). Nhóm bạn thuê chung phòng, người ở một mình rủ bạn về ở cùng, hàng xóm kết bạn.
- Khu trọ tối đa 3 toà (`giua`, `trai`, `phai`), mua lô đất hai bên. Mỗi toà có tầng, cầu thang, thang máy riêng; chung cổng, sân, uy tín, sổ thu chi. Hàm giá nhận `Place` (khu trọ, toà, tầng).
- Ván mới có 3 phòng Rất Nhỏ (`start` trong `data/floors.json`). Test nào cần ván cũ 2 phòng Nhỏ thì dùng `smallStart()` ở `tests/giup.ts`.
- Mỗi hạng phòng một mặt bằng giá. Phòng nhỏ dễ bị chê đắt hơn (`pricing.dearness`); giá đắt thì khách từ chối hoặc đang chờ có thể bỏ đi luôn (`acceptance.walkAway`). Muốn biết khách thấy đắt tới đâu thì dùng `feltPrice`, đừng dùng thẳng `costRatio`.
- Phòng nào cũng có nhà vệ sinh khép kín. Rất Nhỏ, Nhỏ, Nhỏ+ giặt ở khu chung đầu tầng, phòng to hơn có chỗ giặt phơi riêng.
- Tầng mới được giao 2 phòng, các ô còn lại xây dần. Không đổi loại sàn sau khi xây. Mỗi toà tối đa 8 tầng ở.
- Sofa quay lưng ra ngoài, mặt vào tivi.
- Người lớn tối đa phụ thuộc cả hạng lẫn cấp phòng: dùng `maxAdults(size, level)`.
- Tốc độ game x1, x2, x4, x8, x16. Một tuần là 6 giây ở x1. Một ngày đêm trên màn hình là một tháng trong game, chỉ để ngắm.
- Phá sản: tiền âm 3 lần chốt tháng liên tiếp, hoặc nợ quá 3 tháng doanh thu. Vay gia đình một lần để cứu.
- Tiền thuê đất trả cố định mỗi tháng theo khu vực, để phòng trống thì lỗ thật.
- Tiền cọc giữ riêng, không tiêu được. Giá mới chỉ áp dụng khi ký mới hoặc gia hạn.
- Ba tỉnh/thành đầu: Hà Nội, Đà Nẵng, TP.HCM. Giai đoạn 1-5 cố định ở Làng đại học Thủ Đức.
- Ưu tiên máy tính. Điện thoại không được vỡ giao diện nhưng chưa tối ưu.
- Mỗi khu vực mở được một khu trọ, khu sau đắt hơn 60%. Tiền và sổ dùng chung; khách, danh tiếng, thời tiết, tiện ích, quản lý thì riêng.
- 5 tiện ích, 3 cấp. Quán ăn, tạp hoá, giặt ủi là nhà riêng ngoài hàng rào bên trái cổng; tầng trệt chỉ để xe và giữ xe, không đặt quán; sân chơi trong sân. Quản lý ký theo giá niêm yết, việc đã giao thì game không dừng lại hỏi.
- Sau khoảng năm 22, mở đủ ba khu trọ thì hết chỗ tiêu tiền. Tu sửa định kỳ chưa làm, hỏi chủ dự án trước khi thêm.
- Nhân vật theo bảng mẫu của chủ dự án (tóc nâu đậm, mi mắt đậm, đồng phục), cỡ người theo sáu lứa tuổi, xem `ASSETS.md`. Quần áo mới thêm vào `COSTUMES` ở `art/ve/trang-phuc.ts`.
- Phòng trống không có đồ của khách; khách dọn tới thì đồ hiện dần theo từng chuyến khuân.
- PNG tự xuất từ `art/ve/`. Không dùng pixelart.studio nữa.
