import { paintPhuong, paintStreetTree } from './cay';
import { PAPER, SHADE, UMBER, lift, line, shadow, wash, type Five } from './do-dac';
import { caption } from './glyphs';
import { FIT, shrink } from './nguoi';
import { CAP } from './phong';
import { clump, finePx, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';
import { CART_SIGN, paintBicycle, paintBreadCart, paintJuiceCart, paintMoto } from './xe';

/** Cảnh quanh khu trọ, cùng góc nhìn với phòng. Ba dải mặt đất lặp ngang mỗi `STRIP_W`, cao `STRIP_H` (điểm ảnh là luỹ thừa của 2). */
export const STRIP_W = 256, STRIP_H = 128;
const STEEL: Five = [0x8fc3b4, 0x5f9c8c, 0x3f7a6c, 0x2f5d54, 0x24463f];
const edge = mixHex(CAP[4], UMBER, 0.4);

/** Nhiễu mềm nối liền hai mép dải. */
function loop(x: number, y: number, sx: number, sy: number, seed: number): number {
  const u = x / STRIP_W;
  return smoothNoise(x / sx, y / sy, seed) * (1 - u) + smoothNoise((x - STRIP_W) / sx, y / sy, seed) * u;
}
function grass(px: Px, y0: number, h: number, seed: number): void {
  px.rect(0, y0, STRIP_W, h, (x, y) => wash([0xb3cf7a, 0x9dbf66, 0x86ab58], loop(x, y, 32, 9, seed) * 1.3 - 0.15));
  for (let i = 0; i < STRIP_W / 6; i++) {
    const x = 4 + hash2(i, 5, seed) * (STRIP_W - 8), y = y0 + 6 + hash2(i, 6, seed) * (h - 9);
    if (i % 5) for (let k = -1; k <= 1; k++) px.curve([[x, y + 1.5], [x + k * 1.7, y - 2]], i % 2 ? 0xc7dd8c : R.leaf[2], 0.5);
    else px.slab(x - 1, y, 2.6, 1.4, 0.5, [0xfdf8ee, 0xf9b6c4, 0xfbd98a][(i / 5) % 3 | 0] as Hex);
  }
}
/** Sân lát gạch trong hàng rào, từ tường sau ra tới mép đường. */
export function yard(): Px {
  const px = finePx(STRIP_W, STRIP_H);
  px.rect(0, 0, STRIP_W, STRIP_H, (x, y) => {
    const row = Math.floor(y / 16), col = Math.floor(x / 32 + (row % 2) * 0.5), a = (((x + (row % 2) * 16) % 32) + 32) % 32, b = y - row * 16;
    if (a < 0.5 || b < 0.5) return 0xb08f72;
    const c = wash([0xecc7a4, 0xdfb48e, 0xd0a27c], 0.1 + hash2(((col % 8) + 8) % 8, row, 19) * 0.7);
    return a < 1 || b < 1 ? lift(c, 0.35) : c;
  });
  return px;
}
export function lawn(): Px { const px = finePx(STRIP_W, STRIP_H); grass(px, 0, STRIP_H, 3); return px; }
/** Vỉa hè, bó vỉa, lòng đường và lề cỏ bên kia. */
export function road(): Px {
  const px = finePx(STRIP_W, STRIP_H);
  px.rect(0, 0, STRIP_W, 30, (x, y) => { const c = Math.floor(x / 16), r = Math.floor(y / 10), a = x - c * 16, b = y - r * 10; return a < 0.5 || b < 0.5 ? 0xb5a58c : lift((c + r) % 2 ? 0xe2d2b4 : 0xd8c6a6, a < 1 || b < 1 ? 0.35 : hash2(c, r, 4) * 0.12); });
  px.rect(0, 30, STRIP_W, 6, (x, y) => (y < 31 ? PAPER : y < 33 ? (Math.floor(x / 32) % 2 ? R.red[0] : 0xf0ead9) : y > 35 ? 0x6f6a68 : Math.floor(x / 32) % 2 ? R.red[2] : 0xcfc7b6));
  px.rect(0, 36, STRIP_W, 72, (x, y) => { const c = wash([0x9a9698, 0x8c888c, 0x7f7b81], loop(x, y, 40, 11, 6) * 1.2 - 0.1); return y < 39 ? mixHex(c, SHADE, 0.2) : c; });
  for (let i = 0; i < 46; i++) px.rect(4 + hash2(i, 2, 8) * (STRIP_W - 8), 41 + hash2(i, 3, 8) * 62, 1, 0.5, i % 2 ? 0xaaa6a8 : 0x6f6b72);
  for (const x of [12, 76, 140, 204]) px.polyFine(roundCorners([[x + 3, 70], [x + 38, 70], [x + 35, 73.5], [x, 73.5]], 1), () => 0xfbeecb);
  px.rect(0, 108, STRIP_W, 4, (_, y) => (y < 109 ? PAPER : y < 111 ? R.stone[0] : R.stone[2]));
  grass(px, 112, 16, 9);
  return px;
}

/** Tường gạch quét vôi phía sau sân. Rộng 128, ghép ngang được. */
export const WALL_TILE_W = 128, WALL_TILE_H = 64;
export function backWall(): Px {
  const px = finePx(WALL_TILE_W, WALL_TILE_H), top = 12;
  px.rect(0, top, WALL_TILE_W, WALL_TILE_H - top, (x, y) => {
    const h = WALL_TILE_H - y, u = Math.min(1, x / WALL_TILE_W), n = smoothNoise(x / 12, y / 7, 5) * (1 - u) + smoothNoise((x - WALL_TILE_W) / 12, y / 7, 5) * u;
    if (h < 14) return h > 13 ? 0xc4e2cb : wash([0xa9d0b6, 0x8dbb9f, 0x7cab90], n);
    // Vài mảng vữa bong lộ gạch.
    if (n > 0.77 && h < 40) { const row = Math.floor(y / 4), a = (((x + (row % 2) * 4) % 8) + 8) % 8; return a < 0.6 || y - row * 4 < 0.6 ? 0xd8bd9c : R.brick[1]; }
    return wash([0xf8e8c8, 0xf1dcb4, 0xe5cb9e], n * 1.2 - 0.1);
  });
  // Mũ ngói.
  px.rect(0, top - 6, WALL_TILE_W, 7, (x, y) => { const a = ((x % 8) + 8) % 8; return y < top - 5 ? R.roofTile[0] : y > top ? R.roofTile[4] : a < 1 ? R.roofTile[3] : a < 3 ? R.roofTile[0] : R.roofTile[1]; });
  px.rect(0, top - 6.5, WALL_TILE_W, 0.5, line(R.roofTile)); px.rect(0, top + 1, WALL_TILE_W, 0.5, edge); px.rect(0, top + 1.5, WALL_TILE_W, 1.5, 0xcdb288);
  // Ô thông gió.
  for (const x of [22, 86]) for (let k = 0; k < 3; k++) { const a = x + k * 7, b = 25; px.part(edge, (p) => p.rect(a, b, 6, 9, 0xe0c79c)); px.rect(a + 1, b + 1, 4, 7, 0x7fa389); px.rect(a + 2.5, b + 1, 1, 7, 0xf1dcb4); px.rect(a + 1, b + 4, 4, 1, 0xf1dcb4); }
  px.rect(0, WALL_TILE_H - 0.5, WALL_TILE_W, 0.5, edge);
  return px;
}

/** Hàng rào thấp sát vỉa hè. Rộng 64, ghép ngang được. */
export const FENCE_W = 64, FENCE_H = 32;
export function fence(): Px {
  const px = finePx(FENCE_W, FENCE_H);
  for (let x = 2; x < FENCE_W; x += 8) px.part(line(STEEL), (p) => { p.slab(x + 1, 3, 2, 18, 0.8, (i) => (i < x + 2 ? STEEL[0] : STEEL[2]), undefined, 1, true); p.ellipse(x + 2, 3, 1.4, 1.6, STEEL[1]); });
  for (const y of [7, 15]) { px.rect(0, y, FENCE_W, 1.6, (_, j) => (j < y + 0.6 ? STEEL[0] : STEEL[2])); px.rect(0, y + 1.6, FENCE_W, 0.5, line(STEEL)); }
  px.rect(0, 18, FENCE_W, FENCE_H - 18, (x, y) => (y < 18.5 || y >= FENCE_H - 0.5 ? edge : y < 21 ? CAP[0] : y < 22 ? CAP[3] : y > FENCE_H - 4 ? 0x8dbb9f : wash([CAP[0], CAP[1], CAP[2]], 0.25 + (y - 22) / 20 + (Math.abs((x % 32) - 16) < 0.4 ? 0.3 : 0))));
  return px;
}

/** Tường hông ở hai đầu sân, nhìn dọc theo tường: gờ ngói chạy từ tường sau ra trước, tận cùng là trụ. */
export const SIDE_WALL_W = 14, SIDE_WALL_H = 192;
export function sideWall(): Px {
  const px = finePx(SIDE_WALL_W, SIDE_WALL_H), tile = R.roofTile, w = SIDE_WALL_W, face = SIDE_WALL_H - 60;
  px.part(line(tile), (p) => p.rect(1.5, 0, w - 3, face, (x, y) => { const lap = (y + (x > w / 2 ? 5 : 0)) % 10; return Math.abs(x - w / 2) < 1.6 ? (x < w / 2 ? lift(tile[0], 0.15) : tile[0]) : lap < 0.6 ? mixHex(tile[2], tile[3], 0.5) : x > w / 2 ? tile[2] : tile[1]; }));
  px.part(edge, (p) => p.rect(2, face, w - 4, 60, (x, y) => { const h = SIDE_WALL_H - y, k = x < 3.6 ? 0 : x > w - 4.4 ? 2 : 1; return h < 16 ? ([0xc4e2cb, 0x8dbb9f, 0x6f9d85] as const)[k]! : mixHex(CAP[k]!, SHADE, y < face + 7 ? 0.2 : 0); }));
  px.part(line(tile), (p) => p.slab(0, face - 5, w, 7, 1.4, (_, y) => (y < face - 3 ? tile[0] : y > face ? tile[3] : tile[1]), undefined, 1, true));
  px.part(edge, (p) => p.rect(0.5, SIDE_WALL_H - 5, w - 1, 5, (_, y) => (y < SIDE_WALL_H - 4 ? CAP[0] : CAP[2])));
  return px;
}

/** Cổng sắt mở hai cánh. Tên khu trọ do game viết vào `GATE_SIGN`. Chân cổng ở mép dưới. */
export const GATE_W = 176, GATE_H = 122;
export const GATE_SIGN = { x: 20, y: 11, w: 136, h: 20 } as const;
export function gate(): Px {
  const px = finePx(GATE_W, GATE_H), base = GATE_H - 2, tile = R.roofTile;
  for (const x of [8, GATE_W - 26]) {
    shadow(px, x + 10, base, 14, 3, 0.4);
    px.part(edge, (p) => { p.rect(x, 34, 18, base - 34, (i, j) => (j > base - 16 ? (i < x + 2 ? 0xc4e2cb : i > x + 14 ? 0x6f9d85 : 0x8dbb9f) : i < x + 2 ? CAP[0] : i > x + 14 ? CAP[3] : i > x + 12 ? CAP[2] : CAP[1])); p.rect(x - 1.5, base - 5, 21, 5, (_, j) => (j < base - 4 ? CAP[0] : CAP[2])); });
    for (const y of [48, 78]) px.part(edge, (p) => p.rect(x + 4, y, 10, 10, (i, j) => (i < x + 5 || j < y + 1 ? R.clay[3] : R.clay[1])));
  }
  // Mái ngói che bảng tên.
  px.part(line(tile), (p) => p.polyFine([[10, 0.5], [GATE_W - 10, 0.5], [GATE_W - 1, 9], [1, 9]], (x, y) => { const a = ((x % 6) + 6) % 6; return y > 7.4 ? tile[3] : a < 0.8 ? tile[3] : a < 2.6 ? tile[0] : tile[1]; }));
  px.part(line(R.woodDark), (p) => p.slab(12, 8, GATE_W - 24, 26, 1.6, (i, j) => (j < 9 || i < 13 ? R.wood[0] : j > 32 ? R.wood[4] : R.wood[2]), undefined, 1, true));
  px.part(R.wood[4], (p) => p.slab(15, 10.5, GATE_W - 30, 21, 1, (_, j) => (j < 11.5 ? 0x254b45 : 0x2f6058), undefined, 1, true));
  px.slab(16.5, 12, GATE_W - 33, 18, 0.8, null, R.gold[2], 0.5);
  // Hai cánh cổng mở vào trong.
  for (const [x0, dir] of [[26, 1], [GATE_W - 26, -1]] as const) for (let k = 0; k < 6; k++) {
    const x = x0 + dir * (1 + k * 4.4), dy = -k * 2.2;
    px.part(line(STEEL), (p) => { p.slab(x - 0.8, 50 + dy, 2, base - 52, 0.8, (i) => (i < x ? STEEL[0] : STEEL[2]), undefined, 1, true); for (const y of [54, 80, base - 8]) p.rect(x - (dir > 0 ? 0.6 : 3.8), y + dy, 4.8, 1.6, STEEL[1]); });
  }
  // Đèn cổng.
  for (const x of [17, GATE_W - 17]) px.part(line(R.gold), (p) => { p.slab(x - 3, 38, 6, 7, 1.6, 0xfff0b8); p.rect(x - 3.6, 37, 7.2, 1.4, R.metal[4]); });
  return px;
}

/** Cột điện với mớ dây. Dây chạy hết bề ngang hình, đặt cách nhau 240 là nối liền; cột cuối tuyến chỉ có dây bên trái. */
export const POLE_W = 240;
export function pole(last = false): Px {
  const px = finePx(POLE_W, 210), X = POLE_W / 2, base = 207, stone = R.cement;
  for (let k = 0; k < 7; k++) {
    const y = 20 + k * 4.4, sag = 9 + k * 2.6, ink: Hex = k % 3 === 1 ? 0x5a5560 : 0x3f3a44;
    for (const side of last ? [0] : [0, 1]) px.curve(Array.from({ length: 13 }, (_, i) => { const t = i / 12, d = side ? t : 1 - t; return [side ? X + t * X : t * X, y + sag * d * (2 - d)] as const; }), ink, 0.5);
  }
  shadow(px, X, base, 11, 3, 0.4);
  px.part(line(stone), (p) => p.polyFine([[X - 3, 4], [X + 3, 4], [X + 5, base], [X - 5, base]], (x, y) => { const u = (x - X) / (3 + (y / base) * 2); return u < -0.45 ? stone[0] : u > 0.45 ? stone[3] : smoothNoise(x / 3, y / 13, 9) > 0.7 ? stone[2] : stone[1]; }));
  px.part(line(R.woodDark), (p) => { p.slab(X - 20, 14, 40, 4.4, 0.8, (_, j) => (j < 15.4 ? R.woodDark[0] : R.woodDark[2]), undefined, 1, true); });
  for (const x of [-17, -8, 7, 15]) px.part(line(R.wallWhite), (p) => p.slab(X + x, 9.6, 3.4, 5, 1, (i) => (i < X + x + 1.2 ? PAPER : R.wallWhite[2]), undefined, 1, true));
  px.part(line(R.metal), (p) => p.slab(X + 4, 52, 13, 19, 1.2, (i, j) => (i < X + 5.4 || j < 53.4 ? R.metal[0] : i > X + 15 ? R.metal[3] : R.metal[1]), undefined, 1, true)); px.slab(X + 7.6, 57, 6, 5, 0.6, R.gold[1]);
  for (const r of [5, 7, 9]) px.ring(X - 4, 60, r, r * 0.9, 0.5, 0x3f3a44);
  // Tờ rơi dán quanh cột.
  for (const [dx, y, c] of [[-3.4, 132, PAPER], [0.4, 139, R.gold[0]], [-2.6, 146, 0xbfdfe8]] as const) { px.slab(X + dx, y, 4.6, 6, 0.3, c); px.rect(X + dx + 1, y + 1.4, 2.6, 0.5, R.red[1]); px.rect(X + dx + 1, y + 3, 2.6, 0.5, 0x8a8480); }
  // Cần đèn đường.
  px.part(line(R.metal), (p) => { p.curve([[X + 3, 92], [X + 16, 84], [X + 30, 83]], R.metal[2], 1.6); p.slab(X + 27, 81.4, 13, 4, 1.6, R.metal[1]); }); px.slab(X + 29, 85.2, 9, 1.4, 0.6, 0xfff0b8);
  return px;
}
/** Chỗ bóng đèn của cột điện, tính từ góc trên trái hình. */
export const POLE_LAMP = [POLE_W / 2 + 33.5, 86] as const;

/** Phố xa sau tường: hai lớp nhà ống, mái ngói, bồn nước, hàng cây. Ghép ngang được. */
export const TOWN_W = 512, TOWN_H = 128;
export function town(): Px {
  const px = finePx(TOWN_W, TOWN_H), haze = (c: Hex, t: number): Hex => mixHex(c, 0xcfe3ea, t);
  const wrap = (x: number, w: number, draw: (x: number) => void) => { draw(x); if (x + w > TOWN_W) draw(x - TOWN_W); };
  for (const [layer, fade] of [[0, 0.7], [1, 0.42]] as const) for (let i = 0, x = layer * 13; x < TOWN_W - 8; i++) {
    const w = 26 + Math.floor(hash2(i, layer, 41) * 5) * 5, h = (layer ? 26 : 56) + Math.floor(hash2(i, layer, 42) * 42), wall = haze([0xe9d3a0, 0xcfdde0, 0xe7c3ae, 0xdfe3cf][Math.floor(hash2(i, layer, 43) * 4)] as Hex, fade), ink = haze(0x6b5a55, fade * 0.85), y = TOWN_H - h, low = h < 40 && layer === 1;
    wrap(x, w + 12, (a) => {
      px.part(ink, (p) => p.rect(a, y, w, h, (q) => (q > a + w - 5 ? mixHex(wall, 0x7d8a96, 0.18) : q < a + 3 ? lift(wall, 0.4) : wall)));
      if (low) px.part(ink, (p) => p.polyFine([[a - 3, y + 2], [a + 6, y - 11], [a + w - 6, y - 11], [a + w + 3, y + 2]], (q, j) => haze((j - y + 11) % 4 < 1 ? R.roofTile[0] : ((q + Math.floor((j - y + 11) / 4) * 3) % 6 + 6) % 6 < 1 ? R.roofTile[3] : R.roofTile[1], fade)));
      else if (i % 2) px.part(ink, (p) => p.slab(a + 4, y - 8, 11, 8, 2, haze(0xaebbc1, fade), undefined, 1, true));
      else { px.rect(a + w - 7, y - 11, 0.5, 11, ink); px.rect(a + w - 11, y - 9, 8, 0.5, ink); }
      for (let b = y + 7; b < TOWN_H - 10; b += 13) for (let c = a + 5; c + 6 < a + w - 4; c += 10) px.part(ink, (p) => p.rect(c, b, 5.5, 6.5, (_, j) => haze(j < b + 2 ? 0x9cc6d5 : 0x6d92a4, fade)));
    });
    x += w + (layer ? 5 : 2);
  }
  const far: Ramp = R.leafCool.map((c) => haze(c, 0.3));
  for (let i = 0; i < 16; i++) wrap(i * 32, 60, (a) => clump(px, [[a + 18, TOWN_H - 6 - hash2(i, 4) * 8, 22, 10 + hash2(i, 9) * 5]], far, 71 + i, { line: haze(0x3f6a4a, 0.35) }));
  return px;
}

export function cloud(): Px {
  const px = finePx(104, 34);
  for (const [dy, c] of [[0, 0xd5e6ec], [-2.5, 0xf4f6f0]] as const) for (const [x, y, rx, ry] of [[24, 25, 20, 7], [48, 17, 21, 13], [74, 22, 24, 9], [36, 24, 22, 8]] as const) px.ellipse(x, y + dy, rx - (dy ? 2 : 0), ry - (dy ? 2 : 0), c);
  return px;
}

/** Bồn cây dài trước hàng rào hoặc cạnh nhà. */
export function planter(): Px {
  const px = finePx(72, 34), base = 32;
  shadow(px, 36, base, 36, 3, 0.36);
  clump(px, [[14, 14, 12, 8], [30, 12, 13, 9], [47, 13, 13, 9], [60, 15, 10, 7]], R.leaf, 23, { accent: [0xf28a6a, 0xf9b6c4, 0xfbd98a], accentRate: 0.35 });
  px.part(line(R.clay), (p) => p.slab(2, 19, 68, 12.5, 1.4, (i, j) => (j < 20.5 ? R.clay[0] : ((i - 2) % 12 < 0.6 && j > 21) || Math.abs(j - 25.5) < 0.3 ? R.clay[3] : j > 29 ? R.clay[3] : R.clay[1]), undefined, 1, true));
  return px;
}

export const DYES: Record<string, Ramp> = { do: R.red, xanh: R.blue, den: [0x6d6a78, 0x54505f, 0x413d4b, 0x33303c, 0x28252f], kem: [0xfaf1dd, 0xeadcc0, 0xd6c5a4, 0xb29f80, 0x877660] };
export const motorbike = (dye: keyof typeof DYES): Px => shrink(paintMoto(DYES[dye] as Ramp, 0));
export const bicycle = (): Px => shrink(paintBicycle(0x5f93c4, 0));
function labelled(cart: Px, text: string, ink: Hex): Px {
  const px = shrink(cart), { x, y, w, h } = CART_SIGN;
  caption(px, text, x * FIT, y * FIT + 0.5, w * FIT, h * FIT, ink, 0.5);
  return px;
}
export const breadCart = (): Px => labelled(paintBreadCart(), 'BÁNH MÌ', 0xb8382c);
export const juiceCart = (): Px => labelled(paintJuiceCart(), 'NƯỚC MÍA', 0x3f7f3f);
export const streetTree = (): Px => paintStreetTree(3);
export const flameTree = (): Px => paintPhuong(0.5);

/** Biển cắm trên lô đất trống hai bên khu trọ. */
export function landSign(): Px {
  const px = finePx(78, 54), base = 51;
  for (const x of [14, 64]) { shadow(px, x, base, 6, 2, 0.4); px.part(line(R.woodDark), (p) => p.rect(x - 2, 8, 4, base - 8, (i) => (i < x - 0.8 ? R.wood[0] : R.wood[2]))); }
  px.part(line(R.woodDark), (p) => p.slab(2, 3, 74, 31, 1.6, (i, j) => (i < 4 || j < 5 ? R.wood[0] : j > 32 || i > 74 ? R.wood[3] : R.wood[1]), undefined, 1, true));
  px.part(R.wood[4], (p) => p.slab(5, 6, 68, 25, 1, (_, j) => (j < 7.4 ? PAPER : 0xfbf0d6), undefined, 1, true));
  caption(px, 'ĐẤT TRỐNG', 6, 7, 66, 14, 0xb8382c, 1);
  caption(px, 'BẤM ĐỂ MUA', 6, 21, 66, 9, 0x5a4334, 0.5);
  return px;
}
