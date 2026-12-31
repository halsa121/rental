import { caption } from './glyphs';
import { Px, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Ramp } from './px';
import type { Figure } from './nguoi';
import { R } from './ramps';

/**
 * Đồ đạc nhìn chếch từ trên xuống: thấy mặt trên và mặt trước. `x` là mép trái hoặc tâm, `base` là chân món đồ trên màn hình.
 * Sáng từ trên bên trái, bóng ngả tím nâu, viền mang màu đậm của chính món đồ pha nâu than. Không dùng đen tuyền và trắng tuyền.
 */
export const SHADE = 0x4a3350, UMBER = 0x382d2b, PAPER = 0xfdf8ee;
export const lift = (c: Hex, t: number): Hex => mixHex(c, PAPER, t);
export const dim = (c: Hex, t: number): Hex => mixHex(c, SHADE, t);
export const line = (ramp: Ramp): Hex => mixHex(ramp[ramp.length - 1] as Hex, UMBER, 0.4);
export const wash = (ramp: readonly Hex[], t: number): Hex => { const p = Math.max(0, Math.min(0.999, t)) * (ramp.length - 1), i = Math.floor(p); return mixHex(ramp[i] as Hex, ramp[i + 1] as Hex, Math.round((p - i) * 4) / 4); };
export type Five = readonly [Hex, Hex, Hex, Hex, Hex];
export const IRON: Five = [0x9cc3cf, 0x74a3b4, 0x578698, 0x40697b, 0x2f4e5e];
export const PORCELAIN: Five = [0xfaf7f0, 0xeef0ec, 0xd5dfe2, 0xb2c3cb, 0x71848f];
export const GLAZE: Five = [0xf3f7f2, 0xe2edea, 0xc9dedd, 0xa5c3c8, 0x7698a1];
const MAT: Five = [0xf6e3a8, 0xe9cd84, 0xd3ae62, 0xa88343, 0x7c5c30];
export const PLASTIC: Five = [0xf4f0e4, 0xdfe0da, 0xc2c9c9, 0x98a4a8, 0x667479];

export function shadow(px: Px, cx: number, cy: number, rx: number, ry: number, a = 0.3): void {
  px.tintEllipse(cx + 0.8, cy, rx, ry, SHADE, a * 0.5); px.tintEllipse(cx + 0.8, cy, rx * 0.8, ry * 0.74, SHADE, a * 0.5);
}
export type Shade = (x: number, y: number) => Hex;
export const solid = (c: Hex): Shade => () => c;
/** Khối hộp bo góc: mặt trên sâu `d`, mặt trước cao `h`. */
export function block(px: Px, x: number, base: number, w: number, d: number, h: number, ramp: Ramp, top?: Shade, front?: Shade, r = 1.6): void {
  const [a, b, c] = ramp as Five, y = base - h;
  px.part(line(ramp), (p) => {
    p.slab(x, y - d, w, d + h, r, (i, j) => {
      if (j < y) return j < y - d + 0.7 || i < x + 0.7 ? lift(a, 0.3) : top ? top(i, j) : a;
      if (j < y + 0.7) return lift(a, 0.45);
      const f = front ? front(i, j) : b;
      return i > x + w - 1.4 || j > base - 1.2 ? mixHex(f, c, 0.7) : f;
    }, undefined, 1, true);
  });
}
export const grain = (ramp: Ramp, seed: number): Shade => (i, j) => { const v = (((j / 2.4 + smoothNoise(i / 9, j / 4, seed) * 1.6) % 1) + 1) % 1; return mixHex(ramp[0] as Hex, ramp[1] as Hex, v < 0.22 ? 0.85 : 0.25); };

// ───── Trên tường ─────

export function tubeLight(px: Px, x: number, y: number, w: number): void {
  for (const [out, long, a] of [[9, 24, 0.1], [4, 15, 0.12], [0, 8, 0.14]] as const) px.tintPoly(roundCorners([[x + 1, y + 3], [x + w - 1, y + 3], [x + w + out, y + 3 + long], [x - out, y + 3 + long]], 6), 0xfff8d8, a);
  px.part(0x7f8c96, (p) => p.slab(x, y, w, 3, 1.4, (_, j) => (j < y + 1 ? PAPER : 0xd5e2e8), undefined, 1, true));
  px.slab(x + 1.5, y + 1.6, w - 3, 1.4, 0.7, 0xfff9df);
}

/** Phong cảnh nhìn qua cửa: trời, mây, lùm cây. */
export function outside(gx: number, gy: number, gw: number, gh: number): Shade {
  return (i, j) => {
    const a = i - gx, b = j - gy;
    let leaf = 9;
    for (const [cx, cy, r] of [[0.7, 0.76, 4.8], [0.97, 0.64, 4.6], [0.4, 0.98, 4.4], [0.08, 0.92, 4]] as const) { const dx = a - cx * gw, dy = b - cy * gh; if (Math.hypot(dx, dy) < r) leaf = dy / r + (dx / r) * 0.4; }
    let c: Hex = leaf < 9 ? (leaf < -0.4 ? R.leaf[0] : leaf < 0.3 ? R.leaf[1] : R.leaf[2]) : wash([0x9fd6ee, 0xbfe6f4, 0xe4f6f4], b / gh);
    if (leaf === 9) for (const [cx, cy, r] of [[6, 4.4, 2.6], [3.4, 5.2, 1.7], [8.6, 5.2, 1.9]] as const) if (Math.hypot(a - cx, (b - cy) * 1.2) < r) c = PAPER;
    return (a * 1.2 + b) % 30 < 3 ? lift(c, 0.35) : c;
  };
}
/** Cửa sổ khung gỗ có song sắt; `curtain` là màu rèm vải mỏng. */
export function windowBars(px: Px, x: number, y: number, w: number, h: number, curtain?: Ramp): void {
  px.tintPoly(roundCorners([[x + 1, y + 2], [x + w + 1.5, y + 2], [x + w + 1.5, y + h + 3], [x + 1, y + h + 3]], 2), SHADE, 0.16);
  px.part(line(R.wood), (p) => p.slab(x, y, w, h, 2, (i, j) => (i < x + 1.2 || j < y + 1.2 ? lift(R.wood[0], 0.18) : i > x + w - 1.2 || j > y + h - 1.4 ? R.wood[2] : mixHex(R.wood[0], R.wood[1], 0.5)), undefined, 1, true));
  const gx = x + 2.5, gy = y + 2.5, gw = w - 5, gh = h - 5;
  px.slab(gx, gy, gw, gh, 1, outside(gx, gy, gw, gh), undefined, 1, true);
  px.tintPoly([[gx, gy], [gx + gw, gy], [gx + gw, gy + 1], [gx, gy + 1]], SHADE, 0.2);
  const n = Math.round(gw / 4);
  for (let i = 1; i < n; i++) { const bx = gx + (gw / n) * i - 0.5; px.rect(bx, gy, 1, gh, IRON[2]); px.rect(bx, gy, 0.5, gh, IRON[0]); }
  if (gh > 14) { px.rect(gx, gy + gh * 0.5 - 0.5, gw, 1, IRON[2]); px.rect(gx, gy + gh * 0.5 - 0.5, gw, 0.5, IRON[1]); }
  if (curtain) {
    const fold: Shade = (i) => { const v = ((i - x) % 2.6 + 2.6) % 2.6; return v < 0.8 ? lift(curtain[0] as Hex, 0.3) : v > 1.9 ? (curtain[1] as Hex) : (curtain[0] as Hex); };
    px.part(line(curtain), (p) => { p.polyFine(roundCorners([[x - 1, y - 0.5], [x + 7, y - 0.5], [x + 4, y + h - 1], [x - 1.5, y + h]], 1), fold); p.polyFine(roundCorners([[x + w - 7, y - 0.5], [x + w + 1, y - 0.5], [x + w + 1.5, y + h], [x + w - 4, y + h - 1]], 1), fold); });
    px.part(line(R.wood), (p) => p.slab(x - 3, y - 2, w + 6, 1.4, 0.7, R.wood[1]));
  } else px.part(line(R.wood), (p) => p.slab(x - 1.5, y + h, w + 3, 2.2, 1, (_, j) => (j < y + h + 0.8 ? lift(R.wood[0], 0.25) : R.wood[1]), undefined, 1, true));
}

