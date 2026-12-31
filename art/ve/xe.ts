import { shadow } from './do-dac';
import { INK, INK_SOFT, R } from './ramps';
import { crisp } from './crisp';
import { Px, ditherRamp, finePx, mixHex, type Hex, type Pt, type Ramp } from './px';

/** Xe đạp nhìn ngang, quay mặt sang phải. Bánh chạm đất ở `BIKE_BASE`, tâm khung ở `BIKE_X`. */
export const BIKE_X = 26;
export const BIKE_BASE = 40;

export function paintBicycle(color: Hex, frame: number): Px {
  const px = finePx(52, 44);
  const line = mixHex(color, 0x3b2331, 0.6), tyre = 0x4d4a55, rim = 0xb9c2ca;
  shadow(px, BIKE_X, BIKE_BASE, 21, 3, 0.2);
  const y = BIKE_BASE - 9;
  for (const x of [BIKE_X - 13, BIKE_X + 13]) {
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; px.dot(x + Math.cos(a) * 9, y + Math.sin(a) * 9, tyre); px.dot(x + Math.cos(a) * 8, y + Math.sin(a) * 8, rim); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI + (frame / 8) * Math.PI; px.line(x - Math.cos(a) * 7, y - Math.sin(a) * 7, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 0xd4dade); }
    px.rect(x - 1, y - 1, 3, 3, 0x6b7078);
  }
  const frameOf: Pt[] = [[BIKE_X - 13, y], [BIKE_X + 1, y + 1], [BIKE_X + 10, y - 12], [BIKE_X - 5, y - 12]];
  px.path(frameOf, line, 3, true);
  px.path(frameOf, color, 2, true);
  px.path([[BIKE_X + 1, y + 1], [BIKE_X - 6, y - 15]], color, 2);
  px.path([[BIKE_X + 13, y], [BIKE_X + 9, y - 17]], color, 2);
  px.rect(BIKE_X - 11, y - 17, 9, 3, 0x5b4038); px.rect(BIKE_X - 10, y - 18, 7, 1, 0x7d5b4c);
  px.path([[BIKE_X + 9, y - 17], [BIKE_X + 12, y - 19], [BIKE_X + 13, y - 17]], 0x6b7078, 2);
  // Giỏ trước, yên sau.
  px.box(BIKE_X + 13, y - 17, 8, 7, (i, j) => ((i + j) % 2 ? 0xd9b98a : 0xb8925f), 0x8a6a48);
  px.rect(BIKE_X - 21, y - 11, 11, 2, 0x8e959e); px.line(BIKE_X - 18, y - 9, BIKE_X - 14, y, 0x8e959e);
  // Bàn đạp.
  const a = (frame / 8) * Math.PI * 2;
  px.line(BIKE_X + 1 - Math.cos(a) * 4, y + 2 - Math.sin(a) * 4, BIKE_X + 1 + Math.cos(a) * 4, y + 2 + Math.sin(a) * 4, 0x6b7078, 2);
  return crisp(px, { blend: 30 });
}

