# PLAN: Game quản lý khu trọ "Khu Trọ"

Trạng thái: **đã duyệt** toàn bộ đề xuất ngày 30/12/2026. Giai đoạn 1 xong phần code, chờ duyệt mẫu hình.
Mọi con số trong tài liệu là số giả lập để chơi, không phải thống kê thật.

- Mục 1: những điều đã chốt, cột "Đề xuất" là phương án được chọn.
- Mục 2: những mặc định đi kèm.
- Mục 3 đến 11: thiết kế chi tiết.

---

## 1. Đã chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Phòng "vừa" của sàn 3 rộng bao nhiêu? | 1,5 ô, phần dư làm sân phơi chung |
| 2 | Xây tầng mới thì được giao mấy phòng? | 2 phòng, các ô còn lại xây dần |
| 3 | Mỗi phòng tối đa mấy người lớn? | nhỏ 2, vừa 3, lớn 3, lớn nhất 4 |
| 4 | Nhịp game: một tuần kéo dài bao lâu ở x1? | 6 giây, một năm khoảng 5 phút |
| 5 | Phá sản và mục tiêu dài hạn (mục 7) | như mục 7 |
| 6 | 3 tỉnh/thành đầu tiên, và khu vực dùng cho giai đoạn 1-5? | Hà Nội, Đà Nẵng, TP.HCM; bắt đầu ở Làng đại học Thủ Đức |
| 7 | Chơi trên máy tính hay cả điện thoại? Bạn chơi thử bằng cách nào? | Ưu tiên máy tính; bạn tự chạy `npm run dev` |
| 8 | Code để ở repo nào? | `halsa121/rental` (đang trống, công khai) |
| 9 | Lấy PNG từ pixelart.studio thế nào? | Tôi tự dựng PNG từ cùng nguồn vẽ, bạn khỏi bấm tải |

### Giải thích câu 1: bảng loại sàn đang mâu thuẫn về hình học

Mọi sàn rộng bằng nhau, tức 6 ô. Khi đó:

- Sàn 4 phòng: 2 phòng nhỏ chiếm 2 ô, còn 4 ô cho 2 phòng lớn, nên mỗi phòng **lớn rộng 2 ô**.
- Sàn 3 phòng: 6 ô chia 3, nên mỗi phòng **vừa cũng rộng 2 ô**.

"Vừa" và "lớn" rộng bằng nhau, nhưng bảng cho phòng lớn 2 con còn phòng vừa 1 con. Có hai cách gỡ:

- **A (đề xuất):** phòng vừa rộng 1,5 ô. Ba phòng chiếm 4,5 ô, 1,5 ô còn lại là sân phơi/ban công chung, tăng hài lòng cho cả tầng. Bảng của bạn giữ nguyên, sàn 3 phòng có nét riêng.
- **B:** phòng vừa rộng 2 ô và cho tối đa 2 con như phòng lớn. Đơn giản hơn, nhưng hai loại phòng gần như giống nhau.

### Giải thích câu 9: nguồn sprite

Tôi đã kết nối được pixelart.studio và đọc được sprite "girl". Nó được vẽ bằng lưới ký tự kèm bảng màu, nên dựng ra PNG giống từng pixel mà không cần nút tải. Tôi đề xuất giữ lưới đó trong repo làm nguồn duy nhất, một script sinh ra:

- file Lua đưa lên pixelart.studio để bạn xem và duyệt;
- PNG + JSON cho Phaser.

Nếu bạn muốn chỉ dùng file tải từ trang dự án thì vẫn được, nhưng mỗi lần sửa hình bạn phải bấm tải lại.

---

## 2. Mặc định tôi đã chọn

