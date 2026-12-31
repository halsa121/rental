import { IRON, PAPER, UMBER, block, cover, dim, grain, lift, line, outside, pillow, shadow, solid, type Five } from './do-dac';
import { glow, rug } from './noi-that';
import { mixHex, roundCorners, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';

/** Đồ cho con: nôi kê cạnh giường bố mẹ, và phòng ngủ riêng khi đã lớn. Cùng quy ước với do-dac.ts: `x` là mép trái, `base` là chân món đồ. */

/** Mặt trên song trước của nôi cao hơn chân bấy nhiêu; em bé nằm trong nôi khuất từ đây trở xuống. */
export const CRIB_RAIL = 11;
const CRIB_BACK = 25;
const SHEET: Five = [0xfaf3e2, 0xeee2ca, 0xd8c6ab, 0xb09a80, 0x7d6a58];

/** Nôi gỗ có song, nệm êm và dây treo đồ chơi. */
export function crib(px: Px, x: number, base: number, w = 18, wood: Five = R.woodPale as unknown as Five): void {
  const back = base - CRIB_BACK, rail = base - CRIB_RAIL, mid = x + w / 2;
  shadow(px, mid, base - 0.6, w / 2 + 1.6, 2.6, 0.42);
  const bars = (p: Px, y0: number, y1: number, c: Hex) => { const n = Math.round((w - 3) / 3); for (let i = 1; i < n; i++) p.slab(x + 1 + ((w - 2) / n) * i - 0.5, y0, 1, y1 - y0, 0.3, c); };
  // Song sau và nệm
  px.rect(x + 1, back + 3, w - 2, base - back - 5, lift(R.blue[0], 0.62));
  px.part(line(wood), (p) => { bars(p, back + 2, base - 12, wood[2]); p.slab(x, back, w, 2.4, 1, (_, j) => (j < back + 0.9 ? lift(wood[0], 0.3) : wood[1]), undefined, 1, true); });
  px.part(line(SHEET), (p) => p.slab(x + 1.4, back + 5.4, w - 2.8, 15, 1.4, (i) => (i < x + 3 ? SHEET[0] : i > x + w - 3.4 ? SHEET[2] : SHEET[1]), undefined, 1, true));
  // Song trước và bốn chân
  px.rect(x + 1, rail + 2, w - 2, CRIB_RAIL - 5, lift(R.pinkCloth[0], 0.45));
  px.part(line(wood), (p) => {
    for (const lx of [x, x + w - 2]) { p.slab(lx, back - 1.6, 2, CRIB_BACK + 1.6, 0.8, (i) => (i < lx + 0.8 ? wood[0] : wood[2]), undefined, 1, true); }
    bars(p, rail + 1, base - 3, wood[1]);
    p.slab(x, rail, w, 2.2, 0.9, (_, j) => (j < rail + 0.9 ? lift(wood[0], 0.35) : wood[1]), undefined, 1, true);
    p.slab(x + 0.6, base - 4, w - 1.2, 1.8, 0.6, wood[2]);
  });
  // Dây treo sao và trăng, cao vừa phải để không che mặt em bé
  px.part(line(IRON), (p) => p.curve([[x + 1, back], [x + 1.4, back - 9], [mid, back - 9.6]], IRON[1], 1));
  for (const [dx, drop, c] of [[-4, 2.6, R.gold[1]], [0, 4, R.pinkCloth[0]], [4, 2.6, R.blue[0]]] as const) { px.rect(mid + dx - 0.25, back - 9.4, 0.5, drop, IRON[3]); px.part(mixHex(c, UMBER, 0.5), (p) => p.ellipse(mid + dx, back - 9.4 + drop + 1.2, 1.5, 1.5, (i) => (i < mid + dx ? lift(c, 0.35) : c))); }
}

/** Ba kiểu trang trí phòng con. */
export interface KidStyle { wall: Five; quilt: Five; drape: Ramp; rug: Five; toy: Ramp; motif: 'sao' | 'la' | 'nang' }
export const KID_STYLES: readonly KidStyle[] = [
  { motif: 'sao', wall: [0xe4eff6, 0xd3e4ef, 0xbdd3e2, 0x93afc3, 0x67849a], quilt: R.blue as unknown as Five, drape: R.gold, rug: [0xa9c8e4, 0x86acd0, 0x5f8ab4, 0x466a90, 0x304a68], toy: R.red },
  { motif: 'la', wall: [0xeef5dd, 0xdeebc6, 0xc8dbad, 0x9fb685, 0x73895f], quilt: R.leafCool as unknown as Five, drape: R.flame, rug: [0xe9c98f, 0xd9ae6b, 0xba8a4b, 0x92683a, 0x6a4a2c], toy: R.blue },
  { motif: 'nang', wall: [0xfdeee0, 0xfbdfca, 0xf2c8ad, 0xcfa088, 0x9c7466], quilt: R.pinkCloth as unknown as Five, drape: R.leafCool, rug: [0xf4c3b0, 0xe59f8c, 0xc67868, 0x9b594f, 0x6f3f3c], toy: R.gold },
];

const star = (px: Px, x: number, y: number, r: number, c: Hex): void => { px.polyFine(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const; }), () => c); };