export function tee(px: Px, x: number, y: number, ramp: Ramp, s = 1): void {
  const [a, b, c] = ramp as Five, at = (dx: number, dy: number): Pt => [x + dx * s, y + dy * s];
  px.part(line(ramp), (p) => p.polyFine(roundCorners([at(-5.5, 0), at(-2, -0.4), at(0, 0.6), at(2, -0.4), at(5.5, 0), at(8, 4.4), at(5.6, 6), at(4.8, 5), at(5, 14), at(0, 14.6), at(-5, 14), at(-4.8, 5), at(-5.6, 6), at(-8, 4.4)], 1.2), (i, j) => { const u = (i - x) / s, v = (j - y) / s; return u < -3.4 ? lift(a, 0.15) : u > 3.4 || (Math.abs(u - 0.8 - v * 0.08) < 0.6 && v > 5) ? c : b; }));
  px.curve([at(-1.8, 0), at(0, 1.4), at(1.8, 0)], a, 0.6);
}
/** Thanh móc treo tường: áo và mũ. */
export function hooks(px: Px, x: number, y: number): void {
  px.tintPoly([[x + 1, y + 2], [x + 20, y + 2], [x + 20, y + 21], [x + 3, y + 21]], SHADE, 0.12);
  px.part(line(R.woodPale), (p) => p.slab(x, y, 20, 2.6, 1, (_, j) => (j < y + 0.8 ? lift(R.woodPale[0], 0.3) : R.woodPale[1]), undefined, 1, true));
  px.at(0, 0, () => tee(px, x + 6, y + 4, R.blue, 0.9));
  const hat: Five = [0xf6e3a8, 0xe9cd84, 0xd3ae62, 0xa88343, 0x7c5c30];
  px.part(line(hat), (p) => { p.ellipse(x + 15.5, y + 7.4, 4.2, 3.8, hat[1]); p.ellipse(x + 15.2, y + 7, 2.2, 2, hat[0]); });
  px.ring(x + 15.2, y + 7, 2.8, 2.6, 0.6, R.red[1]);
  for (const hx of [6, 15.4]) px.slab(x + hx - 0.5, y + 1.4, 1.2, 2.6, 0.5, IRON[3]);
}
export function calendar(px: Px, x: number, y: number): void {
  px.tintPoly([[x + 1, y + 1], [x + 9.5, y + 1], [x + 9.5, y + 12.5], [x + 1, y + 12.5]], SHADE, 0.15);
  px.part(0x7a4540, (p) => p.slab(x, y, 8, 11, 1, (_, j) => (j < y + 3 ? (j < y + 0.8 ? 0xf7937c : 0xe2604c) : PAPER), undefined, 1, true));
  const red = 0xd4503f;
  px.curve([[x + 2, y + 5.4], [x + 2.8, y + 4.8], [x + 2.8, y + 8.6]], red, 0.7);
  px.curve([[x + 4.6, y + 5], [x + 6, y + 5], [x + 5.2, y + 6.4], [x + 6.1, y + 7.6], [x + 4.6, y + 8.5]], red, 0.6);
}
export function wallShelf(px: Px, x: number, y: number, w: number): void {
  const books: readonly Hex[] = [R.red[1], R.gold[1], R.leafCool[1], R.blue[1], R.purple[0], R.clay[0]];
  let at = x + 1.5;
  for (let i = 0; at < x + w - 4; i++) { const t = 1.6 + hash2(i, 2, 8) * 1, h = 5 + hash2(i, 4, 3) * 2.4, c = books[i % 6] as Hex; px.part(mixHex(c, UMBER, 0.55), (p) => p.slab(at, y - h, t, h, 0.5, (u) => (u < at + 0.6 ? lift(c, 0.3) : c), undefined, 1, true)); at += t + 0.9; }
  px.part(line(R.wood), (p) => p.slab(x, y, w, 2, 0.8, (_, j) => (j < y + 0.7 ? lift(R.wood[0], 0.2) : R.wood[1]), undefined, 1, true));
  px.tintPoly([[x + 1, y + 2.6], [x + w, y + 2.6], [x + w, y + 4], [x + 1, y + 4]], SHADE, 0.16);
}

// ───── Ngủ nghỉ ─────

