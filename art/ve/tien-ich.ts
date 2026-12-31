import { IRON, PAPER, PLASTIC, SHADE, basin, block, calendar, diningTable, lift, line, lowTable, shadow, stool, tubeLight, wallFan, waterJug } from './do-dac';
import { caption } from './glyphs';
import { CREAM, WALNUT, airCon, foldTable, fridge, hangingPlant, ledPanel, pendant, picture, plant, sideChair, stringLights, tallPlant, trashBin, washer } from './noi-that';
import { ROOM_H, WALL, openFrame, shell, type Look } from './phong';
import { clump, finePx, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';

/**
 * Hàng quán ngoài hàng rào, bãi xe ở tầng trệt toà A và sân chơi trong sân, mỗi thứ ba cấp.
 * Cỡ hình phải khớp `amenitySpots` ở `src/game/layout.ts` (có test).
 */
/** Quanh phần trong nhà của một quán còn có: mái thò hai bên, mái và biển ở trên, hiên ở trước. */
export const EAVES = 8, TOP = 54, PORCH = 32;
export const ONE_BAY = 121, TWO_BAYS = 243, PLAY_W = 86, PLAY_H = 104;
export type Level = 1 | 2 | 3;
/** Chỗ người bán đứng và khách ngồi, tính từ góc trên trái hình. */
export interface ShopSpots { seller?: readonly [number, number]; seats?: readonly (readonly [number, number, 1 | -1])[] }

const SHACK: Look = { floor: 'xi-mang', upper: [0xf7e9c6, 0xeedcb0, 0xdfc792, 0xbd9f6c, 0x957a50], lower: [0xb9d3dc, 0x9fc1cd, 0x86acba, 0x668d9c, 0x4a6c7a], worn: true };
const look = (upper: Look['upper'], floor: Look['floor'] = 'gach-men', lower: Look['lower'] = null): Look => ({ floor, upper, lower, worn: false });
const five = (ramp: Ramp) => ramp as unknown as Look['upper'];
const GOODS: readonly Ramp[] = [R.red, R.gold, R.blue, R.leafCool, R.flame, R.woodPale, R.pinkCloth, R.wallWhite, R.purple];

/** Biển hiệu treo trên cao. */
function board(px: Px, x: number, y: number, w: number, h: number, text: string, back: Ramp, ink: Hex): void {
  for (const a of [x + 8, x + w - 9]) px.rect(a, 2, 1, y, IRON[3]);
  px.part(line(back), (p) => p.slab(x, y, w, h, 1.6, (i, j) => (j < y + 1.4 || i < x + 1.4 ? back[0] : j > y + h - 1.6 ? back[3] : back[1]) as Hex, undefined, 1, true));
  caption(px, text, x + 5, y + 2, w - 10, h - 4, ink, 1);
}

/** Một hàng đồ bày bán đứng trên mặt kệ ở `foot`, cao không quá `h`. */
function goods(px: Px, x: number, foot: number, w: number, h: number, seed: number): void {
  for (let i = x, k = 0; i < x + w - 2.5; k++) {
    const c = GOODS[Math.floor(hash2(k, seed, 3) * GOODS.length)]!, tall = h * (0.62 + hash2(k, seed, 5) * 0.36), wide = Math.min(x + w - i, 3 + Math.round(hash2(k, seed, 8) * 5) / 2), round = hash2(k, seed, 9) > 0.6, copies = 1 + Math.floor(hash2(k, seed, 12) * 3);
    for (let n = 0; n < copies && i + wide <= x + w; n++, i += wide + 0.5) {
      const at = i;
      px.part(line(c), (p) => p.slab(at, foot - tall, wide, tall, round ? 1.4 : 0.5, (a, b) => (a < at + 1 ? c[0] : b > foot - tall * 0.62 && b < foot - tall * 0.3 ? PAPER : a > at + wide - 1 ? c[2] : c[1]) as Hex, undefined, 1, true));
    }
  }
}

/** Kệ hàng áp tường nhiều tầng. */
function rack(px: Px, x: number, base: number, w: number, h: number, seed: number, wood: Ramp = R.wood, tier = 13): void {
  shadow(px, x + w / 2, base, w / 2 + 2, 2.4, 0.4);
  px.part(line(wood), (p) => p.slab(x, base - h, w, h, 1, (i, j) => (i < x + 1.6 ? wood[0] : i > x + w - 1.6 ? wood[2] : j < base - h + 1.6 ? wood[0] : mixHex(wood[3] as Hex, SHADE, 0.25)) as Hex, undefined, 1, true));
  for (let y = base - 2, k = 0; y - tier > base - h - 2; y -= tier, k++) {
    goods(px, x + 2.4, y - 0.4, w - 4.8, tier - 3.4, seed * 17 + k);
    px.rect(x + 1.6, y - 0.4, w - 3.2, 2, (_, j) => (j < y + 0.6 ? wood[0] : wood[2]) as Hex);
  }
}

/** Tủ mát cửa kính đựng nước ngọt. */
function cooler(px: Px, x: number, base: number, w: number, h: number, seed: number, trim: Ramp = R.red): void {
  shadow(px, x + w / 2, base, w / 2 + 2, 2.6, 0.42);
  px.part(line(PLASTIC), (p) => p.slab(x, base - h, w, h, 1.4, (i, j) => (j < base - h + 8 ? trim[j < base - h + 1.5 ? 0 : 1] : i < x + 1.6 ? PAPER : i > x + w - 1.6 ? PLASTIC[2] : j > base - 5 ? PLASTIC[2] : 0xd9eef3) as Hex, undefined, 1, true));
  for (let y = base - 6, k = 0; y - 11 > base - h + 7; y -= 11, k++) { goods(px, x + 3, y - 0.4, w - 6, 8.6, seed * 13 + k); px.rect(x + 2, y - 0.4, w - 4, 0.8, 0xa9c2cb); }
  px.tintPoly([[x + 3, base - 6], [x + 3, base - h + 12], [x + w * 0.45, base - h + 9], [x + w * 0.2, base - 6]], PAPER, 0.16);
  px.rect(x + w - 4, base - h * 0.62, 1, h * 0.26, IRON[3]);
}

/** Quầy tính tiền, có máy tính tiền hoặc hũ kẹo. */
function counter(px: Px, x: number, base: number, w: number, wood: Ramp, till: boolean): void {
  shadow(px, x + w / 2, base, w / 2 + 3, 3, 0.42);
  block(px, x, base, w, 10, 18, wood);
  const top = base - 21;
  if (till) {
    px.part(0x37434c, (p) => { p.slab(x + 5, top - 11, 13, 9, 1, (_, j) => (j < top - 9.6 ? 0x6b7a86 : 0x7fc4d6), undefined, 1, true); p.slab(x + 4, top - 3, 15, 4, 0.8, 0x55636e); });
  } else for (const [i, c] of [R.red, R.gold, R.leafCool].entries()) px.part(line(c), (p) => { p.slab(x + 4 + i * 7, top - 6, 5.6, 7, 1.4, (a) => (a < x + 5.4 + i * 7 ? c[0] : c[1]) as Hex, undefined, 1, true); p.slab(x + 4.6 + i * 7, top - 7.4, 4.4, 1.8, 0.6, PAPER); });
  goods(px, x + w - 17, top + 1, 13, 7, 71);
}

/** Dây bim bim, cà phê gói treo trước quầy. */
function snackStrings(px: Px, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const c = GOODS[Math.floor(hash2(i, 41, 2) * GOODS.length)]!, a = x + i * 8, b = y + k * 7; px.part(line(c), (p) => p.slab(a, b, 6, 6, 0.8, (_, j) => (j < b + 1.4 ? c[0] : j < b + 3.6 ? PAPER : c[1]) as Hex, undefined, 1, true)); }
}

