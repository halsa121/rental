MASTER PROMPT HỆ THỐNG TẦNG, 5 KIỂU SÀN, 5 HẠNG PHÒNG (CẤP 1–10) & KHU GIẶT PHƠI
DỰ ÁN: GAME TYCOON LIFE-SIMULATION XÂY DỰNG & QUẢN LÝ KHU TRỌ VIỆT NAM

Hãy thiết kế và triển khai hoàn chỉnh **Hệ thống Xây Tầng, 5 Kiểu Mặt Bằng Sàn, 5 Hạng Phòng Trọ (mỗi phòng nâng cấp độc lập từ Cấp 1 đến Cấp 10) và Khu Giặt Phơi Chung** theo góc nhìn **Mặt cắt 3 mặt tường từ trên cao chếch xuống (High-angle 3/4 top-down 3-wall cutaway)** và phong cách **Warm Cozy Indie Pixel Art (chuẩn Aseprite)**.

NGUYÊN TẮC CỐT LÕI (BẮT BUỘC TUÂN THỦ)
1. **100% phòng đều có Nhà vệ sinh khép kín (WC riêng):** Mọi hạng phòng (từ Phòng Nhỏ nhất `6 ô` đến Phòng Lớn nhất `18 ô`, ngay từ Cấp 1) đều tích hợp WC khép kín bên trong phòng (vẽ bằng vách cắt lửng ngang ngực ở góc sau để nhìn rõ thiết bị bên trong).
2. **Phân tách tuyệt đối Giặt Phơi Chung vs. Giặt Phơi Riêng:**
   - **Phải Giặt Phơi Chung:** Toàn bộ phòng ở **Sàn 6 phòng** (`Phòng Nhỏ 6 ô`), các **Phòng Nhỏ (`6 ô`)** ở **Sàn 4 phòng** & **Sàn 3B**, và các **Phòng Nhỏ+ (`9 ô`)** ở **Sàn 3A**. Các phòng này TUYỆT ĐỐI KHÔNG lắp máy giặt hay sào phơi trong phòng (kể cả khi nâng lên Cấp 10) — trong phòng chỉ có *giỏ đựng đồ bẩn*; khách thuê phải ôm giỏ đồ đi ra **Khu Giặt Phơi Chung** ở đầu hành lang của tầng để giặt và phơi.
   - **Có Khu Giặt Phơi Riêng:** Các **Phòng Vừa (`12 ô`)** ở Sàn 4 phòng, **Phòng To Vừa (`15 ô`)** ở Sàn 3B, và **Phòng Lớn (`18 ô`)** ở Sàn 3A & Sàn 2 phòng. Các phòng này luôn có **khu giặt phơi riêng (lô gia/góc giặt phơi cạnh WC)** ngay từ Cấp 1 và nâng cấp dần máy giặt/giàn phơi/máy sấy riêng đến Cấp 10.
3. **Đồng bộ hình học khung tầng (Khít từng pixel khi chuyển tầng):**
   - Mọi tầng đều có tổng mặt bằng cố định gồm: **Trục Cầu thang & Lô gia Tiện ích đầu tầng (`6 ô`)** + **Khối dãy phòng rộng đúng `6 đơn vị` (`36 ô × 16px = 576px`, sâu `6 ô = 96px`)** + **Hành lang mặt trước (`2 ô = 32px`)**.
   - Với **Sàn 6, Sàn 4, Sàn 3A, Sàn 3B** (có phòng nhỏ): ô lô gia tiện ích đầu tầng chính là **Khu Giặt Phơi Chung của tầng**.
   - Với **Sàn 2 phòng** (100% phòng lớn đã có giặt phơi riêng): ô lô gia đầu tầng chuyển thành **Sảnh Ban Công Thư Giãn** (cây xanh, ghế gỗ, kệ nhận bưu kiện sạch đẹp) — giữ nguyên kích thước vỏ ngoài tòa nhà khớp 100% với các tầng dưới.
4. **Quy chuẩn Pixel Art & Render:**
   - Lưới sàn `16×16 px`, nhân vật tall-chibi `48×64 px`, ép `ctx.imageSmoothingEnabled = false`, tính float vẽ bằng `Math.round`.
   - CẤM `shadowBlur`, gradient mịn, pillow shading, `#000000` và `#FFFFFF`. Dùng vát góc 1px, viền sel-out nâu than đậm (`#382D2B` / `#453732`), đổ bóng hue-shifted 2–3 bậc theo nguồn sáng trên–trái, Y-Sorting theo `bottomY`.

