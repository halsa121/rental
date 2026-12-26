/** Bộ công cụ vẽ pixel: mọi toạ độ là số nguyên, không blur, không gradient mịn, không #000/#FFF. */
export type Ctx = CanvasRenderingContext2D;
/** [sáng, nền, tối, viền] */
export type Ramp = readonly [string, string, string, string];

export const INK = '#382D2B';
export const INK2 = '#453732';
export const PAPER = '#F6EFE0';

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(6, Math.min(249, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function mix(a: string, b: string, t: number) {
  const x = hex(a);
  const y = hex(b);
  return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}
/** Dốc màu hue-shifted: sáng ngả vàng ấm, tối ngả tím lạnh, viền nâu than. */
export const ramp = (base: string): Ramp => [mix(base, '#FFF0C8', 0.3), base, mix(base, '#3B2A4A', 0.3), mix(mix(base, '#3B2A3A', 0.62), INK, 0.35)];
const rampCache = new Map<string, Ramp>();
export const R = (base: string): Ramp => {
  let r = rampCache.get(base);
  if (!r) rampCache.set(base, (r = ramp(base)));
  return r;
};

export class Pen {
  constructor(public g: Ctx, public ox = 0, public oy = 0) {}
  at(x: number, y: number) {
    return new Pen(this.g, this.ox + Math.round(x), this.oy + Math.round(y));
  }
  r(x: number, y: number, w: number, h: number, c: string) {
    if (w <= 0 || h <= 0) return this;
    this.g.fillStyle = c;
    this.g.fillRect(Math.round(x) + this.ox, Math.round(y) + this.oy, Math.round(w), Math.round(h));
    return this;
  }
  p(x: number, y: number, c: string) {
    return this.r(x, y, 1, 1, c);
  }
  /** Khung viền 1px vát góc. */
  frame(x: number, y: number, w: number, h: number, c: string) {
    this.r(x + 1, y, w - 2, 1, c).r(x + 1, y + h - 1, w - 2, 1, c).r(x, y + 1, 1, h - 2, c).r(x + w - 1, y + 1, 1, h - 2, c);
    return this;
  }
  /** Tấm phẳng có viền, vát sáng trên–trái và tối dưới–phải. */
  slab(x: number, y: number, w: number, h: number, m: Ramp, fill = m[1]) {
    this.r(x + 1, y + 1, w - 2, h - 2, fill).frame(x, y, w, h, m[3]);
    if (h > 3) this.r(x + 1, y + 1, w - 2, 1, m[0]);
    if (h > 4) this.r(x + 1, y + h - 2, w - 2, 1, m[2]);
    return this;
  }
  /** Khối hộp nhìn chếch: mặt trên (top px) + mặt trước (front px). */
  box(x: number, y: number, w: number, top: number, front: number, m: Ramp, face: Ramp = m) {
    this.r(x + 1, y + 1, w - 2, top, m[0]);
    this.r(x + 1, y + top, w - 2, front, face[1]);
    this.r(x + 1, y + top, w - 2, 1, face[2]);
    this.r(x + w - 2, y + top + 1, 1, front - 1, face[2]);
    this.r(x + 1, y + top + front - 1, w - 2, 1, face[2]);
    this.frame(x, y, w, top + front + 1, m[3]);
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    const dx = Math.abs(ex - x);
    const dy = -Math.abs(ey - y);
    const sx = x < ex ? 1 : -1;
    const sy = y < ey ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.p(x, y, c);
      if (x === ex && y === ey) break;
      const e2 = 2 * e;
      if (e2 >= dy) (e += dy), (x += sx);
      if (e2 <= dx) (e += dx), (y += sy);
    }
    return this;
  }
  /** Elip bậc thang pixel. */
  oval(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)))));
      this.r(cx - w, cy + y, w * 2, 1, c);
    }
    return this;
  }
  /** Vẽ theo bản đồ ký tự; '.' là trong suốt. */
  map(x: number, y: number, rows: string[], pal: Record<string, string>) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = pal[row[i]];
        if (c) this.p(x + i, y + j, c);
      }
    });
    return this;
  }
  dither(x: number, y: number, w: number, h: number, c: string, step = 2) {
    for (let j = 0; j < h; j++) for (let i = (j % 2) * Math.floor(step / 2); i < w; i += step) this.p(x + i, y + j, c);
    return this;
  }
}

const cache = new Map<string, HTMLCanvasElement>();
/** Sprite vẽ một lần rồi dùng lại từ cache. */
export function sprite(key: string, w: number, h: number, draw: (p: Pen) => void): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) {
    const [cv, g] = makeCanvas(w, h);
    draw(new Pen(g));
    if (cache.size > 2600) cache.clear();
    cache.set(key, (c = cv));
  }
  return c;
}
/** Số giả ngẫu nhiên cố định theo hạt giống, để vết loang/vân gỗ không nhấp nháy. */
export function noise(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
