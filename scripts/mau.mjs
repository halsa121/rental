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
  const { paintPerson, fitPerson, fullSize, POSES } = await server.ssrLoadModule('/art/ve/nguoi.ts');
  const { SAMPLES } = await server.ssrLoadModule('/art/ve/mau-nguoi.ts');
  const { smallLevel1, smallLevel5, mediumLevel1 } = await server.ssrLoadModule('/art/ve/phong.ts');
  mkdirSync(OUT, { recursive: true });
  const people = Object.values(SAMPLES), BG = 0x96a89cff;
  const guest = (n, pose, f, x, depth, flip = false) => ({ who: fitPerson(people[n], pose, f), x, depth, flip });
  const full = (...a) => fullSize(paintPerson(...a)), asleep = (size, ...who) => who.map((n) => size(people[n], 'sleep', 0));
  const rooms = {
    'phong-nho-cap-1': [smallLevel1, [], asleep(fitPerson, 1)],
    'phong-nho-cap-5': [smallLevel5, [], asleep(fitPerson, 0, 1)],
    'phong-vua-cap-1': [mediumLevel1, [], asleep(fitPerson, 0, 2)],
  };

  // Hàng trên: ban ngày có người đi lại. Hàng dưới: hai người nằm ngủ. Mỗi đơn vị cảnh là 4 điểm trên bảng.
  const board = sheet(1680, 1420, BG), day = { 'phong-nho-cap-1': [guest(1, 'walk', 2, 60, 80)], 'phong-nho-cap-5': [guest(1, 'walk', 2, 58, 84), guest(0, 'idle', 0, 32, 70)], 'phong-vua-cap-1': [guest(0, 'idle', 0, 84, 66), guest(2, 'walk', 2, 150, 88, true)] };
  Object.entries(rooms).forEach(([name, [paint, guests, sleepers]], i) => {
    const x = 32 + i * 416, empty = paint();
    board.put(paint(day[name]), x, 32, 2); board.put(paint(guests, sleepers), x, 726, 2);
    const file = sheet(empty.pw, empty.ph, 0x00000000);
    file.put(empty, 0, 0, 1); file.save(`${name}.png`);
  });
  board.save('bang-mau.png');

  // So cỡ người trên cùng một chiếc giường: cỡ cũ bên trái, cỡ 80% bên phải.
  const compare = sheet(1600, 1392, BG);
  [[full, 0], [fitPerson, 1]].forEach(([size, i]) => compare.put(mediumLevel1([{ who: size(people[1], 'idle', 0), x: 72, depth: 66 }], asleep(size, 0, 2)), 32 + i * 800, 32, 4));
  compare.save('so-co-nguoi.png');

  // Dải khung hình của từng người, cỡ dùng trong game: đứng, đi, ngủ.
  for (const [name, p] of Object.entries(SAMPLES)) {
    const frames = Object.entries(POSES).flatMap(([pose, { count }]) => Array.from({ length: count }, (_, f) => fitPerson(p, pose, f).image)), { pw, ph } = frames[0];
    const strip = sheet(pw * frames.length, ph, 0x00000000);
    frames.forEach((f, i) => strip.put(f, i * pw, 0, 1));
    strip.save(`${name}.png`);
  }
} finally {
  await server.close();
}