export function pillow(px: Px, x: number, y: number, w: number, h: number, tint: Hex): void {
  const c = (t: number) => mixHex(mixHex(0xf6f2ea, 0xcac5d8, t), tint, 0.3);
  px.part(mixHex(0x8d86a0, tint, 0.15), (p) => p.slab(x, y, w, h, Math.min(w, h) * 0.38, (i, j) => (i < x + 1.6 || j < y + 1.2 ? c(0) : i > x + w - 1.8 || j > y + h - 1.6 ? c(0.9) : c(0.3)), undefined, 1, true));
  px.curve([[x + w * 0.35, y + h * 0.5], [x + w * 0.6, y + h * 0.42]], c(1), 0.5);
}
/** Nệm gấp trải thẳng xuống sàn, có chiếu cói, gối và chăn mỏng gấp. */
export function floorMattress(px: Px, x: number, base: number, w: number, d: number, sleeper?: Figure): void {
  const y = base - d;
  shadow(px, x + w / 2, base - 0.5, w / 2 + 1.5, 3.4, 0.4);
  block(px, x, base, w, d - 4, 4, R.purple, undefined, (i) => (Math.abs((i - x) % (w / 3)) < 0.6 ? R.purple[3] : R.purple[1]), 2.2);
  // Chiếu cói viền đỏ, sợi dệt chạy dọc.
  px.part(line(MAT), (p) => p.slab(x + 2, y + 1.6, w - 4, d - 8, 1, (i, j) => {
    const e = Math.min(i - x - 2, x + w - 2 - i, j - y - 1.6, y + d - 6.4 - j);
    if (e < 1) return R.red[1];
    return Math.floor(j) % 2 ? mixHex(MAT[0], MAT[1], 0.35 + 0.3 * smoothNoise(i / 6, j / 5, 3)) : MAT[1];
  }, undefined, 1, true));
  for (const t of [1, 2]) px.tintPoly([[x + (w / 3) * t, y + 2], [x + (w / 3) * t + 0.8, y + 2], [x + (w / 3) * t + 0.8, y + d - 6.6], [x + (w / 3) * t, y + d - 6.6]], SHADE, 0.16);
  pillow(px, x + 3.5, y + 4, 8.5, 13, 0x9ccbe8);
  const pink = R.pinkCloth, dots = (i: number, j: number, c: Hex): Hex => (Math.hypot(((i - x + (Math.floor((j - y) / 5) % 2) * 3.5) % 7) - 3.5, ((j - y) % 5) - 2.5) < 0.8 ? 0xfff4ee : c);
  if (sleeper) {
    const lying = turned(sleeper.image), head = sleeper.image.bounds()?.y0 ?? 0, mid = y + 11.6, q = x + 3.4 + TO_QUILT * sleeper.scale, end = x + w - 2;
    px.tintEllipse(x + 12, mid + 1, 8, 8, SHADE, 0.16);
    px.blit(lying, x + 3.4 - head, mid - (sleeper.image.w - sleeper.footX));
    px.part(line(pink), (p) => p.slab(q, y + 1.2, end - q, 21, 2, (i, j) => {
      if (i < q + 2.8) return i < q + 0.9 ? PAPER : 0xf1ead6;
      const u = (j - mid) / 7.6, c = dots(i, j, mixHex(pink[0], pink[1], 0.35)), toe = Math.min(Math.hypot((i - end + 4) / 2.4, (j - mid + 2.6) / 2.6), Math.hypot((i - end + 4) / 2.4, (j - mid - 2.6) / 2.6));
      return j > y + 20.4 ? pink[2] : toe < 1 ? lift(c, 0.35) : u < -0.95 || u > 1.05 ? c : u < -0.35 ? lift(c, 0.28) : u > 0.74 ? mixHex(c, pink[2], 0.6) : u > 0.4 ? mixHex(c, pink[2], 0.2) : c;
    }, undefined, 1, true));
    return;
  }
  shadow(px, x + w - 9, y + 17, 7.4, 2, 0.3);
  for (const k of [0, 1]) px.part(line(pink), (p) => p.slab(x + w - 16 + k * 0.6, y + 5 - k * 2, 13 - k * 1.2, 12, 1.8, (i, j) => (j > y + 15 - k * 2 ? pink[2] : j < y + 6 - k * 2 || i < x + w - 14.8 ? lift(pink[0], 0.35) : mixHex(pink[0], pink[1], 0.4)), undefined, 1, true));
  for (const [i, j] of [[-12, 6], [-7.4, 7.6], [-10.4, 10.4], [-6, 11.4]] as const) { px.slab(x + w + i, y + j, 1.4, 1.2, 0.6, 0xfff4ee); px.speck(x + w + i + 0.5, y + j + 0.5, 0xf3c766); }
}
/** Từ đỉnh đầu tới mép chăn, tính theo người cỡ gốc. */
const TO_QUILT = 23.5;
/** Xoay hình cho đầu quay sang trái. */
function turned(src: Px): Px {
  const out = new Px(src.h, src.w, src.k), { pw } = src;
  for (let y = 0; y < out.ph; y++) for (let x = 0; x < out.pw; x++) { const v = src.data[x * pw + pw - 1 - y] as number; if (v >>> 24) out.speck(x / src.k, y / src.k, ((v & 255) << 16) | (v & 0xff00) | ((v >>> 16) & 255)); }
  return out;
}
/** Đặt người nằm ngửa, đỉnh đầu ở `y`; trả về độ cao mép chăn. */
export function lay(px: Px, who: Figure, cx: number, y: number): number {
  const top = y - (who.image.bounds()?.y0 ?? 0);
  px.tintEllipse(cx + 0.6, y + 10 * who.scale, 9.4 * who.scale, 9 * who.scale, SHADE, 0.16);
  px.blit(who.image, cx - who.footX, top);
  return y + TO_QUILT * who.scale;
}
type Weave = (x: number, y: number) => Hex;
/** Chăn đắp: gồ lên theo từng người nằm ở `bodies`, mép trên gập lại. */
export function cover(px: Px, x: number, y: number, w: number, end: number, ramp: Ramp, weave: Weave, bodies: readonly number[], feet: number, half: number): void {
  const deep = ramp[2] as Hex;
  px.part(line(ramp), (p) => p.slab(x, y, w, end - y, 2, (i, j) => {
    let c = j < y + 3.4 ? (j < y + 1 ? PAPER : 0xf1ead6) : weave(i, j);
    if (j > end - 3.2) return mixHex(c, deep, 0.6);
    if (i > x + w - 2.4) c = mixHex(c, deep, 0.4);
    for (const cx of bodies) {
      const wide = half * (j < y + 9 ? 1 : 0.86), u = (i - cx) / wide;
      if (Math.abs(u) > 1.12) continue;
      // Hai mũi chân đội chăn lên.
      const toe = Math.min(Math.hypot((i - cx + 2.6) / 2.6, (j - feet) / 2.4), Math.hypot((i - cx - 2.6) / 2.6, (j - feet) / 2.4));
      if (j > feet + 2) return c;
      if (toe < 1) return lift(c, j < feet ? 0.42 : 0.2);
      if (u > 0.74) return mixHex(c, deep, 0.5);
      if (u < -0.94) return mixHex(c, deep, 0.3);
      return u < -0.35 ? lift(c, 0.26) : u > 0.4 ? mixHex(c, deep, 0.16) : c;
    }
    return c;
  }, undefined, 1, true));
}

