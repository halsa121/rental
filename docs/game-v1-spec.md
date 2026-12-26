# PROMPT XÂY DỰNG WEB GAME: TYCOON & LIFE-SIM QUẢN LÝ KHU TRỌ VIỆT NAM (V1)

## 1. VAI TRÒ & KIẾN TRÚC KỸ THUẬT
Bạn là Senior Game Developer & Technical Artist chuyên xây dựng webgame mô phỏng quản lý (Tycoon / Life-Sim) kết hợp đồ họa Pixel Art. Hãy thiết kế và lập trình hoàn chỉnh webgame **Quản lý Khu Trọ Việt Nam** chạy mượt trên trình duyệt.

- **Công nghệ đề xuất:** HTML5 Canvas 2D (render cảnh tòa nhà, nội thất, nhân vật & animation sắc nét với `imageSmoothingEnabled = false`) kết hợp React + TypeScript + Tailwind CSS (quản lý UI, bảng điều khiển, hợp đồng, cây quan hệ, bản đồ khu vực).
- **Kiến trúc mã nguồn:** Tách biệt rõ ràng các module: `engine/time`, `engine/economy`, `engine/building`, `engine/tenants`, `engine/events`, `renderer/cutaway`, `renderer/sprites`, `data/locations`, `store/gameState` (hỗ trợ lưu/tải tự động qua `localStorage`).
- **Ngôn ngữ giao diện:** 100% tiếng Việt tự nhiên, gần gũi với bối cảnh nhà trọ Việt Nam.

---

## 2. QUY CHUẨN ĐỒ HỌA, GÓC NHÌN & NHÂN VẬT (BẮT BUỘC TUÂN THỦ)

### 2.1. Quy chuẩn Góc nhìn: Mặt cắt 3 Mặt tường từ trên cao (High-Angle 3/4 Top-Down 3-Wall Cutaway)
- **Phối cảnh:** Góc nhìn từ trên cao chếch xuống khoảng **35–45 độ** theo hướng chính diện (`front-facing 3/4 top-down`) kết hợp **một điểm tụ nhẹ (subtle one-point perspective)** để lộ rõ cả 3 mặt tường bên trong từng phòng: **tường Trái, tường Sau và tường Phải**.
- **Cắt lớp không gian:** Ẩn hoàn toàn mái/trần nhà; tường mặt trước (phía gần camera) được cắt bỏ hoàn toàn (hoặc chỉ chừa mép chân tường thấp ngang mắt cá chân) để không bao giờ che khuất nhân vật hay nội thất.
- **Sàn & Tường:** Tường sau nằm ngang thẳng, tường trái và tường phải nghiêng vát vào trong tạo chiều sâu không gian hình hộp sân khấu (**diorama box**), nhìn rõ mặt cắt độ dày của vách tường và sàn giữa các tầng.
- **Nhân vật trong không gian:** Nhân vật đứng thẳng theo trục dọc (`upright 3/4 sprite`), giữ rõ tỷ lệ đầu, mặt, thân và bước chân, di chuyển tự nhiên trên mặt sàn (Z-sorting chuẩn theo trục Y) với bóng elip phẳng ngay dưới chân.