====================================================================
PHẦN 1: QUY TẮC XÂY TẦNG & 5 KIỂU MẶT BẰNG SÀN (ÍT PHÒNG CÀNG ĐẮT)
====================================================================
Người chơi có thể xây thêm tầng (Tầng 1, Tầng 2, Tầng 3...) khi đủ tiền và chọn 1 trong 5 mặt bằng cố định cho tầng mới (ưu tiên xếp phòng nhỏ gần cầu thang & Khu Giặt Phơi Chung, đẩy phòng lớn về cuối tầng cho yên tĩnh):

1. **Sàn 6 phòng — Mật độ cao (Hệ số giá xây: `1.0x`, rẻ nhất):**
   - Chia lưới `36 ô`: **`6 + 6 + 6 + 6 + 6 + 6`** (6 Phòng Nhỏ `1 đv`).
   - Khu đầu tầng: **Khu Giặt Phơi Chung** (công suất chịu tải lớn cho 6 phòng — dễ xếp hàng chờ nếu chưa nâng cấp).
2. **Sàn 4 phòng — Cân bằng (Hệ số giá xây: `1.6x`):**
   - Chia lưới `36 ô`: **`6 + 6 + 12 + 12`** (2 Phòng Nhỏ `1 đv` gần cầu thang + 2 Phòng Vừa `2 đv` phía cuối).
   - Khu đầu tầng: **Khu Giặt Phơi Chung** (phục vụ 2 Phòng Nhỏ; 2 Phòng Vừa dùng khu giặt phơi riêng trong phòng).
3. **Sàn 3A — 1 To, 2 Nhỏ (Hệ số giá xây: `1.95x`):**
   - Chia lưới `36 ô`: **`9 + 9 + 18`** (2 Phòng Nhỏ+ `1.5 đv` gần cầu thang + 1 Phòng Lớn `3 đv` cuối tầng).
   - Khu đầu tầng: **Khu Giặt Phơi Chung** (phục vụ 2 Phòng Nhỏ+; Phòng Lớn có khu giặt phơi riêng).
4. **Sàn 3B — 2 To, 1 Nhỏ (Hệ số giá xây: `2.15x`):**
   - Chia lưới `36 ô`: **`6 + 15 + 15`** (1 Phòng Nhỏ `1 đv` sát cầu thang + 2 Phòng To Vừa `2.5 đv` phía sau).
   - Khu đầu tầng: **Khu Giặt Phơi Chung** (phục vụ 1 Phòng Nhỏ; 2 Phòng To Vừa có khu giặt phơi riêng).
5. **Sàn 2 phòng — Cao cấp nhất (Hệ số giá xây: `2.5x`, đắt nhất):**
   - Chia lưới `36 ô`: **`18 + 18`** (2 Phòng Lớn / Studio Cao Cấp `3 đv`).
   - Khu đầu tầng: **Sảnh Ban Công Thư Giãn** (không còn dây phơi hay máy giặt chung, tăng mạnh điểm Mỹ quan & Uy tín khu trọ).

* Hệ số độ cao tầng: Xây mỗi tầng cao hơn nhân thêm `+25%` đến `+35%` chi phí nền móng/kết cấu.
* Giá thuê phòng & chi phí nâng cấp tỷ lệ thuận theo hệ số diện tích (`1.0 / 1.5 / 2.0 / 2.5 / 3.0`), cấp phòng (`1 → 10`) và quyền lợi giặt phơi riêng (nhóm phòng có giặt phơi riêng có hệ số cộng thêm giá thuê và điểm Hài lòng cho khách đi làm).

====================================================================
PHẦN 2: LỘ TRÌNH NÂNG CẤP 10 CẤP — NHÓM PHÒNG NHỎ (GIẶT PHƠI CHUNG)
====================================================================
Đặc điểm chung: Có **WC khép kín** ngay từ Cấp 1; **KHÔNG có máy giặt hay sào phơi trong phòng** (chỉ đặt *giỏ đựng quần áo bẩn* cạnh cửa WC để khách ôm ra Khu Giặt Phơi Chung).