/** Giường sắt đôi kê đầu vào tường sau. */
export function doubleBed(px: Px, x: number, base: number, w: number, d: number, sleepers: readonly Figure[] = []): void {
  const h = 9, y = base - d - h, edge = line(IRON);
  shadow(px, x + w / 2, base - 1, w / 2 + 2, 4, 0.42);
  const post = (p: Px, lx: number, y0: number, y1: number) => { p.slab(lx, y0, 2.2, y1 - y0, 1, (i) => (i < lx + 0.8 ? IRON[0] : IRON[2]), undefined, 1, true); };
  px.part(edge, (p) => {
    post(p, x, y - 13, y + 6); post(p, x + w - 2.2, y - 13, y + 6);
    p.curve([[x + 1, y - 11], [x + w / 2, y - 14.6], [x + w - 1, y - 11]], IRON[1], 1.8);
    p.slab(x + 1, y - 4.6, w - 2, 1.6, 0.7, IRON[1]);
    for (let i = 1; i < 6; i++) p.slab(x + (w / 6) * i - 0.5, y - 12.6, 1.1, 10, 0.5, IRON[1]);
  });
  px.tintPoly([[x + 2, base - h + 3], [x + w - 2, base - h + 3], [x + w - 2, base - 1], [x + 2, base - 1]], SHADE, 0.45);
  px.part(edge, (p) => { post(p, x, base - h - 5, base); post(p, x + w - 2.2, base - h - 5, base); });
  // Đệm phủ ga, chăn kéo tới hai phần ba.
  const sheet: Five = [0xfaf3e2, 0xeee2ca, 0xd8c6ab, 0xb09a80, 0x7d6a58], quilt = R.leafCool;
  block(px, x + 1.4, base - 3, w - 2.8, d - 1, 5, sheet, solid(sheet[0]), solid(sheet[1]), 2.4);
  for (const [i, tint] of [[0, 0xf3b9b9], [1, 0x9ccbe8]] as const) pillow(px, x + 3.4 + i * (w / 2 - 1.6), y + 3, w / 2 - 5, 8, tint);
  const at = [x + w * 0.27, x + w * 0.74], bodies = sleepers.map((_, n) => at[n] as number);
  const q = sleepers.reduce((low, who, n) => Math.max(low, lay(px, who, at[n] as number, y + 1.5)), y + 14.5);
  cover(px, x + 0.6, q, w - 1.2, base - 4, quilt, (i, j) => ((Math.floor((i - x) / 4) + Math.floor((j - y) / 4)) % 2 === 0 ? mixHex(quilt[0], 0xe9f2c8, 0.5) : mixHex(quilt[0], quilt[1], 0.35)), bodies, y + 36, 7.4);
}
/** Gác lửng gỗ áp tường trái, đặt nệm và chăn gối. `floor` là chân tường sau. */
export function loft(px: Px, x0: number, x1: number, floor: number, depth: number, high: number, sleepers: readonly Figure[] = [], bedded = true): void {
  const back = floor - high, front = back + depth, wood = R.woodPale;
  // Bóng của gác phủ xuống khoảng dưới.
  px.tintPoly([[x0, front + 3], [x1, front + 3], [x1, front + 14], [x0, front + 14]], SHADE, 0.16);
  for (const lx of [x1 - 3]) { shadow(px, lx + 1.2, floor + depth, 3, 1.4, 0.4); px.part(line(IRON), (p) => p.slab(lx, front, 2.4, high, 0.8, (i) => (i < lx + 0.9 ? IRON[0] : IRON[2]), undefined, 1, true)); }
  px.part(line(wood), (p) => p.slab(x0, back, x1 - x0, depth + 3.4, 1, (i, j) => {
    if (j > front) return j < front + 0.8 ? lift(wood[0], 0.3) : j > front + 2.4 ? wood[3] : wood[2];
    const v = (j - back) % 6;
    return v < 0.6 ? wood[2] : mixHex(wood[0], wood[1], 0.15 + 0.7 * hash2(Math.floor((j - back) / 6), Math.floor((i + (Math.floor((j - back) / 6) % 2) * 9) / 20), 4));
  }, undefined, 1, true));
  // Đệm đôi, đầu quay vào tường sau.
  if (bedded) {
    const mx = x0 + 11.5, mw = x1 - mx - 1.5, my = back + 1.6, long = depth - 5, sheet: Five = [0xfaf3e2, 0xeee2ca, 0xd8c6ab, 0xb09a80, 0x7d6a58], blue = R.blue;
    block(px, mx, my + long + 3, mw, long, 3, sheet, solid(sheet[0]), solid(sheet[1]), 2);
    const at = [mx + mw * 0.27, mx + mw * 0.74];
    for (const [n, tint] of [[0, 0xf3b9b9], [1, 0x9ccbe8]] as const) pillow(px, (at[n] as number) - 7.2, my + 1.6, 14.4, 8, tint);
    const q = sleepers.reduce((low, who, n) => Math.max(low, lay(px, who, at[n] as number, my + 0.6)), my + 13);
    cover(px, mx - 0.6, q, mw + 1.2, my + long + 1.6, blue, (i, j) => (Math.floor(i - mx) % 6 < 1 || Math.floor(j - my) % 6 < 1 ? lift(blue[0], 0.35) : mixHex(blue[0], blue[1], 0.4)), sleepers.map((_, n) => at[n] as number), my + long - 2.6, 7.2);
  }
  // Lan can mảnh.
  px.part(line(IRON), (p) => { for (let i = 0; i <= 3; i++) p.slab(x0 + 15 + ((x1 - x0 - 17) / 3) * i, front - 8, 1.2, 9, 0.5, IRON[1]); p.slab(x0 + 14.5, front - 8.6, x1 - x0 - 15, 1.6, 0.7, (_, j) => (j < front - 8 ? IRON[0] : IRON[2]), undefined, 1, true); });
}
/** Thang sắt dốc áp tường trái, từ sàn lên mép gác. */
export function ladder(px: Px, x: number, foot: number, top: number, w = 10): void {
  shadow(px, x + w / 2, foot, w / 2 + 2, 2, 0.4);
  px.tintPoly([[x + 2, top + 6], [x + w + 4, top + 12], [x + w + 4, foot], [x + 2, foot]], SHADE, 0.14);
  const n = 8;
  for (let i = 0; i < n; i++) { const y = foot - 5 - ((foot - top - 8) / (n - 1)) * i; px.part(line(R.woodPale), (p) => p.slab(x + 1, y, w - 2, 3.2, 0.8, (_, j) => (j < y + 1.8 ? lift(R.woodPale[0], 0.25) : R.woodPale[2]), undefined, 1, true)); }
  px.part(line(IRON), (p) => { for (const lx of [x, x + w - 1.8]) p.slab(lx, top - 7, 1.8, foot - top + 7, 0.8, (i) => (i < lx + 0.7 ? IRON[0] : IRON[2]), undefined, 1, true); });
}

// ───── Bàn ghế, tủ ─────