### 2.2. Quy chuẩn Phong cách Nhân vật Pixel Art (Aseprite Tall-Chibi Style)
- **Tỷ lệ & Khung lưới:** Nhân vật pixel art dáng semi-chibi cao thanh thoát (tỷ lệ khoảng **2.5–3 đầu**, đầu tròn cằm gọn, thân mảnh, chân dài cân đối), vẽ chuẩn lưới pixel độ phân giải khoảng **48x64 px** (chiều cao thực tế **50–54 px**), hướng đứng chính diện / 3/4.
- **Đường viền (Outline):** Viền ngoài 1px màu nâu than đậm sắc nét (**selective outlining**, tuyệt đối không dùng đen tuyền `#000000`); nét bên trong khuôn mặt và vùng tiếp giáp da dùng viền màu tối hơn da 1–2 bậc để giữ nét dịu nhẹ.
- **Khuôn mặt:** Mắt chữ nhật đứng gọn (`2x3` đến `3x4 px`) kèm đường mí trên 1px tạo nét bình tĩnh/dễ thương; lông mày mảnh cùng tông tóc; má hồng đào dịu `2–3px` nằm ngay dưới mắt; lược bỏ mũi; miệng siêu tối giản `1–2px` mảnh.
- **Tóc & Tạo khối:** Tóc chia thành từng mảng khối bồng bềnh (3–4 sắc độ **hue-shifted**), thêm các lọn/sợi tóc mảnh 1px tách nhẹ ở mép ngoài để tạo độ mềm tự nhiên; áp dụng cel-shading kết hợp chấm dithering nhẹ tinh tế; **tuyệt đối không dùng blur hay gradient mịn**.
- **Bóng chân:** Mảng bóng bậc thang pixel phẳng màu xám ấm nhạt đặt ngay dưới hai bàn chân.
- **Cấu trúc Layer Modular:** Khởi tạo hệ thống render nhân vật tách lớp độc lập theo đúng thứ tự: `Bóng chân` → `Tóc sau` → `Cơ thể gốc` → `Trang phục (placeholder đa dạng, mở rộng được)` → `Khuôn mặt` → `Tóc mái`. Chưa khóa cố định kiểu quần áo cụ thể để dễ bổ sung sau.

---

## 3. HỆ THỐNG THỜI GIAN (TUẦN – THÁNG – MÙA – NĂM)
- **Đơn vị thời gian:**
  - **1 Tháng = 4 Tuần** (Cuối Tuần 4 tự động chốt số điện/nước và thu tiền trọ, phí dịch vụ định kỳ).
  - **1 Mùa = 3 Tháng (12 Tuần):** Xuân (Tháng 1–3), Hạ (Tháng 4–6), Thu (Tháng 7–9), Đông (Tháng 10–12).
  - **1 Năm = 4 Mùa = 12 Tháng = 48 Tuần.**
- **Tốc độ mô phỏng:** Hỗ trợ các mức `Tạm dừng`, `x1`, `x2`, `x4`, `x8`, `x16` để người chơi vừa quan sát sinh hoạt từng tuần, vừa theo dõi được vòng đời qua nhiều năm/nhiều thế hệ.
- **Ảnh hưởng của Mùa:** Thay đổi nhẹ ánh sáng/hiệu ứng môi trường (mưa rào, nắng gắt, lá rụng, se lạnh) và tác động thực tế tới kinh tế (VD: Mùa Hạ tiêu thụ điện tăng mạnh; cuối Hạ – đầu Thu mùa nhập học tăng vọt nhu cầu thuê; mùa Đông/Tết có biến động chuyển đi/ở lại).

---

## 4. CHỌN ĐỊA ĐIỂM KHỞI ĐẦU & MỞ RỘNG KHU VỰC
### 4.1. Giai đoạn Khởi tạo
- Người chơi chọn **Tỉnh / Thành phố** (VD: Hà Nội, TP.HCM, Đà Nẵng, Hải Phòng, Cần Thơ, Bình Dương, Bắc Ninh...) → sau đó chọn **Khu vực cụ thể** trong tỉnh/thành đó (VD: Khu Đại học, Khu Công nghiệp, Trung tâm Văn phòng, Khu Dân cư ven đô...).
- Trước khi xác nhận xây dựng, hệ thống hiển thị **Bảng Số liệu Khu vực**:
  - **Nhu cầu thuê trọ** (chỉ số 1–100 & mức độ: Thấp / Trung bình / Cao / Rất cao).
  - **Nhóm khách hàng chủ đạo** (Sinh viên, Công nhân, Nhân viên văn phòng, Hộ gia đình trẻ...).
  - **Mặt bằng giá thuê & mức chi trả trung bình.**
  - **Giá mua đất / Chi phí xây dựng.**
  - **Danh sách Tiện ích xung quanh sẵn có** (Chợ dân sinh, Trường đại học, Bệnh viện, Trạm xe buýt, Khu công nghiệp, Công viên...) ảnh hưởng trực tiếp đến sức hút khách.