function crate(px: Px, x: number, base: number, c: Ramp, seed: number): void {
  shadow(px, x + 9, base, 10, 2, 0.36);
  goods(px, x + 2, base - 7, 14, 6, seed);
  px.part(line(c), (p) => p.slab(x, base - 9, 18, 9, 1, (i, j) => (j < base - 7.6 ? c[0] : (i - x) % 4 < 1 ? c[3] : c[1]) as Hex, undefined, 1, true));
}

export function grocery(level: Level): Px {
  const w = TWO_BAYS, px = finePx(w, ROOM_H), back = WALL + 14;
  if (level === 1) {
    shell(px, w, SHACK); tubeLight(px, 104, 7, 38);
    rack(px, 14, back, 46, 56, 1); rack(px, 64, back, 34, 43, 2, R.woodPale);

    snackStrings(px, 136, 36, 8); px.rect(133, 34.4, 70, 1, IRON[3]);
    // Thùng đá xốp và kết nước ngọt
    shadow(px, 217, back + 6, 16, 2.6, 0.4); block(px, 203, back + 6, 28, 11, 17, [0xe6f0f2, 0xd2e2e6, 0xb7cfd6, 0x8daab3, 0x64808a]); caption(px, 'ĐÁ', 207, back - 7, 20, 9, 0x3a6ea8, 1);
    counter(px, 134, WALL + 56, 54, R.wood, false);
    crate(px, 28, WALL + 52, R.red, 5); crate(px, 49, WALL + 56, R.leafCool, 6); crate(px, 212, WALL + 66, R.blue, 8);
    waterJug(px, 92, WALL + 60);
  } else if (level === 2) {
    shell(px, w, look(five(R.wallPeach), 'gach-men', five(R.wallMint)));
    for (const x of [30, 176]) tubeLight(px, x, 14, 40);
    for (const [i, x] of [11, 62].entries()) rack(px, x, back, 49, 58, 3 + i, R.woodPale);
    cooler(px, 132, back + 2, 32, 60, 4); cooler(px, 167, back + 2, 32, 60, 5, R.blue); cooler(px, 202, back + 2, 32, 60, 6, R.leafCool);

    counter(px, 134, WALL + 58, 62, R.woodPale, true);
    crate(px, 20, WALL + 46, R.gold, 9); crate(px, 42, WALL + 46, R.leafCool, 10); crate(px, 31, WALL + 66, R.flame, 11);
    rack(px, 72, WALL + 62, 40, 30, 12, R.metal);
    trashBin(px, 214, WALL + 62);
  } else {
    shell(px, w, look(five(R.wallWhite), 'gach-men', five(R.leafCool)));
    ledPanel(px, 98, 14, 46);
    for (const [i, x] of [9, 44, 79].entries()) rack(px, x, back, 34, 60, 21 + i, R.wallWhite, 12);
    for (const [i, x] of [131, 166, 201].entries()) cooler(px, x, back + 2, 34, 62, 24 + i, R.leafCool);

    // Hai dãy kệ giữa lối đi
    rack(px, 14, WALL + 50, 44, 28, 31, R.metal); rack(px, 65, WALL + 50, 44, 28, 32, R.metal);
    counter(px, 154, WALL + 60, 66, R.leafCool, true);
    crate(px, 24, WALL + 78, R.woodPale, 33); crate(px, 46, WALL + 78, R.red, 34); plant(px, 230, WALL + 40, 0.9);
  }
  openFrame(px, w);
  return px;
}