/** Xe máy tay ga có chỗ cho hai người, quay mặt sang phải. */
export const MOTO_X = 35;
export const MOTO_BASE = 42;
export function paintMoto(ramp: Ramp, frame: number): Px {
  const px = finePx(72, 46);
  const b = MOTO_BASE, x = MOTO_X;
  shadow(px, x, b, 29, 3, 0.22);
  for (const wx of [-18, 19]) {
    px.ellipse(x + wx, b - 7, 7, 7, 0x4d4a55, 0x36333c);
    px.ellipse(x + wx, b - 7, 3.4, 3.4, R.metal[1]);
    const a = (frame / 4) * Math.PI;
    px.line(x + wx - Math.cos(a) * 3, b - 7 - Math.sin(a) * 3, x + wx + Math.cos(a) * 3, b - 7 + Math.sin(a) * 3, R.metal[3]);
  }
  const body = (u: number, v: number): Hex => ditherRamp([ramp[0] as Hex, ramp[1] as Hex, ramp[2] as Hex], (v - b + 24) / 9 + (u < x - 18 ? 0.4 : 0), u, v);
  px.part(INK, (p) => {
    p.poly([[x - 29, b - 21], [x - 6, b - 21], [x - 1, b - 9], [x - 9, b - 7], [x - 20, b - 12], [x - 28, b - 15]], body);
    p.poly([[x - 3, b - 10], [x + 12, b - 10], [x + 11, b - 6], [x - 6, b - 6]], ramp[2] as Hex);
    p.poly([[x + 9, b - 7], [x + 8, b - 29], [x + 13, b - 29], [x + 20, b - 15], [x + 14, b - 9]], body);
    p.poly([[x - 28, b - 25], [x - 7, b - 25], [x - 5, b - 21], [x - 28, b - 21]], 0x5b4a4c);
    p.rect(x - 33, b - 20, 4, 3, 0xe0685c);
  });
  px.rect(x - 26, b - 25, 17, 1, 0x7d696a);
  px.path([[x + 10, b - 29], [x + 6, b - 33]], 0x6b7078, 2);
  px.path([[x + 11, b - 30], [x + 13, b - 36]], 0x8e959e); px.rect(x + 11, b - 38, 4, 3, 0xb9d3dd);
  px.ellipse(x + 15, b - 25, 2.4, 2.4, 0xfff0b8, 0xc9a873);
  return crisp(px);
}

type Paint = (x: number, y: number) => Hex;
const down = (ramp: Ramp, y0: number, h: number): Paint => (x, y) => ditherRamp([ramp[0] as Hex, ramp[1] as Hex, ramp[2] as Hex, ramp[3] ?? (ramp[2] as Hex)], (y - y0) / h, x, y);
const dyeRamp = (c: Hex): Ramp => [mixHex(c, 0xffffff, 0.42), mixHex(c, 0xffffff, 0.16), c, mixHex(c, 0x4a2f40, 0.24), mixHex(c, 0x3b2331, 0.46)];

function wheel(px: Px, x: number, base: number, r: number): void {
  px.ellipse(x, base - r, r, r, 0x4d4a55, 0x36333c);
  px.ellipse(x, base - r, r - 2, r - 2, 0xf0ead9);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.3; px.line(x - Math.cos(a) * (r - 2.5), base - r - Math.sin(a) * (r - 2.5), x + Math.cos(a) * (r - 2.5), base - r + Math.sin(a) * (r - 2.5), 0x9aa1aa); }
  px.ellipse(x, base - r, 1.4, 1.4, 0x6b7078);
}