### 4.2. Mở rộng Chi nhánh Đa khu vực
- Khi tích lũy đủ tài chính, người chơi có thể mở Bản đồ để mua quỹ đất và **xây thêm khu trọ mới ở các khu vực/tỉnh thành khác**.
- Cho phép chuyển đổi nhanh giữa các khu trọ đang sở hữu; các khu trọ không mở màn hình vẫn tự động vận hành, thu tiền và diễn ra vòng đời khách thuê ở chế độ nền.

---

## 5. KIẾN TRÚC TÒA NHÀ, BỐ CỤC SÀN & NÂNG CẤP PHÒNG

### 5.1. Trạng thái Khởi đầu
- Bắt đầu game với tòa nhà **2 tầng**:
  - **Tầng 1:** Cổng khu trọ, Khu vực để xe cho khách, trục **Thang bộ** (bắt buộc) và ô kỹ thuật chờ lắp Thang máy.
  - **Tầng 2:** Sàn ở đầu tiên có sẵn **2 phòng ban đầu** đang hoạt động/sẵn sàng cho thuê, kèm các ô sàn trống để xây tiếp (tối đa 6 phòng trên sàn khởi đầu này).

### 5.2. Quy tắc Xây thêm Tầng & 4 Loại Bố cục Sàn (Chuẩn lưới 12 đơn vị chiều ngang)
Mỗi sàn ở có tối thiểu **2 phòng** và tối đa **6 phòng**. Khi đủ tiền xây thêm tầng mới, người chơi chọn 1 trong 4 cấu trúc sàn (số phòng càng ít → diện tích mỗi phòng càng lớn → **chi phí xây dựng sàn càng đắt**):
1. **Sàn 6 phòng (Chi phí thấp nhất):** 6 **Phòng Nhỏ** (mỗi phòng rộng `2 đơn vị`).
2. **Sàn 4 phòng (Chi phí trung bình):** 2 **Phòng Nhỏ** (`2 đơn vị/phòng`, diện tích bằng phòng sàn 6) + 2 **Phòng Lớn** (`4 đơn vị/phòng`).
3. **Sàn 3 phòng (Chi phí cao):** 1 **Phòng Nhỏ** (`2 đơn vị`) + 2 **Phòng Rất Lớn** (`5 đơn vị/phòng`).
4. **Sàn 2 phòng (Chi phí đắt nhất):** 2 **Phòng Đại / Căn hộ cao cấp** (`6 đơn vị/phòng` — diện tích lớn nhất tòa nhà).

### 5.3. Giao thông đứng (Thang bộ & Thang máy)
- **Thang bộ (Bắt buộc):** Toàn bộ tòa nhà bắt buộc có trục thang bộ nối liền từ Tầng 1 lên tầng cao nhất. Không có thang máy vẫn vận hành được nhưng tầng càng cao điểm hài lòng khách càng giảm nhẹ do đi bộ mệt.
- **Thang máy (Mở khóa khi đủ tiền):** Có thể xây dựng thêm trục thang máy xuyên tầng. Giúp nhân vật di chuyển nhanh giữa các tầng, tăng mạnh độ hài lòng và cho phép định giá thuê tầng cao tốt hơn (tốn phí bảo trì hàng tháng).