export const leg = (p: Px, x: number, y0: number, y1: number, c: Hex, t = 2) => p.slab(x, y0, t, y1 - y0, 0.8, (i) => (i < x + 0.7 ? lift(c, 0.25) : c), undefined, 1, true);
/** Bàn gấp ngồi bệt: tô mì, đũa, quyển vở. */
export function lowTable(px: Px, x: number, base: number, w = 30, d = 15): void {
  const top = base - 7, wood = R.woodPale;
  shadow(px, x + w / 2, base - 2, w / 2 + 2, 5, 0.42);
  px.part(line(IRON), (p) => { for (const lx of [x + 2.5, x + w - 4.5]) leg(p, lx, top, base, IRON[1]); });
  block(px, x, top + 2, w, d, 2, wood, grain(wood, 7), solid(wood[2]), 2.4);
  const by = top - d + 8;
  shadow(px, x + 9.5, by + 2.6, 5, 1.6, 0.34);
  px.part(line(R.red), (p) => { p.polyFine(roundCorners([[x + 4.4, by - 1.4], [x + 14, by - 1.4], [x + 11.6, by + 3], [x + 6.8, by + 3]], 1.2), (i) => (i < x + 7.4 ? lift(R.red[0], 0.2) : i > x + 11 ? R.red[2] : R.red[1])); p.ellipse(x + 9.2, by - 1.6, 4.7, 1.9, PAPER); });
  px.ellipse(x + 9.2, by - 1.4, 3.6, 1.2, 0xf3c766); px.curve([[x + 7, by - 1.4], [x + 9, by - 2], [x + 11.4, by - 1.2]], 0xfff0b8, 0.5); px.slab(x + 8.6, by - 2, 1.6, 0.9, 0.4, R.leaf[1]);
  px.curve([[x + 11.6, by - 3.4], [x + 16.4, by - 5]], R.wood[2], 0.7);
  px.part(line(R.blue), (p) => p.slab(x + 18, top - d + 3.4, 8.5, 6.6, 0.8, (i) => (i < x + 19.6 ? R.blue[1] : i < x + 20.2 ? R.blue[2] : PAPER), undefined, 1, true));
  for (const j of [5.4, 7]) px.slab(x + 21.2, top - d + j, 3.8, 0.5, 0.2, 0xaebccb);
}
/** Bàn học chân sắt chữ K, đèn học, sách vở, máy tính. */
export function studyDesk(px: Px, x: number, base: number, w = 32): void {
  const top = base - 16, d = 12, wood = R.wood;
  shadow(px, x + w / 2, base - 1, w / 2 + 1, 3, 0.4);
  px.part(line(IRON), (p) => { for (const [lx, s] of [[x + 1.6, 1], [x + w - 3.4, -1]] as const) { leg(p, lx, top, base, IRON[2], 1.8); p.curve([[lx + 1 + s * 5, top + 2], [lx + 1, top + 8], [lx + 1 + s * 5, base - 1]], IRON[2], 1.4); } });
  block(px, x, top + 2.4, w, d, 2.4, wood, grain(wood, 3), solid(wood[1]), 1.6);
  // Máy tính xách tay.
  const lx = x + 12, ly = top - 3;
  shadow(px, lx + 5, ly + 1, 6.6, 1.6, 0.3);
  px.part(0x4b5560, (p) => { p.slab(lx, ly - 8.4, 11, 8, 0.9, (i, j) => (Math.min(i - lx, lx + 11 - i, j - ly + 8.4, ly - 0.4 - j) < 0.9 ? 0x59646f : i + j < lx + ly - 2 ? 0xbfe6f4 : 0x8ecbe2), undefined, 1, true); p.polyFine([[lx, ly - 0.4], [lx + 11, ly - 0.4], [lx + 12, ly + 2], [lx - 1, ly + 2]], (_, j) => (j < ly + 1.4 ? 0xc6d0d6 : 0x8d9aa3)); });
  // Đèn học.
  const dx = x + 5;
  px.part(line(R.gold), (p) => { p.ellipse(dx, top - 4, 2.6, 1.1, R.gold[1]); p.curve([[dx, top - 4.6], [dx - 1.4, top - 9], [dx + 1.4, top - 12]], R.gold[2], 1); p.polyFine(roundCorners([[dx + 0.2, top - 13.6], [dx + 3, top - 14], [dx + 5.6, top - 9.8], [dx, top - 9.4]], 1), (i) => (i < dx + 2 ? R.gold[0] : R.gold[1])); });
  px.tintEllipse(dx + 4, top - 4, 5.6, 2.8, 0xfff3b0, 0.35);
  for (const [i, c] of [R.leafCool, R.red].entries()) px.part(line(c), (p) => p.slab(x + w - 7.6 + i * 0.6, top - 5 - i * 2, 6, 2, 0.6, (_, j) => (j < top - 4.4 - i * 2 ? c[0] : c[1]), undefined, 1, true));
}
/** Ghế tựa nhìn từ sau lưng, quay mặt vào bàn. */
export function deskChair(px: Px, x: number, base: number, cloth: Ramp): void {
  shadow(px, x, base - 0.6, 7, 2.2, 0.4);
  px.part(line(R.woodPale), (p) => { for (const lx of [x - 5.4, x + 3.6]) leg(p, lx, base - 8, base, R.woodPale[2], 1.8); });
  block(px, x - 5.6, base - 6, 11.2, 6, 2, cloth, solid(cloth[0] as Hex), solid(cloth[1] as Hex), 1.4);
  px.part(line(R.woodPale), (p) => { for (const lx of [x - 5.4, x + 3.6]) leg(p, lx, base - 19, base - 6, R.woodPale[1], 1.8); });
  px.part(line(cloth), (p) => p.slab(x - 5, base - 19.6, 10, 7, 1.8, (i, j) => (j < base - 18.6 || i < x - 3.8 ? lift(cloth[0] as Hex, 0.2) : j > base - 14 ? (cloth[2] as Hex) : (cloth[1] as Hex)), undefined, 1, true));
}
export function stool(px: Px, x: number, base: number, c: Ramp): void {
  shadow(px, x, base - 0.4, 6.4, 2.2, 0.38);
  px.part(line(c), (p) => p.polyFine(roundCorners([[x - 3.8, base - 8], [x + 3.8, base - 8], [x + 5, base], [x - 5, base]], 1.2), (i) => (i < x - 2.4 ? (c[0] as Hex) : i > x + 2.4 ? (c[2] as Hex) : (c[1] as Hex))));
  px.poly(roundCorners([[x - 1.8, base], [x - 1.2, base - 3.4], [x, base - 4.4], [x + 1.2, base - 3.4], [x + 1.8, base]], 0.8), mixHex(c[3] as Hex, SHADE, 0.3));
  px.part(line(c), (p) => p.ellipse(x, base - 8.8, 5, 2.6, (i, j) => (j < base - 9.6 || i < x - 3 ? lift(c[0] as Hex, 0.35) : (c[0] as Hex))));
  px.slab(x - 1.4, base - 9.3, 2.8, 0.9, 0.4, c[2] as Hex);
}
/** Bàn gỗ mộc: ấm trà, hai cốc, đĩa trái cây. */
export function diningTable(px: Px, x: number, base: number, w = 38, d = 17, food = true): void {
  const top = base - 13, wood = R.woodPale;
  shadow(px, x + w / 2, base - 2, w / 2 + 2, 5, 0.42);
  px.part(line(wood), (p) => { leg(p, x + 5, top, base - 5, wood[3]); leg(p, x + w - 7, top, base - 5, wood[3]); leg(p, x + 1.6, top, base, wood[2], 2.6); leg(p, x + w - 4.2, top, base, wood[2], 2.6); });
  block(px, x, top + 3, w, d, 3, wood, grain(wood, 11), solid(wood[2]), 2);
  if (!food) return;
  const cy = top - d / 2 + 1, tea = R.leafCool;
  shadow(px, x + 11, cy + 3, 5, 1.6, 0.32);
  px.part(line(tea), (p) => { p.curve([[x + 14, cy + 0.4], [x + 17.4, cy - 2.6]], tea[1], 1.4); p.ellipse(x + 11, cy, 4, 3.2, (i, j) => (i < x + 9.6 && j < cy ? lift(tea[0], 0.2) : i > x + 13 ? tea[2] : tea[1])); p.slab(x + 9.8, cy - 4.8, 2.4, 1.6, 0.8, tea[0]); });
  for (const [cx, j] of [[20.6, 1.6], [6, 3.4]] as const) px.part(0x71848f, (p) => { p.slab(x + cx, cy + j, 3, 2.8, 0.9, PORCELAIN[1]); p.ellipse(x + cx + 1, cy + j, 1.1, 0.4, 0xd9b26a); });
  px.part(line(R.clay), (p) => p.ellipse(x + 30, cy + 1.4, 5, 2.4, R.clay[0]));
  for (const [i, j, c] of [[-2, -0.8, R.flame[0]], [1.8, -0.6, R.flame[0]], [0, -2.4, R.leaf[0]]] as const) px.part(mixHex(c, UMBER, 0.5), (p) => p.ellipse(x + 30 + i, cy + j, 1.6, 1.4, c));
}
/** Tủ vải khung sắt kéo khoá. */
export function clothWardrobe(px: Px, x: number, base: number, w: number, h: number, c: Ramp): void {
  shadow(px, x + w / 2, base - 1, w / 2 + 1.6, 3, 0.42);
  const [a, b, s] = c as Five, y = base - h, mid = x + w / 2;
  block(px, x, base, w, 7, h, c, solid(lift(a, 0.2)), (i, j) => {
    const fold = Math.sin((i - x) * 1.1 + Math.sin(j / 7) * 0.8);
    const dot = Math.hypot(((i - x) % 6) - 3, ((j - y + (Math.floor((i - x) / 6) % 2) * 4) % 8) - 4) < 0.9;
    return dot ? lift(a, 0.6) : fold > 0.75 ? a : fold < -0.8 ? mixHex(b, s, 0.6) : mixHex(a, b, 0.6);
  }, 2);
  px.rect(mid - 0.5, y + 2, 1, h - 5, line(c)); for (let j = y + 3; j < base - 4; j += 2) px.speck(mid - 0.5, j, 0xf3e3b8);
  px.part(line(R.gold), (p) => p.slab(mid - 0.6, y + h * 0.45, 1.6, 3, 0.6, R.gold[1]));
}
export function shoeRack(px: Px, x: number, base: number): void {
  shadow(px, x + 7, base - 0.6, 8.4, 2.2, 0.36);
  px.part(line(PLASTIC), (p) => { leg(p, x, base - 13, base, PLASTIC[2], 1.6); leg(p, x + 13, base - 13, base, PLASTIC[2], 1.6); });
  for (const [row, a, b] of [[0, R.red, R.navy], [1, R.woodDark, R.gold]] as const) {
    const y = base - 2 - row * 6.5;
    px.part(line(PLASTIC), (p) => p.slab(x + 0.6, y - 2.4, 13.4, 3, 0.8, (_, j) => (j < y - 0.4 ? PLASTIC[0] : PLASTIC[2]), undefined, 1, true));
    for (const [i, c] of [[1.6, a], [7.8, b]] as const) px.part(line(c), (p) => { p.slab(x + i, y - 4.2, 5, 2.8, 1.2, (u) => (u < x + i + 1.2 ? c[0] : c[1]), undefined, 1, true); p.slab(x + i + 0.4, y - 1.7, 4.6, 0.7, 0.3, PAPER); });
  }
}
export function suitcase(px: Px, x: number, base: number): void {
  shadow(px, x + 8, base - 0.6, 9.4, 2.2, 0.38);
  px.part(line(R.wood), (p) => p.curve([[x + 5.4, base - 13], [x + 6, base - 15.6], [x + 10, base - 15.6], [x + 10.6, base - 13]], R.wood[2], 1.2));
  block(px, x, base, 16, 3.4, 9.6, R.wood, undefined, (i) => ((i > x + 2.8 && i < x + 4.4) || (i > x + 11.6 && i < x + 13.2) ? R.wood[3] : R.wood[1]), 1.8);
  for (const i of [3, 11.8]) px.slab(x + i, base - 7, 1.4, 1.8, 0.5, R.gold[1]);
}

