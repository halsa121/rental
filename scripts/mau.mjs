// Dựng bảng mẫu các hạng phòng để chủ dự án duyệt. Chạy: npm run mau → art/mau/
import { mkdirSync } from 'node:fs';
import { sheet, withArt } from './nap-ve.mjs';

const OUT = new URL('../art/mau/', import.meta.url);
const LEVELS = [1, 5, 10], GAP = 24;

await withArt(async (load) => {
  const { paintRoom } = await load('phong-cap');
  mkdirSync(OUT, { recursive: true });
  // Mỗi hàng một hạng phòng, từ trái sang phải là cấp 1, 5 và 10
  const rows = ['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon'].map((size) => LEVELS.map((level) => paintRoom(size, level)));
  const width = Math.max(...rows.map((row) => row.reduce((sum, px) => sum + px.pw + GAP, GAP)));
  const board = sheet(width, rows.reduce((sum, [px]) => sum + px.ph + GAP, GAP), 0x96a89cff);
  let y = GAP;
  for (const row of rows) {
    let x = GAP;
    for (const px of row) { board.put(px, x, y); x += px.pw + GAP; }
    y += row[0].ph + GAP;
  }
  board.save(new URL('bang-mau.png', OUT));
});
