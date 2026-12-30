import { finePx, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Px, type Ramp } from './px';
import { R } from './ramps';

/**
 * Phòng nhỏ cấp 1, vẽ trên lưới mịn: mỗi đơn vị cảnh là 2×2 điểm ảnh.
 * Mọi góc đều bo, viền mang màu đậm của chính món đồ, bóng đổ và nắng là mảng mềm; không có nét đen thẳng.
 */
export const ROOM_W = 160, ROOM_H = 88;
/** Chân tường sau, và bề rộng của vách bên khi nhìn chếch. */
const FOOT = 64, SIDE = 7, DEEP = ROOM_H - FOOT;

const SHADE = 0x4a3350;
const lift = (c: Hex, t: number): Hex => mixHex(c, 0xffffff, t);
const line = (ramp: Ramp): Hex => mixHex(mixHex(ramp[ramp.length - 1] as Hex, ramp[ramp.length - 2] as Hex, 0.55), SHADE, 0.22);
const wash = (ramp: readonly Hex[], t: number): Hex => { const p = Math.max(0, Math.min(0.999, t)) * (ramp.length - 1), i = Math.floor(p); return mixHex(ramp[i] as Hex, ramp[i + 1] as Hex, Math.round((p - i) * 5) / 5); };
function shadow(px: Px, cx: number, cy: number, rx: number, ry: number, a = 0.24): void {
  px.tintEllipse(cx, cy, rx, ry, SHADE, a * 0.5); px.tintEllipse(cx, cy, rx * 0.78, ry * 0.72, SHADE, a * 0.5);
}

type Five = readonly [Hex, Hex, Hex, Hex, Hex];
const LIME: Five = [0xfbeecb, 0xf4e0b0, 0xe8cd97, 0xcfae78, 0xa88858];
const MINT: Five = [0xc4e2cb, 0xa9d0b6, 0x8dbb9f, 0x6f9d85, 0x507a67];
const TILE: Five = [0xe9b08a, 0xdb9a74, 0xc98460, 0xa8674a, 0x7d4a38];
const IRON: Five = [0x9cc3cf, 0x74a3b4, 0x578698, 0x40697b, 0x2f4e5e];
const PAINT_TOP = 27;