--- A. PHÒNG NHỎ TIÊU CHUẨN (`1 ĐƠN VỊ = 6 Ô × 6 Ô = 96×96 px`) ---
* Có mặt ở: Sàn 6 phòng (6 phòng), Sàn 4 phòng (2 phòng), Sàn 3B (1 phòng).
* Sức chứa: **1 người** (mở rộng **2 người ở ghép** từ Cấp 5 khi xây gác lửng).
* Mặt bằng 3 tường: Góc sau phải (`2.5×2.5 ô`) là WC khép kín vách cắt lửng; góc sau trái là chỗ ngủ/gác lửng; tường trái đặt bàn học & tủ; sát vách WC đặt bếp mini + giỏ đồ bẩn.
* Lộ trình 10 cấp:
  - Cấp 1 (Trọ thô sơ): Tường vôi cũ, nền xi măng, nệm gấp trải sàn + chiếu cói, bàn gấp ngồi bệt, quạt hộp cũ, đèn tuýp đơn, móc treo tường, giỏ đồ bẩn nhựa; **WC khép kín** cơ bản (bồn cầu, vòi nước, xô gáo).
  - Cấp 2 (Sạch sẽ cơ bản): Sơn tường phẳng sáng, lát gạch men thường, thêm tủ vải khung sắt kéo khóa, kệ giày nhỏ sát cửa, rèm cửa sổ vải mỏng, thùng rác nắp; WC thêm gương nhỏ và móc treo khăn.
  - Cấp 3 (Bếp mini & Học tập): Bệ bếp nhỏ ốp gạch có bồn rửa chén, bếp ga mini, nồi cơm điện nhỏ, bình nước 20L, kệ úp chén nhựa, đèn bàn học; WC lắp vòi hoa sen cơ bản và lavabo nhỏ.
  - Cấp 4 (Giường sắt & Làm mát): Nâng lên giường sắt sơn tĩnh điện kèm chăn ga gọn, đổi quạt hộp sang quạt đứng/quạt treo tường, thêm kệ sách nhỏ treo tường sau; WC ốp gạch men nửa tường sạch sẽ.
  - Cấp 5 (Gác lửng tiết kiệm diện tích): Xây **gác lửng gỗ + cầu thang sắt áp tường trái** (đưa chỗ ngủ lên gác, mở thoáng mặt sàn dưới cho bàn học chân sắt chữ K + ghế tựa lưng và góc để đồ).
  - Cấp 6 (Điều hòa & Bình nóng lạnh): Lắp **điều hòa treo tường** (miễn nhiễm nóng >35°C) và **bình nóng lạnh** trong WC (miễn nhiễm rét <15°C), đổi bếp ga mini sang bếp từ đơn an toàn.
  - Cấp 7 (Tủ lạnh & Tủ gỗ): Bổ sung **tủ lạnh mini 1 cánh**, ấm siêu tốc, thay tủ vải bằng tủ gỗ công nghiệp gọn, lắp cục Wi-Fi ổn định và giỏ đựng đồ bẩn mây đan có nắp.
  - Cấp 8 (Chỉnh trang Cozy): Lát **sàn giả gỗ ấm**, ghế làm việc có đệm êm, thảm trải sàn nhỏ, gương toàn thân tựa tường, bảng lưới pegboard treo ảnh và chậu cây mini bệ cửa sổ.
  - Cấp 9 (Tối ưu công năng): Gác lửng gắn rèm kéo riêng tư + đèn ngủ vàng ấm, tủ bếp trên–dưới mini kèm lò vi sóng nhỏ, bàn ăn gấp gọn gắn tường, WC ốp gạch sáng kín tường + đèn trần LED dịu.
  - Cấp 10 (Phòng Nhỏ Cao Cấp): Tường phối lam gỗ ấm, cửa kính cách âm tốt, điều hòa êm tiết kiệm điện, dây đèn LED vàng ấm trang trí đầu giường và hệ tủ kịch tường siêu gọn *(vẫn dùng Khu Giặt Phơi Chung của tầng)*.

