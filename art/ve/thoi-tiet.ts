import type { Mover } from './hang-rong';
import { PAPER, SHADE, UMBER, line, shadow } from './do-dac';
import { clump, finePx, mixHex, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';

/** Đồ vật chỉ hiện theo mùa hoặc khi có sự kiện: ô che mưa, đào đường, mèo của xóm, đồ Tết. */

/** Ô che mưa. Chân cán ở giữa mép dưới. */
export function umbrella(ramp: Ramp): Px {
  const px = finePx(34, 40), X = 17, rim = 14;
  px.part(R.metal[4], (p) => p.rect(X - 0.5, 10, 1, 25, R.metal[1]));
  px.part(line(R.woodDark), (p) => p.curve([[X, 33], [X, 37], [X + 3, 37.5]], R.wood[1], 1.2));
  px.part(line(ramp), (p) => p.polyFine([[1, rim], [3, 9], [8, 4.5], [X, 2.5], [26, 4.5], [31, 9], [33, rim], [28, 12.4], [22.5, rim], [X, 12.4], [11.5, rim], [6, 12.4]], (x, y) => {
    const u = (x - X) / 16, gore = Math.abs(Math.abs(u) - 0.34 * (y / rim)) < 0.03 || Math.abs(u) < 0.02;
    return gore ? ramp[3] as Hex : u < -0.3 && y < 9 ? ramp[0] as Hex : u > 0.42 || y > 11.6 ? ramp[2] as Hex : ramp[1] as Hex;
  }));
  px.rect(X - 0.5, 0.5, 1, 2.5, R.metal[3]);
  return px;
}

/** Rào chắn sọc đỏ trắng của đội làm đường. */
export function barrier(): Px {
  const px = finePx(56, 34), base = 32;
  shadow(px, 28, base, 26, 2.4, 0.36);
  for (const x of [8, 46]) px.part(line(R.metal), (p) => { p.polyFine([[x, 6], [x + 2.4, 6], [x + 5, base], [x + 2.6, base]], () => R.metal[2]); p.polyFine([[x, 6], [x + 2.4, 6], [x, base], [x - 2.6, base]], () => R.metal[1]); });
  for (const y of [7, 17]) px.part(line(R.red), (p) => p.rect(2, y, 52, 6, (i, j) => { const red = (((i + j) % 12) + 12) % 12 < 6; return j < y + 1 ? (red ? R.red[0] : PAPER) : j > y + 4.6 ? (red ? R.red[3] : 0xcfc7b6) : red ? R.red[1] : 0xf0ead9; }));
  px.part(line(R.gold), (p) => p.slab(25, 2, 6, 5, 1.6, (i) => (i < 27 ? R.gold[0] : R.gold[2])));
  return px;
}

/** Cọc tiêu giao thông. */
export function cone(): Px {
  const px = finePx(16, 22), base = 20;
  shadow(px, 8, base, 7, 2, 0.36);
  px.part(line(R.flame), (p) => { p.polyFine([[7, 2], [9, 2], [12.4, base - 2], [3.6, base - 2]], (x, y) => ((y > 7 && y < 11) ? (x < 7 ? PAPER : 0xdcd6c8) : x < 7 ? R.flame[0] : x > 9.6 ? R.flame[2] : R.flame[1])); p.slab(1.5, base - 3, 13, 3, 0.8, (_, j) => (j < base - 2 ? R.flame[1] : R.flame[3])); });
  return px;
}

/** Hố đào giữa đường cùng đống đất và ống cống mới. */
export function roadwork(): Px {
  const px = finePx(150, 46), base = 42, soil = [0xc79a68, 0xad7f50, 0x916640, 0x734d31, 0x583a27] as const;
  px.part(line(soil), (p) => p.polyFine([[52, 24], [96, 22], [104, 32], [98, 42], [46, 43], [42, 33]], (x, y) => (y < 27 ? soil[2] : y > 39 ? mixHex(soil[4], SHADE, 0.35) : (x + y * 2) % 13 < 2 ? soil[3] : soil[4])));
  shadow(px, 22, base, 21, 3, 0.36);
  px.part(line(soil), (p) => { p.polyFine([[1, base], [5, 33], [11, 27], [16, 19], [23, 16], [29, 20], [35, 28], [41, 34], [44, base]], (x, y) => { const v = (x - 22) / 20 + (y - 28) / 30; return (Math.floor(x * 1.3) * 7 + Math.floor(y) * 13) % 17 === 0 ? soil[3] : v < -0.55 ? soil[0] : v < 0.35 ? soil[1] : soil[2]; }); });
  for (const [x, y] of [[9, 38], [31, 36], [24, 25], [38, 40]] as const) px.part(line(R.stone), (p) => p.ellipse(x, y, 2, 1.4, R.stone[1]));
  for (const [x, y] of [[112, base], [130, base], [121, base - 11]] as const) { if (y === base) shadow(px, x + 1, base, 9, 2, 0.36); px.part(line(R.cement), (p) => p.ellipse(x, y - 6.5, 8, 6.5, (i, j) => (i < x - 3 && j < y - 7 ? R.cement[0] : i > x + 4 || j > y - 3 ? R.cement[2] : R.cement[1]))); px.part(R.cement[4], (p) => p.ellipse(x, y - 6.5, 4.8, 3.9, (_, j) => (j < y - 7 ? mixHex(UMBER, R.cement[4], 0.3) : R.cement[4]))); }
  return px;
}

/** Chậu mai vàng, đào hoặc quất ngày Tết. */
export function tetPot(kind: 'mai' | 'dao' | 'quat'): Px {
  const px = finePx(44, 62), X = 22, base = 59, flowers: Ramp = kind === 'mai' ? [0xffef9a, 0xfbd23f, 0xe5ab2a] : kind === 'dao' ? [0xffdbe2, 0xf79bb1, 0xdc6a88] : [0xffc861, 0xf79a2e, 0xd9711f];
  shadow(px, X, base, 15, 3, 0.4);
  if (kind === 'quat') clump(px, [[X, 12, 9, 8], [X - 5, 22, 12, 9], [X + 6, 23, 12, 9], [X, 32, 16, 9]], R.leaf, 12);
  else {
    px.part(line(R.bark), (p) => { p.curve([[X, 44], [X - 2, 34], [X + 1, 22], [X - 1, 8]], R.bark[1], 2); for (const [x, y, u, v] of [[X - 1, 34, 6, 22], [X, 30, 38, 18], [X, 22, 11, 9], [X, 20, 33, 7]] as const) p.curve([[x, y], [(x + u) / 2, (y + v) / 2 + 2], [u, v]], R.bark[1], 1.2); });
    clump(px, [[X - 8, 30, 5, 3.4], [X + 10, 27, 5, 3.4], [X, 14, 5, 3.4]], R.leaf, 31);
  }
  for (let i = 0; i < 30; i++) {
    // Rải hoa theo góc vàng để không bông nào chồng khít lên bông nào
    const a = i * 2.4, d = Math.sqrt((i + 0.5) / 30), x = X + Math.cos(a) * 17 * d, y = 21 + Math.sin(a) * 16 * d;
    if (kind === 'quat') { if (y > 7 || Math.abs(x - X) < 7) px.part(R.flame[3], (p) => p.ellipse(x * 0.9 + X * 0.1, y + 1, 1.6, 1.6, flowers[1]!)); if (y > 7) px.speck(x * 0.9 + X * 0.1 - 0.5, y + 0.5, flowers[0]!); }
    else { px.part(mixHex(flowers[2]!, UMBER, 0.35), (p) => p.ellipse(x, y, 1.9, 1.7, flowers[1]!)); px.speck(x - 1, y - 0.5, flowers[0]!); px.speck(x - 0.5, y - 1, flowers[0]!); px.speck(x, y, flowers[2]!); }
  }
  // Bao lì xì treo cành
  for (const [x, y] of [[X - 11, 30], [X + 12, 32], [X + 4, 38]] as const) { px.part(line(R.red), (p) => p.rect(x, y, 4, 6, (_, j) => (j < y + 1.5 ? R.red[2] : R.red[1]))); px.rect(x + 1.5, y + 2.5, 1, 1.5, R.gold[1]); }
  px.part(line(R.clay), (p) => p.polyFine([[X - 12, 43], [X + 12, 43], [X + 9, base], [X - 9, base]], (x, y) => (y < 46 ? (y < 44.5 ? R.red[0] : R.red[2]) : x < X - 6 ? R.red[0] : x > X + 5 ? R.red[3] : R.red[1])));
  px.part(R.gold[3], (p) => p.ellipse(X, 52, 3.4, 3.4, R.gold[1])); px.rect(X - 1, 50.5, 2, 3, R.red[2]);
  return px;
}

/** Lồng đèn đỏ treo dưới trần nhà xe. Móc ở mép trên. */
export function lantern(): Px {
  const px = finePx(18, 34), X = 9;
  px.rect(X - 0.5, 0, 1, 6, R.gold[3]);
  px.part(line(R.red), (p) => p.ellipse(X, 13, 7, 6.4, (x) => { const u = Math.abs(x - X); return u > 5.4 ? R.red[3] : Math.abs(u - 3) < 0.5 ? R.red[2] : x < X - 0.5 ? R.red[0] : R.red[1]; }));
  for (const y of [6, 18.6]) px.part(line(R.gold), (p) => p.rect(X - 3, y, 6, 1.8, R.gold[1]));
  for (const x of [-1.5, 0, 1.5]) px.rect(X + x - 0.25, 21, 0.5, x ? 8 : 10, R.gold[x > 0 ? 2 : 1]);
  return px;
}

/** Dấu chấm than báo phòng đang có chuyện. Mũi nhọn chỉ xuống chỗ cần xem. */
export function alertMark(): Px {
  const px = finePx(22, 28);
  px.part(line(R.red), (p) => { p.slab(2, 2, 18, 18, 3, (x, y) => (y < 3.5 || x < 3.5 ? R.red[0] : y > 18 || x > 18.5 ? R.red[3] : R.red[1]), undefined, 1, true); p.polyFine([[8, 19], [14, 19], [11, 25]], () => R.red[2]); });
  px.rect(10, 5, 2.5, 8, PAPER); px.rect(10, 14.5, 2.5, 2.5, PAPER);
  return px;
}

/** Mèo mướp của xóm: đi, và ngồi ve vẩy đuôi. */
export function cat(): Record<'walk' | 'idle', Mover> {
  const w = 34, h = 26, base = 23, fur = [0xe8b878, 0xd39a58, 0xb57c42, 0x8b5b32] as const, ink = line(fur), belly = 0xf7e6c8;
  const face = (px: Px, x: number, y: number) => {
    px.part(ink, (p) => { p.polyFine([[x - 4, y - 2], [x - 3.6, y - 6.5], [x - 0.6, y - 3.8]], () => fur[1]); p.polyFine([[x + 4, y - 2], [x + 3.6, y - 6.5], [x + 0.6, y - 3.8]], () => fur[2]); p.ellipse(x, y, 4.6, 4, (i, j) => (j > y + 1 && Math.abs(i - x) < 2.4 ? belly : i < x - 1.5 ? fur[0] : fur[1])); });
    for (const d of [-1.5, 0, 1.5]) px.rect(x + d - 0.25, y - 3.5, 0.5, 1.5, fur[3]);
    px.rect(x - 1.5, y - 0.5, 1, 1.5, 0x3d2c22); px.rect(x + 1.5, y - 0.5, 1, 1.5, 0x3d2c22); px.rect(x, y + 1, 0.5, 0.5, 0xc7606a);
  };
  const common = { w, h, foot: [w / 2, base] as const };
  return {
    walk: { ...common, frames: 4, fps: 7, paint: (f) => {
      const px = finePx(w, h), bob = f % 2 ? 0.5 : 0, swing = [2, 0, -2, 0][f]!;
      shadow(px, 17, base, 11, 2, 0.36);
      px.part(ink, (p) => p.curve([[9, 14], [5, 11], [4, 6 + swing / 2], [6, 3 + swing / 2]], fur[2], 1.8));
      for (const [x, s] of [[11, swing], [21, -swing]] as const) px.part(ink, (p) => p.curve([[x + 1, 16], [x + 1 - s * 0.8, base - 0.5]], fur[3], 1.8));
      px.part(ink, (p) => p.ellipse(16, 14.5 + bob, 8.5, 4.4, (i, j) => (j > 17 + bob ? belly : j < 13 + bob && Math.floor(i) % 4 === 0 ? fur[3] : j < 13 + bob ? fur[0] : fur[1])));
      for (const [x, s] of [[12, -swing], [22, swing]] as const) px.part(ink, (p) => p.curve([[x, 16], [x - s * 0.8, base]], fur[1], 1.8));
      face(px, 25, 10.5 + bob);
      return px;
    } },
    idle: { ...common, frames: 4, fps: 3, paint: (f) => {
      const px = finePx(w, h), wag = [0, 1.5, 3, 1.5][f]!;
      shadow(px, 17, base, 8, 2, 0.36);
      px.part(ink, (p) => p.curve([[13, base - 1.5], [8, base - 1], [5, base - 3 - wag], [6.5, base - 6 - wag]], fur[2], 1.8));
      px.part(ink, (p) => p.polyFine([[14, 11], [21, 11], [23, base - 1], [21, base], [12.5, base], [11.5, base - 3]], (x, y) => (x > 17 && y > 14 && x < 21 ? belly : y < 18 && Math.floor(y) % 3 === 0 && x < 15.5 ? fur[3] : x < 15 ? fur[0] : fur[1])));
      px.rect(18.5, base - 5, 0.5, 5, fur[3]);
      face(px, 18, 9);
      return px;
    } },
  };
}
