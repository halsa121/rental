PROMPT HỆ THỐNG TẦNG TRỆT (CỔNG TRỌ — NHÀ ĐỂ XE — KHU TẬP KẾT RÁC, NÂNG CẤP CẤP 1–10)
DỰ ÁN: GAME TYCOON LIFE-SIMULATION XÂY DỰNG & QUẢN LÝ KHU TRỌ VIỆT NAM

Hãy thiết kế và triển khai hoàn chỉnh **Tầng Trệt (`Tầng G`)** nằm cố định bên dưới các tầng phòng cho thuê (`Tầng 1, Tầng 2, Tầng 3...`), gồm **Trục Cầu thang kết nối** và **3 hạng mục chức năng nâng cấp độc lập từ Cấp 1 đến Cấp 10**:
1. Cổng Trọ & Hàng rào mặt tiền
2. Nhà Để Xe (xe đạp, xe máy, xe máy điện)
3. Khu Tập Kết Rác

NGUYÊN TẮC CỐT LÕI & KHỚP LƯỚI KIẾN TRÚC
- **Khớp hình học 100% với 5 kiểu sàn phòng bên trên:** Tầng Trệt giữ nguyên tổng chiều rộng **`42 ô lưới 16×16 px = 672 px`** và chiều sâu khung nhà `8 ô` (+ dải mặt tiền/vỉa hè `2–3 ô` cho Cổng Trọ và điểm dừng Shipper):
  + **`6 ô` bên trái:** Trục Cầu thang đi lên Tầng 1 & Sảnh vào (khớp từng pixel với trục cầu thang + lô gia giặt phơi các tầng trên), nơi đặt bảng thông báo, đồng hồ điện tổng và kệ đồ Shipper.
  + **`30 ô` trung tâm:** **Nhà Để Xe** có các trụ cột chịu lực chia đều theo nhịp `6 ô` (thẳng hàng tuyệt đối với lưới 6 đơn vị của các phòng trọ tầng trên).
  + **`6 ô` góc phải:** **Khu Tập Kết Rác** ngăn cách bằng vách tường với Nhà Để Xe để tránh ám mùi và có cửa mở thẳng ra mặt tiền cho xe thu gom rác.
  + **Dải mặt tiền phía trước:** **Cổng Trọ & Hàng rào** chạy dọc mép trước nối ra đường phố (lối cổng chính mở thẳng vào Nhà Để Xe & Sảnh cầu thang).
- **Quy chuẩn Góc nhìn & Pixel Art:** Giữ nguyên góc nhìn **Mặt cắt 3 mặt tường từ trên cao chếch xuống (High-angle 3/4 top-down 3-wall cutaway)**, phong cách **Warm Cozy Indie Pixel Art (Aseprite)**, nhân vật tall-chibi `48×64 px`.
  + Tường mặt trước & hàng rào cổng vẽ dạng **cắt lửng / nan thép mảnh** để nhìn xuyên rõ từng chiếc xe, khách dắt xe và Shipper mà không bị che khuất.
  + Ép `ctx.imageSmoothingEnabled = false`, tính float vẽ `Math.round`, Y-Sorting theo `bottomY`; CẤM `shadowBlur`, gradient mịn, pillow shading, `#000000` và `#FFFFFF`.

====================================================================
PHẦN 1: BẢNG MÀU HEX ĐẶC THÙ TẦNG TRỆT (Sáng | Nền | Tối | Viền sel-out)
====================================================================
Tái sử dụng bảng màu tường/gỗ/ánh sáng đã chốt và bổ sung nhóm vật liệu ngoại thất – nhà xe – vệ sinh:
DuongNhua_ViaHe: Nhua #636673 | Toi #454754 | Vien #292A33 | GachBlockViaHe #B8ADA0
NenEpoxy_NhaXe (C7–10): #CBD1D9 | #A8B0BC | #7D8694 | #454B57
VachSonTrangVang_NhaXe: Trang #F2EDE4 | VangCanhBao #E5B742
CongSatXanh_Than: SatCu #5D707D | SatMoiThan #475061 | Toi #2C3240 | Vien #1A1E29
BinhPCCC_Do: #ED6D5A | #C93E36 | #8C2528 | #4F1419
ThungRac_PhanLoai: XanhLa #5D9459 | VangTaiChe #E0B248 | XamKhac #7B828F
XeMay_XeDien_Palette: DoDo #A83E46 | XanhNavy #3B5278 | TrangKem #EDE8DF | XamBac #9CA4B0 | DenLop #36394A
MuiHoi_Ruoi (C1–5 quá tải): HoiXanhNhat #9CB87A (alpha 0.35, 3–4 chấm pixel bay lượn) | Ruoi 1px #2E2B33
DenCamBien_PCCC_Camera: DenCamBien #FFF1BF (alpha 0.28, không blur) | LEDCameraDo #E84A43 (1px nháy) | LEDKhoaTuXanh #74B570