| Chủ đề | Lựa chọn |
|---|---|
| Phiên bản Phaser | Bản 3.90.0, khoá cứng. npm mặc định cài Phaser 4 nên phải ghi rõ phiên bản. |
| Điểm bắt đầu | 50 triệu vốn, 2 phòng nhỏ cấp 1 còn trống, 4 ô chưa xây. |
| Số tầng tối đa | 8 tầng ở (tầng 2 đến 9), khai báo trong JSON theo khu vực. |
| Đổi loại sàn | Không đổi được sau khi xây. |
| Giới hạn số con | Áp dụng cho cả khách mới lẫn việc sinh con. Con vẫn tính vào suất "con" tới lúc rời nhà, muộn nhất 25 tuổi. |
| Tiền cọc | Giữ riêng, không tiêu được. Trả lại khi hết hạn, mất khi khách phá hợp đồng. |
| Giá mới | Mỗi phòng có "giá niêm yết", hợp đồng chụp lại giá lúc ký. Sửa giá niêm yết không đụng hợp đồng đang chạy. |
| Ngày đêm | Chỉ để ngắm: mỗi **tháng** trong game hiện thành một ngày trên màn hình, đêm xuống đúng tuần thu tiền. Bản duyệt đầu ghi mỗi tuần một ngày, nhưng ở x4 trời sẽ sáng tối mỗi 1,5 giây, rất chói mắt. |
| Cái chết | Không bao giờ xảy ra với trẻ em. Người mất được báo bằng một dòng tưởng nhớ. |
| Miền Trung | Đề bài chỉ nêu mùa của Bắc và Nam. Đà Nẵng dùng mùa khô và mùa mưa bão. |
| Danh sách tỉnh | Vẫn 34 đơn vị. Đồng Nai thành thành phố trực thuộc trung ương từ 30/4/2026, nên danh sách là 7 thành phố và 27 tỉnh. |
| Font | `VT323` cho số và tiêu đề, `Be Vietnam Pro` cho đoạn chữ dài. Cả hai có bộ chữ tiếng Việt, đóng gói kèm game. |
| Giao diện | HTML/CSS và TypeScript thuần, không dùng React. |
| Lưu game | Đề bài chưa xếp vào giai đoạn nào, tôi đưa vào giai đoạn 1. |
| Quản lý thuê | Thêm mới: khi có khu trọ thứ hai, thuê được người quản lý tự duyệt khách và gia hạn. Không có thì phải bấm tay hơn 50 phòng. |

---

## 3. Kiến trúc

```
Giao diện HTML ──lệnh──►  Mô phỏng (sim)  ──trạng thái, tin báo──►  Phaser + HTML
                              ▲
                         dữ liệu JSON
```

Nguyên tắc:

1. `src/sim` không import Phaser, DOM hay `Date`/`Math.random`. Có test chặn việc này.
2. Giao diện không sửa trạng thái trực tiếp, chỉ gửi **lệnh** (`signContract`, `buildRoom`, `setPrice`...). Lệnh trả về thành công, hoặc lý do lỗi bằng tiếng Việt.
3. Mỗi tuần gọi `tick(state)` một lần. Cùng seed và cùng chuỗi lệnh thì ra cùng kết quả.
4. Bộ sinh ngẫu nhiên chia luồng riêng cho ứng viên, sự kiện, vòng đời. Trạng thái của nó nằm trong file save.
5. Hoạt ảnh chỉ diễn lại điều mô phỏng đã quyết. Tắt hình thì kết quả không đổi.
6. Tiền là số nguyên đồng, làm tròn đến 1.000đ.

### Cấu trúc thư mục

```
khu-tro/
  PLAN.md  CLAUDE.md  ASSETS.md
  data/                 # mọi con số cân bằng
    economy.json        # giá gốc, xây dựng, nâng cấp, bảo trì
    floors.json         # loại sàn, loại phòng, sức chứa
    ads.json  jobs.json  names.json  traits.json
    lifecycle.json  seasons.json  amenities.json  goals.json
    events/*.json
    regions/*.json      # mỗi tỉnh một file
  src/
    sim/                # logic thuần
      rng.ts  clock.ts  state.ts  commands.ts  tick.ts
      pricing.ts  applicants.ts  contracts.ts  ledger.ts
      building.ts  satisfaction.ts  lifecycle.ts  events.ts
      invariants.ts  save.ts
    data/               # đọc và kiểm tra JSON bằng zod
    game/               # Phaser: camera, toà nhà, nhân vật, thời tiết
    ui/                 # bảng biểu HTML
  art/                  # nguồn lưới ký tự, bảng màu
  public/assets/        # PNG + JSON đã xuất
  scripts/              # build-sprites, sim-headless
  tests/
```