/** Bếp ga với nồi lớn bốc khói. */
function stove(px: Px, x: number, base: number, pots: number): void {
  const w = 14 + pots * 16;
  shadow(px, x + w / 2, base, w / 2 + 3, 3, 0.42);
  block(px, x, base, w, 12, 17, R.metal);
  for (let i = 0; i < pots; i++) {
    const cx = x + 15 + i * 16, y = base - 22;
    px.part(line(R.metal), (p) => { p.slab(cx - 6.5, y - 8, 13, 9, 2, (a) => (a < cx - 4 ? R.metal[0] : a > cx + 4 ? R.metal[2] : R.metal[1]) as Hex, undefined, 1, true); p.ellipse(cx, y - 8, 6.5, 2, i % 2 ? 0xc9793a : 0xe9c98a); });
    px.ellipse(cx, base - 10, 3, 1.4, R.flame[0] as Hex);
    for (const [k, dx] of [[0, 0], [1, 2], [2, -1]] as const) px.veil(cx + dx, y - 14 - k * 5, PAPER, 0.4);
  }
}

/** Tủ kính bày thức ăn. */
function foodCase(px: Px, x: number, base: number, w: number, wood: Ramp): void {
  shadow(px, x + w / 2, base, w / 2 + 3, 3, 0.42);
  block(px, x, base, w, 11, 15, wood);
  const foot = base - 17;
  px.part(IRON[4], (p) => p.slab(x + 2, foot - 20, w - 4, 21, 1, (i, j) => (i < x + 3.2 || i > x + w - 3.2 || j < foot - 18.6 ? IRON[1] : j > foot - 10.6 && j < foot - 9.4 ? IRON[0] : 0xdcEEF0), undefined, 1, true));
  for (const [row, y] of [foot - 11.4, foot - 0.6].entries()) for (let i = 0, a = x + 5; a + 9 < x + w - 3; i++, a += 10.5) {
    const c = ([0xc96a35, 0x7ba94c, 0xe0b04a, 0xb8452f, 0xe8d6b0] as const)[(i * 2 + row) % 5]!, cx = a + 4.5;
    px.part(mixHex(c, SHADE, 0.55), (p) => p.ellipse(cx, y - 2.4, 4.2, 2.2, (_, j) => (j < y - 3 ? lift(c, 0.25) : c)));
    px.part(0x8a9aa2, (p) => p.slab(cx - 5, y - 1.8, 10, 2, 0.9, (_, j) => (j < y - 1 ? PAPER : 0xd5dfe2), undefined, 1, true));
  }
}

function menu(px: Px, x: number, y: number, w: number, h: number): void {
  px.part(line(R.wood), (p) => p.slab(x, y, w, h, 1, (i, j) => (Math.min(i - x, x + w - i, j - y, y + h - j) < 1.8 ? R.wood[1] : R.board[2]), undefined, 1, true));
  caption(px, 'HÔM NAY', x + 3, y + 3, w - 6, 8, 0xffe58a, 0.5);
  for (let i = 0; y + 14 + i * 3.6 < y + h - 3; i++) { px.rect(x + 5, y + 14 + i * 3.6, (w - 16) * (0.5 + hash2(i, 3) * 0.5), 0.8, 0xe9efe2); px.rect(x + w - 10, y + 14 + i * 3.6, 5, 0.8, 0xffd98a); }
}

/** Ghế khách của quán ăn, theo cấp. Ghế nằm cùng độ sâu với bàn. */
const TABLES: Record<Level, readonly (readonly [number, number])[]> = { 1: [[76, WALL + 60], [182, WALL + 62]], 2: [[72, WALL + 58], [190, WALL + 48], [178, WALL + 86]], 3: [[76, WALL + 60], [190, WALL + 50], [178, WALL + 88]] };

export function eatery(level: Level): Px {
  const w = TWO_BAYS, px = finePx(w, ROOM_H), back = WALL + 16;
  const tables = TABLES[level];
  if (level === 1) {
    shell(px, w, SHACK); tubeLight(px, 30, 7, 38); tubeLight(px, 176, 7, 38);
    stove(px, 14, back, 2); foodCase(px, 64, back + 4, 46, R.wood);

    calendar(px, 204, 36); wallFan(px, 146, 38); waterJug(px, 224, WALL + 24); basin(px, 24, WALL + 52, R.red, true); basin(px, 34, WALL + 72, R.blue, false);
    for (const [x, y] of tables) { stool(px, x - 22, y, R.red); stool(px, x + 22, y, R.blue); lowTable(px, x - 14, y, 28, 14); }
  } else if (level === 2) {
    shell(px, w, look(five(R.wallYellow), 'gach-men', five(R.wallMint)));
    tubeLight(px, 160, 16, 40);
    stove(px, 12, back, 2); foodCase(px, 63, back + 4, 48, R.woodPale); fridge(px, 212, back, 20, 48);

    menu(px, 170, 26, 34, 36); wallFan(px, 144, 34); trashBin(px, 24, WALL + 44); basin(px, 30, WALL + 80, R.blue, true);
    for (const [x, y] of tables) { stool(px, x - 26, y, R.red); stool(px, x + 26, y, R.red); diningTable(px, x - 17, y, 34, 15); }
  } else {
    shell(px, w, look(CREAM, 'san-go', five(R.wood)));
    stringLights(px, 12, 17, w - 24); pendant(px, 76, 3, 32);
    stove(px, 12, back, 2); foodCase(px, 62, back + 4, 49, WALNUT); fridge(px, 214, back, 20, 52);

    menu(px, 174, 30, 34, 32); picture(px, 142, 37, 20, 15); airCon(px, 12, 18, 28); hangingPlant(px, 102, 14); tallPlant(px, 20, WALL + 90, 0.9); plant(px, 226, WALL + 88, 1, 0xf9b6c4);
    for (const [x, y] of tables) { sideChair(px, x - 31, y, 1, R.flame, WALNUT); sideChair(px, x + 20, y, -1, R.flame, WALNUT); diningTable(px, x - 18, y, 36, 16); }
  }
  openFrame(px, w);
  return px;
}