--- B. PHÒNG NHỎ RỘNG / NHỎ+ (`1.5 ĐƠN VỊ = 9 Ô × 6 Ô = 144×96 px`) ---
* Có mặt ở: Sàn 3A — 1 To, 2 Nhỏ (2 phòng).
* Sức chứa: **1 người** (mở rộng **2 người ở ghép** từ Cấp 4 khi xây gác lửng rộng).
* Mặt bằng 3 tường: Góc sau phải (`3×3 ô`) là WC khép kín thoáng hơn; tường sau trái & giữa đặt giường/gác lửng rộng + tủ quần áo; tường trái đặt góc làm việc rộng; cạnh vách WC đặt bếp nhỏ + tủ lạnh + giỏ đồ bẩn.
* Lộ trình 10 cấp:
  - Cấp 1 (Cơ bản rộng rãi): Tường vôi sáng, nền xi măng/gạch cũ, giường sắt đơn hoặc nệm dày, bàn gỗ nhỏ + ghế nhựa, quạt hộp, bệ bếp mini, giỏ đồ bẩn; **WC khép kín** rộng hơn Phòng 6 ô.
  - Cấp 2 (Hoàn thiện cơ bản): Tường phẳng sạch, gạch men sáng, tủ vải khung lớn, kệ giày 3 tầng sát cửa, rèm vải mỏng, kệ úp chén và thùng rác; WC lắp gương và kệ để dầu gội.
  - Cấp 3 (Bếp & Góc làm việc chuẩn): Bệ bếp ốp gạch có bồn rửa, bếp ga đơn/từ mini, nồi cơm, bình nước 20L, bàn học chữ K rộng + đèn học; WC lắp vòi sen + lavabo sứ trắng.
  - Cấp 4 (Gác lửng rộng thoáng): Xây **gác lửng gỗ rộng** kèm cầu thang sắt áp tường trái (trống hoàn toàn không gian bên dưới cho góc làm việc lớn hoặc góc xếp thùng hàng bán online), nâng cấp quạt đứng mát.
  - Cấp 5 (Điều hòa & Bình nóng lạnh sớm): Lắp **điều hòa treo tường** và **bình nóng lạnh** trong WC, nâng bếp lên bếp từ đơn gọn sạch và bổ sung đèn tuýp sáng đều.
  - Cấp 6 (Tủ lạnh 2 cánh & Tủ gỗ): Bổ sung **tủ lạnh 2 cánh cỡ nhỏ**, ấm siêu tốc, thay tủ vải sang tủ quần áo gỗ công nghiệp 2 cánh, thêm cục phát Wi-Fi riêng.
  - Cấp 7 (Góc đọc sách Cozy): Thêm **ghế bành đơn / ghế lười** + bàn phụ nhỏ ở góc thoáng, thảm trải sàn họa tiết, gương toàn thân dựa tường, bảng lưới pegboard và chậu cây xanh bệ cửa.
  - Cấp 8 (Sàn gỗ & Cải tạo WC): Lát **sàn giả gỗ ấm**, ghế làm việc đệm tựa êm, rèm 2 lớp chống nắng; WC ốp gạch sáng sạch đẹp có vách lửng ngăn bắn nước.
  - Cấp 9 (Tiện nghi hiện đại): Gác lửng lắp rèm kéo riêng tư + đèn ngủ vàng ấm, tủ bếp trên–dưới gọn có lò vi sóng nhỏ, bàn ăn 2 ghế gấp gọn và đèn trần LED chống chói.
  - Cấp 10 (Phòng Nhỏ+ Chuẩn Căn Hộ Nhỏ): Ốp mảng lam gỗ ấm sau bàn làm việc/đầu giường, cửa cách âm chuẩn, điều hòa êm ái, góc cửa sổ trang trí dây đèn LED vàng ấm và giỏ đồ mây lớn *(vẫn dùng Khu Giặt Phơi Chung của tầng)*.

====================================================================
PHẦN 3: LỘ TRÌNH NÂNG CẤP 10 CẤP — NHÓM PHÒNG TO (WC KHÉP KÍN + GIẶT PHƠI RIÊNG)
====================================================================
Đặc điểm chung: Có **WC khép kín** + **Khu Giặt Phơi Riêng (lô gia/góc giặt phơi có cửa sổ/ban công riêng ngay sát WC)** ngay từ Cấp 1. Khách ở các phòng này KHÔNG BAO GIỜ phải ra Khu Giặt Phơi Chung, không bị chờ đợi và ít bị ảnh hưởng bởi mưa bão.