Thư viện: `phaser`, `zod`, `lz-string` (nén file save), 2 gói font. Phát triển: `vite`, `vitest`, `typescript`.

---

## 4. Mô hình dữ liệu

```ts
interface GameState {
  version: number;                 // để nâng cấp save cũ
  seed: number; rng: RngStreams;
  week: number;                    // tổng số tuần đã qua
  cash: number;
  properties: Property[];
  people: Record<PersonId, Person>;
  ledger: LedgerMonth[];
  pendingDecisions: Decision[];    // còn quyết định thì đồng hồ dừng
  goals: GoalProgress[];
}
interface Property {
  id; regionId; areaId; name;
  floors: Floor[]; hasElevator: boolean;
  amenities: Amenity[]; reputation: number;      // 0..100
  activeAds: AdCampaign[]; applicants: Applicant[];
}
interface Floor { level: number; type: '6'|'4'|'3'|'2'; slots: (Room|null)[]; }
interface Room {
  id; size: 'nho'|'vua'|'lon'|'lonNhat';
  level: number;                   // 1..10
  listed: Prices;                  // giá niêm yết
  contract: Contract|null; issues: Issue[];
}
interface Prices { rent; electricity; water; servicePerPerson; }
interface Contract {
  id; tenantIds: PersonId[]; signerId: PersonId;
  prices: Prices; deposit: number;
  startWeek; endWeek; debt: number; unhappyWeeks: number;
}
interface Person {
  id; name; gender; birthWeek; jobId; income;
  traits: string[]; satisfaction: number; look: LookSpec;
  status: 'dangO'|'daChuyenDi'|'daMat'|'nguoiNgoai';
  partnerId?; parentIds: PersonId[]; childIds: PersonId[];
  history: LifeEvent[];
}
```

**Dung lượng save.** Trình duyệt thường chỉ cho localStorage khoảng 5 MB, mà 50 năm có thể sinh ra hàng nghìn người. Người đã rời đi và không còn quan hệ với ai đang ở sẽ bị rút gọn, rồi xoá sau 10 năm. Ai còn được nhắc tên trong một hồ sơ thì luôn bấm vào xem được. Test 50 năm đặt trần 2 MB sau khi nén.

---

## 5. Công thức kinh tế

### 5.1 Giá hợp lý của một phòng

`Giá hợp lý = Giá nền khu vực × Cỡ phòng × Cấp × Tầng × Tiện ích × Mùa`

| Loại phòng | Bề rộng | Hệ số cỡ | Mỗi cấp thêm |
|---|---|---|---|
| Nhỏ | 1 ô | 1,0 | 12% |
| Vừa | 1,5 ô | 1,8 | 17% |
| Lớn | 2 ô | 1,9 | 17% |
| Lớn nhất | 3 ô | 2,8 | 20% |

- Hệ số cấp: `1 + (cấp − 1) × mức tăng`.
- Tầng: từ tầng 4 trở lên không có thang máy, mỗi tầng giảm 4%. Có thang máy thì không giảm.
- Tiện ích: tối đa cộng 15%. Sân phơi chung của sàn 3 phòng cộng 5%.
- Giá nền mẫu: 1,8 triệu/tháng cho phòng nhỏ cấp 1 ở Làng đại học Thủ Đức.

### 5.2 Khách quyết định thuê

- `r = tổng chi phí tháng (thuê, điện, nước, dịch vụ) ÷ tổng chi phí hợp lý`.
- Xác suất nhận thuê: `1 / (1 + e^(8 × (r − 1,1)))`.

| r | 0,9 | 1,0 | 1,1 | 1,3 |
|---|---|---|---|---|
| Nhận thuê | 83% | 69% | 50% | 17% |

- Loại thẳng nếu tổng chi phí vượt 40% thu nhập của hộ, phòng quá chật, hoặc cấp phòng thấp hơn yêu cầu.
- Số ứng viên mỗi tuần: phân phối Poisson với trung bình `sức hút kênh × nhu cầu khu vực × mùa × danh tiếng`. Mỗi nhóm khách có trần nhu cầu riêng, nên xây toàn phòng nhỏ sẽ dần khó lấp đầy.

