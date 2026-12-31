// Nạp nguồn vẽ TypeScript trong art/ve bằng Vite, và ghi hình ra PNG.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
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
  return { w, h, put, save: (url) => writeFileSync(url, indexed(png) ?? PNG.sync.write(png, { deflateLevel: 9 })) };
}

/** Ảnh không quá 256 màu thì ghi theo bảng màu, nhẹ hơn nhiều mà không mất gì. Nhiều màu hơn thì trả về null. */
function indexed({ width, height, data }) {
  const colors = new Map(), raw = Buffer.alloc((width + 1) * height);
  for (let i = 0; i < width * height; i++) {
    const c = data[i * 4 + 3] ? data.readUInt32BE(i * 4) : 0;
    let n = colors.get(c);
    if (n === undefined) { if (colors.size === 256) return null; colors.set(c, (n = colors.size)); }
    raw[i + Math.floor(i / width) + 1] = n;
  }
  const chunk = (type, body) => {
    const out = Buffer.alloc(body.length + 12);
    out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8); out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8);
    return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 3, 0, 0, 0], 8);
  const all = [...colors.keys()];
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('PLTE', Buffer.from(all.flatMap((c) => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255]))), chunk('tRNS', Buffer.from(all.map((c) => c & 255))), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Số khung hình mỗi hàng, để tấm hình không rộng quá mức card đồ hoạ cho phép. */
const COLUMNS = 17;

/** Các khung hình của một người xếp thành lưới, cỡ dùng trong game, theo thứ tự `STRIP_POSES`. `limit` là chỉ vẽ mấy khung đầu, đủ để lấy kích thước. */
export function personStrip({ fitPerson, POSES, STRIP_POSES }, person, limit = Infinity) {
  const frames = STRIP_POSES.map((pose) => [pose, POSES[pose]]).flatMap(([pose, { count }]) => Array.from({ length: count }, (_, f) => [pose, f])).slice(0, limit).map(([pose, f]) => fitPerson(person, pose, f));
  const { pw, ph } = frames[0].image, strip = sheet(pw * COLUMNS, ph * Math.ceil(frames.length / COLUMNS));
  frames.forEach((f, i) => strip.put(f.image, (i % COLUMNS) * pw, Math.floor(i / COLUMNS) * ph));
  return { strip, frameW: pw, frameH: ph, anchor: [frames[0].footX * frames[0].image.k, frames[0].footY * frames[0].image.k] };
}