--- C. PHÒNG VỪA (`2 ĐƠN VỊ = 12 Ô × 6 Ô = 192×96 px`) ---
* Có mặt ở: Sàn 4 phòng (2 phòng).
* Sức chứa: **2 người** (cặp đôi, đôi bạn, nhân viên văn phòng).
* Mặt bằng 3 tường: Góc sau phải chia gọn **WC khép kín (`3×3 ô`)** liền kề **Khu Giặt Phơi Riêng (`2×3 ô` có vòi nước/máy giặt + thanh phơi áp cửa sổ/lô gia)**; nửa trái đặt giường ngủ & tủ quần áo; khu giữa đặt bàn làm việc/bàn ăn, góc sofa và dãy bếp dọc.
* Lộ trình 10 cấp:
  - Cấp 1 (Rộng cơ bản): Tường sơn sáng cơ bản, giường sắt đôi, bàn gỗ mộc + 2 ghế nhựa, tủ vải lớn, quạt đứng, bệ bếp đơn giản, **WC khép kín** và **góc giặt phơi riêng cơ bản** (vòi nước, chậu giặt, sào phơi đơn gắn tường).
  - Cấp 2 (Nội thất gọn sạch): Gạch men sáng, rèm cửa 2 cánh, bệ bếp ốp gạch dài có bếp ga đơn + ấm đun + kệ inox, bình 20L, kệ giày 3 tầng; góc phơi nâng lên thanh phơi inox đôi gọn gàng.
  - Cấp 3 (Tủ gỗ & Góc làm việc đôi): Tủ quần áo gỗ 2 cánh, bàn làm việc dài đủ cho 2 người kèm đèn học, ghế tựa lưng, gương toàn thân; WC nâng cấp vòi sen + lavabo sứ.
  - Cấp 4 (Tủ lạnh & Máy giặt riêng đầu tiên): Lắp **tủ lạnh 2 cánh cỡ vừa**, bếp từ đơn/đôi, bộ bàn ăn 2 ghế gần bếp; khu giặt phơi riêng lắp **máy giặt cửa trên đầu tiên** (xóa hoàn toàn cảnh giặt tay).
  - Cấp 5 (Điều hòa & Bình nóng lạnh): Lắp **điều hòa treo tường** và **bình nóng lạnh** trong WC, gắn mái che lấy sáng/cửa kính chắn mưa hắt cho góc phơi riêng, đèn tuýp sáng đều.
  - Cấp 6 (Góc Thư giãn & Giường gỗ): Thay giường sắt bằng **giường gỗ có hộc kéo** tông ấm, bổ sung **sofa băng 2 chỗ** + bàn trà thấp + thảm trải sàn họa tiết; góc phơi nâng lên giàn phơi thông minh xếp gọn.
  - Cấp 7 (Giải trí & Máy giặt lồng ngang): Gắn **TV màn hình phẳng treo tường**, nâng cấp máy giặt riêng sang **máy giặt lồng ngang cửa kính tròn**, rèm 2 lớp chống nắng và 2 chậu cây xanh.
  - Cấp 8 (Sàn gỗ & Ánh sáng Cozy): Lát toàn bộ **sàn gỗ ấm**, ốp mảng lam gỗ đầu giường, đặt đèn cây ánh vàng ấm cạnh sofa, thêm kệ sách đứng và tranh canvas treo tường.
  - Cấp 9 (Bếp hiện đại & WC Vách kính): Tủ bếp trên–dưới đồng bộ có máy hút mùi mini + lò vi sóng, vách nan gỗ thưa ngăn nhẹ góc ngủ và sofa; **WC lắp vách kính ngăn khu tắm đứng**; khu giặt phơi riêng thêm kệ để đồ giặt sạch gọn.
  - Cấp 10 (Phòng Vừa Cao Cấp): Cách âm chuẩn, ghế công thái học, điều hòa 2 chiều + máy lọc không khí nhỏ, giường nệm dày, **máy giặt sấy kết hợp** tại khu giặt phơi riêng và hệ đèn LED hắt trần dịu ấm.