====================================================================
PHẦN 2: CỔNG TRỌ & HÀNG RÀO MẶT TIỀN (CẤP 1 ĐẾN CẤP 10)
====================================================================
* Tác động gameplay: Quyết định chỉ số **An ninh** (giảm tỷ lệ trộm xe/trộm giày/người lạ lẻn vào), **Giờ giấc tự do** (khóa cơ Cấp 1–5 phải đóng cổng sau 23h gây giảm Hài lòng cho khách làm ca đêm/shipper/freelancer; từ **Cấp 6 khóa vân tay** mở quyền giờ giấc tự do 24/24), **Sức hút khách thuê mới** và **Tiện ích nhận hàng Shipper**.

- Cấp 1 (Cổng sắt cũ khóa móc): 2 trụ gạch vôi cũ loang, cánh cổng sắt hộp hơi gỉ đóng mở tay bằng **ổ khóa móc cơ** (khóa sau 23h), hàng rào thấp đơn sơ, dán tờ giấy viết tay "CHO THUÊ PHÒNG TRỌ" hơi nhàu.
- Cấp 2 (Sơn sửa & Đèn cổng): Sơn lại cổng màu xanh trầm gọn gàng, vá trụ cổng, lắp 1 bóng đèn tròn vàng trên đỉnh trụ bật sáng ban đêm, gắn chuông bấm cơ và biển tôn in rõ nét.
- Cấp 3 (Bậc dốc xe & Hộp thư): Xây bậc dốc xi măng có gờ chống trượt dẫn xe qua cổng êm ái, lắp hộp thư nhận giấy báo điện nước/bưu thư bên trụ, tường rào quét kem sáng đều.
- Cấp 4 (Mái che cổng & Cổng phụ): Dựng mái che nhỏ phía trên cánh cổng (giúp khách mở khóa và Shipper đứng chờ không bị ướt mưa), tách thêm **cánh cổng phụ đi bộ** và treo bảng nội quy khu trọ.
- Cấp 5 (Camera an ninh & Đèn cảm biến): Gắn **camera an ninh đầu tiên** ở góc trụ cổng (chấm LED đỏ 1px nháy đêm — giảm mạnh sự cố trộm vặt), nâng cao hàng rào chống trèo và lắp đèn cảm biến tự sáng khi có người tới gần.
- Cấp 6 (Mốc lớn — Khóa Vân Tay / Thẻ Từ 24/24): Lắp **bộ khóa vân tay & quẹt thẻ từ** (chấm LED xanh `#74B570`) trên cổng phụ kèm tay co tự đóng kín cổng — chính thức mở khóa trạng thái **"Giờ giấc tự do 24/24"**, xóa hoàn toàn điểm trừ về khuya của khách làm ca đêm, công nhân tăng ca, shipper.
- Cấp 7 (Cổng thép hiện đại & Kệ nhận đồ Shipper): Đổi sang cổng nan thép sơn xám than sắc nét, bố trí **kệ gỗ/thép có mái che cho Shipper để bưu kiện** cạnh sảnh cổng (giảm thời gian khách chờ lấy hàng), thay biển tôn bằng **hộp đèn tên khu trọ** sáng ấm ban đêm.
- Cấp 8 (Cổng trượt êm & Ốp trụ hiện đại): Trụ cổng ốp đá xám phối lam gỗ ấm, nâng cấp cổng chính thành **cổng trượt ngang bán tự động** nhẹ nhàng cho xe máy ra vào, lắp cặp camera góc rộng 2 chiều và 2 chậu cây cảnh đối xứng cổng.
- Cấp 9 (Chuông hình & Bảng LED trạng thái): Gắn **bộ chuông hình (intercom)** gọi trực tiếp lên từng phòng trên trụ cổng, gắn bảng LED gọn báo trạng thái *"CÒN PHÒNG / HẾT PHÒNG"* tự động cập nhật theo tình trạng khu trọ, bổ sung đèn hắt trụ cổng ánh vàng ấm.
- Cấp 10 (Cổng Căn Hộ Mini Cao Cấp): Thiết kế sang trọng khung xanh than + lam gỗ + **chỉ đồng mảnh (`#D4A74C`)**, đầu đọc nhận diện khuôn mặt/thẻ từ siêu nhạy, cổng trượt tự động êm ái, bồn hoa ốp đá có đèn hắt và góc nhận hàng Shipper ngăn nắp — tối đa chỉ số An ninh, sức hút khách phân khúc cao và điểm Uy tín toàn khu.