### 5.3 Điện, nước, dịch vụ (mỗi tháng)

| Khoản | Chủ trọ trả | Giá phổ biến thu khách | Mức dùng một người |
|---|---|---|---|
| Điện | 2.500đ/kWh | 3.800đ/kWh | 45 kWh, mùa nóng ×1,4 |
| Nước | 10.000đ/m³ | 18.000đ/m³ | 4 m³ |
| Dịch vụ | 40.000đ/người | 100.000đ/người | |

Cấp phòng cao dùng nhiều điện hơn vì có máy lạnh, máy giặt. Bảo trì mỗi phòng bằng 60.000đ × bề rộng, cộng 3% giá thuê.

### 5.4 Xây và nâng cấp

- Xây một phòng: 25 triệu × (bề rộng)^0,8.
- Nâng cấp lên cấp kế: 7 triệu × (bề rộng)^0,8 × 1,22^(cấp − 1).
- Tầng mới: 120 triệu × hệ số sàn × 1,15^(số tầng ở đã có − 1).

| Loại sàn | Hệ số | Xây đủ phòng | Tổng thuê cấp 1 | Tổng thuê cấp 10 |
|---|---|---|---|---|
| 6 phòng | 1,0 | 220 triệu | 10,8 triệu | 22,5 triệu |
| 4 phòng | 1,5 | 249 triệu | 10,4 triệu | 24,8 triệu |
| 3 phòng | 1,95 | 269 triệu | 10,2 triệu | 25,8 triệu |
| 2 phòng | 2,5 | 300 triệu | 10,1 triệu | 28,2 triệu |

Giá xây tính cho tầng ở thứ hai, dòng 3 phòng đã cộng 5% của sân phơi chung. Sàn ít phòng tốn hơn lúc đầu, nhưng về sau thu được nhiều hơn. Người chơi phải chọn giữa lãi sớm và trần cao.

### 5.5 Nhịp tiến triển dự kiến

Tôi đã chạy thử một mô hình rút gọn: chủ trọ luôn chọn khoản hoàn vốn nhanh nhất, chưa có sự kiện hay quảng cáo. "Tốt" là lấp 92% phòng, "vừa" là 75%.

| Mốc | Chơi tốt | Chơi vừa |
|---|---|---|
| Tầng ở thứ hai | năm 2 | năm 2-3 |
| Đủ 8 tầng ở | năm 7 | năm 9 |
| Gần như mọi phòng cấp 10 | năm 11-15 | năm 15 |

Mô hình cũng lộ ra một vấn đề: sau khi xây hết, tiền tăng mãi mà không có chỗ tiêu. Vì vậy khu trọ thứ hai (khoảng 600 triệu đến 1,5 tỷ) cần mở được từ khoảng năm 6-8, và phòng cũ phải tu sửa định kỳ. Các số này sẽ chỉnh lại bằng mô phỏng đầy đủ.

### 5.6 Mức hài lòng (0-100)

Mức hướng tới = 60, cộng trừ các khoản sau, rồi mỗi tuần dịch 25% về phía đó:

| Yếu tố | Ảnh hưởng |
|---|---|
| Giá so với giá hợp lý | −25 đến +10 |
| Cấp phòng so với kỳ vọng | −15 đến +15 |
| Tiện ích | 0 đến +15 |
| Hư hỏng chưa sửa | 0 đến −20 |
| Đông người | 0 đến −10 |
| Tầng cao không thang máy (người già, con nhỏ) | −3 mỗi tầng từ tầng 4 |
| Quan hệ hàng xóm, sự kiện | −10 đến +10 |

- Dưới 45: phàn nàn. Dưới 35 suốt 4 tuần: mỗi tuần 10% khả năng bỏ đi.
- Hết hạn: xác suất gia hạn là `(hài lòng − 30) ÷ 50`, giới hạn từ 5% đến 95%.

### 5.7 Thứ tự xử lý mỗi tuần

