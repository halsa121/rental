import { PAPER, PLASTIC, SHADE, basin, block, lift, line, shadow, tap, tee, tubeLight, type Five } from './do-dac';
import { BAY_W, STAIR_W, bay, laundryLevel1, opening, washBlock } from './khung-nha';
import { BRASS, CREAM, WALNUT, awning, dryingRack, foldTable, hangingPlant, ledStrip, plant, slats, soapShelf, tallPlant, washer } from './noi-that';
import { FRESH, ROOM_H, WALL, glazed, marble, openFrame, wetFloor, type Spot } from './phong';
import { finePx, mixHex, type Px } from './px';
import { R } from './ramps';

/** Khu giặt phơi chung đầu tầng, cấp 1 đến 10. Vùng dùng được rộng 43 bên phải cầu thang. */
const X0 = STAIR_W + 10, X1 = BAY_W - 3, W = X1 - X0;
const NAVY: Five = [0x7f9db8, 0x5b7a97, 0x43617d, 0x304a63, 0x21354a];
const AQUA: Five = [0xf2f6ee, 0xe2ede6, 0xcbdcd6, 0x9db6b2, 0x708a89];

/** Quạt thông gió gắn tường. */
function ventFan(px: Px, x: number, y: number): void {
  px.part(line(PLASTIC), (p) => p.slab(x, y, 12, 12, 1.6, (i, j) => (i < x + 1.2 || j < y + 1.2 ? PAPER : PLASTIC[1]), undefined, 1, true));
  px.ellipse(x + 6, y + 6, 4.4, 4.4, 0x5a6a73);
  for (const [dx, dy] of [[-1.8, -1.2], [1.6, -1.6], [0, 2]] as const) px.ellipse(x + 6 + dx, y + 6 + dy, 1.7, 1.3, 0xb9c8ce);
}
/** Bảng số chia chỗ phơi theo phòng. */
function numberTags(px: Px, y: number): void {
  for (const [i, c] of [R.red, R.gold, R.leafCool, R.blue].entries()) px.part(line(c), (p) => p.slab(X0 + 5 + i * 9, y, 5, 4, 0.8, (_, j) => (j < y + 1.4 ? c[0] : PAPER), undefined, 1, true));
}
/** Bàn ủi đứng kèm bàn là. */
function ironing(px: Px, x: number, base: number): void {
  const top = base - 13;
  shadow(px, x + 11, base - 0.5, 11, 2, 0.4);
  px.line(x + 5, top, x + 16, base - 0.6, 0x81939c, 1.2); px.line(x + 16, top, x + 5, base - 0.6, 0x566771, 1.2);
  px.part(line(R.blue), (p) => p.slab(x, top - 5, 23, 6.4, 3, (_, j) => (j < top - 3.6 ? lift(R.blue[0], 0.4) : j > top ? R.blue[2] : R.blue[0]), undefined, 1, true));
  px.part(line(R.red), (p) => { p.polyFine([[x + 13, top - 3], [x + 20, top - 3], [x + 19, top - 7], [x + 16, top - 7]], () => R.red[1]); p.curve([[x + 15, top - 7.4], [x + 17.4, top - 9.6], [x + 19.4, top - 7.4]], R.red[2], 1); });
}