### 5.4. Nâng cấp Phòng (Tối đa 10 Cấp)
- Mỗi phòng đều có thể nâng cấp độc lập từ **Cấp 1 đến Cấp 10**.
- Mỗi cấp nâng cấp làm tăng **điểm tiện nghi**, **giá trị thuê hợp lý**, **độ hài lòng khách** và **thay đổi trực quan nội thất/sàn/tường** bên trong góc nhìn cắt 3 mặt tường:
  - *Cấp 1–3:* Cơ bản (sàn xi măng/gạch thường, chiếu/giường đơn, quạt, bàn nhỏ).
  - *Cấp 4–6:* Tiện nghi khép kín (gạch men sáng, giường đệm, tủ quần áo, điều hòa, bàn làm việc, góc bếp).
  - *Cấp 7–9:* Căn hộ dịch vụ (sàn gỗ, nội thất đồng bộ hiện đại, tủ lạnh, máy giặt mini, TV, cửa sổ rèm).
  - *Cấp 10:* Hạng sang tối đa (thiết kế hoàn thiện cao cấp, thiết bị thông minh, ánh sáng ấm cúng, trần giá thuê cao nhất).

### 5.5. Mở rộng Tiện ích Xung quanh Khu trọ
- Bên cạnh/xung quanh khuôn viên tòa nhà có các ô đất mở rộng. Khi đủ tiền, người chơi có thể xây dựng các tiện ích ngoại khu như: **Siêu thị mini, Bãi đỗ xe mở rộng, Tiệm giặt là, Quán ăn/Cà phê, Phòng Gym, Sân chơi mini...**
- Tác dụng kép: Tạo **nguồn thu phụ hàng tháng** + **tăng chỉ số hấp dẫn khu vực, tăng nhu cầu thuê và nâng mức giá thuê trần** cho toàn khu trọ.

---

## 6. KINH TẾ, ĐỊNH GIÁ, QUẢNG CÁO & HỢP ĐỒNG

### 6.1. Thiết lập Bảng giá
- Người chơi được toàn quyền thiết lập:
  - **Tiền thuê phòng** (chỉnh riêng từng phòng hoặc áp dụng hàng loạt theo loại phòng).
  - **Đơn giá điện** (VNĐ/kWh).
  - **Đơn giá nước** (VNĐ/m³ hoặc VNĐ/người).
  - **Phí dịch vụ tính theo đầu người** (rác thải, vệ sinh chung, wifi, gửi xe... nhân theo số người đang ở thực tế trong phòng).
- **Cơ chế phản hồi thị trường:** Hệ thống tính *Tổng chi phí dự kiến* so với *Giá trị thực* (dựa trên khu vực, diện tích, cấp phòng, thang máy, tiện ích xung quanh). Nếu đặt giá quá đắt → lượng khách hỏi thuê giảm mạnh ("hẻo khách"), khách hiện tại giảm hạnh phúc và dễ chấm dứt hợp đồng sớm.

### 6.2. Quảng cáo, Tuyển chọn Khách & Ký Hợp đồng
1. **Chạy quảng cáo tìm khách:** Khi có phòng trống, người chơi chọn gói quảng cáo (từ dán giấy miễn phí/rẻ → đăng hội nhóm → quảng cáo nổi bật).
2. **Danh sách ứng viên:** Một đợt quảng cáo có thể thu hút **nhiều khách ứng tuyển cùng lúc**. Mỗi ứng viên hiển thị hồ sơ: Tên, tuổi, giới tính, nghề nghiệp, thu nhập, tính cách/thói quen (gọn gàng, thích yên tĩnh, hay thức khuya...), số người dự kiến ở, ngân sách tối đa.
3. **Chọn khách & Ký hợp đồng:** Người chơi tự chọn ứng viên phù hợp nhất → mở giao diện **Ký Hợp đồng Thuê phòng** (hiển thị giá phòng, điện, nước, phí dịch vụ, tiền cọc, thời hạn hợp đồng) → Xác nhận ký → khách chính thức dọn vào phòng.

---

## 7. MÔ PHỎNG VÒNG ĐỜI KHÁCH THUÊ & GIA PHẢ ĐA THẾ HỆ