1. Tăng tuần, cập nhật mùa. 2. Chuyển vào, chuyển đi, hết hạn hợp đồng. 3. Ghi điện nước. 4. Hài lòng. 5. Vòng đời. 6. Quảng cáo, ứng viên. 7. Sự kiện. 8. Tuần thứ 4 của tháng: thu tiền, trả chi phí, ghi sổ, xét phá sản.

---

## 6. Vòng đời

Xác suất ghi theo năm, đổi sang tuần bằng `1 − (1 − P)^(1/48)`.

| Sự kiện | Xác suất mỗi năm | Điều kiện |
|---|---|---|
| Yêu | 25% | 18-45 tuổi, độc thân. Ưu tiên người cùng toà, nếu không thì người ngoài |
| Kết hôn | 30% | Yêu ít nhất 1 năm |
| Sinh con | 25% | Đã kết hôn, mẹ 20-42 tuổi, còn suất con |
| Đổi việc | 12% | Người đi làm. Thu nhập đổi −15% đến +30% |
| Qua đời | 1% ở tuổi 60, 2,5% ở 70, 7% ở 80, 18% ở 90 | Từ 60 tuổi |

- Tuổi: 0-5 ở nhà, 6-17 đi học, 18-22 học tiếp hoặc đi làm, rời nhà trong khoảng 18-25.
- Hình: trẻ em 0-12, thiếu niên dùng hình người lớn thu thấp, người lớn 18-59, người già từ 60.
- Con của khách kết hôn: còn phòng trống thì vào đầu hàng chờ duyệt, hết phòng hoặc bị từ chối thì rời đi.
- Người ký hợp đồng qua đời: hợp đồng chuyển cho người lớn còn lại trong phòng. Nếu chỉ còn trẻ em, họ hàng đón về và phòng trả lại.
- Khách hài lòng ở lại lâu, vì chỉ khi đó người chơi mới thấy một gia đình lớn lên.

---

## 7. Thua, mục tiêu và chơi lâu dài

**Phá sản.** Tiền được phép âm. Thua khi xảy ra một trong hai:
- tiền âm ở 3 lần chốt tháng liên tiếp;
- nợ vượt 3 tháng doanh thu trung bình (mức sàn 20 triệu).

Lần đầu tiền âm, game báo rõ còn mấy tháng và cho một lần duy nhất **vay gia đình 30 triệu**, trả góp 12 tháng không lãi. Thua xong có thể tải lại save hoặc chơi tiếp ở chế độ tự do, không có phá sản.

**Mục tiêu.** Không bắt buộc, đạt thì có huy hiệu và thưởng nhỏ:

| Chặng | Mục tiêu |
|---|---|
| Đầu | Lấp đầy 6 phòng; lãi 10 triệu/tháng; xây tầng ở thứ hai |
| Giữa | Có thang máy; phòng cấp 10 đầu tiên; hài lòng trung bình trên 80 suốt 1 năm; mở tiện ích đầu tiên |
| Dài | 8 tầng kín khách; 3 khu trọ ở 3 tỉnh; tài sản 10 tỷ; danh tiếng 95 |
| Kỷ niệm | Đứa trẻ đầu tiên chào đời; em bé lớn lên trong xóm quay lại thuê phòng; một gia đình ở 3 thế hệ; một khách ở 20 năm |

---

## 8. Sự kiện

Mỗi sự kiện là một mục JSON, thêm mới không phải sửa code:

```json
{
  "id": "hong-ong-nuoc",
  "title": "Hỏng ống nước",
  "conditions": { "occupiedRooms": { "min": 1 } },
  "weeklyChance": 0.012, "cooldownWeeks": 12,
  "choices": [
    { "label": "Gọi thợ ngay", "effects": [{ "type": "cash", "value": -1500000 }] },
    { "label": "Tự sửa", "effects": [{ "type": "gamble", "chance": 0.5,
        "win": [{ "type": "cash", "value": -300000 }],
        "lose": [{ "type": "cash", "value": -2500000 }, { "type": "satisfaction", "value": -8 }] }] },
    { "label": "Để cuối tháng", "effects": [{ "type": "satisfaction", "value": -15 }] }
  ]
}
```