====================================================================
PHẦN 3: NHÀ ĐỂ XE TẦNG TRỆT (CẤP 1 ĐẾN CẤP 10)
====================================================================
* Tác động gameplay: Quyết định **Sức chứa phương tiện tối đa** (phải nâng cấp tương xứng khi xây thêm tầng 2, 3, 4...; nếu số xe vượt sức chứa → xe dựng tràn lối đi, giảm Hài lòng và làm chậm giờ đi làm), chỉ số **An toàn PCCC** (phòng ngừa sự cố chập điện/cháy xe) và hỗ trợ tệp khách đi **xe máy điện / xe đạp điện**.

- Cấp 1 (Sân để xe sơ khai): Nền xi măng thô loang nhẹ, cột bê tông mộc, chưa kẻ vạch nên xe đạp và xe máy dựng hơi xiên vẹo tốn chỗ (sức chứa cơ bản thấp), chỉ có 1 bóng đèn tuýp mờ.
- Cấp 2 (Sáng sủa & Gọn áo mưa): Vá phẳng nền xi măng, quét sáng vách tường sau, lắp thêm dãy đèn tuýp sáng đều và hàng móc treo áo mưa dọc tường cho ngày mưa.
- Cấp 3 (Kẻ ô đỗ xe — Tăng sức chứa): Sơn **vạch kẻ trắng chia ô đỗ xe thẳng hàng** và chừa rõ lối dắt xe trung tâm (tăng sức chứa thêm ~35–40%, triệt tiêu cảnh kẹt xe giờ cao điểm sáng), gắn gương cầu lồi ở góc cột.
- Cấp 4 (Trang bị PCCC cơ bản): Treo **bộ bình chữa cháy bột đỏ + bảng tiêu lệnh PCCC** nổi bật trên các cột trụ (giảm đáng kể rủi ro hỏa hoạn), đặt kệ sắt 3 tầng đựng mũ bảo hiểm dự phòng.
- Cấp 5 (Chống trượt & Camera nhà xe): Lát gạch nhám chống trượt hoặc mài nền bê tông sạch vết dầu mỡ, gắn **camera giám sát toàn nhà xe** và phân khu rõ khu xe đạp – khu xe máy.
- Cấp 6 (Mốc lớn — Trạm Sạc Xe Điện An Toàn & Thông Gió): Bố trí **khu sạc xe máy điện / xe đạp điện tách biệt** ở 1 khoang tường sau có ổ cắm chống quá tải tự ngắt (chấm đèn xanh/vàng 1px) + quạt thông gió hút mùi xăng (thu hút nhóm khách đi xe điện và cộng điểm An toàn PCCC).
- Cấp 7 (Chuẩn PCCC & Nền Epoxy): Phủ toàn bộ nền bằng **sơn epoxy xám sáng (`#A8B0BC`)** kẻ mũi tên dẫn hướng ra–vào sắc nét; nâng cấp lên **tủ vòi chữa cháy vách tường đỏ + đầu báo khói/nhiệt** gắn dầm trần.
- Cấp 8 (Tiện ích cá nhân & Đèn cảm biến vùng): Lắp dãy **tủ locker mini treo tường** để áo mưa/mũ bảo hiểm theo số phòng, mở rộng tối ưu góc xếp xe cho tòa nhà nhiều tầng, thay đèn thường bằng dãy đèn LED bật sáng theo chuyển động khi có khách dắt xe ban đêm.
- Cấp 9 (Chuẩn Hầm Xe Gọn Đẹp): Gắn **thanh chặn bánh cao su vằn vàng–đen** cố định cho từng ô đỗ xe thẳng tắp, bố trí **góc bơm hơi lốp tự phục vụ nhỏ** sát cột và hệ thống còi đèn báo cháy tự động.
- Cấp 10 (Gara Căn Hộ Mini Đỉnh Cao): Nền epoxy 2 tông sắc nét có đánh số ô theo từng phòng, dãy **trụ sạc nhanh xe điện có vách ngăn chống cháy an toàn tuyệt đối**, camera góc rộng, dải đèn LED chạy thẳng dọc dầm trần êm mắt và góc vệ sinh/bơm xe gọn gàng — đạt trần sức chứa và điểm PCCC tối đa.