/** Tường phòng con: hình dán, dây cờ, cửa sổ có rèm, đèn trần. `x0`, `x1` là hai mép phòng, đã sơn tường sẵn. */
export function kidWall(px: Px, x0: number, x1: number, { motif, drape }: KidStyle): void {
  const wide = x1 - x0, wx = x0 + wide / 2 + 0.5, ww = Math.min(27, x1 - wx - 5), wy = 17;
  const spots = [[7, 28], [13, 21], [20, 30], [8, 40], [24, 20], [wide - 4, 47], [16, 38]] as const;
  for (const [i, [dx, y]] of spots.entries()) {
    const x = x0 + dx, big = i % 2 ? 1.7 : 2.4;
    if (motif === 'sao') star(px, x, y, big + 0.5, i % 3 ? 0xf9d469 : 0xffffff);
    else if (motif === 'la') { px.ellipse(x, y, big, big * 0.62, i % 3 ? R.leafCool[0] : R.leaf[0]); px.rect(x - big, y - 0.25, big * 2, 0.5, R.leafCool[2]); }
    else { px.ellipse(x, y, big * 0.8, big * 0.8, i % 3 ? 0xf9c98a : 0xf6a9a4); px.ellipse(x, y, big * 0.35, big * 0.35, 0xfff2dc); }
  }
  // Dây cờ giăng ngang phòng
  const sag = (x: number) => 6 + Math.sin(((x - x0) / wide) * Math.PI) * 4;
  for (let x = x0 + 1; x < x1 - 1; x += 0.5) px.rect(x, sag(x), 0.5, 0.5, 0x8a6a58);
  const colors = [R.red[0], R.gold[1], R.leafCool[0], R.blue[0], R.pinkCloth[0]];
  for (let i = 0, x = x0 + 5; x < x1 - 5; x += 7, i++) { const y = sag(x), c = colors[i % colors.length]!; px.part(mixHex(c, UMBER, 0.5), (p) => p.polyFine([[x - 2.2, y + 0.4], [x + 2.2, y + 0.4], [x, y + 5]], (u) => (u < x ? lift(c, 0.3) : c))); }
  // Cửa sổ khung trắng, rèm ngắn
  const frame: Five = [0xfffaf0, 0xf3ead8, 0xd9ccb4, 0xae9f88, 0x7b6f5f], h = 24, view = outside(wx + 2, wy + 2, ww - 4, h - 4);
  px.part(line(frame), (p) => p.slab(wx, wy, ww, h, 1.2, (i, j) => (i < wx + 1.8 || j < wy + 1.8 ? frame[0] : i > wx + ww - 2 || j > wy + h - 2 ? frame[2] : Math.abs(i - wx - ww / 2) < 0.7 || Math.abs(j - wy - h / 2) < 0.6 ? frame[1] : view(i, j)), undefined, 1, true));
  const [d0, d1, d2] = drape as unknown as Five, fold = (i: number) => { const v = (((i - wx) % 3) + 3) % 3; return v < 0.9 ? lift(d0, 0.35) : v > 2.1 ? d2 : d1; };
  px.part(line(drape), (p) => { p.polyFine(roundCorners([[wx - 1.6, wy - 1], [wx + 6, wy - 1], [wx + 3, wy + h - 3], [wx - 2, wy + h - 3]], 0.8), fold); p.polyFine(roundCorners([[wx + ww - 6, wy - 1], [wx + ww + 1.6, wy - 1], [wx + ww + 2, wy + h - 3], [wx + ww - 3, wy + h - 3]], 0.8), fold); });
  px.part(line(R.wood), (p) => p.slab(wx - 3, wy - 2.4, ww + 6, 1.6, 0.8, R.wood[1]));
}