--- D. PHÒNG TO VỪA / STUDIO GỌN (`2.5 ĐƠN VỊ = 15 Ô × 6 Ô = 240×96 px`) ---
* Có mặt ở: Sàn 3B — 2 To, 1 Nhỏ (2 phòng).
* Sức chứa: **2 đến 3 người** (cặp đôi thu nhập khá, freelancer, gia đình nhỏ).
* Mặt bằng 3 tường: Góc sau phải gồm **WC khép kín rộng (`3.5×3 ô`)** nối liền **Lô gia Giặt Phơi Riêng (`2.5×3 ô`)** thoáng gió; nửa trái (`7 ô`) là khu giường ngủ đôi + tủ lớn (từ Cấp 7 có vách nan gỗ ngăn khu); phần giữa–phải là cụm sofa + TV + bàn làm việc/bàn ăn + dãy bếp thẳng.
* Lộ trình 10 cấp:
  - Cấp 1 (Studio gọn cơ bản): Sàn gạch sáng cơ bản, giường sắt/gỗ đôi, bàn làm việc + bàn ăn nhỏ, tủ vải lớn, quạt đứng, dãy bếp thẳng ốp gạch, **WC khép kín rộng** và **lô gia giặt phơi riêng** (vòi nước, chậu giặt, giàn phơi đôi).
  - Cấp 2 (Nội thất gỗ & Thiết yếu): Tủ quần áo gỗ lớn, kệ bếp dài hơn có bếp ga/từ đơn, ấm siêu tốc, bình 20L, rèm cửa lớn, gương toàn thân, tủ giày gỗ; WC lên thiết bị sứ + vòi sen đầy đủ.
  - Cấp 3 (Tủ lạnh & Máy giặt riêng sớm): Bổ sung **tủ lạnh 2 cánh vừa–lớn**, bếp từ đôi, bộ bàn ăn gỗ 2–4 ghế gọn; lô gia riêng lắp **máy giặt cửa trên** + kệ xà phòng gọn sạch.
  - Cấp 4 (Điều hòa & Nước nóng): Lắp **điều hòa công suất lớn** và **bình nóng lạnh**, nâng cấp góc làm việc rộng có đèn chống cận, lô gia lắp cửa kính lùa/mái che nắng mưa bảo vệ quần áo.
  - Cấp 5 (Phòng khách & Giải trí): Đổi giường gỗ có hộc kéo tông ấm, bố trí rõ cụm tiếp khách gồm **sofa băng 2–3 chỗ**, bàn trà gỗ, thảm trải sàn lớn và **TV màn hình phẳng treo tường**.
  - Cấp 6 (Máy giặt lồng ngang & Bếp đủ món): Lô gia riêng nâng cấp **máy giặt lồng ngang** + **giàn phơi thông minh 2 tầng**; bếp nâng tủ trên–dưới kèm lò vi sóng + máy hút mùi mini, rèm 2 lớp.
  - Cấp 7 (Sàn gỗ & Phân tách không gian): Lát toàn bộ **sàn gỗ ấm**, dựng **vách nan gỗ thưa / kệ sách mở** tách khu giường ngủ và khu sofa, lắp đèn cây vàng ấm và 2–3 chậu cây xanh.
  - Cấp 8 (WC Vách kính & Góc Work-from-home): WC ốp gạch vân đá có **vách kính cường lực ngăn khu tắm đứng** + gương lớn; nâng cấp bàn làm việc chữ L + ghế xoay lưới công thái học và cây nước nóng lạnh.
  - Cấp 9 (Căn hộ Thông minh gọn đẹp): Khóa cửa thẻ từ, ốp lam gỗ sau giường & TV, **máy sấy quần áo riêng xếp chồng** trên máy giặt ở lô gia, điều hòa 2 chiều êm, máy lọc không khí và đèn hắt tường ấm.
  - Cấp 10 (Studio Gọn Hạng Sang): Đồng bộ gỗ ấm – kem – chỉ đồng mảnh (`#D4A74C`), cách âm chuẩn, góc pha trà/cà phê bên cửa sổ, lô gia giặt sấy khép kín gọn đẹp điểm chậu cây rủ và ánh sáng ấm cao cấp.