/** Sào treo quần áo đã là, bọc nilon. */
function garments(px: Px, x: number, y: number, n: number): void {
  px.part(line(R.metal), (p) => p.slab(x - 2, y - 2, n * 9 + 4, 1.6, 0.8, R.metal[0]));
  for (let i = 0; i < n; i++) { const c = [R.blue, R.wallWhite, R.pinkCloth, R.leafCool, R.gold][i % 5]!, a = x + i * 9, h = 20 + (i % 3) * 3; px.part(line(c), (p) => p.polyFine(roundCorners([[a + 3, y], [a + 5, y], [a + 8.4, y + 4], [a + 7.6, y + h], [a + 0.4, y + h], [a - 0.4, y + 4]], 0.8), (u, v) => (u < a + 2 ? c[0] : v > y + h - 3 ? c[2] : (u - a) % 3 < 0.5 ? lift(c[1] as Hex, 0.4) : c[1]) as Hex)); }
}

export function laundromat(level: Level): Px {
  const w = ONE_BAY, px = finePx(w, ROOM_H), back = WALL + 18;
  if (level === 1) {
    shell(px, w, SHACK); tubeLight(px, 40, 5, 38);

    for (const x of [16, 40, 64]) washer(px, x, back, 'top', { w: 21, coin: true });
    basin(px, 98, back + 4, R.red, true); basin(px, 88, WALL + 48, R.blue, false); foldTable(px, 20, WALL + 62, 34);
  } else if (level === 2) {
    shell(px, w, look(five(R.wallBlue), 'gach-men'));
    tubeLight(px, 40, 14, 38);
    for (const [i, x] of [11, 35, 59, 83].entries()) washer(px, x, back, 'front', { w: 22, dryer: i > 1, coin: true });
    foldTable(px, 16, WALL + 62, 40); basin(px, 96, WALL + 52, R.gold, false); plant(px, 104, WALL + 78, 0.8);
  } else {
    shell(px, w, look(CREAM, 'gach-men', five(R.blue)));
    ledPanel(px, 20, 14, 50);
    for (const [i, x] of [10, 32, 54].entries()) washer(px, x, back, 'front', { w: 20.5, dryer: i > 0, c: CREAM, meter: true });
    garments(px, 78, 34, 4);
    counter(px, 14, WALL + 62, 52, R.blue, true); foldTable(px, 78, WALL + 58, 32); plant(px, 108, WALL + 84, 0.9, 0xfbd98a);
  }
  openFrame(px, w);
  return px;
}

/** Bãi xe: hình trong suốt đặt đè lên gian để xe, gồm chòi giữ xe và biển. */
export function parking(level: Level): Px {
  const w = TWO_BAYS, px = finePx(w, ROOM_H), base = WALL + 62, x = 197;
  board(px, 14, 12, 78, 22, level === 3 ? 'GIỮ XE 24-24' : 'GIỮ XE', R.blue, 0xfffbe6);
  // Mũi tên sơn dưới nền
  const arrow = (cx: number) => { px.tintPoly([[cx, WALL + 74], [cx + 16, WALL + 74], [cx + 16, WALL + 70], [cx + 25, WALL + 77], [cx + 16, WALL + 84], [cx + 16, WALL + 80], [cx, WALL + 80]], R.gold[1], 0.75); };
  if (level === 1) {
    // Bảng giá gỗ, bàn con và ghế nhựa của người trông
    shadow(px, x + 19, base - 16, 14, 2, 0.36);
    px.part(line(R.wood), (p) => { for (const d of [8, 28]) p.rect(x + d, base - 34, 2, 18, R.wood[2] as Hex); p.slab(x + 3, base - 62, 32, 30, 1, (i, j) => (Math.min(i - x - 3, x + 35 - i, j - base + 62, base - 32 - j) < 1.6 ? R.wood[1] : 0xfaf1dd) as Hex, undefined, 1, true); });
    caption(px, 'XE MÁY\n5.000', x + 6, base - 58, 26, 22, 0x9c2f22, 0.5);
    lowTable(px, x + 2, base, 24, 12); stool(px, x + 34, base + 3, R.blue);
  } else {
    arrow(84);
    // Chòi có cửa kính
    const c = level === 3 ? R.navy : R.leafCool, top = base - 74;
    shadow(px, x + 19, base, 23, 3.4, 0.42);
    px.part(line(c), (p) => p.slab(x, top, 38, 74, 1.6, (i, j) => (j < top + 7 ? c[j < top + 1.6 ? 0 : 2] : i < x + 2 ? c[0] : i > x + 36 ? c[2] : j > base - 28 ? (i % 6 < 0.6 ? c[2] : c[1]) : c[1]) as Hex, undefined, 1, true));
    px.part(IRON[4], (p) => p.slab(x + 5, top + 12, 28, 30, 1, (i, j) => (Math.abs(i - j + top - x + 6) < 2.4 ? 0xeaf6f8 : j > base - 36 ? 0x9cc6d5 : 0xbfdfe8), undefined, 1, true));
    caption(px, 'VÉ', x + 8, base - 24, 22, 10, 0xfffbe6, 1);
    // Camera trên cao
    for (const [cx, dir] of level === 3 ? [[104, -1], [168, -1]] as const : [[168, -1]] as const) { px.part(line(PLASTIC), (p) => { p.rect(cx, 24, 1.6, 8, PLASTIC[3]); p.slab(cx - 5 + dir * 3, 30, 11, 5.6, 1.4, (_, j) => (j < 31.6 ? PAPER : PLASTIC[1]), undefined, 1, true); }); px.ellipse(cx + 0.6 + dir * 8, 33, 1.3, 1.6, 0x28333b); }
    // Cần chắn đang nâng, cột quẹt thẻ
    const bx = x - 9;
    px.part(line(R.gold), (p) => p.slab(bx, base - 20, 7, 22, 1, (i) => (i < bx + 1.6 ? R.gold[0] : R.gold[1]) as Hex, undefined, 1, true));
    px.part(0x7a2c26, (p) => p.slab(bx + 2, base - 66, 2.6, 48, 1, (_, j) => (Math.floor((j - base) / 7) % 2 ? R.red[1] : PAPER) as Hex, undefined, 1, true));
    if (level === 3) { arrow(20); px.part(0x37434c, (p) => { p.slab(bx - 14, base - 24, 6, 26, 1, 0x596873); p.slab(bx - 15, base - 30, 8, 9, 1, (_, j) => (j < base - 27 ? 0x7be0a0 : 0x37434c), undefined, 1, true); }); ledPanel(px, 29, 4, 48); }
  }
  return px;
}