// ───── Quạt, giỏ, bếp ─────

function blades(px: Px, cx: number, cy: number, r: number): void {
  px.ellipse(cx, cy, r, r, 0x6f93a2);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; px.poly([[cx, cy], [cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95], [cx + Math.cos(a + 0.75) * r * 0.95, cy + Math.sin(a + 0.75) * r * 0.95]], i === 1 ? 0xaedbe6 : 0x93c8d8); }
  px.ring(cx, cy, r * 0.66, r * 0.66, 0.5, PLASTIC[1]); px.ellipse(cx, cy, 1.1, 1.1, R.red[1]);
}
/** Quạt hộp cũ đặt sàn. */
export function boxFan(px: Px, x: number, base: number): void {
  shadow(px, x + 7, base - 0.6, 8.6, 2.4, 0.4);
  px.part(line(PLASTIC), (p) => { p.slab(x + 1.6, base - 2, 3, 2, 0.6, PLASTIC[3]); p.slab(x + 9.6, base - 2, 3, 2, 0.6, PLASTIC[3]); });
  block(px, x, base - 1, 14, 3, 14.4, PLASTIC, undefined, solid(PLASTIC[1]), 2);
  blades(px, x + 7, base - 8.6, 5.4);
  px.slab(x + 11, base - 3, 1.4, 1.2, 0.5, R.gold[2]);
}
export function standFan(px: Px, x: number, base: number): void {
  shadow(px, x, base - 0.6, 7, 2.4, 0.4);
  px.part(line(R.leafCool), (p) => p.ellipse(x, base - 1.6, 5.4, 2.2, (i, j) => (j < base - 2.4 || i < x - 3 ? lift(R.leafCool[0], 0.3) : R.leafCool[0])));
  px.part(line(PLASTIC), (p) => { p.slab(x - 0.8, base - 21, 1.8, 19.6, 0.8, (i) => (i < x ? PLASTIC[0] : PLASTIC[2]), undefined, 1, true); p.slab(x - 1.8, base - 13.4, 3.8, 3.4, 1.2, PLASTIC[1]); });
  px.part(line(PLASTIC), (p) => p.ellipse(x, base - 27, 7, 7, PLASTIC[0])); blades(px, x, base - 27, 6);
}
/** Quạt treo tường. */
export function wallFan(px: Px, x: number, y: number): void {
  px.tintEllipse(x + 1.4, y + 1.6, 6.4, 6.4, SHADE, 0.16);
  px.part(line(PLASTIC), (p) => { p.slab(x - 1.6, y + 4, 3.4, 6.4, 1, PLASTIC[1]); p.ellipse(x, y, 5.6, 5.6, PLASTIC[0]); }); blades(px, x, y, 4.7);
}
/** Giỏ nhựa đựng đồ bẩn, quần áo thò ra ngoài. */
export function laundryBasket(px: Px, x: number, base: number, c: Ramp = R.blue): void {
  shadow(px, x, base - 0.4, 6.6, 2, 0.4);
  px.part(line(R.gold), (p) => p.ellipse(x - 1.6, base - 10, 3.6, 2.6, R.gold[1])); px.part(line(R.pinkCloth), (p) => p.ellipse(x + 2.2, base - 10.4, 3, 2.6, R.pinkCloth[0])); px.part(0x71848f, (p) => p.polyFine(roundCorners([[x - 1, base - 10], [x + 2.6, base - 10], [x + 1.4, base - 5], [x - 1.4, base - 6]], 0.8), solid(PORCELAIN[1])));
  px.part(line(c), (p) => p.polyFine(roundCorners([[x - 5.8, base - 8.4], [x + 5.8, base - 8.4], [x + 4.6, base], [x - 4.6, base]], 1.2), (i, j) => (j < base - 7.2 ? lift(c[0] as Hex, 0.35) : j > base - 6 && j < base - 1.6 && ((i - x + 20) % 2.2) < 0.8 ? (c[3] as Hex) : i < x - 3 ? (c[0] as Hex) : i > x + 3 ? (c[2] as Hex) : (c[1] as Hex))));
}
/** Bệ bếp ốp gạch: chậu rửa, bếp ga mini, nồi cơm; kèm bình nước 20 lít khi đủ rộng. */
export function kitchen(px: Px, x: number, base: number, w: number, opts: { sink?: boolean; shelf?: boolean } = {}): void {
  const h = 14, d = 11, top = base - h, slabTop: Five = [0xe9e2d6, 0xd6cdbf, 0xb9ad9f, 0x8f8378, 0x665b54];
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.4, 2.6, 0.4);
  block(px, x, base, w, d, h, slabTop, solid(slabTop[0]), (i, j) => {
    const a = (i - x) % 5, b = (j - top) % 5;
    return j < top + 2.4 ? slabTop[1] : a < 0.5 || b < 0.5 ? GLAZE[3] : hash2(Math.floor((i - x) / 5), Math.floor((j - top) / 5), 5) > 0.75 ? mixHex(R.leafCool[0], GLAZE[0], 0.45) : GLAZE[1];
  }, 1.4);
  let at = x + 2;
  if (opts.sink) {
    px.part(line(PLASTIC), (p) => p.slab(at, top - 8.6, 9, 6.4, 1.4, (i, j) => (i < at + 1 || j < top - 7.6 ? PLASTIC[3] : j > top - 3.4 ? PLASTIC[0] : PLASTIC[2]), undefined, 1, true));
    px.curve([[at + 4.5, top - 9], [at + 4.5, top - 13], [at + 6.4, top - 13.4], [at + 6.6, top - 11.4]], PLASTIC[3], 1);
    at += 11;
  }
  px.part(0x4b5560, (p) => p.slab(at, top - 7.8, 9.4, 6.4, 1, (_, j) => (j > top - 2.6 ? 0x9aa7af : 0xc6d0d6), undefined, 1, true));
  px.ellipse(at + 4.7, top - 4.6, 3.2, 1.6, 0x59646f); px.speck(at + 8, top - 2, R.red[1]);
  px.part(0x4b5560, (p) => { p.slab(at + 1, top - 10.4, 7.4, 5.8, 1.8, (i) => (i < at + 2.6 ? 0xe4ebee : i > at + 6.4 ? 0x93a1aa : 0xbcc8cf), undefined, 1, true); p.ellipse(at + 4.7, top - 10.4, 3.7, 1.3, 0xdde6ea); p.slab(at + 4, top - 12.6, 1.6, 1.4, 0.6, R.plastic[0]); p.slab(at - 0.8, top - 8.6, 1.6, 1.2, 0.5, R.plastic[0]); });
  at += 12;
  if (at + 9 <= x + w) {
    const rx = at + 4.4, ry = top - 2, red = R.red;
    shadow(px, rx, ry, 5, 1.3, 0.34);
    px.part(line(red), (p) => p.slab(rx - 4.4, ry - 8, 8.8, 8, 2.4, (i, j) => (i < rx - 2.8 ? lift(red[0], 0.25) : i > rx + 2.4 || j > ry - 1.4 ? red[2] : red[1]), undefined, 1, true));
    px.part(0x7f8b96, (p) => { p.ellipse(rx, ry - 8.2, 4.2, 1.8, (i, j) => (j < ry - 8.6 || i < rx - 2 ? PAPER : 0xdfe7ec)); p.slab(rx - 1, ry - 10.8, 2, 1.4, 0.6, 0x5d6a78); });
    px.slab(rx - 1.4, ry - 4.6, 2.8, 2, 0.6, 0xfdf3e2); at += 11;
  }
  if (at + 9 <= x + w) {
    // Rổ rau và chai nước mắm.
    px.part(line(R.leaf), (p) => { for (const [i, j] of [[1.6, 0], [4, -1], [6, 0]] as const) p.ellipse(at + i, top - 6.6 + j, 1.8, 1.8, j < 0 ? R.leaf[0] : R.leaf[1]); });
    px.part(line(R.gold), (p) => p.polyFine(roundCorners([[at - 0.6, top - 6], [at + 8.2, top - 6], [at + 6.8, top - 1.8], [at + 0.8, top - 1.8]], 1), (i) => (i < at + 2 ? R.gold[0] : R.gold[1]))); at += 10;
    if (at + 4 <= x + w) px.part(line(R.flame), (p) => { p.slab(at, top - 8, 3.4, 6.4, 1, (i) => (i < at + 1 ? R.flame[0] : R.flame[2]), undefined, 1, true); p.slab(at + 0.9, top - 10.4, 1.6, 2.8, 0.5, R.gold[1]); });
  }
}
export function waterJug(px: Px, x: number, base: number): void {
  const b: Five = [0xc3e8f6, 0x93cdea, 0x64abd4, 0x3f83b0, 0x2a5f86];
  shadow(px, x, base - 0.5, 5.6, 1.8, 0.38);
  px.part(line(b), (p) => { p.slab(x - 4.4, base - 13, 8.8, 13, 2, (i, j) => (i < x - 2.8 ? lift(b[0], 0.4) : Math.abs(j - base + 9) < 0.5 || Math.abs(j - base + 4) < 0.5 ? b[2] : i > x + 2.8 ? b[2] : b[1]), undefined, 1, true); p.slab(x - 1.6, base - 15.6, 3.2, 3, 0.8, b[3]); });
}