--- E. PHÒNG LỚN / STUDIO CAO CẤP (`3 ĐƠN VỊ = 18 Ô × 6 Ô = 288×96 px`) ---
* Có mặt ở: Sàn 3A — 1 To, 2 Nhỏ (1 phòng) và Sàn 2 phòng (2 phòng).
* Sức chứa: **2 đến 3 người** (gia đình trẻ, chuyên gia, freelancer cao cấp).
* Mặt bằng 3 tường: Góc sau phải gồm **WC khép kín rộng (`4×3 ô`)** + **Ban công / Lô gia Giặt Phơi Riêng rộng (`3×3 ô`)**; nửa trái (`8 ô`) là khu phòng ngủ riêng biệt (tách bằng vách kính/kệ sách hở từ Cấp 6); nửa giữa–phải (`10 ô`) là phòng khách (sofa chữ L, bàn trà, TV), bàn làm việc chữ L, bàn ăn 4 ghế và bếp chữ L.
* Lộ trình 10 cấp:
  - Cấp 1 (Mặt bằng Studio lớn): Sàn gạch sáng, giường gỗ đôi cơ bản, bàn ăn + bàn làm việc tách biệt, tủ quần áo gỗ lớn, quạt đứng, bếp chữ L cơ bản, **WC khép kín rộng** và **ban công giặt phơi riêng** (bồn giặt tay, giàn phơi inox đôi).
  - Cấp 2 (Điện gia dụng & Máy giặt riêng): Bổ sung **tủ lạnh 2 cánh lớn**, bếp từ đôi, nồi cơm/ấm siêu tốc, rèm lớn, gương toàn thân, tủ giày gỗ; ban công riêng lắp **máy giặt cửa trên** ngay từ Cấp 2.
  - Cấp 3 (Điều hòa lớn & Nước nóng): Lắp **điều hòa công suất lớn** + **bình nóng lạnh**, hệ tủ bếp trên–dưới gọn đẹp, bộ bàn ăn gỗ 4 ghế, WC đầy đủ phụ kiện inox sáng.
  - Cấp 4 (Khu Phòng khách hoàn chỉnh): Bố trí rõ phòng khách gồm **sofa chữ L / sofa 3 chỗ**, bàn trà gỗ, kệ TV thấp + **TV màn hình phẳng** và thảm lớn trung tâm; ban công riêng có mái kính chắn mưa và giàn phơi thông minh.
  - Cấp 5 (Máy giặt lồng ngang & Góc làm việc sâu): Nâng cấp **máy giặt lồng ngang** + bàn gấp đồ gọn tại ban công giặt phơi riêng; góc làm việc rộng có bàn chữ L, ghế xoay êm, kệ sách lớn và Wi-Fi tốc độ cao.
  - Cấp 6 (Tách phòng & Bếp đầy đủ): Dựng **vách ngăn lửng kính khung mảnh / kệ sách mở** tách phòng ngủ với phòng khách; bếp bổ sung lò vi sóng, máy hút mùi và cây lọc nước nóng lạnh.
  - Cấp 7 (Thẩm mỹ Sàn gỗ & Đèn ấm): Lát toàn bộ **sàn gỗ cao cấp**, rèm 2 lớp kịch trần, ốp lam gỗ ấm sau giường và kệ TV, lắp đèn thả bàn ăn + cặp đèn ngủ hai bên đầu giường.
  - Cấp 8 (WC Đá kính & Máy sấy riêng): WC ốp gạch vân đá sáng, **vách kính cường lực khu tắm đứng + gương LED**; ban công riêng lắp **máy sấy quần áo xếp chồng trên máy giặt**, kèm bàn trà nhỏ và nhiều chậu cây xanh.
  - Cấp 9 (Căn hộ Thông minh): Khóa vân tay/thẻ từ, TV lớn + loa gọn, điều hòa 2 chiều êm, máy lọc không khí, ghế làm việc công thái học, tủ quần áo cánh kính lớn và hệ đèn hắt tường vàng ấm.
  - Cấp 10 (Penthouse / Studio Đỉnh Cao): Thiết kế đồng bộ sang trọng (gỗ ấm – kem – chỉ đồng `#D4A74C`), cách âm tuyệt đối, máy rửa bát mini, tủ lạnh lớn, góc pha cà phê, khu giặt sấy khép kín tinh gọn với vườn cây nhỏ ban công — tạo doanh thu thuê và Uy tín cao nhất toàn khu trọ.

====================================================================
PHẦN 4: KHU GIẶT PHƠI CHUNG CỦA TẦNG (CẤP 1–10 — DÀNH CHO SÀN 6, 4, 3A, 3B)
====================================================================
Vị trí: Nằm tại **ô lô gia tiện ích đầu tầng cạnh cầu thang** trên các tầng có phòng nhỏ (Sàn 6, Sàn 4, Sàn 3A, Sàn 3B); tự động nâng cấp độc lập từ **Cấp 1 → Cấp 10** cho từng tầng để giải quyết tình trạng xếp hàng giặt đồ và quần áo ẩm mùa mưa của các phòng nhỏ.