/** Tường và nền. `h` là độ cao tính từ chân tường, đã duỗi thẳng theo vách bên. */
function shell(px: Px): void {
  const wallAt = (s: number, h: number, dark: number): Hex => {
    // Mép sơn hơi gợn như quét bằng tay.
    const edge = PAINT_TOP + Math.sin(s / 5) * 0.35 + Math.sin(s / 2.1) * 0.2;
    let c: Hex;
    if (h < 3.2) c = h > 2.5 ? lift(MINT[3] as Hex, 0.3) : (MINT[3] as Hex);
    else if (h < edge) c = h > edge - 0.7 ? (MINT[0] as Hex) : wash([MINT[1], MINT[2]] as Hex[], 0.1 + ((edge - h) / edge) * 0.7 + (smoothNoise(s / 11, h / 6, 4) - 0.5) * 0.5);
    else {
      const glow = Math.hypot((s - 99) / 58, (h - 52) / 26);
      c = wash([LIME[0], LIME[1], LIME[2]] as Hex[], 0.1 + Math.max(0, glow - 0.45) * 0.62 + (smoothNoise(s / 14, h / 9, 9) - 0.5) * 0.25);
    }
    return mixHex(c, SHADE, dark);
  };
  px.polyFine([[SIDE, 0], [ROOM_W - SIDE, 0], [ROOM_W - SIDE, FOOT], [SIDE, FOOT]], (x, y) => wallAt(x, FOOT - y, 0));
  for (const left of [true, false]) {
    const X = (u: number) => (left ? SIDE - SIDE * u : ROOM_W - SIDE + SIDE * u);
    px.polyFine([[X(0), 0], [X(1), 0], [X(1), ROOM_H], [X(0), FOOT]], (x, y) => {
      const u = left ? (SIDE - x) / SIDE : (x - ROOM_W + SIDE) / SIDE, foot = FOOT + DEEP * u;
      return wallAt(left ? -u * 18 : ROOM_W + u * 18, (foot - y) / (1 + 0.38 * u), (left ? 0.15 : 0.09) + u * 0.05);
    });
    // Góc phòng là một vệt bóng loang, không kẻ nét.
    for (const [w, a] of [[2.5, 0.04], [1.2, 0.05]] as const) px.tintPoly(left ? [[SIDE, 0], [SIDE + w, 0], [SIDE + w, FOOT], [SIDE, FOOT]] : [[ROOM_W - SIDE - w, 0], [ROOM_W - SIDE, 0], [ROOM_W - SIDE, FOOT], [ROOM_W - SIDE - w, FOOT]], SHADE, a);
  }
  for (const [y, a] of [[2, 0.12], [4.5, 0.07], [8, 0.05]] as const) px.tintPoly([[0, 0], [ROOM_W, 0], [ROOM_W, y], [0, y]], SHADE, a);

  // Nền gạch tàu bo góc, viên đậm viên nhạt.
  const rows = [0, 4, 9, 15.5, DEEP + 1], joint = mixHex(TILE[2] as Hex, TILE[3] as Hex, 0.5);
  px.polyFine([[SIDE, FOOT], [ROOM_W - SIDE, FOOT], [ROOM_W, ROOM_H], [0, ROOM_H]], (x, y) => {
    const v = y - FOOT, spill = SIDE * (1 - v / DEEP), span = ROOM_W - spill * 2;
    let r = 0;
    while (r < rows.length - 2 && v >= (rows[r + 1] as number)) r++;
    const top = rows[r] as number, high = (rows[r + 1] as number) - top, wide = span / 13, along = ((x - spill) / span) * 13 + (r % 2) * 0.5, col = Math.floor(along);
    const a = (along - col) * wide, b = v - top, e = Math.min(a, wide - a) - 0.3, f = Math.min(b, high - b) - 0.3, rad = Math.min(1.6, high * 0.3);
    const edge = e < rad && f < rad ? rad - Math.hypot(rad - e, rad - f) : Math.min(e, f);
    if (edge < 0) return joint;
    const c = wash([TILE[0], TILE[1], TILE[2]] as Hex[], 0.18 + hash2(col, r, 6) * 0.5 + Math.max(0, 0.35 - v / 14));
    return b < 1 && edge < 0.8 ? lift(c, 0.2) : c;
  });
  px.tintPoly([[SIDE, FOOT], [ROOM_W - SIDE, FOOT], [ROOM_W - SIDE + 1, FOOT + 3], [SIDE - 1, FOOT + 3]], SHADE, 0.14);
}

/** Dấu vết của phòng cũ: vệt ố, mảng vữa rơi lộ gạch, vết nứt mảnh. */
function wear(px: Px): void {
  // Vệt ố loang từ trần xuống, mép không đều.
  for (let y = 0; y < 14; y += 0.5) for (let x = SIDE; x < ROOM_W - SIDE; x += 0.5) {
    const deep = 12 * Math.max(0, smoothNoise(x / 7, 2, 31) - 0.42) * (0.4 + 1.6 * Math.min(1, Math.max(0, Math.abs(x - 103) - 22) / 14)) + smoothNoise(x / 2.5, 5, 8) * 1.2;
    if (y < deep) px.tintPoly([[x, y], [x + 0.5, y], [x + 0.5, y + 0.5], [x, y + 0.5]], 0xa88a58, y > deep - 0.8 ? 0.2 : 0.11);
  }
  const cx = 91, cy = 44, rx = 4.6, ry = 3.4;
  for (let y = cy - ry - 1; y <= cy + ry + 1; y += 0.5) for (let x = cx - rx - 1; x <= cx + rx + 1; x += 0.5) {
    const a = Math.atan2(y - cy, x - cx), d = Math.hypot((x - cx) / rx, (y - cy) / ry) + Math.sin(a * 3 + 1) * 0.09;
    if (d > 1) continue;
    const row = Math.floor(y / 2.5), u = (((x + (row % 2) * 2.5) % 5) + 5) % 5, v = ((y % 2.5) + 2.5) % 2.5;
    px.speck(x, y, d > 0.8 ? 0xf6ead0 : u < 0.5 || v < 0.5 ? 0xe0cdb4 : mixHex(R.brick[0], R.brick[1], hash2(Math.floor((x + (row % 2) * 2.5) / 5), row, 4)));
  }
  const crack = mixHex(LIME[3], LIME[4], 0.5);
  px.curve([[112, 3], [111, 6], [113, 9], [111.5, 13]], crack, 0.5); px.curve([[113, 9], [115, 10.5]], crack, 0.5);
}