Danh sách dự kiến, 34 sự kiện:

- **Hư hỏng (7):** cúp điện, hỏng ống nước, chập điện, tắc cống, dột mái tôn, hỏng máy bơm, thang máy kẹt.
- **Thời tiết (5):** ngập mùa mưa, bão, nắng nóng, rét đậm, nồm ẩm.
- **Khách thuê (9):** trễ tiền nhà, ồn ào ban đêm, cãi nhau, mất việc, nuôi thú cưng, xin ở ghép, làm mất chìa khoá, xin trả phòng sớm, đỗ đại học.
- **An ninh (3):** mất xe, người lạ vào xóm, trộm đồ phơi.
- **Chính quyền (4):** kiểm tra phòng cháy chữa cháy, kiểm tra tạm trú, kiểm tra giá điện, làm đường trước cổng.
- **Xóm trọ (6):** liên hoan cuối năm, về quê ăn Tết, mèo hoang vào xóm, xe hàng rong, đám cưới trong xóm, bóng đá đêm chung kết.

Trung bình khoảng 1-2 sự kiện cần quyết định mỗi tháng. Tin nhỏ chỉ hiện ở góc màn hình, không dừng game.

---

## 9. Hình ảnh

### 9.1 Khung toà nhà (pixel gốc)

| Phần | Kích thước |
|---|---|
| 1 ô phòng | 96 px. Phòng nhỏ 96, vừa 144, lớn 192, lớn nhất 288 |
| Chiều cao một tầng | 112 px: trong phòng 88, hành lang trước 12, sàn 12 |
| Cầu thang / hố thang máy | 64 px / 48 px (hố luôn chừa sẵn) |
| Bề ngang toà nhà | 688 px |
| Sân và cổng bên trái | khoảng 360 px |

**Hành lang ở mặt trước.** Các phòng nằm cạnh nhau, nên nếu không có hành lang thì khách phải đi xuyên phòng người khác. Tôi đặt một lối đi hẹp phía trước dãy phòng, giống hành lang nhà trọ thật với mặt tường được cắt bỏ. Khách đi dọc hành lang rồi bước vào phòng mình.

Zoom chỉ ở mức nguyên: x1, x2, x3, x4.

### 9.2 Nhân vật

Kết quả đọc mẫu "girl": khung 48×64, chân ở (24, 61), 8 frame đứng (3 hình/giây), 8 frame đi (10 hình/giây), quay trái bằng cách lật hình. Hai điểm phải đổi khi đưa vào game:

- **Bóng dưới chân** đang vẽ liền vào hình bằng màu xám đặc. Tách ra và để game vẽ bán trong suốt, nếu không sẽ lộ trên nền tối.
- **Tóc, áo, quần, giày** đang nằm chung một lưới. Vẽ lại thành lớp: bóng, tóc sau, thân, quần, giày, áo, đầu và mặt, tóc trước, phụ kiện.

Đầu và tóc chỉ vẽ một lần cho mỗi hướng rồi dịch theo từng frame. Áo quần mới phải vẽ theo từng tư thế. Màu đổi bằng cách thay dải màu lúc chạy. Bộ đầu tiên gồm 3 thân (trẻ em, người lớn, người già), 6 kiểu tóc, 4 áo, 3 quần/váy và 2 giày.

Hoạt ảnh: đứng, đi, leo cầu thang, ngủ, nấu ăn, học/làm việc, trò chuyện, chuyển đồ.

### 9.3 Phòng

4 loại phòng × 4 mốc hình (cấp 1, 4, 7, 10) = 16 nền phòng, dùng chung một bộ đồ đạc. Các cấp ở giữa thêm một món đồ nhỏ để thấy có thay đổi.

### 9.4 Đổi hình không sửa logic

Code gọi hình theo tên (`room.nho.t1`, `char.adult.walk`) qua một bảng kê. Chưa có file thì vẽ hình tạm bằng code với cùng kích thước.

---

## 10. Các giai đoạn

Cuối mỗi giai đoạn: chạy test, tự chơi thử bằng trình duyệt tự động, kiểm tra console, commit, tóm tắt, chỉ cách chơi thử, rồi dừng chờ bạn.