export function paintLaundry(level: number): Px {
  if (level === 1) return laundryLevel1();
  const L = level, lux = L === 10, stone = L >= 8, half = L >= 4 ? 24 : 0;
  const px = bay({ floor: stone ? 'gach-men' : 'xi-mang', upper: lux ? CREAM : L >= 6 ? AQUA : FRESH.upper, lower: null, worn: false });
  opening(px, X0 + 1, 9, W - 5, 36);
  if (half) px.polyFine([[X0, WALL - half], [X1, WALL - half], [X1, WALL], [X0, WALL]], (x, y) => (WALL - y > half - 1.4 ? (lux ? BRASS[1] : stone ? CREAM[0] : R.blue[0]) : stone ? marble(x - X0, WALL - y) : glazed(x - X0, WALL - y)));
  px.polyFine([[X0, WALL], [X1, WALL], [X1, ROOM_H - 14], [X0, ROOM_H - 14]], (x, y) => mixHex(stone ? mixHex(marble(x - X0, y - WALL), 0xa9b4b4, 0.3) : wetFloor(x - X0, y - WALL), SHADE, y < WALL + 3 ? 0.2 : 0));
  px.part(0x7d6a58, (p) => p.rect(X0, ROOM_H - 14, W, 2.5, (_, y) => (y < ROOM_H - 13 ? PAPER : 0xdcc9a8)));
  // Chỗ phơi: sào inox, rồi mái che, rồi giàn hai tầng.
  dryingRack(px, X0 + 1, 16, W - 4, 1, true, L);
  if (L >= 7) dryingRack(px, X0 + 1, 30, W - 4, 1, true, L + 3);
  else { px.rect(X0 + 1, 31, W - 4, 1, 0xb0bfc5); tee(px, X0 + 27, 32.4, R.leafCool, 0.62); }
  if (L >= 4) awning(px, X0 + 1, 5, W - 5, lux);
  if (L >= 5 && !lux) numberTags(px, 45.4);
  if (lux) { slats(px, STAIR_W + 3, 4, 6, WALL - 8, true); for (const x of [X0 - 1, X1 - 3]) px.part(line(NAVY), (p) => p.slab(x, 4, 2.6, WALL - 4, 0.6, (i) => (i < x + 1 ? NAVY[0] : NAVY[2]), undefined, 1, true)); }
  if (stone) ledStrip(px, 6, 6, STAIR_W - 2, 16); else tubeLight(px, 12, 7, 26);

  const base = WALL + 20, coin = L < 9;
  if (L === 2) {
    tap(px, X0 + 12, WALL - 18); tap(px, X0 + 31, WALL - 18); soapShelf(px, X0 + 14, WALL - 7, 16);
    washBlock(px, X0 + 2, base, W - 4);
    basin(px, X0 + 13, WALL + 38, R.red, true); basin(px, X0 + 29, WALL + 58, R.blue, false);
  } else {
    // Dãy máy sát tường, thêm dần theo cấp.
    if (L < 5) { washer(px, X0 + 2, base, 'top', { w: 15, coin }); soapShelf(px, X0 + 23, WALL - 9, 14); if (L === 4) washer(px, X0 + 24, base, 'top', { w: 15, coin: false }); else { tap(px, X0 + 31, WALL + 2); basin(px, X0 + 32, base + 4, R.blue, true); } }
    else if (L < 8) { washer(px, X0 + 2, base, L >= 6 ? 'front' : 'top', { w: 13, dryer: L >= 6 }); washer(px, X0 + 15.6, base, 'top', { w: 12.4, coin }); washer(px, X0 + 28.6, base, 'top', { w: 12.4, coin }); }
    else for (const i of [0, 1, 2]) washer(px, X0 + 1.4 + i * 13.6, base, 'front', { w: 13, dryer: i === 0 || lux, meter: L === 9 && i > 0, coin: L === 8 && i > 0, ...(lux ? { c: CREAM } : {}) });
    // Khoảng giữa: bệ giặt tay nhỏ, sau thay bằng bàn gấp đồ.
    if (L < 7) { washBlock(px, X0 + 13, WALL + 48, 28); basin(px, X0 + 10, WALL + 62, R.red, true); }
    else { foldTable(px, X0 + 15, WALL + 48, 25, false, lux ? WALNUT : (R.woodPale as unknown as Five)); block(px, X0 + 18, WALL + 34, 9, 4, 3, R.pinkCloth, undefined, undefined, 1); block(px, X0 + 29, WALL + 35, 8, 4, 4, R.blue, undefined, undefined, 1); }
  }
  if (L >= 6) ventFan(px, 24, 20);
  if (L >= 5 && L < 9) { px.part(line(PLASTIC), (p) => p.slab(X0 + 2, WALL + 72, 16, 2, 0.6, PLASTIC[1])); for (const [i, c] of [R.flame, R.blue].entries()) px.part(line(c), (p) => p.ellipse(X0 + 6 + i * 8, WALL + 71, 2.6, 1.8, c[0])); }
  if (L >= 9) ironing(px, X0 + 3, WALL + 76);
  if (L >= 9) px.part(0x3b444e, (p) => { p.slab(X0 + 3, WALL + 36, 7, 12, 1, 0x4b5560); p.slab(X0 + 4.4, WALL + 37.6, 4.2, 4.2, 0.4, (i, j) => ((Math.floor(i * 1.4) + Math.floor(j * 1.4)) % 2 ? 0x2f3640 : PAPER)); p.slab(X0 + 4.4, WALL + 43.4, 4.2, 2, 0.4, 0x8fe0a0); });
  if (lux) { hangingPlant(px, 12, 14, 16); tallPlant(px, X1 - 7, WALL + 80, 0.7); } else if (L >= 7) plant(px, X1 - 7, WALL + 78, 0.8);
  openFrame(px, BAY_W);
  return px;
}

/** Chỗ đứng giặt và chỗ đứng phơi. */
export const laundrySpots = (level: number): Spot[] => [{ do: 'wash', at: [X0 + (level === 1 ? 14 : 11), 31] }, { do: 'hang', at: [X0 + 26, 28] }];

/** Đồ người ta bê theo: giỏ quần áo và thùng các tông. Vẽ rời để dùng chung cho mọi người. */
export function clothesBasket(): Px {
  const px = finePx(17, 15);
  for (const [x, c] of [[4.5, R.red], [9, R.gold], [12.5, R.blue]] as const) px.part(line(c), (p) => p.ellipse(x, 5, 3.4, 3.2, (i, j) => (i < x - 1 || j < 4 ? c[0] : c[1])));
  px.part(line(R.blue), (p) => p.polyFine([[1, 5.5], [16, 5.5], [14, 14], [3, 14]], (i, j) => (j < 7.2 ? lift(R.blue[0], 0.4) : Math.floor(i / 2) % 2 && Math.floor(j / 2) % 2 ? R.blue[2] : i > 12 ? R.blue[1] : R.blue[0])));
  return px;
}
export function movingBox(): Px {
  const px = finePx(18, 16), c = R.woodPale;
  px.part(line(c), (p) => { p.slab(1, 1, 16, 14, 0.8, (i, j) => (j < 4.4 ? lift(c[0], 0.4) : i > 14 ? c[2] : c[1]), undefined, 1, true); });
  px.rect(7.5, 1.5, 3, 13, lift(c[0], 0.6)); px.rect(1.5, 4.5, 15, 0.5, c[3]); px.rect(3, 9, 3, 0.5, c[3]); px.rect(3, 10.5, 2, 0.5, c[3]);
  return px;
}