// ───── Khu nước ─────

export function toiletBowl(px: Px, x: number, base: number): void {
  const edge = PORCELAIN[4];
  shadow(px, x, base - 0.5, 6.8, 2.2, 0.36);
  px.part(edge, (p) => p.slab(x - 5.6, base - 19.5, 11.2, 8.6, 1.6, (i, j) => (j < base - 18 ? PORCELAIN[0] : i > x + 3.2 ? PORCELAIN[2] : PORCELAIN[1]), undefined, 1, true));
  px.slab(x - 1.2, base - 18.8, 2.4, 1, 0.5, PORCELAIN[3]);
  px.part(edge, (p) => p.polyFine(roundCorners([[x - 5, base - 7.6], [x + 5, base - 7.6], [x + 3.6, base - 2.8], [x + 3.8, base], [x - 3.8, base], [x - 3.6, base - 2.8]], 1.6), (i) => (i > x + 2 ? PORCELAIN[2] : i < x - 2.4 ? PORCELAIN[0] : PORCELAIN[1])));
  px.part(edge, (p) => p.ellipse(x, base - 8.8, 5.8, 2.9, PORCELAIN[0])); px.ellipse(x, base - 8.6, 3.9, 1.7, 0x8fbccf); px.ellipse(x + 0.4, base - 8, 2.8, 0.9, 0xbfe0ea);
}
/** Lavabo sứ có chân. */
export function washbasin(px: Px, x: number, base: number): void {
  const edge = PORCELAIN[4];
  shadow(px, x, base - 0.4, 3.6, 1.3, 0.34);
  px.part(edge, (p) => p.slab(x - 1.5, base - 11, 3, 11, 0.8, (i) => (i < x ? PORCELAIN[1] : PORCELAIN[2]), undefined, 1, true));
  px.part(edge, (p) => p.slab(x - 5, base - 15.4, 10, 6, 2.2, (i, j) => (j < base - 14.4 ? PORCELAIN[0] : i > x + 3 || j > base - 11 ? PORCELAIN[2] : PORCELAIN[1]), undefined, 1, true));
  px.ellipse(x, base - 13.4, 3, 0.9, 0xa9d8ea); px.slab(x - 0.6, base - 17.4, 1.4, 3, 0.6, 0x8ea0ac);
}
export function bucket(px: Px, x: number, base: number, c: Ramp = R.leafCool): void {
  shadow(px, x, base - 0.4, 5, 1.7, 0.36);
  px.part(line(c), (p) => { p.polyFine(roundCorners([[x - 4.4, base - 8], [x + 4.4, base - 8], [x + 3.2, base], [x - 3.2, base]], 1), (i) => (i < x - 2 ? (c[0] as Hex) : i > x + 2 ? (c[2] as Hex) : (c[1] as Hex))); p.ellipse(x, base - 8, 4.4, 1.8, lift(c[0] as Hex, 0.3)); });
  px.ellipse(x, base - 7.8, 3.2, 1.1, 0xa9d8ea);
  px.part(line(R.pinkCloth), (p) => { p.ellipse(x + 0.6, base - 8.8, 2.1, 1.4, R.pinkCloth[0]); p.curve([[x + 2.4, base - 9.4], [x + 5.8, base - 11]], R.pinkCloth[1], 1.1); });
}
/** Vòi nước gắn tường; `shower` thêm dây và bát sen. */
export function tap(px: Px, x: number, y: number, shower = false): void {
  if (shower) { px.curve([[x + 1, y], [x - 1.4, y - 6], [x + 1.4, y - 13], [x + 1, y - 18]], 0x8ea0ac, 0.9); px.part(0x5d6f7c, (p) => p.polyFine(roundCorners([[x - 0.4, y - 20], [x + 5, y - 18.6], [x + 4.2, y - 16], [x - 0.8, y - 18]], 0.8), solid(0xe4ecee))); }
  px.part(0x5d6f7c, (p) => { p.slab(x - 1.4, y - 0.6, 5, 2, 0.9, (_, j) => (j < y + 0.2 ? 0xe9f0f0 : 0xb7c5cc), undefined, 1, true); p.slab(x + 2.4, y + 0.6, 1.6, 2.4, 0.6, 0xb7c5cc); p.slab(x + 0.2, y - 2.4, 1.6, 2, 0.6, R.red[1]); });
}
export function mirror(px: Px, x: number, y: number, w: number, h: number): void {
  px.part(line(IRON), (p) => p.slab(x, y, w, h, 2, (i, j) => { const v = i - x + (j - y); return v > w * 0.6 && v < w * 0.6 + 3 ? PAPER : v > w * 1.2 && v < w * 1.2 + 1.2 ? PAPER : 0xb9dde8; }, undefined, 1, true));
}
export function basin(px: Px, x: number, base: number, c: Ramp, suds: boolean): void {
  shadow(px, x, base - 0.4, 7.4, 1.8, 0.36);
  px.part(line(c), (p) => { p.polyFine(roundCorners([[x - 7, base - 4.6], [x + 7, base - 4.6], [x + 5, base], [x - 5, base]], 1.2), (i) => (i < x - 3.6 ? (c[0] as Hex) : i > x + 3.4 ? (c[2] as Hex) : (c[1] as Hex))); p.ellipse(x, base - 4.8, 7, 2.4, lift(c[0] as Hex, 0.3)); });
  px.ellipse(x, base - 4.6, 5.6, 1.6, 0xa9d8ea);
  if (suds) for (const [i, j, r] of [[-3, -0.4, 1.5], [-0.6, -1, 1.8], [2.2, -0.4, 1.4], [0.8, 0.2, 1.2]] as const) px.ellipse(x + i, base - 5 + j, r, r * 0.8, r > 1.5 ? PAPER : 0xe6f2f5);
}
/** Lô gia phơi đồ: ô thoáng nhìn ra trời, sào inox treo áo quần. */
export function dryingBay(px: Px, x: number, y: number, w: number, h: number, clothes = true): void {
  px.part(line(PLASTIC), (p) => p.slab(x, y, w, h, 1.2, (i, j) => (Math.min(i - x, x + w - i, j - y, y + h - j) < 1.6 ? (i < x + 1.6 || j < y + 1.6 ? PLASTIC[3] : PLASTIC[0]) : outside(x, y, w, h)(i, j)), undefined, 1, true));
  // Lan can thấp phía ngoài.
  for (let i = x + 3; i < x + w - 2; i += 3.4) px.rect(i, y + h - 9, 0.8, 7.4, IRON[2]);
  px.rect(x + 1.6, y + h - 9.6, w - 3.2, 1.2, IRON[1]);
  px.part(line(PLASTIC), (p) => p.slab(x - 1, y + 4, w + 2, 1.4, 0.7, (_, j) => (j < y + 4.6 ? PAPER : PLASTIC[2]), undefined, 1, true));
  if (!clothes) return;
  tee(px, x + 8.6, y + 6, R.red, 0.8);
  const cloth = R.gold, cx = x + 17;
  px.part(line(cloth), (p) => p.polyFine(roundCorners([[cx, y + 5], [cx + 7, y + 5], [cx + 7.4, y + 17], [cx + 0.2, y + 17.6]], 0.8), (i, j) => (j > y + 13.6 && j < y + 15 ? PAPER : i < cx + 1.4 ? lift(cloth[0], 0.3) : i > cx + 5.6 ? cloth[2] : cloth[1])));
  for (const i of [8.6, 17.8, 22.6]) px.slab(x + i - 0.5, y + 3.4, 1.1, 2.6, 0.5, R.blue[1]);
}
export function doormat(px: Px, x: number, y: number, w: number, c: Ramp): void {
  px.part(line(c), (p) => p.slab(x, y, w, 7, 1.6, (i, j) => (Math.min(i - x, x + w - i, j - y, y + 7 - j) < 1.2 ? (c[2] as Hex) : Math.floor(i - x) % 4 < 2 ? (c[0] as Hex) : mixHex(c[0] as Hex, c[1] as Hex, 0.6)), undefined, 1, true));
}
export function slippers(px: Px, x: number, y: number, c: Hex): void {
  for (const dx of [0, 3.6]) { px.part(mixHex(c, UMBER, 0.55), (p) => p.slab(x + dx, y, 2.4, 5, 1.2, lift(c, 0.45))); px.curve([[x + dx + 0.2, y + 2.4], [x + dx + 1.2, y + 1.2], [x + dx + 2.2, y + 2.4]], c, 0.7); }
}
/** Biển "Cho thuê" hai chân dựng dưới sàn. */
export function rentSign(px: Px, x: number, base: number): void {
  const w = 30, h = 25, wood = R.woodPale;
  shadow(px, x + w / 2, base - 0.5, w / 2 + 2, 2.6, 0.42);
  px.part(line(wood), (p) => { for (const lx of [x + 2, x + w - 4.4]) p.slab(lx, base - 9, 2.4, 9, 0.6, (i) => (i < lx + 0.9 ? wood[0] : wood[2])); });
  px.part(line(R.red), (p) => p.slab(x, base - h, w, h - 5, 1.6, (i, j) => (Math.min(i - x, x + w - i, j - base + h, base - 5 - j) < 1.4 ? (j < base - h + 1 ? lift(R.red[0], 0.3) : R.red[1]) : PAPER), undefined, 1, true));
  caption(px, 'Cho\nthuê', x + 2, base - h + 1.6, w - 4, h - 8, R.red[2], 1);
}
/** Chổi đót tựa tường. */
export function broom(px: Px, x: number, base: number): void {
  const straw: Five = [0xf0d692, 0xdfbb6c, 0xc49a4c, 0x99733a, 0x6f5230];
  shadow(px, x + 1, base, 5, 1.6, 0.34);
  px.part(line(R.flame), (p) => p.polyFine([[x + 3.6, base - 32], [x + 5.2, base - 31.6], [x + 2, base - 10], [x, base - 10]], (i) => (i < x + 2.4 ? R.flame[0] : R.flame[1])));
  px.part(line(straw), (p) => p.polyFine([[x - 0.6, base - 12], [x + 2.8, base - 12], [x + 5, base], [x - 4.6, base]], (i, j) => (j < base - 9.4 ? R.red[1] : straw[Math.floor(i * 1.4) % 2 ? 0 : j > base - 2 ? 2 : 1] as Hex)));
}
