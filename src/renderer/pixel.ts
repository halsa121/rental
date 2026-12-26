/** Các phép vẽ pixel cơ bản. Mọi tọa độ được làm tròn, không khử răng cưa. */
import { INK, type Ramp } from './palette';

export type Ctx = CanvasRenderingContext2D;

export function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export const hline = (c: Ctx, x: number, y: number, w: number, color: string) => rect(c, x, y, w, 1, color);
export const vline = (c: Ctx, x: number, y: number, h: number, color: string) => rect(c, x, y, 1, h, color);
export const dot = (c: Ctx, x: number, y: number, color: string) => rect(c, x, y, 1, 1, color);

/** Đa giác tô theo dòng quét để giữ cạnh răng cưa sắc nét */
export function poly(c: Ctx, pts: [number, number][], color: string) {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.round(Math.min(...ys));
  const y1 = Math.round(Math.max(...ys));
  c.fillStyle = color;
  for (let y = y0; y < y1; y++) {
    const xs: number[] = [];
    const sy = y + 0.5;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]);
      const b = Math.round(xs[i + 1]);
      if (b > a) c.fillRect(a, y, b - a, 1);
    }
  }
}

/** Đường thẳng 1px kiểu Bresenham */
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, color: string) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  c.fillStyle = color;
  for (let i = 0; i < 2000; i++) {
    c.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Khung viền 1px, vát góc */
export function frame(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  hline(c, x + 1, y, w - 2, color);
  hline(c, x + 1, y + h - 1, w - 2, color);
  vline(c, x, y + 1, h - 2, color);
  vline(c, x + w - 1, y + 1, h - 2, color);
}

/** Tấm chữ nhật có viền sel-out, sáng cạnh trên trái, tối cạnh dưới phải */
export function slab(c: Ctx, x: number, y: number, w: number, h: number, r: Ramp) {
  rect(c, x + 1, y + 1, w - 2, h - 2, r.m);
  hline(c, x + 1, y + 1, w - 2, r.l);
  if (w > 4) vline(c, x + w - 2, y + 2, h - 3, r.d);
  if (h > 4) hline(c, x + 2, y + h - 2, w - 3, r.d);
  frame(c, x, y, w, h, r.o);
}

/**
 * Khối hộp nhìn 3/4 từ trên xuống. (x, y) là góc trái chân mặt trước.
 * d = chiều sâu mặt trên, h = chiều cao mặt trước.
 */
export function box(c: Ctx, x: number, y: number, w: number, d: number, h: number, r: Ramp, top: string = r.l) {
  x = Math.round(x); y = Math.round(y);
  const ty = y - h - d;
  rect(c, x + 1, ty + 1, w - 2, d, top);
  rect(c, x + 1, y - h, w - 2, h - 1, r.m);
  hline(c, x + 1, y - h, w - 2, r.d);
  if (w > 5) rect(c, x + w - 3, y - h + 1, 2, h - 2, r.d);
  frame(c, x, ty, w, d + h, r.o);
}

/** Chấm dither thưa */
export function dither(c: Ctx, x: number, y: number, w: number, h: number, color: string, step = 4) {
  c.fillStyle = color;
  for (let j = 0; j < h; j += 2)
    for (let i = (j % 4 ? step / 2 : 0); i < w; i += step) c.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
}

/** Elip bậc thang (bóng chân, quầng đèn) */
export function ellipse(c: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  c.fillStyle = color;
  cx = Math.round(cx); cy = Math.round(cy);
  for (let j = -ry; j <= ry; j++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.6))));
    if (half > 0) c.fillRect(cx - half, cy + j, half * 2, 1);
  }
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  return [cv, c];
}

const cache = new Map<string, HTMLCanvasElement>();
export function cached(key: string, w: number, h: number, draw: (c: Ctx) => void) {
  let cv = cache.get(key);
  if (!cv) {
    const [n, c] = makeCanvas(w, h);
    draw(c);
    if (cache.size > 1500) cache.clear();
    cache.set(key, n);
    cv = n;
  }
  return cv;
}

export { INK };