====================================================================
PHẦN 4: KHU TẬP KẾT RÁC (CẤP 1 ĐẾN CẤP 10)
====================================================================
* Tác động gameplay: Mọi phòng trọ đều sinh rác hàng ngày (tăng nhanh theo số người ở và tần suất nấu ăn). Khi thanh đầy rác vượt `80%` hoặc ở Cấp 1–3 nắng nóng: xuất hiện **hiệu ứng mùi hôi xanh nhạt + chấm ruồi 1px**, trừ điểm Hài lòng của khách (đặc biệt tầng thấp) và có nguy cơ bị tổ dân phố nhắc nhở/phạt vệ sinh. Đội thu gom rác đến dọn định kỳ theo lịch.

- Cấp 1 (Góc đổ rác tự phát): Khoảng sàn xi măng góc phải để trống, khách buộc túi nilon vứt trực tiếp thành đống dưới đất (sức chứa nhỏ, rất nhanh tràn, dễ xuất hiện vệt nước rỉ và 2–3 chấm ruồi pixel bay vòng khi đầy).
- Cấp 2 (Thùng rác nắp đậy): Đặt **1–2 thùng rác nhựa lớn màu xanh lá có nắp đậy** (giảm tốc độ phát sinh mùi và che túi rác gọn hơn), dựng chổi tre + ky hốt rác sát tường.
- Cấp 3 (Nền dốc & Vòi xịt rửa): Xây nền gạch men nhám có rãnh thoát nước gọn và lắp **vòi nước xịt rửa sát chân tường** giúp dọn sạch nước rỉ rác, giữ khu vực luôn khô thoáng.
- Cấp 4 (Mái che chống mưa): Dựng **mái che gọn** phía trên toàn bộ khu rác (chấm dứt tình trạng trời mưa làm đọng nước thối và tràn túi rác ra mặt tiền), dán biển nhắc "Đổ rác đúng nơi – Đậy kín nắp".
- Cấp 5 (Thùng xe đẩy dung tích lớn): Nâng cấp thành **3 thùng rác công cộng có bánh xe (120L–240L)** tăng gấp đôi sức chứa cho khu trọ đông phòng và rút ngắn thời gian thu gom rác.
- Cấp 6 (Mốc lớn — Vách Ngăn Kín Mùi & Phân Loại Tái Chế): Dựng **vách ngăn lam gỗ/nhôm cắt lửng có cửa lùa** tách biệt hoàn toàn với Nhà Để Xe; đổi sang **bộ 3 thùng phân loại rác theo màu** (Xanh lá: Hữu cơ / Vàng: Tái chế / Xám: Rác khác) — xóa hoàn toàn điểm trừ mùi hôi và tự động tạo thêm **khoản thu nhỏ định kỳ từ bán đồ tái chế / bìa carton**.
- Cấp 7 (Thông gió & Chiếu sáng đêm): Lắp **quạt hút mùi gắn tường hướng ra ngoài**, ốp gạch men trắng dễ cọ rửa quanh 3 mặt vách và lắp đèn tự sáng ban đêm giúp khách mang rác xuống buổi tối luôn thấy sạch sẽ.
- Cấp 8 (Thùng đạp chân không chạm): Nâng cấp sang hệ **thùng rác đạp chân cao cấp** sạch sẽ (khách không cần dùng tay mở nắp), bổ sung tủ nhỏ chứa cuộn túi rác dự phòng và chai xịt khử mùi.
- Cấp 9 (Góc Tái Chế & Thu Gom Carton): Mở thêm **khung xếp gọn thùng carton/bìa giấy & hộp thu pin thải** (đặc biệt hữu ích cho khách bán hàng online, freelancer nhận nhiều đơn hàng), tích hợp vòi phun khử mùi dịu định kỳ.
- Cấp 10 (Phòng Rác Khép Kín Chuẩn Xanh): Thiết kế vách kính mờ kết hợp lam gỗ hiện đại có cửa lùa êm, hệ thống hút khử mùi tự động 24/24 (vĩnh viễn không bao giờ có mùi hay ruồi kể cả khi gần đầy), bồn cây xanh mảnh che duyên dáng mặt ngoài hướng ra đường — cộng thêm điểm Mỹ quan & Môi trường Xanh cho cả khu trọ.