function tubeLight(px: Px, x: number, y: number, w: number): void {
  for (const [out, long, a] of [[10, 26, 0.12], [4, 17, 0.14], [0, 9, 0.16]] as const) px.tintPoly(roundCorners([[x + 1, y + 3], [x + w - 1, y + 3], [x + w + out, y + 3 + long], [x - out, y + 3 + long]], 6), 0xfff8d8, a);
  for (const dx of [5, w - 5]) px.rect(x + dx, 0, 0.5, y, 0x9a8f86);
  px.part(0x8a98a4, (p) => p.slab(x, y, w, 3, 1.4, (_, j) => (j < y + 1 ? 0xffffff : 0xd5e2e8), undefined, 1, true));
  px.slab(x + 1.5, y + 2, w - 3, 1.5, 0.7, 0xfffce6);
}

/** Cửa sổ khung gỗ, song sắt mảnh, ngoài kia có mây và lùm cây tròn. */
function windowBars(px: Px, x: number, y: number, w: number, h: number): void {
  px.slab(x + 0.5, y + 1.5, w + 1, h + 2, 2.4, null); px.tintPoly(roundCorners([[x + 1, y + 2], [x + w + 1.5, y + 2], [x + w + 1.5, y + h + 3], [x + 1, y + h + 3]], 2), SHADE, 0.16);
  px.part(line(R.wood), (p) => p.slab(x, y, w, h, 2.4, (i, j) => (i < x + 1.2 || j < y + 1.2 ? lift(R.wood[0], 0.18) : i > x + w - 1.2 || j > y + h - 1.4 ? R.wood[2] : mixHex(R.wood[0], R.wood[1], 0.5)), undefined, 1, true));
  const gx = x + 2.5, gy = y + 2.5, gw = w - 5, gh = h - 5;
  px.slab(gx, gy, gw, gh, 1.2, (i, j) => {
    const a = i - gx, b = j - gy;
    let leaf = 9;
    for (const [cx, cy, r] of [[gw * 0.7, gh * 0.72, 4.6], [gw * 0.95, gh * 0.62, 4.4], [gw * 0.42, gh * 0.95, 4], [gw * 0.1, gh * 1, 3.6]] as const) if (Math.hypot(a - cx, b - cy) < r) leaf = (b - cy) / r + ((a - cx) / r) * 0.4;
    let c: Hex = leaf < 9 ? (leaf < -0.45 ? R.leaf[0] : leaf < 0.3 ? R.leaf[1] : mixHex(R.leaf[1], R.leaf[2], 0.6)) : wash([0x9fd6ee, 0xbfe6f4, 0xe4f6f4], b / gh);
    if (leaf === 9) for (const [cx, cy, r] of [[6, 4.4, 2.6], [3.4, 5.2, 1.7], [8.6, 5.2, 1.9]] as const) if (Math.hypot(a - cx, (b - cy) * 1.2) < r) c = 0xffffff;
    return (a * 1.2 + b) % 30 < 3 ? lift(c, 0.35) : c;
  }, undefined, 1, true);
  px.tintPoly([[gx, gy], [gx + gw, gy], [gx + gw, gy + 1], [gx, gy + 1]], SHADE, 0.2);
  for (let i = 1; i < 6; i++) { const bx = gx + (gw / 6) * i - 0.5; px.rect(bx, gy, 1, gh, IRON[2]); px.rect(bx, gy, 0.5, gh, IRON[0]); }
  px.rect(gx, gy + gh * 0.5 - 0.5, gw, 1, IRON[2]); px.rect(gx, gy + gh * 0.5 - 0.5, gw, 0.5, IRON[1]);
  px.part(line(R.wood), (p) => p.slab(x - 1.5, y + h, w + 3, 2.5, 1.2, (_, j) => (j < y + h + 1 ? lift(R.wood[0], 0.25) : R.wood[1]), undefined, 1, true));
}