/** Sân chơi: nền mềm, cầu trượt, rồi xích đu, rồi máy tập. */
export function playground(level: Level): Px {
  const px = finePx(PLAY_W, PLAY_H), y0 = PLAY_H - 48, mat = level === 1 ? [0xf0d9a4, 0xe6c98c, 0xd8b775] as const : level === 2 ? [0x9cc98a, 0x86b875, 0x73a765] as const : [0xe79a76, 0xd98662, 0xc87551] as const;
  px.part(mixHex(mat[2], SHADE, 0.45), (p) => p.slab(1, y0, PLAY_W - 2, 46, 5, (x, y) => {
    if (level === 1) return mat[smoothNoise(x / 5, y / 4, 3) > 0.6 ? 0 : smoothNoise(x / 3, y / 3, 9) > 0.65 ? 2 : 1]!;
    return Math.min(((x % 14) + 14) % 14, ((y - y0) % 14 + 14) % 14) < 0.6 ? mat[2] : mat[(Math.floor(x / 14) + Math.floor((y - y0) / 14)) % 2 ? 0 : 1]!;
  }, undefined, 1, true));
  const pole = (p: Px, x: number, a: number, b: number, c: Ramp) => p.slab(x, a, 2.2, b - a, 1, (i) => (i < x + 1 ? c[0] : c[2]) as Hex, undefined, 1, true);
  // Xích đu phía sau
  if (level > 1) {
    const foot = y0 + 10, top = 14;
    shadow(px, 58, foot, 24, 2.6, 0.32);
    px.part(line(R.blue), (p) => { for (const x of [36, 80]) { p.line(x - 3, foot, x, top, R.blue[2], 2); p.line(x + 3, foot, x, top, R.blue[0], 2); } p.slab(34, top - 1.4, 48, 2.6, 1.2, R.blue[1]); });
    for (const x of [46, 64]) { for (const d of [0, 8]) px.line(x + d, top + 1.4, x + d, foot - 13, 0x8f9aa2, 0.6); px.part(line(R.red), (p) => p.slab(x - 1, foot - 14, 10, 3, 1, (_, j) => (j < foot - 13 ? R.red[0] : R.red[2]) as Hex, undefined, 1, true)); }
  }
  // Cầu trượt: thang bên trái, máng dốc sang phải
  const foot = y0 + 30, x = 8, high = foot - 38;
  shadow(px, x + 24, foot, 28, 3, 0.36);
  px.part(line(R.gold), (p) => { for (const d of [0, 11]) pole(p, x + d, high - 9, foot, R.gold); for (let y = high + 6; y < foot - 2; y += 7) p.slab(x + 1, y, 11, 1.6, 0.6, R.gold[1]); p.slab(x - 1, high - 1, 17, 3, 0.8, R.gold[1]); });
  px.part(line(R.red), (p) => p.polyFine([[x + 12, high - 4], [x + 18, high - 4], [x + 42, foot - 9], [x + 52, foot - 7], [x + 52, foot - 1], [x + 40, foot - 2], [x + 14, high + 6]], (i, j) => { const u = (j - high) / 38, edge = (i - x - 12) / 40 - u; return (edge > 0.1 ? R.red[0] : edge > -0.06 ? 0xf7a08a : R.red[2]) as Hex; }));
  if (level === 1) { px.part(line(R.leafCool), (p) => p.ellipse(68, y0 + 36, 4.6, 4.4, (i, j) => (i + j < 68 + y0 + 34 ? 0xfaf1dd : R.leafCool[1]) as Hex)); basin(px, 72, y0 + 16, R.blue, false); }
  // Thú nhún, lên cấp 3 thì thay bằng máy tập đi bộ trên không
  if (level === 2) { const a = 70, b = y0 + 38; shadow(px, a, b, 8, 2, 0.36); px.curve([[a, b], [a - 1.6, b - 2], [a + 1.6, b - 4], [a, b - 6]], 0x5f6d76, 1.4); px.part(line(R.leafCool), (p) => { p.ellipse(a, b - 10, 8, 4.6, (_, j) => (j < b - 11 ? R.leafCool[0] : R.leafCool[1]) as Hex); p.ellipse(a - 7, b - 15, 4, 3.8, R.leafCool[0] as Hex); }); px.ellipse(a - 8, b - 15.6, 0.8, 0.9, 0x2a211f); px.rect(a - 1, b - 18, 1.4, 5, R.gold[1]); }
  if (level === 3) { const a = 65, b = y0 + 43; shadow(px, a + 8, b, 13, 2, 0.36); px.part(line(R.purple), (p) => { pole(p, a, b - 27, b, R.purple); pole(p, a + 14, b - 27, b, R.purple); p.slab(a - 2, b - 27, 20, 2.4, 1, R.purple[0]); for (const d of [4, 10]) { p.line(a + d, b - 25, a + d + 2, b - 5, R.metal[1], 1.4); p.slab(a + d - 1.6, b - 5.6, 7, 2.4, 0.8, R.metal[3]); } }); }
  return px;
}