====================================================================
PHẦN 5: HOẠT ẢNH ĐỜI SỐNG & TƯƠNG TÁC TẠI TẦNG TRỆT
====================================================================
1. Hoạt ảnh Khách thuê & Xe cộ:
- **Đi làm / Đi học (Sáng) & Về trọ (Chiều–Tối):** Khách đi từ cầu thang trái xuống Nhà Để Xe → tới đúng vị trí xe của mình → dắt xe đi theo lối giữa ra Cổng Trọ (cổng tự mở mượt bằng `easeInOutQuad`, rồi khách phóng xe ra đường). Trời mưa khách khoác áo mưa nhựa trước khi dắt xe ra cổng.
- **Về khuya sau 23:00:** Ở Cấp 1–5 (khóa cơ), khách đứng ngoài cổng bấm chuông chờ với biểu cảm lo lắng/khó chịu; từ Cấp 6+ (khóa vân tay), khách giơ tay quẹt nút LED xanh, cổng phụ bật mở êm ái ngay lập tức.
- **Đổ rác:** Khách mang túi rác nhỏ (3–4px) đi từ cầu thang ngang qua lối trước vào Khu Tập Kết Rác, động tác mở nắp (hoặc đạp chân Cấp 8+) thả túi rồi quay về.
- **Nhận hàng Shipper:** Shipper mặc áo xanh lá/cam dừng xe ngoài cổng bấm chuông; ở Cấp 1–6 đứng chờ khách chạy xuống nhận tận tay, ở Cấp 7+ đặt gọn hộp carton lên Kệ Shipper rồi rời đi để khách xuống lấy sau.
- **Thu gom rác định kỳ:** Nhân viên/xe đẩy rác ghé cửa phụ góc phải đẩy thùng ra dọn sạch, hiện hiệu ứng 3 tia lấp lánh sạch sẽ (không blur) và đưa lượng rác về 0.

2. Hiệu ứng Thời tiết & Ngày–Đêm tại Tầng Trệt:
- **Ban đêm:** Tự động bật đèn trụ cổng, hộp đèn tên khu trọ (Cấp 7+), đèn nhà xe / đèn cảm biến vùng (Cấp 8+), chấm LED đỏ camera (Cấp 5+), chấm xanh khóa từ (Cấp 6+) và đèn khu rác (Cấp 7+).
- **Trời mưa:** Mặt đường nhựa và vỉa hè ngoài cổng sẫm màu hơn, xuất hiện vũng nước gợn sóng pixel; hạt mưa bật nhẹ trên mái che cổng (Cấp 4+) và mái che khu rác (Cấp 4+).

====================================================================
PHẦN 6: GIAO DIỆN CHUYỂN TẦNG & MENU DEBUG KIỂM THỬ
====================================================================
1. Thanh chuyển tầng trên HUD:
- Đặt nút **`Tầng Trệt (G)`** cố định ở dưới cùng của thanh chọn tầng (`Tầng Trệt` → `Tầng 1` → `Tầng 2`...), có chấm cảnh báo nhỏ màu vàng/đỏ trên nút `Tầng Trệt` mỗi khi **Nhà Để Xe quá tải**, **Khu Rác đầy >80%** hoặc có **sự cố An ninh/PCCC**.
2. Công cụ kiểm thử nhanh trong Menu Debug:
- Thanh trượt nâng cấp độc lập **Cấp 1 → Cấp 10** cho cả 3 hạng mục: **Cổng Trọ**, **Nhà Để Xe** và **Khu Tập Kết Rác**.
- Thanh trượt thử **Độ đầy Nhà Để Xe (0% → 120% quá tải)** và **Độ đầy Khu Rác (0% → 100% có mùi hôi + ruồi bay)** để kiểm tra độ phản hồi đồ họa.
- Nút kích hoạt nhanh các hoạt cảnh Tầng Trệt: **Khách dắt xe ra cổng**, **Khách quẹt vân tay về khuya 23:30**, **Shipper giao hàng ngoài cổng**, **Thu gom rác sạch sẽ**, kết hợp nút đổi **Ban ngày / Ban đêm / Trời mưa**.