/** Dây phơi chùng xuống dưới sức nặng của áo và khăn. */
function washing(px: Px): void {
  const rope = (x: number) => 14 + Math.sin(((x - 9) / 33) * Math.PI) * 2.6;
  px.curve([[9, rope(9)], [17, rope(17)], [25.5, rope(25.5)], [34, rope(34)], [42, rope(42)]], 0xa08a72, 0.5);
  const blue = R.blue, tee: Pt[] = [[14.5, 16], [18, 16], [20, 17], [22, 16], [25.5, 16], [28.5, 20.5], [26, 22.5], [25, 21.4], [25.2, 30], [20, 30.8], [14.8, 30], [15, 21.4], [14, 22.5], [11.5, 20.5]];
  px.tintPoly(roundCorners(tee.map(([x, y]) => [x + 1, y + 1.2] as Pt), 1), SHADE, 0.13);
  px.part(line(blue), (p) => p.polyFine(roundCorners(tee, 1.6), (x, y) => (x < 16.5 && y > 21 ? lift(blue[0], 0.15) : x > 23.6 || (Math.abs(x - 20.6 - (y - 20) * 0.12) < 0.6 && y > 22) ? blue[2] : blue[1])));
  px.curve([[18, 16.2], [20, 17.8], [22, 16.2]], blue[0], 0.7); px.slab(17.6, 20.5, 4.8, 1.6, 0.8, 0xfdf6e0);
  const gold = R.gold;
  px.tintPoly([[32, 17], [40, 16.5], [40, 31], [32, 31.4]], SHADE, 0.12);
  px.part(line(gold), (p) => p.polyFine(roundCorners([[31, 16.4], [39, 15.6], [39.3, 29.4], [35.2, 30], [31.2, 29.8]], 1.2), (x, y) => (y > 25 && y < 26.4) || (y > 27.2 && y < 28) ? 0xfffaf0 : x < 32.6 ? lift(gold[0], 0.3) : x > 37.6 || Math.abs(x - 35.4) < 0.5 ? mixHex(gold[1], gold[2], 0.6) : mixHex(gold[0], gold[1], 0.6)));
  for (const x of [15.6, 24.2, 32, 37.6]) { px.slab(x, rope(x) - 1, 1.2, 2.6, 0.5, 0xe2694f); px.speck(x, rope(x) - 1, 0xffc7b4); }
}

/** Lịch bloc. */
function calendar(px: Px, x: number, y: number): void {
  px.tintPoly(roundCorners([[x + 1, y + 1], [x + 10, y + 1], [x + 10, y + 14.5], [x + 1, y + 14.5]], 1), SHADE, 0.15);
  px.part(0x9a5a50, (p) => p.slab(x, y, 9, 13, 1.2, (_, j) => (j < y + 3.6 ? (j < y + 0.8 ? 0xf7937c : 0xe2604c) : 0xfffaf0), undefined, 1, true));
  px.slab(x + 2, y + 1.4, 5, 1, 0.5, 0xffe9c8);
  const red = 0xd4503f;
  px.curve([[x + 2.4, y + 6.2], [x + 3.2, y + 5.6], [x + 3.2, y + 9.6]], red, 0.8);
  px.curve([[x + 5, y + 6], [x + 6.2, y + 5.6], [x + 6.6, y + 6.6], [x + 5.8, y + 7.5], [x + 6.8, y + 8.5], [x + 6.2, y + 9.6], [x + 5, y + 9.3]], red, 0.7);
  px.slab(x + 2, y + 11, 5, 0.7, 0.3, 0xb9b0c4);
}