// ───── Nhà riêng của từng quán ─────

type Shop = 'quan-an' | 'tap-hoa' | 'giat-ui';
interface Front { inside: (level: Level) => Px; w: number; plot: string; signs: readonly [string, Ramp, Hex][] }
const FRONTS: Record<Shop, Front> = {
  'quan-an': { inside: eatery, w: TWO_BAYS, plot: 'QUÁN ĂN', signs: [['CƠM BÌNH DÂN', R.flame, 0xfff1c9], ['QUÁN ĂN', R.red, 0xfff1c9], ['QUÁN GIA ĐÌNH', WALNUT, 0xffe9b0]] },
  'tap-hoa': { inside: grocery, w: TWO_BAYS, plot: 'TẠP HOÁ', signs: [['TẠP HOÁ', R.gold, 0x9c2f22], ['TẠP HOÁ', R.red, 0xfff1c9], ['SIÊU THỊ MINI', R.leafCool, 0xfffbe6]] },
  'giat-ui': { inside: laundromat, w: ONE_BAY, plot: 'GIẶT ỦI', signs: [['GIẶT ỦI', R.blue, 0xfffbe6], ['GIẶT SẤY', R.blue, 0xfffbe6], ['GIẶT LẤY LIỀN', R.navy, 0xffe9b0]] },
};

/** Mái hiên vải sọc, mép lượn. */
function awning(px: Px, x: number, y: number, w: number, c: Ramp): void {
  const stripe = 11, n = Math.round(w / stripe), s = w / n;
  px.tintRect(x + 4, y + 13, w - 8, 5, SHADE, 0.18);
  for (let i = 0; i < n; i++) { const a = x + i * s, k = i % 2 ? [0xfff6e0, 0xf6e6c4, 0xdcc59c] as const : [c[0], c[1], c[2]] as const; px.part(line(c), (p) => { p.rect(a, y, s, 9, (_, j) => (j < y + 1.4 ? k[0] : k[1]) as Hex); p.ellipse(a + s / 2, y + 9, s / 2, 4, (_, j) => (j > y + 11 ? k[2] : k[1]) as Hex); }); }
}

/** Căn nhà một tầng: phần trong nhà, thêm mái, biển hiệu và hiên. Cấp 1 mái tôn, cấp 2 mái ngói, cấp 3 mặt tiền xây. */
function shopHouse(id: Shop, level: Level): Px {
  const { inside, w, signs } = FRONTS[id], W = w + 2 * EAVES, foot = TOP + ROOM_H, px = finePx(W, foot + PORCH), [text, back, ink] = signs[level - 1]!;
  // Hiên
  const pave = level === 1 ? [0xcdc6b8, 0xbbb3a5, 0xa79f92] as const : level === 2 ? [0xf0dcbb, 0xe3c9a0, 0xcbad82] as const : [0xe8b590, 0xd99c76, 0xbd7f5c] as const, tile = level === 1 ? 40 : 16;
  px.part(mixHex(pave[2], SHADE, 0.5), (p) => p.rect(3, foot - 1, W - 6, PORCH, (x, y) => { const v = y - foot; return mixHex(v < 2.4 ? pave[0] : ((x % tile) + tile) % tile < 0.6 || (level > 1 && v % 10 < 0.6) ? pave[2] : smoothNoise(x / 13, y / 7, 5) > 0.55 ? pave[0] : pave[1], SHADE, v > 2.4 && v < 6 ? 0.12 : 0); }));
  // Tường hai bên rồi tới phần trong nhà
  for (const x of [4, W - 8]) px.part(line(CREAM), (p) => p.rect(x, TOP, 4, ROOM_H, (i) => (level === 1 ? (i < x + 1.4 ? 0xe5dcc8 : 0xcfc4ae) : i < x + 1.4 ? 0xfff3dc : 0xecd6b2) as Hex));
  px.blit(inside(level), EAVES, TOP);
  px.tintRect(EAVES + 2, TOP + 2, w - 4, 5, SHADE, 0.2);
  // Mái
  if (level === 1) {
    const tin = R.metal, edge = TOP + 3;
    px.part(line(tin), (p) => p.polyFine([[9, 16], [W - 9, 16], [W, edge], [0, edge]], (x, y) => { const m = ((x % 7) + 7) % 7; return (y > edge - 3 ? tin[3] : smoothNoise(x / 9, y / 13, 12) > 0.68 ? (m < 1.4 ? 0xc98a5e : 0xb0714a) : m < 1.4 ? tin[0] : m > 5.4 ? tin[2] : tin[1]) as Hex; }));
  } else if (level === 2) {
    const red = R.roofTile, edge = TOP - 4;
    px.part(line(red), (p) => p.polyFine([[12, 12], [W - 12, 12], [W, edge], [0, edge]], (x, y) => { const row = Math.floor((y - 12) / 6), u = (((x + (row % 2) * 4) % 8) + 8) % 8, v = (y - 12) - row * 6; return (y > edge - 2.6 ? red[3] : v > 5 || u < 0.7 ? red[2] : v < 1.4 ? red[0] : red[1]) as Hex; }));
    px.part(line(red), (p) => p.slab(9, 9, W - 18, 5, 2, (_, j) => (j < 10.6 ? red[0] : red[2]) as Hex, undefined, 1, true));
  } else {
    px.part(line(CREAM), (p) => { p.rect(4, 8, W - 8, TOP - 8, (x, y) => (y > TOP - 3 ? CREAM[3] : x < 6 ? CREAM[0] : smoothNoise(x / 15, y / 9, 7) > 0.6 ? CREAM[0] : CREAM[1]) as Hex); p.slab(1, 4, W - 2, 6, 1.2, (_, j) => (j < 5.6 ? 0xfffaf0 : CREAM[2]) as Hex, undefined, 1, true); });
  }
  if (level > 1) awning(px, 3, TOP - 5, W - 6, back);
  // Biển hiệu trước mái
  const sw = Math.min(W - 14, level === 3 ? W - 26 : Math.max(118, text.length * 15 + 22)), sx = (W - sw) / 2, sy = level === 3 ? 12 : 9, sh = 34;
  if (level === 1) for (const x of [sx + 10, sx + sw - 12]) px.part(line(R.metal), (p) => p.rect(x, sy + sh - 2, 2, 8, R.metal[2]));
  px.part(line(back), (p) => p.slab(sx, sy, sw, sh, 2, (i, j) => (j < sy + 1.6 || i < sx + 1.6 ? back[0] : j > sy + sh - 2 || i > sx + sw - 1.6 ? back[3] : back[1]) as Hex, undefined, 1, true));
  caption(px, text, sx + 5, sy + 2, sw - 10, sh - 4, ink, 2);
  if (level === 3) for (let x = sx + 5; x < sx + sw - 3; x += 12) for (const y of [sy + 2.4, sy + sh - 3]) px.ellipse(x, y, 1.1, 1.1, 0xfff0a8);
  // Chậu cây hai bên hiên
  if (level > 1) for (const [x, bloom] of [[15, 0xf9b6c4], [W - 15, level === 3 ? 0xfbd98a : 0xf28a6a]] as const) plant(px, x, foot + 20, level === 3 ? 1 : 0.85, bloom);
  return px;
}

