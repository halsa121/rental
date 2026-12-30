// Bộ dụng cụ vẽ pixel. Mỗi điểm là một chuỗi "#rrggbb" hoặc null (trong suốt), không có nửa trong suốt.
import { PNG } from 'pngjs';

export class Pic {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Array(w * h).fill(null);
  }
  get(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.data[y * this.w + x];
  }
  px(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = c;
    return this;
  }
  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
    return this;
  }
  /** Khung viền 1 px. */
  frame(x, y, w, h, c) {
    return this.rect(x, y, w, 1, c).rect(x, y + h - 1, w, 1, c).rect(x, y, 1, h, c).rect(x + w - 1, y, 1, h, c);
  }
  /** Hộp có viền tối, sáng ở mép trên và trái, tối ở mép dưới và phải. ramp: [viền, tối, giữa, sáng]. */
  box(x, y, w, h, [line, dark, mid, light]) {
    this.rect(x, y, w, h, mid).rect(x + 1, y + 1, w - 2, 1, light).rect(x + 1, y + 1, 1, h - 2, light);
    this.rect(x + 1, y + h - 2, w - 2, 1, dark).rect(x + w - 2, y + 1, 1, h - 2, dark);
    return this.frame(x, y, w, h, line);
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  oval(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, typeof c === 'function' ? c(x, y) : c);
    return this;
  }
  ring(cx, cy, r, c) {
    for (let a = 0; a < 360; a += 3) this.px(cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180), c);
    return this;
  }
  /** Vẽ bằng lưới ký tự. "." là để nguyên. */
  grid(x, y, rows, pal) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && ch !== ' ' && this.px(x + i, y + j, need(pal, ch))));
    return this;
  }
  lay(other, dx = 0, dy = 0, flip = false) {
    for (let y = 0; y < other.h; y++)
      for (let x = 0; x < other.w; x++) {
        const c = other.get(flip ? other.w - 1 - x : x, y);
        if (c) this.px(x + dx, y + dy, c);
      }
    return this;
  }
  /** Viền 1 px quanh mọi thứ đã vẽ. */
  outline(c) {
    const edge = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.px(x, y, c);
    return this;
  }
}

function need(pal, ch) {
  if (!pal[ch]) throw new Error(`Bảng màu thiếu ký tự "${ch}"`);
  return pal[ch];
}

/** Số ngẫu nhiên cố định để vết bẩn, vân gỗ không đổi mỗi lần xuất. */
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function toPng(pic) {
  const png = new PNG({ width: pic.w, height: pic.h });
  pic.data.forEach((c, i) => {
    if (!c) return;
    png.data.writeUInt32BE(((parseInt(c.slice(1), 16) << 8) | 0xff) >>> 0, i * 4);
  });
  return PNG.sync.write(png, { deflateLevel: 9 });
}

/** Ghép các khung hình thành một dải ngang. */
export function strip(frames) {
  const [first] = frames;
  const sheet = new Pic(first.w * frames.length, first.h);
  frames.forEach((f, i) => sheet.lay(f, i * first.w, 0));
  return sheet;
}