function rod(p: Px, x0: number, y0: number, x1: number, y1: number, th = 2): void {
  p.curve([[x0, y0], [x1, y1]], IRON[2], th); p.curve([[x0 - th * 0.22, y0], [x1 - th * 0.22, y1]], IRON[0], th * 0.35);
}
/** Giường sắt đầu uốn tròn, chiếu cói, gối bông và chăn gấp phồng. */
function bed(px: Px, x: number, base: number, w: number): void {
  const top = base - 13, back = x + w - 1.5, edge = line(IRON);
  shadow(px, x + w / 2, base - 1.5, w / 2 + 2, 4.6, 0.36);
  px.tintPoly(roundCorners([[x + 2, top + 5], [back - 1, top + 5], [back - 1, base - 3], [x + 2, base - 3]], 2), SHADE, 0.3);
  // Vali da dưới gầm.
  px.part(line(R.wood), (p) => p.slab(x + 11, base - 9.5, 17, 9, 2, (i, j) => (j < base - 8.3 ? lift(R.wood[0], 0.15) : j > base - 2.4 ? R.wood[3] : (i > x + 14 && i < x + 15.4) || (i > x + 23.6 && i < x + 25) ? R.wood[3] : R.wood[2]), undefined, 1, true));
  px.slab(x + 17.5, base - 6.4, 4, 1.6, 0.7, 0xe8c67a);
  px.part(edge, (p) => {
    for (const [lx, up] of [[x + 1.5, 6], [back, 12]] as const) { rod(p, lx, top - up, lx, base - 1); p.ellipse(lx, top - up - 0.6, 1.3, 1.3, IRON[0]); }
  });
  px.part(edge, (p) => p.slab(x + 1, top + 3.4, w - 2, 2.6, 1.2, (_, j) => (j < top + 4.3 ? IRON[0] : IRON[2]), undefined, 1, true));
  // Đệm mỏng trải chiếu, mép chiếu viền đỏ.
  const mat: Ramp = [0xf4dfa0, 0xe7c97e, 0xcfa95c, 0xa88343];
  px.part(line(mat), (p) => p.slab(x + 2, top - 1, w - 5, 4.6, 1.8, (i, j) => (j < top + 0.2 ? lift(mat[0] as Hex, 0.3) : Math.abs(i - x - 5) < 0.6 || Math.abs(i - x - 7) < 0.35 || Math.abs(i - x - w + 8) < 0.6 ? 0xd9705a : j > top + 2.4 ? (mat[2] as Hex) : (mat[1] as Hex)), undefined, 1, true));
  // Hai gối, chiếc sau lấp ló.
  const pillow = (e: number, up: number, tint: Hex) => {
    px.part(0x9a93ad, (p) => p.polyFine(roundCorners([[e - 12.6, top - 1.4 - up], [e - 12.2, top - 6 - up], [e - 6, top - 6.8 - up], [e - 0.2, top - 6 - up], [e, top - 1.4 - up], [e - 6, top - 0.9 - up]], 2.6), (i, j) => { const c = j < top - 5 - up || i < e - 11 ? 0xffffff : j > top - 2.5 - up ? 0xd3cfe0 : 0xf0eef4; return mixHex(c, tint, 0.22); }));
    px.curve([[e - 9, top - 3.2 - up], [e - 7, top - 3.6 - up]], 0xc3bed4, 0.5);
  };
  pillow(back - 6, 2.6, 0x8fc0e0); pillow(back - 2.4, 0, 0xffffff);
  // Chăn gấp ba lớp.
  const pink = R.pinkCloth;
  px.part(line(pink), (p) => { for (const [dy, inset] of [[0, 0], [-2.9, 0.4], [-5.8, 1]] as const) p.slab(x + 4 + inset, top - 4 + dy, 15 - inset * 2, 3.4, 1.6, (i, j) => (j < top - 3.2 + dy ? lift(pink[0], 0.35) : j > top - 1.6 + dy ? pink[2] : i < x + 6.4 ? pink[0] : mixHex(pink[0], pink[1], 0.6)), undefined, 1, true); });
  for (const [i, j] of [[8, -8.2], [13, -8.4], [10.5, -5.4], [15, -5.2], [8, -2.4], [13, -2.3]] as const) { px.slab(x + i, top + j, 1.4, 1.2, 0.6, 0xfff4ee); px.speck(x + i + 0.5, top + j, 0xf3c766); }
}

