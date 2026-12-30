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
  const { smallLevel1, smallLevel5, mediumLevel1 } = await server.ssrLoadModule('/art/ve/phong.ts');
  mkdirSync(OUT, { recursive: true });
  const people = Object.values(SAMPLES), BG = 0x96a89cff;
  const guest = (n, pose, f, x, depth, flip = false) => ({ image: paintPerson(people[n], pose, f), x, depth, flip });
  const rooms = {
    'phong-nho-cap-1': [smallLevel1, [guest(1, 'idle', 0, 54, 74)]],
    'phong-nho-cap-5': [smallLevel5, [guest(1, 'walk', 2, 56, 86), guest(0, 'idle', 0, 31, 66)]],
    'phong-vua-cap-1': [mediumLevel1, [guest(0, 'idle', 0, 84, 62), guest(2, 'walk', 2, 150, 88, true)]],
  };

  // Hàng trên phòng trống, hàng dưới có người; mỗi đơn vị cảnh là 4 điểm trên bảng.
  const board = sheet(1680, 1420, BG);
  Object.entries(rooms).forEach(([name, [paint, guests]], i) => {
    const x = 32 + i * 416, empty = paint(), lived = paint(guests);
    board.put(empty, x, 32, 2); board.put(lived, x, 726, 2);
    const file = sheet(empty.pw, empty.ph, 0x00000000);
    file.put(empty, 0, 0, 1); file.save(`${name}.png`);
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