| GĐ | Nội dung | Xong khi |
|---|---|---|
| 1 | Khung dự án, `CLAUDE.md`, `ASSETS.md`, RNG, đồng hồ, tốc độ, camera, toà nhà khởi đầu (hình tạm và sprite "girl"), lưu/tải/xuất/nhập. **Vẽ mẫu 1 phòng trọ và nhân vật tách lớp để duyệt** | Kéo, zoom, đổi tốc độ được; tải lại trang vẫn còn game |
| 2 | Quảng cáo, ứng viên, hợp đồng, đặt giá, thu chi, hài lòng cơ bản, phá sản, mô phỏng nhanh bản đầu | Chơi trọn 3 năm; đặt giá sai thì thua được, đặt đúng thì có lãi |
| 3 | Xây phòng, nâng cấp, thêm tầng, 4 loại sàn, thang máy | Xây từ 2 phòng lên 8 tầng; không loại sàn nào luôn tốt nhất |
| 4 | Nhân vật nhiều lớp, đủ hoạt ảnh, quan hệ, vòng đời | Mô phỏng 50 năm không hỏng quan hệ; bấm tên xem được mọi người |
| 5 | 34 sự kiện, mùa, thời tiết | Mỗi sự kiện có test chạy đủ mọi lựa chọn |
| 6 | Chọn tỉnh (34 đơn vị, mở 3), nhiều khu trọ, tiện ích, người quản lý | Thêm khu vực mới chỉ bằng JSON; chuyển khu không mất dữ liệu |
| 7 | Cân bằng, hướng dẫn, âm thanh, trau chuốt | Đạt mọi tiêu chí mục 13 của đề bài |

Từ giai đoạn 1 đến 5 dùng một khu vực cố định, nhưng đã đọc từ JSON theo đúng cấu trúc của giai đoạn 6.

### Khu vực dự kiến

| Tỉnh/thành | Khu vực | Khách chính |
|---|---|---|
| Hà Nội | Cầu Giấy; khu công nghiệp Thăng Long; Đống Đa | sinh viên; công nhân; văn phòng |
| Đà Nẵng | Hoà Khánh; Hải Châu; Mỹ An | sinh viên và công nhân; văn phòng; lao động tự do, du lịch |
| TP.HCM | Làng đại học Thủ Đức; khu công nghiệp Sóng Thần; Bình Thạnh | sinh viên; công nhân; văn phòng, gia đình trẻ |

---

## 11. Kiểm thử

- **Test đơn vị:** giá, sổ thu chi, hợp đồng, vòng đời, sự kiện, lưu/tải, seed cho cùng kết quả.
- **Mô phỏng nhanh:** `npm run sim -- --years 50 --runs 20 --seed 1`. Ba kiểu người chơi máy: thận trọng, tham lam, phá giá. In bảng tiền, tỉ lệ kín phòng, hài lòng, dân số.
- **Điều luôn phải đúng, kiểm tra mỗi tuần khi mô phỏng:**
  - quan hệ hai chiều khớp nhau, không ai là cha mẹ của chính mình;
  - mỗi người ở nhiều nhất một phòng, người đã mất không ở phòng nào;
  - không phòng nào quá số người lớn hoặc số con;
  - tiền đầu kỳ + thu − chi = tiền cuối kỳ, tiền cọc đang giữ khớp tổng các hợp đồng;
  - không có số `NaN`, không có phần lẻ dưới một đồng, tiền không âm quá ngưỡng phá sản.

### Rủi ro chính

| Rủi ro | Cách giảm |
|---|---|
| Khối lượng vẽ lớn, nhất là áo quần theo tư thế | Tách lớp, đổi màu, dùng hình tạm; chỉ vẽ hàng loạt sau khi bạn duyệt mẫu |
| Cuối game thừa tiền, hết việc | Khu trọ mới, tu sửa định kỳ, mục tiêu dài hạn |
| Nhiều phòng thì phải bấm quá nhiều | Nút áp dụng tất cả, lọc ứng viên, người quản lý |
| Save vượt dung lượng | Rút gọn người cũ, nén, test trần 2 MB |