/** Bàn gỗ thấp mặt nhìn chếch, trên có nồi cơm điện, phích nước, bát. */
function cooking(px: Px, x: number, base: number): void {
  const w = 27, h = 11, d = 5, top = base - h, wood = R.woodPale;
  shadow(px, x + w / 2 + 1, base - 0.5, w / 2 + 3, 3.4, 0.34);
  const leg = (p: Px, lx: number, ly: number, lh: number, c: Hex) => p.slab(lx, ly, 2.4, lh, 1.1, (i) => (i < lx + 0.8 ? lift(c, 0.22) : c), undefined, 1, true);
  px.part(line(wood), (p) => { leg(p, x + 4, top, h - 2.5, wood[3]); leg(p, x + w - 5, top, h - 2.5, wood[3]); });
  // Chậu nhựa xanh dưới gầm bàn.
  px.part(line(R.blue), (p) => p.polyFine(roundCorners([[x + 7, base - 6], [x + 20, base - 6], [x + 18, base - 0.6], [x + 9, base - 0.6]], 1.6), (i, j) => (j < base - 5 ? lift(R.blue[0], 0.25) : i < x + 10 ? R.blue[0] : i > x + 16.5 ? R.blue[2] : R.blue[1])));
  px.part(line(wood), (p) => { leg(p, x + 1.4, top + 1, h - 1.4, wood[2]); leg(p, x + w - 3.8, top + 1, h - 1.4, wood[2]); });
  px.part(line(wood), (p) => {
    p.slab(x + 0.5, top - 0.6, w - 1, 3, 1.4, wood[2]);
    p.polyFine(roundCorners([[x + 0.6, top + 1], [x + 3, top - d], [x + w - 3, top - d], [x + w - 0.6, top + 1]], 1.6), (i, j) => { const v = (((j - top) / 2.4 + smoothNoise(i / 9, j / 4, 7) * 1.6) % 1 + 1) % 1; return j > top + 0.2 ? lift(wood[0], 0.3) : v < 0.2 ? mixHex(wood[0], wood[1], 0.75) : mixHex(wood[0], wood[1], 0.2); });
  });
  // Nồi cơm điện tròn bụng.
  const rx = x + 9, ry = top - 1.2, red = R.red;
  shadow(px, rx + 0.5, ry, 7, 1.6, 0.4);
  px.part(line(red), (p) => p.polyFine(roundCorners([[rx - 6, ry - 8], [rx + 6, ry - 8], [rx + 6.4, ry - 3], [rx + 4.6, ry], [rx - 4.6, ry], [rx - 6.4, ry - 3]], 2.4), (i, j) => (i < rx - 4 ? lift(red[0], 0.25) : i > rx + 3.6 || j > ry - 1.2 ? red[2] : i < rx - 1 ? mixHex(red[0], red[1], 0.4) : red[1])));
  px.part(0x7f8b96, (p) => { p.ellipse(rx, ry - 8.4, 6, 2.4, (i, j) => (j < ry - 9 || i < rx - 3 ? 0xffffff : 0xdfe7ec)); p.slab(rx - 1.5, ry - 12, 3, 1.8, 0.9, 0x5d6a78); });
  px.slab(rx - 2, ry - 4.6, 4, 2.8, 0.9, 0xfdf3e2); px.slab(rx - 0.4, ry - 3.8, 1.2, 1.2, 0.6, 0xf59a3c);
  // Phích nước.
  const tx = x + 20, gold = R.gold;
  shadow(px, tx + 0.5, ry, 4, 1.3, 0.4);
  px.part(line(gold), (p) => p.slab(tx - 3, ry - 11.4, 6, 11.4, 1.8, (i, j) => ((j > ry - 9.4 && j < ry - 8.6) || (j > ry - 2.4 && j < ry - 1.6) ? 0xd9604a : i < tx - 1.7 ? lift(gold[0], 0.35) : i > tx + 1.6 ? gold[2] : gold[1]), undefined, 1, true));
  px.part(0x7f8b96, (p) => p.slab(tx - 2, ry - 14.6, 4, 3.4, 1.2, (i) => (i < tx - 0.8 ? 0xffffff : 0xcfd9e0), undefined, 1, true));
  px.ellipse(tx, ry - 5.6, 1.5, 1.5, 0xf6a4a4); px.speck(tx, ry - 5.6, 0xfff3b8);
}

function stool(px: Px, x: number, base: number, c: Ramp): void {
  shadow(px, x + 0.5, base - 0.4, 7, 2.2, 0.34);
  px.part(line(c), (p) => {
    p.polyFine(roundCorners([[x - 4, base - 8], [x + 4.4, base - 8], [x + 5.6, base - 0.4], [x - 5.2, base - 0.4]], 1.4), (i) => (i < x - 2.4 ? mixHex(c[0] as Hex, c[1] as Hex, 0.4) : i > x + 2.6 ? (c[2] as Hex) : (c[1] as Hex)));
    p.slab(x - 4.8, base - 10, 10, 3.2, 1.6, (_, j) => (j < base - 9 ? lift(c[0] as Hex, 0.35) : (c[0] as Hex)), undefined, 1, true);
  });
  px.poly(roundCorners([[x - 2, base + 0.4], [x - 1.4, base - 4], [x + 0.2, base - 5.2], [x + 1.8, base - 4], [x + 2.4, base + 0.4]], 1), mixHex(c[3] as Hex, SHADE, 0.25));
}

/** Chậu cây con trên bệ cửa. */
function sill(px: Px, x: number, base: number): void {
  const leaf = R.leafCool;
  px.part(line(leaf), (p) => { for (const [dx, dy, t] of [[-3.4, -7, 0], [0.2, -9, 1], [3.4, -6.6, 2]] as const) p.curve([[x, base - 3.4], [x + dx * 0.4, base + dy * 0.7], [x + dx, base + dy]], leaf[t], 2); });
  px.part(line(R.clay), (p) => p.polyFine(roundCorners([[x - 2.8, base - 4], [x + 2.8, base - 4], [x + 2, base], [x - 2, base]], 0.8), (i, j) => (j < base - 3 ? lift(R.clay[0], 0.25) : i < x ? R.clay[0] : R.clay[1])));
}
/** Vách nhà vệ sinh: chỗ giáp tường sau và mép ngoài sát người xem. */
const WC_BACK = 45, WC_FRONT = 41.5;
const GLAZE: Five = [0xf6fbfa, 0xe3f0ef, 0xcbe0e1, 0xa5c3c8, 0x7698a1];

