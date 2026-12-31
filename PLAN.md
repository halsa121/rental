# PLAN: Game quản lý khu trọ "Khu Trọ"

Trạng thái: **đã duyệt** toàn bộ đề xuất ngày 30/12/2026. Mẫu phòng và nhân vật đã duyệt, cùng lúc thiết kế đổi sang các kiểu sàn và hạng phòng theo tài liệu của chủ dự án. Giai đoạn 1 đến 5 đã duyệt. Giai đoạn 6 xong, chờ chơi thử.
Mọi con số trong tài liệu là số giả lập để chơi, không phải thống kê thật.

- Mục 1: những điều đã chốt, cột "Đề xuất" là phương án được chọn.
- Mục 2: những mặc định đi kèm.
- Mục 3 đến 11: thiết kế chi tiết.

---

## 1. Đã chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Có những kiểu sàn và hạng phòng nào? | 6 kiểu sàn, 6 hạng phòng, xem bên dưới |
| 2 | Xây tầng mới thì được giao mấy phòng? | 2 phòng, các ô còn lại xây dần |
| 3 | Mỗi phòng tối đa mấy người lớn? | 1 đến 3 tuỳ hạng và cấp, xem bên dưới |
| 4 | Nhịp game: một tuần kéo dài bao lâu ở x1? | 6 giây, một năm khoảng 5 phút |
| 5 | Phá sản và mục tiêu dài hạn (mục 7) | như mục 7 |
| 6 | 3 tỉnh/thành đầu tiên, và khu vực dùng cho giai đoạn 1-5? | Hà Nội, Đà Nẵng, TP.HCM; bắt đầu ở Làng đại học Thủ Đức |
| 7 | Chơi trên máy tính hay cả điện thoại? Bạn chơi thử bằng cách nào? | Ưu tiên máy tính; bạn tự chạy `npm run dev` |
| 8 | Code để ở repo nào? | `halsa121/rental` (đang trống, công khai) |
| 9 | Hình lấy từ đâu? | Vẽ bằng code trong `art/ve/`, tự xuất PNG. Không dùng pixelart.studio nữa |

### 6 kiểu sàn

Mỗi tầng có dãy phòng rộng 54 ô sàn (ô 16 × 16), ghép từ các phòng dưới đây. Đầu tầng là cầu thang và 6 ô tiện ích.

| Kiểu sàn | Các phòng, từ cầu thang ra | Hệ số giá xây | Đầu tầng |
|---|---|---|---|
| Sàn 9 phòng | 9 Rất Nhỏ | 0,9 | Khu giặt phơi chung |
| Sàn 6 phòng | 6 Nhỏ | 1,0 | Khu giặt phơi chung |
| Sàn 4 phòng | 2 Nhỏ, 2 Vừa | 1,6 | Khu giặt phơi chung |
| Sàn 3A | 2 Nhỏ+, 1 Lớn | 1,95 | Khu giặt phơi chung |
| Sàn 3B | 1 Nhỏ, 2 To Vừa | 2,15 | Khu giặt phơi chung |
| Sàn 2 phòng | 2 Lớn | 2,5 | Sảnh ban công |

### 6 hạng phòng

| Hạng | Bên trong | Rộng (ô) | Người lớn tối đa | Con tối đa | Giặt phơi |
|---|---|---|---|---|---|
| Phòng Rất Nhỏ | một phòng liền, hình của Phòng Nhỏ ban đầu | 6 | 1, từ cấp 5 (gác lửng) là 2 | 1 | khu chung |
| Phòng Nhỏ | 1 ngủ 1 khách | 9 | 1, từ cấp 5 (giường đôi) là 2 | 1 | khu chung |
| Phòng Nhỏ+ | 1 ngủ 1 khách, rộng hơn | 13,5 | 1, từ cấp 4 (giường đôi) là 2 | 1 | khu chung |
| Phòng Vừa | 2 ngủ 1 khách | 18 | 2 | 1 | riêng |
| Phòng To Vừa | 2 ngủ 1 khách, rộng hơn | 22,5 | 2, từ cấp 5 (sofa) là 3 | 2 | riêng |
| Phòng Lớn | 3 ngủ 1 khách | 27 | 2, từ cấp 4 (sofa) là 3 | 2 | riêng |

- Phòng nào cũng có nhà vệ sinh khép kín.
- Căn từ 2 phòng ngủ trở lên: lúc đầu chỉ phòng ngủ chính đủ đồ, các phòng ngủ phụ để thô ở mọi cấp. Nhà có con dưới 4 tuổi thì kê nôi trong phòng ngủ chính. Con đủ 4 tuổi thì bố mẹ sắm giường, trang trí một phòng ngủ phụ còn trống và con ngủ riêng ở đó. Khách tự mua, chủ trọ không tốn gì. Mỗi lần dọn đến, dọn đi hoặc mua thêm đồ có xe và người khuân tới.
- Khu giặt phơi chung có 10 cấp riêng. Cấp 1 đến 3 lộ thiên nên trời mưa là ướt đồ, từ cấp 4 có mái che.
- Tên từng cấp của mỗi hạng phòng và của khu giặt nằm trong `data/floors.json`. Ở đó `width` là bề ngang (1 bằng 6 ô), `units` là hệ số giá; hai số này độc lập.

### Mở thêm toà nhà

Khu trọ có tối đa 3 toà. Toà A ở giữa có sẵn, mua lô đất bên trái được toà B, bên phải được toà C. Lô mới có ngay tầng trệt; tầng ở, cầu thang, thang máy riêng từng toà, mỗi toà tối đa 8 tầng ở. Cổng, sân, uy tín, quảng cáo và sổ thu chi dùng chung. Tiền thuê đất tính theo số lô. Phòng ở toà mới có chữ đứng trước, ví dụ B201.