/** Mặt bằng còn trống: nền đất dọn sẵn, cọc căng dây và biển bấm để mở quán. */
function shopPlot(id: Shop): Px {
  const { w, plot } = FRONTS[id], W = w + 2 * EAVES, foot = TOP + ROOM_H, px = finePx(W, foot + PORCH), back = foot - 78, base = foot - 22, cx = W / 2;
  px.part(0xa98a5e, (p) => p.slab(6, back, W - 12, foot + 24 - back, 6, (x, y) => (smoothNoise(x / 15, y / 8, 4) > 0.62 ? 0xe3c795 : smoothNoise(x / 6, y / 4, 11) > 0.7 ? 0xc4a470 : 0xd6b783) as Hex, undefined, 1, true));
  for (const y of [back + 5, foot + 20]) { px.curve([[12, y - 11], [cx, y - 7], [W - 12, y - 11]], 0xe9e2cf, 0.8); for (const x of [12, W - 12]) { shadow(px, x, y, 4, 1.4, 0.3); px.part(line(R.wood), (p) => p.rect(x - 1.4, y - 15, 2.8, 15, (i) => (i < x ? R.wood[0] : R.wood[2]) as Hex)); } }
  for (const x of [cx - 32, cx + 32]) { shadow(px, x, base, 6, 2, 0.4); px.part(line(R.woodDark), (p) => p.rect(x - 2, base - 46, 4, 46, (i) => (i < x - 0.8 ? R.wood[0] : R.wood[2]) as Hex)); }
  px.part(line(R.woodDark), (p) => p.slab(cx - 47, base - 56, 94, 40, 1.6, (i, j) => (i < cx - 45 || j < base - 54 ? R.wood[0] : j > base - 18 || i > cx + 45 ? R.wood[3] : R.wood[1]) as Hex, undefined, 1, true));
  px.part(R.wood[4], (p) => p.slab(cx - 44, base - 53, 88, 34, 1, (_, j) => (j < base - 51.6 ? PAPER : 0xfbf0d6), undefined, 1, true));
  caption(px, 'MẶT BẰNG', cx - 42, base - 52, 84, 10, 0x5a4334, 0.5);
  caption(px, plot, cx - 42, base - 43, 84, 14, 0xb8382c, 1);
  caption(px, 'BẤM ĐỂ MỞ', cx - 42, base - 29, 84, 9, 0x5a4334, 0.5);
  return px;
}