/** Nhà vệ sinh riêng: ốp gạch men, bồn cầu, vòi sen, xô nước. */
function toilet(px: Px): void {
  const joint = mixHex(GLAZE[2], GLAZE[3], 0.5), TILED = 43;
  const tile = (s: number, h: number, dark: number): Hex | null => {
    if (h > TILED) return null;
    if (h > TILED - 1.6) return mixHex(R.blue[0], SHADE, dark);
    const size = 5.4, row = Math.floor(h / size), at = s + 100, col = Math.floor(at / size), a = at - col * size, b = h - row * size;
    const e = Math.min(a, size - a) - 0.25, f = Math.min(b, size - b) - 0.25, edge = e < 1 && f < 1 ? 1 - Math.hypot(1 - e, 1 - f) : Math.min(e, f);
    const c = edge < 0 ? joint : b > size - 1.2 ? 0xffffff : row === 4 && col % 2 === 0 ? mixHex(R.blue[0], 0xffffff, 0.45) : hash2(col, row, 3) > 0.7 ? GLAZE[1] : GLAZE[0];
    return mixHex(c, SHADE, dark);
  };
  px.polyFine([[SIDE, 0], [WC_BACK, 0], [WC_BACK, FOOT], [SIDE, FOOT]], (x, y) => tile(x, FOOT - y, 0.03));
  px.polyFine([[SIDE, 0], [0, 0], [0, ROOM_H], [SIDE, FOOT]], (x, y) => { const u = (SIDE - x) / SIDE; return tile(-u * 18, (FOOT + DEEP * u - y) / (1 + 0.38 * u), 0.16); });
  px.polyFine([[SIDE, FOOT], [WC_BACK, FOOT], [WC_FRONT, ROOM_H], [0, ROOM_H]], (x, y) => {
    const v = y - FOOT, rows = [0, 3, 6.5, 11, 17, 25];
    let r = 0;
    while (r < 4 && v >= (rows[r + 1] as number)) r++;
    const left = SIDE * (1 - v / DEEP), along = ((x - left) / (WC_BACK - 3.5 * (v / DEEP) - left)) * 6, col = Math.floor(along), b = v - (rows[r] as number);
    if (along - col < 0.08 || b < 0.5) return mixHex(R.blue[2], GLAZE[3], 0.5);
    return mixHex((col + r) % 2 ? 0xb9d6e2 : 0x94bcd0, SHADE, Math.max(0, 0.16 - v / 90));
  });
  // Ô thông gió sát trần.
  px.part(line(IRON), (p) => p.slab(21, 6, 14, 8, 1.4, (i, j) => (Math.min(i - 21, 35 - i, j - 6, 14 - j) < 1.2 ? IRON[0] : ((j - 6) % 2.4 + 2.4) % 2.4 < 1 ? 0xf2f7f8 : 0x9fd6ee), undefined, 1, true));
  // Vòi sen và dây.
  px.curve([[13, 47], [11, 40], [13.4, 32], [13, 26]], 0x8ea0ac, 0.9);
  px.part(0x5d6f7c, (p) => { p.slab(11, 45.4, 5, 2.4, 1.1, 0xdfe8ec); p.polyFine(roundCorners([[12, 23.4], [18, 25], [17, 28], [11.6, 25.8]], 1), () => 0xe9f0f3); });
  // Gương nhỏ.
  px.part(line(IRON), (p) => p.slab(26, 23, 10, 13, 2.4, (i, j) => (((i - 26) + (j - 23)) % 13 < 3 ? 0xffffff : 0xc6e6ef), undefined, 1, true));
  // Bồn cầu bệt.
  const cx = 29.5, base = 74;
  shadow(px, cx + 0.5, base - 0.5, 8.6, 2.6, 0.34);
  px.part(0x8a9fae, (p) => { p.slab(cx - 7, base - 23, 14, 10.5, 2, (i, j) => (j < base - 21 ? 0xffffff : i > cx + 4 ? 0xd6e2e8 : 0xf3f7f8), undefined, 1, true); });
  px.slab(cx - 1.4, base - 22, 2.8, 1.3, 0.6, 0x9fb4c0);
  px.part(0x8a9fae, (p) => p.polyFine(roundCorners([[cx - 6.5, base - 9], [cx + 6.5, base - 9], [cx + 4.4, base - 3.4], [cx + 4.8, base], [cx - 4.8, base], [cx - 4.4, base - 3.4]], 2), (i) => (i > cx + 2.6 ? 0xcddae2 : i < cx - 3 ? 0xffffff : 0xf0f5f7)));
  px.part(0x8a9fae, (p) => p.ellipse(cx, base - 10, 7.4, 3, 0xffffff)); px.ellipse(cx, base - 9.8, 5, 1.7, 0x9cc6d8); px.ellipse(cx + 0.4, base - 9.4, 3.6, 0.9, 0xc4e4ee);
  // Xô và gáo.
  shadow(px, 13.5, 79.4, 6.4, 2, 0.34);
  px.part(line(R.leafCool), (p) => p.polyFine(roundCorners([[8.6, 70], [18.4, 70], [17, 79.4], [10, 79.4]], 1.4), (i, j) => (j < 71.6 ? lift(R.leafCool[0], 0.3) : i < 11.4 ? R.leafCool[0] : i > 15.6 ? R.leafCool[2] : R.leafCool[1])));
  px.ellipse(13.5, 71, 3.8, 0.9, 0xbfe6f4);
  px.part(line(R.pinkCloth), (p) => { p.slab(10.4, 67.4, 5, 3.4, 1.2, R.pinkCloth[0]); p.curve([[10.8, 68], [7.4, 65.8]], R.pinkCloth[1], 1.2); });

  // Vách ngăn nhìn chếch, mặt quay ra phòng, có lối cửa.
  px.polyFine([[WC_BACK, 0], [WC_BACK, FOOT], [WC_FRONT, ROOM_H], [WC_FRONT, 0]], (x, y) => { const u = (WC_BACK - x) / (WC_BACK - WC_FRONT), h = (FOOT + DEEP * u - y) / (1 + 0.38 * u); return mixHex(h > PAINT_TOP ? LIME[2] : h > 3 ? MINT[2] : MINT[3], SHADE, 0.12 + (h > 0.5 && h < 47 && u > 0.2 && u < 0.85 ? 0.4 : 0)); });
  px.slab(WC_FRONT - 2.5, -4, 3, ROOM_H + 8, 1, (i) => (i < WC_FRONT - 1.6 ? 0xfaf1dc : 0xd9c6a4), 0xa08c74, 0.5, true);
  // Cánh cửa nhựa mở ra, áp vào tường.
  px.tintPoly([[47, 18], [63, 18], [63, 66], [47, 66]], SHADE, 0.16);
  px.part(line(IRON), (p) => p.polyFine(roundCorners([[46.4, 16.6], [61, 18], [61, 67], [46.4, 65.4]], 1.4), (i, j) => {
    const a = i - 46.4, panel = (j > 21 && j < 39) || (j > 43 && j < 62);
    return a < 1.4 ? lift(IRON[0], 0.35) : a > 3.4 && a < 12 && panel ? (a < 4.2 || j < 21.8 || (j > 43 && j < 43.8) ? IRON[1] : mixHex(IRON[0], 0xffffff, 0.12)) : mixHex(IRON[0], IRON[1], 0.45);
  }));
  px.part(line(R.gold), (p) => p.ellipse(58.6, 42, 0.9, 0.9, R.gold[0]));
}

export function smallRoomLevel1(): Px {
  const px = finePx(ROOM_W, ROOM_H);
  shell(px); wear(px);
  toilet(px);
  tubeLight(px, 83, 4, 32);
  px.at(57, 0, () => washing(px));
  calendar(px, 103, 18);
  windowBars(px, 119, 14, 28, 23);
  sill(px, 141, 37.4);
  bed(px, 95, 74, 57);
  cooking(px, 63, 76);
  // Nắng chiếu xiên từ cửa sổ, rơi lên chăn và nền.
  for (const [a, s] of [[0.1, 0], [0.09, 3]] as const) px.tintPoly([[121 + s, 38], [143 - s, 38], [122 - s, ROOM_H], [90 + s, ROOM_H]], 0xfff3c4, a);
  stool(px, 91, 82, R.red);
  return px;
}