### 7.1. Dữ liệu & Quan hệ Nhân vật
- Mỗi nhân vật sống trong khu trọ có: Tên tiếng Việt đầy đủ, Tuổi (tăng theo Năm), Nghề nghiệp, Trạng thái tâm trạng, Sức khỏe, và **Sơ đồ Mối quan hệ**:
  - Người yêu / Bạn đời (Vợ/Chồng).
  - Bố mẹ.
  - Con cái.

### 7.2. Diễn biến Cuộc sống & Quy tắc Sinh con
- **Chuyển đi:** Khách có thể rời đi khi hết hợp đồng, giá quá cao, không hài lòng, đổi chỗ làm hoặc không đủ không gian cho gia đình.
- **Yêu đương & Kết hôn:** Khách độc thân có thể phát sinh tình cảm (với người ngoài hoặc với hàng xóm trong khu trọ), tiến tới kết hôn và dọn về chung phòng.
- **Sinh con & Giới hạn Diện tích (Quy tắc bắt buộc):**
  - **Phòng Nhỏ** (tất cả phòng ở Sàn 6 phòng, và các phòng nhỏ `2 đơn vị` ở Sàn 4 phòng và Sàn 3 phòng): **Chỉ được sinh tối đa 1 con.**
  - **Phòng Lớn / Phòng Rất Lớn / Phòng Đại** (Sàn 4, Sàn 3, Sàn 2): Cho phép sinh **từ 2 con trở lên** (VD: tối đa 2–3 con tùy kích thước phòng).
- **Trưởng thành & Kế thừa phòng (Generational Loop):**
  - Con cái của khách thuê lớn lên theo từng năm (Sơ sinh → Trẻ em → Thiếu niên → Trưởng thành).
  - Khi đến tuổi trưởng thành, con có thể tự lập và chuyển đi.
  - **Quy tắc kết hôn của thế hệ con:** Nếu con của khách thuê kết hôn, hệ thống sẽ ưu tiên kiểm tra xem **tòa nhà hiện tại còn phòng trống phù hợp hay không**:
    - Nếu **còn phòng trống**: Họ sẽ đề nghị ký hợp đồng thuê một căn phòng mới ngay trong tòa nhà (trở thành hộ gia đình thế hệ tiếp theo, vẫn giữ nguyên liên kết quan hệ với bố mẹ ở phòng cũ).
    - Nếu **không còn phòng trống**: Họ buộc phải rời khỏi khu trọ.
- **Tuổi già & Qua đời:** Nhân vật cao tuổi giảm dần sức khỏe theo năm và có thể qua đời tự nhiên; hệ thống thông báo sự kiện, cập nhật trạng thái gia phả và xử lý bàn giao phòng nếu không còn ai ở.

---

## 8. HỆ THỐNG SỰ KIỆN NGẪU NHIÊN (RANDOM EVENTS)
Tạo bộ sự kiện ngẫu nhiên phong phú xảy ra trong từng phòng hoặc toàn khu trọ theo tuần/mùa, kèm **lựa chọn xử lý của chủ trọ** (ảnh hưởng Tiền bạc, Hạnh phúc khách, Uy tín khu trọ):
- **Sự cố kỹ thuật:** Vỡ ống nước, chập điện, hỏng điều hòa, thấm dột tường mùa mưa, kẹt thang máy.
- **Đời sống cư dân:** Khách gây ồn ào ban đêm bị hàng xóm phàn nàn, khách xin khất tiền trọ vài tuần do khó khăn, khách được thăng chức/tăng lương tổ chức liên hoan, phát sinh cặp đôi hàng xóm.
- **Biến động khu vực:** Mùa cao điểm nhập học/tuyển dụng, đợt kiểm tra PCCC & tạm trú, mất điện luân phiên mùa nắng nóng, khu vực xung quanh mở thêm tiện ích mới.

---

