# Quản lý Khu Trọ Việt Nam

Game tycoon kiêm mô phỏng đời sống trên trình duyệt: bắt đầu với hai phòng trọ cũ, xây thành tòa nhà mười tầng, mở chi nhánh khắp cả nước và theo dõi khách thuê lớn lên, yêu nhau, sinh con qua nhiều thế hệ. Toàn bộ đồ họa pixel được vẽ bằng code trên Canvas 2D, không dùng ảnh ngoài.

## Chạy game

```bash
npm install
```

```bash
npm run dev
```

`npm run build` gói cả game vào một file `dist/index.html`, mở trực tiếp bằng trình duyệt là chơi được. `npm test` chạy bộ kiểm thử luật chơi.

## Cách chơi

- Kéo để di chuyển, lăn chuột để lên xuống tầng, Ctrl + lăn hoặc chụm hai ngón để phóng to.
- Phím cách để tạm dừng, phím 1 tới 5 để chỉnh tốc độ, Esc để đóng bảng.
- Bấm vào phòng, nhân vật, cổng, nhà xe, khu rác, khu giặt, thang hoặc ô đất để xem và nâng cấp.
- Game tự lưu vào trình duyệt sau mỗi tuần, có 3 ô lưu.
- Menu Debug nằm trong Cài đặt: dựng tòa 5 tầng, chỉnh cấp, độ đầy nhà xe và khu rác, thời tiết, hoạt cảnh, sự kiện.

## Mã nguồn

| Thư mục | Nội dung |
| --- | --- |
| `src/engine` | Luật chơi thuần, không phụ thuộc giao diện: thời gian, kinh tế, khách thuê, vòng đời, sự kiện |
| `src/data` | Tỉnh thành, kiểu sàn, hạng phòng, nghề nghiệp, tiện ích, mục tiêu |
| `src/renderer` | Vẽ mặt cắt 3 tường, nội thất, nhân vật, hoạt cảnh |
| `src/store` | Trạng thái, lưu và tải, âm thanh |
| `src/ui` | Giao diện React và Tailwind |
| `docs/spec` | Ba bản đặc tả gốc; bản sau được ưu tiên khi khác bản trước |

Phông chữ Tiny5, Handjet và Jersey 15 dùng giấy phép SIL Open Font License.