/** Giường đơn của trẻ con, kê đầu vào tường sau, có gối, chăn và gấu bông. */
export function kidBed(px: Px, x: number, base: number, w: number, d: number, wood: Five, { quilt, motif }: KidStyle): void {
  const h = 9, y = base - d - h, mid = x + w / 2;
  shadow(px, mid, base - 1, w / 2 + 2, 3.6, 0.42);
  // Đầu giường lượn tròn
  px.part(line(wood), (p) => p.polyFine(roundCorners([[x - 0.6, y + 6], [x - 0.6, y - 6], [x + 4, y - 11], [x + w - 4, y - 11], [x + w + 0.6, y - 6], [x + w + 0.6, y + 6]], 3), (i, j) => (j < y - 9 ? lift(wood[0], 0.3) : grain(wood, 6)(i, j))));
  if (motif === 'sao') star(px, mid, y - 5, 3, 0xffe9a8); else px.ellipse(mid, y - 5, 2.6, motif === 'la' ? 1.7 : 2.6, motif === 'la' ? R.leafCool[0] : 0xffd9a0);
  block(px, x, base, w, d - 2, 8, wood, undefined, (i, j) => (j > base - 6.6 && j < base - 1.6 && Math.abs(i - mid) > 0.7 ? (j < base - 6 ? wood[3] : wood[0]) : wood[2]), 1.2);
  block(px, x + 1.4, base - 7, w - 2.8, d - 3, 2, SHEET, solid(SHEET[0]), solid(SHEET[1]), 2.4);
  pillow(px, x + 4, y + 3, w - 8, 8, 0xf3e0b0);
  const pattern = (i: number, j: number): Hex => {
    const u = (((i - x + (Math.floor((j - y) / 6) % 2) * 3.5) % 7) + 7) % 7 - 3.5, v = (((j - y) % 6) + 6) % 6 - 3;
    return Math.hypot(u, v) < 1.2 ? PAPER : mixHex(quilt[0], quilt[1], 0.3);
  };
  cover(px, x + 0.6, y + 14.5, w - 1.2, base - 7, quilt, pattern, [], y + 34, 7.4);
}
/** Gấu bông ngồi. */
export function teddy(px: Px, x: number, base: number, s = 1): void {
  const c = R.clay;
  shadow(px, x, base - 0.3, 4.4 * s, 1.4 * s, 0.34);
  px.part(line(c), (p) => {
    for (const k of [-1, 1]) { p.ellipse(x + k * 2.9 * s, base - 11 * s, 1.5 * s, 1.5 * s, c[1]); p.ellipse(x + k * 3.2 * s, base - 1.6 * s, 1.8 * s, 1.5 * s, c[0]); }
    p.ellipse(x, base - 3.8 * s, 3.4 * s, 3.6 * s, (i, j) => (Math.hypot(i - x, j - base + 3.4 * s) < 1.8 * s ? lift(c[0], 0.45) : c[1]));
    p.ellipse(x, base - 8.6 * s, 3.5 * s, 3 * s, (i, j) => (Math.hypot(i - x, j - base + 7.8 * s) < 1.4 * s ? lift(c[0], 0.5) : i < x - 1 ? c[0] : c[1]));
  });
  for (const k of [-1.3, 1]) px.rect(x + k * s, base - 9.2 * s, 0.5, 1, UMBER);
  px.rect(x - 0.5, base - 8.2 * s, 1, 0.5, UMBER);
}
/** Kệ thấp hai tầng: sách truyện, xe đồ chơi, hộp xếp hình, đèn ngủ ở trên. */
export function toyShelf(px: Px, x: number, base: number, w: number, wood: Five, toy: Ramp): void {
  const h = 19, y = base - h, half = y + h / 2;
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.5, 2.4, 0.4);
  px.rect(x, y, w, h, dim(wood[2], 0.25));
  px.part(line(wood), (p) => {
    for (const lx of [x, x + w - 1.6]) p.slab(lx, y, 1.6, h, 0.4, (i) => (i < lx + 0.7 ? wood[0] : wood[2]), undefined, 1, true);
    for (const j of [y, half - 0.8, base - 1.6]) p.slab(x, j, w, 1.6, 0.4, (_, v) => (v < j + 0.7 ? lift(wood[0], 0.25) : wood[1]), undefined, 1, true);
  });
  const books = [R.red[1], R.gold[1], R.blue[1], R.leafCool[1], R.purple[0]];
  for (let i = 0, at = x + 2.6; i < 5; i++, at += 2.2) { const c = books[i]!, tall = 5 + (i % 3) * 0.7; px.part(mixHex(c, UMBER, 0.5), (p) => p.slab(at, half - 0.8 - tall, 1.7, tall, 0.3, (u) => (u < at + 0.6 ? lift(c, 0.35) : c), undefined, 1, true)); }
  if (w > 18) { const cx = x + w - 5; px.part(line(toy), (p) => p.ellipse(cx, half - 3, 2.2, 2.2, (i, j) => (i + j < cx + half - 4 ? lift(toy[0]!, 0.4) : Math.abs(j - half + 3) < 0.6 ? PAPER : toy[1]!))); }
  // Ô tô và khối gỗ
  const cy = base - 1.6;
  px.part(line(toy), (p) => { p.slab(x + 3, cy - 3.6, 8, 2.8, 1, toy[1]!, undefined, 1, true); p.slab(x + 5, cy - 5.6, 4, 2.4, 0.8, 0xd3ecf2, undefined, 1, true); });
  for (const i of [4.6, 9.4]) px.ellipse(x + i, cy - 0.8, 1, 1, UMBER);
  for (const [i, j, c] of [[12.4, 0, R.gold[1]], [15.4, 0, R.leafCool[1]], [13.8, 2.8, R.purple[0]]] as const) if (x + i + 3 < x + w) px.part(mixHex(c, UMBER, 0.5), (p) => p.slab(x + i, cy - j - 2.8, 2.8, 2.8, 0.3, (u) => (u < x + i + 1 ? lift(c, 0.35) : c), undefined, 1, true));
  // Đèn ngủ hình nấm
  const lx = x + 5;
  glow(px, lx, y - 4, 8, 0.16);
  px.part(line(R.gold), (p) => { p.slab(lx - 1.2, y - 3.6, 2.4, 3.6, 0.6, 0xfff3da); p.ellipse(lx, y - 4.6, 3.4, 2.6, (i, j) => (j > y - 3.6 ? 0xffe8b0 : i < lx - 1 ? 0xffb38a : 0xf58f6c)); });
}
/** Thảm tròn hai màu. */
export const kidRug = (px: Px, x: number, y: number, w: number, h: number, { rug: c }: KidStyle): void => rug(px, x, y, w, h, c);
