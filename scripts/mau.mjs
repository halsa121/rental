// Dựng bảng mẫu phong cách để chủ dự án duyệt. Chạy: npm run mau → art/mau/
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { createServer } from 'vite';

const OUT = new URL('../art/mau/', import.meta.url);
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });

/** Tấm ghép; `z` là số lần phóng to điểm ảnh. */
function sheet(w, h, background) {
  const png = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h; i++) png.data.writeUInt32BE(background, i * 4);
  const put = (px, x, y, z) => {
    const src = new Uint8Array(px.data.buffer, px.data.byteOffset, px.data.byteLength);
    for (let j = 0; j < px.ph * z; j++) for (let i = 0; i < px.pw * z; i++) {
      const from = (Math.floor(j / z) * px.pw + Math.floor(i / z)) * 4, to = ((y + j) * w + x + i) * 4;
      if (src[from + 3] && x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) png.data.set(src.subarray(from, from + 4), to);
    }
  };
  return { put, save: (name) => writeFileSync(new URL(name, OUT), PNG.sync.write(png)) };
}

try {
  const { paintPerson, POSES } = await server.ssrLoadModule('/art/ve/nguoi.ts');
  const { SAMPLES } = await server.ssrLoadModule('/art/ve/mau-nguoi.ts');
  const { smallRoomLevel1 } = await server.ssrLoadModule('/art/ve/phong-nho.ts');
  mkdirSync(OUT, { recursive: true });
  const room = smallRoomLevel1(), people = Object.values(SAMPLES), BG = 0x96a89cff;

  const board = sheet(1720, 1860, BG);
  board.put(room, 40, 30, 4);
  board.put(room, 40, 760, 4);
  // Phòng có người: 1 đơn vị cảnh = 1 điểm của nhân vật = 8 điểm trên bảng này.
  board.put(paintPerson(people[0], 'idle', 0), 40 + 8 * 48, 760 + 8 * 18, 8);
  board.put(paintPerson(people[1], 'walk', 2), 40 + 8 * 92, 760 + 8 * 18, 8);
  people.forEach((p, i) => {
    board.put(paintPerson(p, 'idle', 0), 20 + i * 430, 1440, 6);
    board.put(paintPerson(p, 'walk', 2), 210 + i * 430, 1440, 6);
  });
  board.save('bang-mau.png');

  // Dải khung hình của từng người: đứng rồi đi.
  for (const [name, p] of Object.entries(SAMPLES)) {
    const frames = Object.entries(POSES).flatMap(([pose, { count }]) => Array.from({ length: count }, (_, f) => paintPerson(p, pose, f)));
    const strip = sheet(44 * frames.length, 70, 0x00000000);
    frames.forEach((f, i) => strip.put(f, i * 44, 0, 1));
    strip.save(`${name}.png`);
  }
} finally {
  await server.close();
}