/** Hẻm giữa hai quán, và chỗ giáp tường hông khu trọ. Cao từ đỉnh tường sau tới mép vỉa hè. Hai mép nằm khuất dưới mái hai nhà. */
export const ALLEY_W = 44, ALLEY_H = 192;
export type Alley = 'rao' | 'giua' | 'giat' | 'cuoi';
export const ALLEYS: readonly Alley[] = ['rao', 'giua', 'giat', 'cuoi'];
export function alley(kind: Alley): Px {
  const px = finePx(ALLEY_W, ALLEY_H), back = 64, w = ALLEY_W, mid = w / 2, drain = 27, open = kind === 'rao' || kind === 'cuoi';
  // Nền xi măng cũ, rãnh nước nép về một bên, đồ đạc để bên kia
  px.rect(0, back, w, ALLEY_H - back, (x, y) => {
    const v = y - back, side = Math.min(x, w - x), slab = v % 24 < 0.6;
    if (v > 126) return 0x8d8578;
    const moss = smoothNoise(x / 4, y / 6, 17) + (side < 13 ? 0.16 : 0) > 0.78;
    return mixHex(moss ? 0x9fae7c : slab ? 0x9d9486 : smoothNoise(x / 7, y / 9, 23) > 0.56 ? 0xcfc7b8 : 0xc0b7a7, SHADE, v < 5 ? 0.26 : side < 11 ? 0.2 : side < 14 ? 0.1 : 0);
  });
  px.rect(drain - 2.5, back + 6, 5, ALLEY_H - back - 8, (x, y) => (x < drain - 2 || x > drain + 1.9 ? 0x8d8578 : y % 4 < 1.6 ? 0x5f5a55 : 0x857d72));
  // Cỏ mọc ở chân tường
  for (let i = 0; i < 9; i++) { const x = i % 2 ? 11 + hash2(i, 4) * 3 : w - 14 + hash2(i, 5) * 3, y = back + 12 + i * 13; for (const d of [-1.4, 0, 1.4]) px.line(x, y, x + d, y - 3 - hash2(i, 7) * 2, (d ? R.leafCool[2] : R.leafCool[0]) as Hex, 0.6); }
  // Giàn hoa giấy vắt từ đầu tường xuống
  const vines = (x: number, bloom: Ramp, seed: number) => {
    shadow(px, x, 31, 12, 3, 0.2);
    clump(px, [[x - 7, 9, 9, 7], [x + 1, 7, 9, 7], [x + 8, 10, 8, 7], [x - 4, 15, 8, 7], [x + 4, 16, 8, 7], [x - 6, 22, 6, 7], [x + 1, 24, 6, 7]], R.leafCool, seed, { accent: bloom, accentRate: 0.34 });
  };
  if (kind === 'rao') {
    vines(19, R.pinkCloth, 3);
    for (const [i, y] of [back + 26, back + 52, back + 78, back + 106].entries()) plant(px, i % 2 ? 17 : 15, y, 0.85, [0xf9b6c4, 0xfbd98a, 0xf28a6a, 0xf3f4ee][i]);
  } else if (kind === 'giua') {
    vines(23, R.gold, 8);
    // Bình ga, két nước ngọt, thùng rác
    for (const [y, c] of [[back + 26, R.blue], [back + 36, R.red]] as const) { shadow(px, 15, y, 6, 1.8, 0.4); px.part(line(c), (p) => { p.slab(10.4, y - 14, 9.2, 14, 3, (i) => (i < 12.6 ? c[0] : i > 17.4 ? c[2] : c[1]) as Hex, undefined, 1, true); p.slab(12.6, y - 18, 4.8, 4.4, 1, R.metal[1]); }); }
    crate(px, 9.5, back + 72, R.gold, 41); crate(px, 10, back + 64, R.red, 42);
    trashBin(px, 15, back + 102, R.leafCool);
  } else if (kind === 'giat') {
    // Dây phơi khăn của tiệm giặt
    px.curve([[7, 40], [mid, 45], [w - 7, 40]], 0x6f7f87, 0.6);
    for (const [x, c, h] of [[11, R.wallWhite, 17], [19.5, R.blue, 14], [28, R.pinkCloth, 18]] as const) px.part(line(c), (p) => p.rect(x, 43.5, 6.4, h, (i, j) => (j > 41 + h ? c[2] : i < x + 1.4 ? c[0] : c[1]) as Hex));
    basin(px, 16, back + 30, R.red, true); basin(px, 16.5, back + 48, R.blue, false); waterJug(px, 14.5, back + 76); plant(px, 16, back + 106, 0.85, 0xf9b6c4);
  } else {
    vines(18, R.flame, 5); crate(px, 7, back + 50, R.woodPale, 44); plant(px, 13, back + 78, 0.9); plant(px, 15, back + 106, 0.85, 0xfbd98a);
  }
  // Bóng của hai nhà hắt xuống
  if (!open) px.tintRect(0, back, w, 10, SHADE, 0.12);
  return px;
}

/** Người bán và ghế khách của từng tiện ích, tính từ góc trên trái hình, để cảnh đặt người vào. */
export function shopSpots(id: string, level: Level): ShopSpots {
  const out = level === 1 ? 22 : level === 2 ? 26 : 25, at = (x: number, y: number) => [x + EAVES, y + TOP] as const;
  if (id === 'quan-an') return { seller: at(146, WALL + 24), seats: TABLES[level].flatMap(([x, y], i) => [[...at(x - out, y + 2), 1] as const, ...(i === 1 ? [[...at(x + out, y + 2), -1] as const] : [])]) };
  if (id === 'tap-hoa') return { seller: at(level === 1 ? 199 : level === 2 ? 206 : 143, WALL + 56) };
  if (id === 'giat-ui') return { seller: at(level === 3 ? 74 : 72, WALL + 60) };
  if (id === 'bai-xe') return { seller: [level === 1 ? 190 : 176, WALL + 66] };
  return {};
}

const shop = (id: Shop) => (level: Level) => shopHouse(id, level);
export const AMENITIES: Record<string, (level: Level) => Px> = { 'tap-hoa': shop('tap-hoa'), 'giat-ui': shop('giat-ui'), 'quan-an': shop('quan-an'), 'bai-xe': parking, 'san-choi': playground };
/** Mặt bằng chưa mở quán, xuất thành cấp 0. */
export const PLOTS: Record<string, () => Px> = Object.fromEntries((Object.keys(FRONTS) as Shop[]).map((id) => [id, () => shopPlot(id)]));
