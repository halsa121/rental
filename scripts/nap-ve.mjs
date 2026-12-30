// Nạp nguồn vẽ TypeScript trong art/ve bằng Vite, và ghi hình ra PNG.
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { createServer } from 'vite';

/** Gọi `run(load)`; `load('phong')` trả về các hàm trong art/ve/phong.ts. */
export async function withArt(run) {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
  try {
    await run((name) => server.ssrLoadModule(`/art/ve/${name}.ts`));
  } finally {
    await server.close();
  }
}

/** Tấm ghép w × h điểm ảnh, `background` dạng 0xRRGGBBAA; `z` là số lần phóng to khi dán. */
export function sheet(w, h, background = 0) {
  const png = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h; i++) png.data.writeUInt32BE(background, i * 4);
  const put = (px, x, y, z = 1) => {
    const src = new Uint8Array(px.data.buffer, px.data.byteOffset, px.data.byteLength);
    for (let j = 0; j < px.ph * z; j++) for (let i = 0; i < px.pw * z; i++) {
      const from = (Math.floor(j / z) * px.pw + Math.floor(i / z)) * 4, to = ((y + j) * w + x + i) * 4;
      if (src[from + 3] && x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) png.data.set(src.subarray(from, from + 4), to);
    }
  };
  return { put, save: (url) => writeFileSync(url, PNG.sync.write(png, { deflateLevel: 9 })) };
}

/** Các khung hình của một người ghép thành dải ngang, cỡ dùng trong game, theo thứ tự `STRIP_POSES`. */
export function personStrip({ fitPerson, POSES, STRIP_POSES }, person) {
  const frames = STRIP_POSES.map((pose) => [pose, POSES[pose]]).flatMap(([pose, { count }]) => Array.from({ length: count }, (_, f) => fitPerson(person, pose, f)));
  const { pw, ph } = frames[0].image, strip = sheet(pw * frames.length, ph);
  frames.forEach((f, i) => strip.put(f.image, i * pw, 0));
  return { strip, frameW: pw, frameH: ph, anchor: [frames[0].footX * frames[0].image.k, frames[0].footY * frames[0].image.k] };
}