## 9. GIAO DIỆN NGƯỜI DÙNG (UI / UX)
- **Màn hình chính:** Hiển thị tòa nhà cắt lớp 3 mặt tường sống động ở trung tâm (hỗ trợ kéo thả/cuộn dọc giữa các tầng, zoom vừa phải).
- **Thanh Topbar:** Tên khu trọ & khu vực hiện tại (kèm nút chuyển chi nhánh), Số dư tiền mặt, Thời gian (`Tuần X – Tháng Y – Mùa Z – Năm N`), Bộ nút điều chỉnh tốc độ, Chỉ số Uy tín & Tỷ lệ lấp đầy phòng.
- **Panel Kiểm tra Phòng (khi nhấn trực tiếp vào một phòng có khách):**
  - Tên/Mã phòng, Loại diện tích, **Cấp độ hiện tại (1–10)** + nút Nâng cấp.
  - **Danh sách người đang ở** (avatar pixel, tên, tuổi, **nghề nghiệp**).
  - **Bảng chi phí tháng đó:** Tiền phòng, Tiền điện (kèm số kWh tiêu thụ), Tiền nước, Phí dịch vụ theo đầu người, Tổng cộng.
  - Nút điều chỉnh giá phòng / Xem hợp đồng.
- **Panel Hồ sơ Khách thuê (khi nhấn vào một nhân vật cụ thể trong phòng hoặc trên bản đồ):**
  - Avatar pixel phóng to sắc nét, Tuổi, Nghề nghiệp, Thu nhập, Chỉ số Hài lòng & Sức khỏe.
  - **Mục Mối quan hệ:** Liệt kê rõ Người yêu/Bạn đời, Bố mẹ, Con cái (có thể nhấn vào tên người thân để nhảy sang hồ sơ/phòng của họ nếu cùng ở trong khu trọ).

---

## 10. LỘ TRÌNH TRIỂN KHAI THEO GIAI ĐOẠN (IMPLEMENTATION PHASES)
Hãy xây dựng sạch sẽ, chạy kiểm thử được ngay sau mỗi giai đoạn, không bỏ sót tính năng:
1. **Giai đoạn 1 – Nền tảng & Chọn Khu vực:** Setup dự án, hệ thống Thời gian (Tuần/Tháng/Mùa/Năm + tốc độ), dữ liệu Tỉnh/Khu vực & màn hình chọn địa điểm khởi đầu.
2. **Giai đoạn 2 – Renderer Mặt cắt 3 Tường & Tòa nhà:** Render Canvas chuẩn High-Angle 3/4 Top-Down 3-Wall Cutaway, Tầng 1 (Cổng + Bãi xe + Thang bộ), Tầng 2 (2 phòng khởi đầu), cơ chế xây thêm tầng (4 loại sàn 6/4/3/2 phòng theo lưới 12 đơn vị), xây Thang máy, nâng cấp phòng Cấp 1–10 kèm thay đổi nội thất.
3. **Giai đoạn 3 – Sprite Tall-Chibi & Hệ thống Kinh tế/Hợp đồng:** Bộ sinh nhân vật pixel 48x64 modular đúng chuẩn Aseprite Tall-Chibi + animation đi lại/sinh hoạt; định giá (phòng/điện/nước/dịch vụ), quảng cáo tìm nhiều ứng viên, chọn khách & ký hợp đồng, chốt hóa đơn cuối tháng.
4. **Giai đoạn 4 – Vòng đời, Gia phả & Sự kiện:** AI di chuyển & sinh hoạt, UI kiểm tra phòng & mối quan hệ nhân vật, cơ chế kết hôn – sinh con (giới hạn 1 con ở phòng nhỏ sàn 6/4/3) – lớn lên – con kết hôn thuê phòng mới trong tòa nhà – già & mất, cùng hệ thống Random Events.
5. **Giai đoạn 5 – Mở rộng Tiện ích & Chi nhánh + Polish:** Xây tiện ích xung quanh tòa nhà, mua đất mở khu trọ tại tỉnh/khu vực khác, cân bằng kinh tế, auto-save `localStorage` và tối ưu hiệu năng.