- Cấp 1 (Sơ khai lộ thiên): Nền xi măng ướt có rãnh nước, 1 bệ xây giặt tay 2 vòi, vài chậu nhựa đỏ/xanh, dây kẽm căng phơi đồ (mưa xuống đồ bị ướt sẫm, khách giảm điểm Hài lòng).
- Cấp 2 (Chỉnh trang gọn): Láng nền chống trơn, thay dây kẽm bằng 2 sào phơi inox cố định, lắp 1 bóng đèn tuýp buổi tối và kệ nhựa để bột giặt.
- Cấp 3 (Máy giặt chung đầu tiên): Lắp **1–2 máy giặt cửa trên công cộng** (có hộp thu xu/tính tiền điện nước dùng chung), lát gạch chống trượt sạch sẽ, giảm mạnh thời gian giặt cho khách phòng nhỏ.
- Cấp 4 (Mái che chống mưa): Dựng **mái tôn nhựa lấy sáng mờ** che kín phía trên khu phơi (giảm hẳn tác hại mưa rào), ốp gạch men nửa tường quanh khu máy giặt.
- Cấp 5 (Tăng công suất & Phân chia): Nâng lên **2–3 máy giặt** (tùy mật độ tầng), gắn biển đánh số vị trí phơi theo số phòng (`P101`, `P102`...) để giảm tranh chấp, bổ sung móc treo giày dép.
- Cấp 6 (Mốc Máy sấy — Xóa điểm trừ mùa mưa/nồm): Lắp **1–2 máy sấy quần áo công cộng xếp tầng trên máy giặt** kèm quạt thông gió lớn (giải quyết triệt để quần áo ẩm vào mùa mưa phùn và mùa đông).
- Cấp 7 (Giàn phơi 2 tầng & Chống bụi): Đổi sang **giàn phơi thông minh thanh kéo 2 tầng** (không bao giờ thiếu chỗ phơi kể cả trên Sàn 6 phòng), bọc lưới thép mảnh thoáng gió chống bụi và thêm bàn nhựa gấp đồ.
- Cấp 8 (Hiện đại hóa Máy giặt lồng ngang): Chuyển toàn bộ sang **dãy máy giặt lồng ngang cửa kính tròn** (có hoạt ảnh quần áo xoay nhẹ 1px), ốp gạch thẻ sáng đẹp và đèn LED dài sáng đều.
- Cấp 9 (Tự động hóa & Góc ủi đồ): Gắn đầu đọc thẻ/QR thu phí giặt tự động (tạo thêm nguồn thu phụ ổn định cho chủ trọ), lắp bảng đèn báo máy trống/đang chạy và góc bàn là hơi nước chung.
- Cấp 10 (Khu Giặt Sấy Chung Kiểu Mẫu): Khung thép xanh than phối lam gỗ ấm + mái kính lấy sáng chống UV, dàn máy giặt sấy công suất lớn hoạt động êm ái không gây ồn phòng gần cầu thang, bồn cây xanh mảnh dọc lan can lô gia.

*(Ghi chú hành vi AI khách thuê: Khách ở Phòng Nhỏ & Phòng Nhỏ+ khi đến chu kỳ giặt đồ sẽ cầm giỏ đồ bẩn đi ra hành lang → vào Khu Giặt Phơi Chung tầng mình → chờ máy/giặt → móc áo lên sào phơi → quay lại thu đồ. Nếu số máy ít hơn nhu cầu ở Sàn 6 phòng, khách hiện bong bóng suy nghĩ xếp hàng chờ. Khách ở Phòng Vừa, Phòng To Vừa và Phòng Lớn thực hiện toàn bộ chu trình này ngay tại khu giặt phơi riêng trong phòng).*

====================================================================
PHẦN 5: YÊU CẦU TRIỂN KHAI & MENU DEBUG KIỂM THỬ
====================================================================
1. Chuẩn hóa duy nhất 1 bảng cấu hình tập trung cho **5 kiểu sàn**, **5 hạng phòng (10 cấp)** và **Khu Giặt Phơi Chung (10 cấp)**; kiểm tra chắc chắn mọi phòng đều có cờ `hasPrivateBathroom = true`, còn cờ `hasPrivateLaundry` chỉ `true` với 3 hạng phòng lớn (`12 ô`, `15 ô`, `18 ô`) và `false` với 2 hạng phòng nhỏ (`6 ô`, `9 ô`).
2. Cập nhật Hộp thoại **Xây Tầng Mới** hiển thị đủ 5 thẻ lựa chọn (kèm sơ đồ mặt bằng thu nhỏ thể hiện rõ vị trí từng phòng + icon **Giặt chung** / **Giặt riêng** + hệ số giá `1.0x → 2.5x`).
3. Bổ sung vào **Menu Debug**:
   - Nút dựng nhanh **Tòa nhà 5 tầng đủ cả 5 kiểu sàn** (Tầng 1: Sàn 6 → Tầng 2: Sàn 4 → Tầng 3: Sàn 3A → Tầng 4: Sàn 3B → Tầng 5: Sàn 2) để kiểm tra độ khớp khung ngoài, cầu thang và sự chuyển đổi ô đầu tầng (*Khu Giặt Phơi Chung* ↔ *Sảnh Ban Công Thư Giãn* ở Sàn 2).
   - Thanh trượt **Cấp 1 → Cấp 10** cho cả **5 hạng phòng** và **Khu Giặt Phơi Chung** (kèm nút bật Trời mưa để kiểm tra đồ phơi chung Cấp 1–3 bị ướt vs. Cấp 4–10 có mái/máy sấy).
   - Nút chạy thử hành vi **Khách Phòng Nhỏ ôm giỏ đồ đi ra Khu Giặt Phơi Chung** song song với **Khách Phòng To giặt phơi ngay trong phòng**.