const W = 88, H = 96, X = 12, V = 64, TOP = 60, BASE = 92;
/** Khung xe đẩy: mái vải sọc, thùng xe, mặt bàn, bánh xe, tủ kính nếu cần. */
function cart(p: Px, color: Hex, stripe: Hex, glass = true): void {
  const r = dyeRamp(color), cream: Hex = 0xfff3dc;
  shadow(p, 44, BASE, 38, 4, 0.24);
  for (const x of [X + 2, X + V - 4]) p.box(x, 18, 2, TOP - 18, R.metal[1], INK_SOFT);
  p.part(INK, (q) => { q.poly([[X, 10], [X + V, 10], [X + V + 6, 22], [X - 6, 22]], (x) => (Math.floor((x - X + 60) / 8) % 2 ? stripe : cream)); for (let i = 0; i < 10; i++) q.ellipse(X - 2 + i * 7.6, 22, 3.8, 3, mixHex(i % 2 ? stripe : cream, 0x3b2331, 0.09)); });
  wheel(p, X + 12, BASE, 8); wheel(p, X + V - 12, BASE, 8);
  p.part(INK, (q) => { q.rect(X, TOP, V, 24, down(r, TOP, 24)); q.rect(X - 2, TOP - 3, V + 4, 4, down(R.metal, TOP - 3, 4)); });
  p.rect(X + 3, TOP + 4, V - 6, 1, r[0] as Hex); p.line(X + V, TOP + 4, X + V + 9, TOP - 2, 0x8e959e, 2);
  if (glass) { p.box(X + 2, 34, V - 4, TOP - 37, 0xe6f3f6, 0x7a98a6); p.rect(X + 2, 34, V - 4, 3, 0xaebbc1); }
}
const rim = (p: Px, x: number, y: number, w: number, h: number, c: Hex) => { p.rect(x - 1, y - 1, w + 2, 1, c); p.rect(x - 1, y + h, w + 2, 1, c); p.rect(x - 1, y, 1, h, c); p.rect(x + w, y, 1, h, c); };
const glare = (p: Px) => { for (const x of [X + 8, X + 40]) { p.tintPoly([[x + 8, 37], [x + 12, 37], [x + 2, 56], [x - 2, 56]], 0xffffff, 0.45); } rim(p, X + 2, 34, V - 4, TOP - 37, 0x7a98a6); };
const loaf = (p: Px, x: number, y: number) => { p.ellipse(x, y, 5.6, 2.6, (_, j) => (j < y ? 0xe9b064 : 0xc98742), 0x8a5428); for (let i = -1; i <= 1; i++) p.line(x + i * 3 - 1, y - 1, x + i * 3 + 0.6, y + 0.6, 0xf8dca0); };

/** Xe bánh mì tủ kính, bánh xe chạm đất ở (44, 92). Chữ trên biển viết sau khi thu nhỏ để không méo. */
export const CART_SIGN = { x: X + 7, y: 65, w: 50, h: 16 } as const;
export function paintBreadCart(): Px {
  const p = finePx(W, H);
  cart(p, 0xe0594a, 0xf2b63c);
  p.rect(X + 3, 46, V - 6, 1, 0x9fb4bd);
  for (let i = 0; i < 4; i++) { loaf(p, X + 11 + i * 14, 43); loaf(p, X + 11 + i * 14, 53); }
  p.box(X + 27, 50, 9, 6, 0x7fb069, INK_SOFT);
  glare(p);
  p.box(X + 7, 65, 50, 16, 0xfff3cf, INK_SOFT);
  return crisp(p);
}

/** Xe nước mía: máy ép hai trục, bó mía dựng cạnh, ly nước sẵn trên quầy. Cùng chỗ đặt biển với xe bánh mì. */
export function paintJuiceCart(): Px {
  const p = finePx(W, H), metal = down(R.metal, 34, 23);
  cart(p, 0x6fb36a, 0x6fb36a, false);
  for (let i = 0; i < 7; i++) { p.line(X + 42 + i * 3, 56, X + 45 + i * 2.6, 27, i % 2 ? 0xa9b85a : 0x8f6a7a, 2); p.line(X + 45 + i * 2.6, 27, X + 42 + i * 4, 23, 0x5f9a4a); }
  p.box(X + 6, 34, 22, 23, metal, INK);
  for (const y of [40, 48]) { p.ellipse(X + 17, y, 6, 3.4, 0xd5dde0, 0x5f6e77); p.line(X + 13, y - 1, X + 21, y + 1, 0x87979f); }
  p.line(X + 23, 44, X + 36, 36, 0xb7c76a, 2); p.ellipse(X + 4, 38, 4, 4, 0x4a4e58, INK);
  for (const x of [X + 33, X + 41]) { p.poly([[x - 3, 49], [x + 3, 49], [x + 2.4, 57], [x - 2.4, 57]], (_, j) => (j < 51 ? 0xf4f8fa : 0xc9cf6a), INK_SOFT); p.line(x, 49, x + 1.6, 44, 0xe0594a); }
  p.box(CART_SIGN.x, CART_SIGN.y, CART_SIGN.w, CART_SIGN.h, 0xfff3cf, INK_SOFT);
  return crisp(p);
}