---

## 2. Mặc định tôi đã chọn

| Chủ đề | Lựa chọn |
|---|---|
| Phiên bản Phaser | Bản 3.90.0, khoá cứng. npm mặc định cài Phaser 4 nên phải ghi rõ phiên bản. |
| Điểm bắt đầu | 50 triệu vốn, sàn 9 phòng có 3 phòng Rất Nhỏ cấp 1 còn trống, 6 ô chưa xây. Chỉ 2 phòng thì tiền thuê không đủ trả tiền đất ở khu vực đắt. |
| Số tầng tối đa | Mỗi toà 8 tầng ở (tầng 2 đến 9), khai báo trong JSON theo khu vực. |
| Đổi loại sàn | Không đổi được sau khi xây. |
| Giới hạn số con | Áp dụng cho cả khách mới lẫn việc sinh con. Con vẫn tính vào suất "con" tới lúc rời nhà, muộn nhất 25 tuổi. |
| Tiền cọc | Giữ riêng, không tiêu được. Trả lại khi hết hạn, mất khi khách phá hợp đồng. |
| Giá mới | Mỗi phòng có "giá niêm yết", hợp đồng chụp lại giá lúc ký. Sửa giá niêm yết không đụng hợp đồng đang chạy. |
| Ngày đêm | Chỉ để ngắm: mỗi **tháng** trong game hiện thành một ngày trên màn hình, đêm xuống đúng tuần thu tiền. Bản duyệt đầu ghi mỗi tuần một ngày, nhưng ở x4 trời sẽ sáng tối mỗi 1,5 giây, rất chói mắt. Ở x8, x16 bầu trời vẫn chỉ đổi nhanh như x4. |
| Cái chết | Không bao giờ xảy ra với trẻ em. Người mất được báo bằng một dòng tưởng nhớ. |
| Miền Trung | Đề bài chỉ nêu mùa của Bắc và Nam. Đà Nẵng dùng mùa khô và mùa mưa bão. |
| Danh sách tỉnh | Vẫn 34 đơn vị. Đồng Nai thành thành phố trực thuộc trung ương từ 30/4/2026, nên danh sách là 7 thành phố và 27 tỉnh. |
| Font | `VT323` cho số và tiêu đề, `Be Vietnam Pro` cho đoạn chữ dài. Cả hai có bộ chữ tiếng Việt, đóng gói kèm game. |
| Giao diện | HTML/CSS và TypeScript thuần, không dùng React. |
| Lưu game | Đề bài chưa xếp vào giai đoạn nào, tôi đưa vào giai đoạn 1. |
| Quản lý thuê | Thêm mới: thuê người quản lý tự duyệt khách, đăng tin, xử lý sự kiện (mục 5.10). Không có thì phải bấm tay hơn 50 phòng. Làm xong thì cho thuê từ khu trọ đầu tiên, vì một khu ba toà đã có hơn 100 phòng. |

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
    life.json  looks.json  seasons.json  events.json  goals.json
    amenities.json  managers.json
    provinces.json      # 34 tỉnh, thành và ô trên bản đồ
    regions/*.json      # mỗi tỉnh đang mở một file
  src/
    sim/                # logic thuần
      rng.ts  clock.ts  state.ts  commands.ts  tick.ts
      pricing.ts  applicants.ts  contracts.ts  ledger.ts
      building.ts  satisfaction.ts  people.ts  lifecycle.ts  events.ts  manager.ts
      invariants.ts  save.ts
    data/               # đọc và kiểm tra JSON bằng zod
    game/               # Phaser: camera, toà nhà, nhân vật, thời tiết
    ui/                 # bảng biểu HTML
  art/ve/               # nguồn vẽ bằng code
  public/assets/        # PNG + JSON đã xuất
  scripts/              # xuất hình, mô phỏng nhanh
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
  pending: Pending[];              // còn sự kiện chờ quyết định thì đồng hồ dừng
  habits: Record<string, number>;  // sự kiện nào tự xử lý theo cách nào
  goals: GoalProgress[];
}
interface Property {
  id; regionId; areaId; name;
  buildings: Building[];           // tối đa 3, toà giữa đứng đầu
  amenities: Record<AmenityId, number>;          // cấp từng tiện ích đã xây
  manager: { kindId; sign; adId; events }|null;  // các việc đã giao cho quản lý
  reputation: number;                            // 0..100
  activeAds: AdCampaign[]; applicants: Applicant[];
  weather: WeatherId; modifiers: Modifier[];      // dư âm sự kiện, có hạn
}
interface Building { side: 'giua'|'trai'|'phai'; floors: Floor[]; hasElevator: boolean; }
interface Floor { level: number; type: '9'|'6'|'4'|'3A'|'3B'|'2'; slots: (Room|null)[];
  laundryLevel: number|null; }    // cấp khu giặt chung, null khi đầu tầng là sảnh
interface Room {
  id; size: 'ratNho'|'nho'|'nhoRong'|'vua'|'toVua'|'lon';
  level: number;                   // 1..10
  listed: Prices;                  // giá niêm yết
  contract: Contract|null;
}
interface Prices { rent; electricity; water; servicePerPerson; }
interface Contract {
  id; tenantIds: PersonId[]; signerId: PersonId;
  prices: Prices; deposit: number;
  startWeek; endWeek; debt: number; unhappyWeeks: number;
}
interface Person {
  id; name; gender; birthWeek; jobId; income;
  traits: string[]; satisfaction: number; look: string;   // tên bộ hình
  status: 'dangO'|'daChuyenDi'|'daMat'|'nguoiNgoai';
  leftWeek: number|null;           // tuần rời đi hoặc qua đời
  partner: { id; married: boolean; since }|null;
  parentIds: PersonId[]; childIds: PersonId[];
  history: LifeEvent[];            // tiểu sử: tuần và câu kể
}
```

**Dung lượng save.** Trình duyệt thường chỉ cho localStorage khoảng 5 MB, mà 50 năm có thể sinh ra hàng nghìn người. Người đã rời đi quá 10 năm thì xoá, trừ người trong hai đời gần nhất với ai đó đang ở hoặc đang hỏi phòng. Người thân còn hiện trong hồ sơ thì luôn bấm vào xem được. Đo được 25-95 KB sau 50 năm (đã nén), test đặt trần 2 MB.

**Nhiều khu trọ.** Mọi khu chạy cùng lúc trong một `GameState`; chuyển khu chỉ đổi khu đang xem ở giao diện (`session.view`), không chép hay nạp lại dữ liệu nên không có gì để mất. Mỗi tháng trong sổ ghi thêm phần thu chi của từng khu (`shares`).

---

## 5. Công thức kinh tế

### 5.1 Giá hợp lý của một phòng

`Giá hợp lý = Giá nền khu vực × Cỡ phòng × Cấp × Giặt phơi × Tầng × Tiện ích × Mùa`

| Hạng phòng | Hệ số cỡ | Mỗi cấp thêm |
|---|---|---|
| Phòng Rất Nhỏ | 0,7 | 11% |
| Phòng Nhỏ | 1,0 | 12% |
| Phòng Nhỏ+ | 1,5 | 13% |
| Phòng Vừa | 2,0 | 15% |
| Phòng To Vừa | 2,5 | 17% |
| Phòng Lớn | 3,0 | 18% |

Cùng cấp, cùng tầng thì mỗi hạng phòng một mặt bằng riêng, phòng rộng hơn luôn đắt hơn. Bảng đặt giá liệt kê đủ sáu hạng, đổi giá được cho một phòng, mọi phòng cùng hạng hoặc mọi phòng.

- Hệ số cấp: `1 + (cấp − 1) × mức tăng`.
- Tầng: từ tầng 4 trở lên không có thang máy, mỗi tầng giảm 4%. Có thang máy thì không giảm.
- Giặt phơi riêng trong phòng: cộng 8%.
- Tiện ích: tối đa cộng 15%, gồm cả cấp của khu giặt phơi chung.
- Giá nền mẫu: 1,8 triệu/tháng cho phòng nhỏ cấp 1 ở Làng đại học Thủ Đức.

### 5.2 Khách quyết định thuê

- `r = tổng chi phí tháng (thuê, điện, nước, dịch vụ) ÷ tổng chi phí hợp lý`.
- Xác suất nhận thuê: `1 / (1 + e^(8 × (r − 1,1)))`.

| r | 0,9 | 1,0 | 1,1 | 1,3 |
|---|---|---|---|---|
| Nhận thuê | 83% | 69% | 50% | 17% |

- Phần `r` vượt quá 1 được nhân lên trước khi tính: theo mức cạnh tranh của khu vực, và theo hạng phòng. Phòng nhỏ dễ bị chê đắt hơn vì thêm chút tiền là thuê được phòng rộng hơn:

| Rất Nhỏ | Nhỏ | Nhỏ+ | Vừa | To Vừa | Lớn |
|---|---|---|---|---|---|
| ×1,7 | ×1,5 | ×1,3 | ×1,15 | ×1,05 | ×1 |

- **Chê đắt thì bỏ đi.** Khả năng bỏ đi là `(r sau khi nhân − 1,05) × 2`, tối đa 90%. Xét ở hai chỗ: khách vừa từ chối lời mời, và mỗi tuần với khách đang chờ khi mọi phòng hợp với họ đều niêm yết đắt. Giá đúng mặt bằng thì không ai bỏ đi vì giá.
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

- Xây một phòng: 15 triệu × (hệ số cỡ)^0,8.
- Nâng cấp phòng lên cấp kế: 7 triệu × hệ số cỡ × 1,22^(cấp − 1).
- Nâng cấp khu giặt phơi chung: 3 triệu × 1,25^(cấp − 1), lợi cho mọi phòng nhỏ của tầng. Cấp 1 đủ chỗ cho 2 phòng, cấp 7 đủ cho 6, cấp 10 đủ cho 9; phòng thừa ra phải chờ lượt nên kém vui.
- Tầng mới: 90 triệu × hệ số sàn × 1,25^(số tầng ở đã có − 1), giao sẵn 2 phòng. Mức 120 triệu của kế hoạch đầu làm nhịp chơi quá chậm.
- Lô đất bên cạnh: 250 triệu, có sẵn tầng trệt, thêm 2 triệu tiền thuê đất mỗi tháng. Tầng của toà mới tính giá lại từ đầu nên rẻ hơn xây tiếp lên cao ở toà cũ.
- Thang máy: 80 triệu, thêm 20 triệu cho mỗi tầng ở; bảo trì 500.000đ cộng 150.000đ mỗi tầng một tháng. Không có thang máy thì từ tầng 4 trở lên mỗi tầng rẻ đi 4%, người già và nhà có con nhỏ ngại thuê.

| Kiểu sàn | Xây đủ phòng | Tổng thuê cấp 1 | Tổng thuê cấp 10 |
|---|---|---|---|
| 9 phòng | 160 triệu | 11,3 triệu | 24,4 triệu |
| 6 phòng | 150 triệu | 10,8 triệu | 24,3 triệu |
| 4 phòng | 196 triệu | 11,4 triệu | 26,4 triệu |
| 3A | 212 triệu | 11,2 triệu | 27,9 triệu |
| 3B | 225 triệu | 11,5 triệu | 28,6 triệu |
| 2 phòng | 225 triệu | 11,7 triệu | 30,6 triệu |

Giá xây tính cho tầng ở thứ hai, đã gồm 2 phòng được giao sẵn. Sàn ít phòng tốn hơn lúc đầu, nhưng về sau thu được nhiều hơn. Người chơi phải chọn giữa lãi sớm và trần cao.

### 5.5 Nhịp tiến triển dự kiến

Kết quả `npm run sim -- --xay --years 20 --runs 6`: người chơi máy đặt đúng giá, có tiền là xây hoặc nâng cấp, đã có vòng đời, thời tiết và sự kiện.

| Cách xây | Tầng ở thứ hai | Toà thứ hai | Đủ 8 tầng | Mọi thứ cấp 10 | Lãi tháng năm 20 | Tiền cuối |
|---|---|---|---|---|---|---|
| Toàn sàn 9 phòng | năm 2,8 |  | chưa, 4,8 tầng |  | 89 triệu | 7,9 tỷ |
| Toàn sàn 6 phòng | năm 2,9 |  | năm 9,4 | năm 12,9 | 192 triệu | 15,9 tỷ |
| Toàn sàn 4 phòng | năm 3,6 |  | năm 9,4 | năm 12,5 | 208 triệu | 18,4 tỷ |
| Toàn sàn 3A | năm 4,0 |  | năm 10,8 | năm 13,2 | 218 triệu | 17,6 tỷ |
| Toàn sàn 3B | năm 4,1 |  | năm 11,1 | năm 13,1 | 223 triệu | 18,3 tỷ |
| Toàn sàn 2 phòng | năm 4,5 |  | năm 11,7 | năm 13,3 | 231 triệu | 18,6 tỷ |
| Pha trộn, một toà | năm 2,9 |  | năm 10,5 | năm 12,6 | 219 triệu | 19,3 tỷ |
| Pha trộn, mở cả ba toà | năm 2,9 | năm 5,2 | năm 16,5 | năm 17,3 | 529 triệu | 17,2 tỷ |

Không kiểu nào tốt nhất ở mọi mặt: sàn 9 phòng lên tầng sớm nhất, sàn 4 và 6 phòng đủ tầng sớm nhất, sàn 2 phòng và 3B lãi cuối cao nhất trong một toà. Xây toàn một cỡ phòng thì khách cỡ đó cạn dần: sàn 9 phòng kín 83%, sàn 6 phòng 89%, các kiểu khác 97%. Vì vậy sàn 9 phòng hợp để khởi đầu ít vốn, không hợp để xây cả toà.

Ba toà lãi hơn gấp đôi một toà, và phải tới khoảng năm 17 mới xây hết.

Từ giai đoạn 6 có thêm hai cách chơi: mở đủ tiện ích thì năm 20 lãi khoảng 670 triệu mỗi tháng, mở ba khu trọ thì khoảng 1 tỷ với 9 toà và vẫn còn chỗ để xây. Vì vậy có khu trọ mới thì năm 20 chưa hết việc.

Bảng trên đo lại sau khi giãn sự kiện (mục 8), ván bắt đầu bằng 3 phòng Rất Nhỏ và khách biết chê đắt bỏ đi. Ở giai đoạn 7 chạy 50 năm (`--years 50 --runs 2`) thì không ván nào sai dữ liệu hay phá sản, nhưng cách mở ba khu trọ xây xong mọi thứ ở khoảng năm 22. Từ đó tiền chỉ tăng thêm, người chơi còn mục tiêu kỷ niệm và chuyện của xóm để theo dõi.

### 5.6 Mức hài lòng (0-100)

Mức hướng tới = 60, cộng trừ các khoản sau, rồi mỗi tuần dịch 25% về phía đó:

| Yếu tố | Ảnh hưởng |
|---|---|
| Giá so với giá hợp lý | −25 đến +10 |
| Cấp phòng so với kỳ vọng | −15 đến +15 |
| Tiện ích, cấp khu giặt phơi chung | 0 đến +15 |
| Đồ phơi bị ướt mưa (khu giặt dưới cấp 4) | 0 đến −5 |
| Đông người | 0 đến −10 |
| Tầng cao không thang máy (người già, con nhỏ) | −3 mỗi tầng từ tầng 4 |
| Có bố mẹ, con cái hoặc người yêu ở phòng khác trong xóm | +4 |
| Dư âm sự kiện, gồm cả hư hỏng chưa sửa | −20 đến +10 |

- Dưới 45: phàn nàn. Dưới 35 suốt 4 tuần: mỗi tuần 10% khả năng bỏ đi.
- Hết hạn: xác suất gia hạn là `(hài lòng − 30) ÷ 50`, giới hạn từ 5% đến 95%.

### 5.7 Thứ tự xử lý mỗi tuần

1. Tuần vừa qua: ghi điện nước, hài lòng, khách buồn bỏ đi, danh tiếng.
2. Nếu là tuần thứ 4: thu tiền, trả chi phí, trả góp, xét phá sản, sang trang sổ mới, xoá hồ sơ người lạ đã đi quá 10 năm.
3. Tuần mới: vòng đời của từng người, hết hạn và gia hạn hợp đồng, khách cũ bỏ đi, khách mới tới hỏi.

Thời tiết đổi ở đầu bước 3, sự kiện xét ở cuối bước 3. Còn sự kiện chờ quyết định thì không chạy tuần mới.

### 5.8 Tiền thuê đất, vay và phá sản

- **Tiền thuê đất: 2 triệu mỗi tháng** ở Làng đại học Thủ Đức, khai báo theo khu vực. Thêm ở giai đoạn 2: nếu không có khoản cố định này thì phòng trống gần như không tốn gì, và không cách nào thua trong 3 năm.
- Âm tiền 3 lần chốt tháng liên tiếp, hoặc nợ quá mức doanh thu 3 tháng (ít nhất 20 triệu) thì phá sản. Sau đó mở ván mới, nhập file lưu, hoặc chơi tiếp không tính thua.
- Vay gia đình 30 triệu, một lần, chỉ khi đang âm tiền; trả góp 12 tháng không lãi.
- Chủ trọ chấm dứt hợp đồng sớm thì đền một khoản bằng tiền cọc (không có cọc thì một tháng tiền thuê), trừ khi khách nợ từ 2 tháng.
- Giá trong khoảng hợp lý thì mỗi đợt quảng cáo mất tiền luôn có ít nhất một người hỏi. Tin hết hạn mà không còn khách thì game báo và dừng.
- Khách nghe tối đa 2 lời mời, chê đắt thì có thể đi ngay từ lần đầu. Mỗi tháng tiền cọc thêm hoặc bớt so với 1 tháng tính như giá tăng hoặc giảm 4%, sai thời hạn khách muốn tính như tăng 5%.

Kết quả `npm run sim -- --years 3 --runs 50`, từ 3 phòng Rất Nhỏ trống và 50 triệu:

| Người chơi máy | Giá thuê | Phá sản | Lãi mỗi tháng | Kín phòng |
|---|---|---|---|---|
| Thận trọng | 95% | 0% | 1,4 triệu | 95% |
| Đúng giá | 100% | 0% | 1,5 triệu | 95% |
| Hơi cao | 112% | 0% | 1,1 triệu | 81% |
| Tham lam | 150% | 100%, khoảng năm thứ 2 | −3,6 triệu | 0% |
| Phá giá | 40% | 0% | −0,9 triệu | 96% |
| Bỏ mặc phòng trống | | 100%, khoảng năm thứ 3 | −2,2 triệu | 0% |

Khởi đầu toàn phòng Rất Nhỏ nên đòi cao hơn mặt bằng thì khách bỏ đi, phòng trống nhiều hơn và lãi kém giá đúng.

### 5.9 Khu vực và khu trọ mới

Khu vực khác nhau ở giá nền, nhu cầu, tỉ lệ từng nhóm khách, thu nhập, cạnh tranh, giá đất, giá xây, tiền thuê đất, số tầng và những thứ gần đó. Tất cả nằm trong `data/regions/<tỉnh>.json`.

- **Cạnh tranh** làm khách nhạy với giá hơn: phần chênh lệch so với giá hợp lý được nhân lên trước khi tính xác suất thuê.
- **Mở khu trọ mới** = tiền đất + 60 triệu giấy tờ và xây tầng đầu, khu sau đắt hơn khu trước 60%. Mỗi khu vực mở được một khu trọ, có sẵn một tầng với 3 phòng Rất Nhỏ. Tiền dùng chung; khách, danh tiếng, thời tiết, tiện ích thì riêng.

Kết quả `npm run sim -- --khu-vuc --years 3 --runs 30`, đặt đúng giá từ 3 phòng Rất Nhỏ: cả chín khu lãi 0,9-1,6 triệu mỗi tháng và không ván nào phá sản, nên chọn khu nào để bắt đầu cũng được.

### 5.10 Tiện ích và người quản lý

Mỗi khu trọ xây được 5 tiện ích, mỗi thứ 3 cấp, số liệu ở `data/amenities.json`. Quán ăn, tạp hoá, giặt ủi là ba căn nhà riêng ngoài hàng rào, bên trái cổng, có lối vào từ vỉa hè. Tầng trệt chỉ để xe và giữ xe. Sân chơi ở trong sân. Mua lô đất bên trái thì dãy quán dời ra sau toà mới.

`Thu mỗi tháng = số người ở × mức mua + khách ngoài × hệ số nơi ở gần × nhu cầu khu vực`

| Tiện ích | Xây lần đầu | Ai vui hơn | Ghi chú |
|---|---|---|---|
| Quán ăn | 45 triệu | mọi phòng | đông hơn nếu gần trường, khu công nghiệp |
| Tạp hoá | 35 triệu | mọi phòng | vắng hơn nếu gần chợ, siêu thị |
| Giặt ủi | 30 triệu | phòng giặt chung | từ cấp 2 thì mưa không ướt đồ |
| Bãi xe | 25 triệu | mọi phòng | từ cấp 2 không mất xe |
| Sân chơi | 20 triệu | nhà có trẻ em | không thu tiền |

Tiện ích cộng tối đa 15 điểm hài lòng, và nâng nhẹ giá thuê hợp lý.

| Quản lý | Tiền mỗi tháng | Mời khách mỗi tuần | Xử lý sự kiện |
|---|---|---|---|
| Người quen | 3,5 triệu | 1 nhóm | không |
| Lành nghề | 8 triệu | 4 nhóm | có |
| Công ty | 2,5 triệu và 7% tiền phòng | 6 nhóm | có |

Quản lý ký theo giá niêm yết. Việc nào đã giao thì game không dừng lại hỏi. Người chơi vẫn đặt giá, xây, và xem được mọi thứ.

---

## 6. Vòng đời

Xác suất ghi theo năm, đổi sang tuần bằng `1 − (1 − P)^(1/48)`.

| Sự kiện | Xác suất mỗi năm | Điều kiện |
|---|---|---|
| Yêu | 25% | 18-45 tuổi, độc thân. 70% là người cùng xóm khác phòng, chênh nhau tối đa 10 tuổi, không phải họ hàng; còn lại là người ngoài |
| Kết hôn | 30% | Yêu ít nhất 1 năm, cả hai từ 20 tuổi |
| Sinh con | 25% | Đã kết hôn, ở cùng phòng, mẹ 20-42 tuổi, còn suất con, cách lần trước ít nhất 1 năm |
| Con ra ở riêng | 25% | Từ 18 tuổi, chậm nhất 25 tuổi |
| Đổi việc | 12% | Người đi làm. Thu nhập đổi −15% đến +30% |
| Qua đời | 1% ở tuổi 60, 2,5% ở 70, 7% ở 80, 18% ở 90 | Từ 60 tuổi |

- Tuổi: 0-5 ở nhà, 6-17 đi học, 18 tuổi thì 60% học tiếp tới 22, còn lại đi làm. Nghỉ hưu ở 65, thu nhập còn 70%.
- Hình đổi theo lứa tuổi và giữ màu da: em bé, trẻ em, thiếu niên, người lớn, người già. Số liệu ở `data/life.json`, hình ở `data/looks.json`.
- Cưới xong thì về phòng của một trong hai nếu đủ chỗ, chọn phòng to hơn. Không đủ thì xin thuê phòng khác trong xóm.
- Đôi mới cưới cần phòng, và một nửa số con ra riêng: còn phòng trống hợp thì đứng đầu hàng chờ duyệt, hết phòng hoặc bị từ chối thì rời đi.
- Bạn bè: 2 đến 3 người bạn cùng thuê một phòng. Người ở một mình, dưới 40 tuổi, phòng còn chỗ thì mỗi năm có 40% rủ một người bạn về ở chung. Hàng xóm chênh nhau tối đa 10 tuổi có thể kết bạn, mỗi người tối đa 4 bạn. Ở chung với bạn, có bạn trong xóm thì hài lòng hơn.
- Yêu, cưới, sinh con làm vui thêm 5, 12, 10 điểm. Có người thân qua đời thì buồn đi 20 điểm.
- Người ký hợp đồng qua đời: hợp đồng chuyển cho người lớn còn lại trong phòng. Nếu chỉ còn trẻ em, họ hàng đón về và phòng trả lại.
- Khách hài lòng ở lại lâu, vì chỉ khi đó người chơi mới thấy một gia đình lớn lên.

---

## 7. Thua, mục tiêu và chơi lâu dài

**Phá sản.** Tiền được phép âm. Thua khi xảy ra một trong hai:
- tiền âm ở 3 lần chốt tháng liên tiếp;
- nợ vượt 3 tháng doanh thu trung bình (mức sàn 20 triệu).

Lần đầu tiền âm, game báo rõ còn mấy tháng và cho một lần duy nhất **vay gia đình 30 triệu**, trả góp 12 tháng không lãi. Thua xong có thể tải lại save hoặc chơi tiếp ở chế độ tự do, không có phá sản.

**Mục tiêu.** 15 mục tiêu ở `data/goals.json`, xét mỗi tuần. Không bắt buộc, đạt thì có huy hiệu và thưởng nhỏ (2 đến 100 triệu). Tài sản là tiền mặt cộng tiền đã bỏ ra xây dựng:

| Chặng | Mục tiêu |
|---|---|
| Đầu | Lấp đầy 6 phòng; lãi 10 triệu/tháng; xây tầng ở thứ hai |
| Giữa | Có thang máy; phòng cấp 10 đầu tiên; hài lòng trung bình trên 80 suốt 1 năm; mở tiện ích đầu tiên |
| Dài | 8 tầng kín khách; 3 khu trọ ở 3 tỉnh; tài sản 10 tỷ; danh tiếng 95 |
| Kỷ niệm | Đứa trẻ đầu tiên chào đời; em bé lớn lên trong xóm quay lại thuê phòng; một gia đình ở 3 thế hệ; một khách ở 20 năm |

Người chơi máy đạt vào khoảng (40 năm, 3 ván mỗi cách xây):

| Mục tiêu | Năm đạt |
|---|---|
| Lãi 10 triệu, sáu phòng có người, lên tầng | 1 đến 3 |
| Tiện ích đầu tiên | 3 đến 4 |
| Em bé đầu tiên | 5 đến 11 |
| Cả xóm vui một năm | 8 đến 10 |
| Danh tiếng 95 (chỉ khi có tiện ích) | 9 đến 11 |
| Thang máy, tài sản 10 tỷ, phòng cấp 10, ba tỉnh | 7 đến 15 |
| Toà 8 tầng kín khách | 10 đến 27 |
| Khách ở 20 năm, ba thế hệ | 20 đến 39 |
| Em bé quay lại thuê phòng | từ 31, nhiều ván chưa gặp trong 40 năm |

---

## 8. Sự kiện

Mỗi sự kiện là một mục trong `data/events.json`, thêm mới không phải sửa code:

```json
{
  "id": "hong-ong-nuoc", "group": "hu-hong", "title": "Hỏng ống nước",
  "text": "Ống nước phòng {phong} vỡ, nước chảy ra tận hành lang.",
  "weeklyChance": 0.015, "cooldownWeeks": 10, "room": {},
  "choices": [
    { "label": "Gọi thợ ngay", "result": "Thợ thay ống mới trong một buổi.",
      "effects": [{ "type": "cash", "value": -0.18, "per": "rent" }] },
    { "label": "Tự sửa", "effects": [{ "type": "gamble", "chance": 0.55,
        "win": { "text": "...", "effects": [] }, "lose": { "text": "...", "effects": [] } }] }
  ]
}
```

- **Điều kiện:** tháng, tuần trong năm, thời tiết, số khách, phòng (đang nợ, tầng trên cùng, dùng khu giặt chung, còn chỗ cho người lớn...), toà nhà có thang máy, giá điện.
- **Hậu quả:** tiền (một lần, hoặc nhân theo số phòng, số người, số tầng, số toà, tiền nhà của phòng đó), vui buồn ngay, vui buồn kéo dài mấy tuần, uy tín, lượng khách hỏi, nợ, trả phòng, thêm người ở, việc làm, may rủi.
- Số tiền tính theo quy mô khu trọ, nên khu lớn thì sự cố cũng tốn hơn.
- Hai sự kiện cách nhau ít nhất 8 tuần, tính chung mọi khu trọ, 8 tuần đầu chưa có. Chạy nhanh thì nghỉ lâu hơn: ít nhất 12 giây thật giữa hai sự kiện, tức 32 tuần ở x16.
- Vừa tự dừng xong thì trong 5 giây thật, khách tới hỏi phòng chỉ báo tin, không dừng thêm lần nữa. Cách nào không đủ tiền thì không chọn được, và luôn có ít nhất một cách không phải bỏ tiền ngay.
- Còn sự kiện chưa quyết định thì thời gian đứng yên. Người chơi có thể dặn "lần sau tự làm như vậy", muốn đổi thì vào bảng Tin tức. Không đủ tiền làm theo lời dặn thì game hỏi lại.
- Chữ trên hộp thoại ghi rõ được mất của từng cách, cách may rủi ghi cả tỉ lệ.

Danh sách 34 sự kiện:

- **Hư hỏng (7):** cúp điện, hỏng ống nước, chập điện, tắc cống, dột mái tôn, hỏng máy bơm, thang máy kẹt.
- **Thời tiết (5):** ngập mùa mưa, bão, nắng nóng, rét đậm, nồm ẩm.
- **Khách thuê (9):** trễ tiền nhà, ồn ào ban đêm, cãi nhau, mất việc, nuôi thú cưng, xin ở ghép, làm mất chìa khoá, xin trả phòng sớm, đỗ đại học.
- **An ninh (3):** mất xe, người lạ vào xóm, trộm đồ phơi.
- **Chính quyền (4):** kiểm tra phòng cháy chữa cháy, kiểm tra tạm trú, kiểm tra giá điện, làm đường trước cổng.
- **Xóm trọ (6):** liên hoan cuối năm, về quê ăn Tết, mèo hoang vào xóm, xe hàng rong, đám cưới trong xóm, bóng đá đêm chung kết.

Đo bằng người chơi máy: 4 đến 5 sự kiện mỗi năm (trước khi giãn là 11 đến 16). Rét đậm và nồm ẩm chỉ có ở miền Bắc. Tin nhỏ chỉ hiện ở góc phải màn hình, không dừng game.

### Mùa và thời tiết

Khai báo ở `data/seasons.json`. Miền Bắc có bốn mùa, miền Trung có mùa khô và mùa mưa bão, miền Nam có mùa khô (tháng 12 đến 4) và mùa mưa (tháng 5 đến 11). Mỗi tuần có một kiểu trời: đẹp, âm u, nắng nóng, mưa, mưa to, bão, rét đậm, nồm ẩm. Trời nóng và rét tốn điện hơn 12%, cộng thêm hệ số theo tháng của từng tỉnh. Mưa và nồm làm ướt đồ ở khu giặt chung dưới cấp 4. Nhu cầu thuê theo tháng nằm ở file từng tỉnh.

---

## 9. Hình ảnh

### 9.1 Khung toà nhà

Nhìn chếch từ trên xuống. Đơn vị là đơn vị cảnh, 16 đơn vị bằng một ô sàn, mỗi đơn vị có 2 × 2 điểm ảnh.

| Phần | Kích thước |
|---|---|
| Rất Nhỏ / Nhỏ / Nhỏ+ / Vừa / To Vừa / Lớn | rộng 96 / 144 / 216 / 288 / 360 / 432 |
| Chiều cao một tầng | 208: tường sau 70, sàn sâu 96 (6 ô), hành lang trước 32 (2 ô), mặt tấm sàn 10 |
| Đầu tầng | 96 (6 ô): cầu thang 40, còn lại là khu giặt phơi hoặc sảnh |
| Bề ngang toà nhà | 960, dãy phòng 864 |
| Tháp thang máy | 48, sát hồi trái |
| Sân và cổng | 360, nằm giữa toà B và toà A |

- Tầng trệt để xe, tầng ở đầu tiên là tầng 2.
- Khách đi dọc hành lang phía trước rồi bước vào phòng mình.
- Zoom x1, x2, x4. Ở x2 mỗi điểm ảnh của hình đúng bằng một điểm trên màn hình.

### 9.2 Nhân vật

Dùng bộ vẽ của repo `halsa121/school`, thu còn 80% để hai người nằm vừa giường đôi. Giai đoạn 1 đã có đứng, đi, ngủ, lên xuống cầu thang, ngồi, cùng 20 người từ trẻ em tới người già và cảnh phố có khách qua đường, xe cộ, hàng rong. Giai đoạn 4 đã nâng lên 60 người đủ lứa tuổi và ba màu da, thêm nấu ăn, học và làm việc, xem tivi, trò chuyện, bê thùng chuyển đồ, bê giỏ đi giặt, phơi đồ. Chi tiết ở `ASSETS.md`.

### 9.3 Phòng

6 hạng × 10 cấp = 60 hình, thêm 10 cấp của khu giặt phơi chung. Các cấp dùng chung bộ đồ đạc trong `art/ve/do-dac.ts` và `art/ve/noi-that.ts`, mỗi cấp thêm hoặc thay vài món theo lộ trình trong tài liệu. Đã vẽ đủ. Nôi và phòng con (ba kiểu trang trí) là miếng hình đặt chồng lên hình phòng.

Căn chia phòng vẽ ở `art/ve/can-ho.ts`: phòng ngủ là phòng kín có tường trước cắt thấp để nhìn vào, cửa mở ra lối đi ở mép trước, lối đi dẫn tới phòng khách và cửa ra hành lang.

Phòng chưa có khách dùng bản riêng: bỏ đồ khách mang tới, chỉ còn đồ gắn liền, cây chổi và biển "Cho thuê".

### 9.4 Tiện ích

5 loại × 3 cấp = 15 hình, vẽ ở `art/ve/tien-ich.ts`. Mỗi quán là một căn nhà một tầng nhìn vào được bên trong: cấp 1 mái tôn, cấp 2 mái ngói và mái hiên sọc, cấp 3 mặt tiền xây có biển đèn. Chưa mở thì là mặt bằng trống có biển, bấm vào để mở. Giữa các quán là hẻm nhỏ có giàn hoa, chậu cây, đồ của quán; tường hông ngăn dãy quán với sân khu trọ. Bãi xe là hình trong suốt đặt đè lên gian để xe, cấp càng cao càng nhiều xe gửi. Có người bán, khách ngồi ăn, người trong xóm ghé vào, trẻ con ra sân chơi.

### 9.5 Đổi hình không sửa logic

Code gọi hình theo tên (`phong-nho-1`, `giat-phoi-1`) qua bảng kê `manifest.json`. Cấp nào chưa vẽ thì dùng hình của cấp gần nhất bên dưới.

---

## 10. Các giai đoạn

Cuối mỗi giai đoạn: chạy test, tự chơi thử bằng trình duyệt tự động, kiểm tra console, commit, tóm tắt, chỉ cách chơi thử, rồi dừng chờ bạn.

| GĐ | Nội dung | Xong khi |
|---|---|---|
| 1 | Khung dự án, `CLAUDE.md`, `ASSETS.md`, RNG, đồng hồ, tốc độ, camera, toà nhà khởi đầu, lưu/tải/xuất/nhập. Mẫu phòng và nhân vật để duyệt, rồi đưa hình đã duyệt vào game | Kéo, zoom, đổi tốc độ được; tải lại trang vẫn còn game |
| 2 | Quảng cáo, ứng viên, hợp đồng, đặt giá, thu chi, hài lòng cơ bản, phá sản, mô phỏng nhanh bản đầu, hình phòng trống | Chơi trọn 3 năm; đặt giá sai thì thua được, đặt đúng thì có lãi |
| 3 | Xây phòng, nâng cấp phòng và khu giặt phơi chung, hộp thoại xây tầng với 5 thẻ kiểu sàn, thang máy, thanh trượt cấp 1-10 trong menu gỡ lỗi, hình các cấp còn lại | Xây từ mấy phòng đầu lên 8 tầng; không loại sàn nào luôn tốt nhất |
| 4 | Nhân vật đa dạng, đủ hoạt ảnh kể cả mang đồ ra giặt phơi, quan hệ, vòng đời | Mô phỏng 50 năm không hỏng quan hệ; bấm tên xem được mọi người |
| 5 | 34 sự kiện, mùa, thời tiết, mưa làm ướt đồ phơi | Mỗi sự kiện có test chạy đủ mọi lựa chọn |
| 6 | Chọn tỉnh (34 đơn vị, mở 3), nhiều khu trọ, tiện ích, người quản lý | Thêm khu vực mới chỉ bằng JSON; chuyển khu không mất dữ liệu |
| 7 | Cân bằng, hướng dẫn, âm thanh, trau chuốt | Đạt mọi tiêu chí mục 13 của đề bài |

### Khu vực đang mở

| Tỉnh/thành | Khu vực | Khách chính |
|---|---|---|
| Hà Nội | Cầu Giấy; khu công nghiệp Thăng Long; Đống Đa | sinh viên; công nhân; văn phòng |
| Đà Nẵng | Hoà Khánh; Hải Châu; Mỹ An | sinh viên và công nhân; văn phòng; lao động tự do, du lịch |
| TP.HCM | Làng đại học Thủ Đức; khu công nghiệp Sóng Thần; Bình Thạnh | sinh viên; công nhân; văn phòng, gia đình trẻ |

---

## 11. Kiểm thử

- **Test đơn vị:** giá, sổ thu chi, hợp đồng, vòng đời, sự kiện, lưu/tải, seed cho cùng kết quả.
- **Mô phỏng nhanh:** `npm run sim -- --years 3 --runs 50 --seed 1`, thêm `--toa` để thử toà 6 tầng, `--xay` để so cách xây, `--khu-vuc` để so các khu vực. Sáu kiểu người chơi máy trong `scripts/bot.ts`. In bảng tiền, tỉ lệ kín phòng, hài lòng, dân số.
- **Điều luôn phải đúng, kiểm tra mỗi tuần khi mô phỏng:**
  - quan hệ hai chiều khớp nhau, không ai là cha mẹ của chính mình;
  - mỗi người ở nhiều nhất một phòng, người đã mất không ở phòng nào;
  - không phòng nào quá số người lớn hoặc số con;
  - tiền đầu kỳ + thu − chi = tiền cuối kỳ, tiền cọc đang giữ khớp tổng các hợp đồng;
  - không có số `NaN`, không có phần lẻ dưới một đồng, tiền không âm quá ngưỡng phá sản.

### Rủi ro chính

| Rủi ro | Cách giảm |
|---|---|
| Khối lượng vẽ lớn: 50 hình phòng, 10 hình khu giặt | Dùng chung bộ đồ đạc; cấp chưa vẽ mượn hình cấp dưới; chỉ vẽ hàng loạt sau khi bạn duyệt mẫu |
| Cuối game thừa tiền, hết việc | Khu trọ mới, mục tiêu dài hạn. Tu sửa định kỳ chưa làm: từ khoảng năm 22 vẫn thừa tiền, xem mục 5.5 |
| Nhiều phòng thì phải bấm quá nhiều | Nút áp dụng tất cả, lọc ứng viên, người quản lý |
| Save vượt dung lượng | Rút gọn người cũ, nén, test trần 2 MB |
