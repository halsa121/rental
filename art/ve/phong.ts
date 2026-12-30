import {
  GLAZE, IRON, PAPER, SHADE, UMBER, basin, boxFan, bucket, calendar, clothWardrobe, deskChair, diningTable, doormat, doubleBed, dryingBay, floorMattress, hooks, kitchen, ladder,
  laundryBasket, lift, line, loft, lowTable, mirror, shadow, shoeRack, slippers, standFan, stool, studyDesk, suitcase, tap, toiletBowl, tubeLight, wallFan, wallShelf, wash, washbasin, waterJug, windowBars, type Five,
} from './do-dac';
import type { Figure } from './nguoi';
import { finePx, hash2, mixHex, smoothNoise, type Hex, type Px } from './px';
import { R } from './ramps';

/**
 * Phòng trọ nhìn chếch từ trên, ba tường, để hở mặt trước. Sàn chia ô 16×16, sâu 6 ô; bề ngang 6, 9, 12, 15 hoặc 18 ô.
 * Tường sau cao `WALL`. Mỗi đơn vị là 2×2 điểm ảnh, còn nhân vật giữ 1 điểm = 1 đơn vị.
 */
export const TILE = 16, WALL = 70, DEPTH = 6 * TILE, ROOM_H = WALL + DEPTH;
/** Bề dày tường bên và mép tường trước, nằm trọn trong bề ngang phòng để các phòng ghép khít. */
const EDGE = 3;
/** Vách nhà vệ sinh cắt ngang ngực người. */
const LOW = 18;

type Finish = 'xi-mang' | 'gach-tau' | 'gach-men';
interface Look { floor: Finish; upper: Five; lower: Five | null; worn: boolean }
const OLD: Look = { floor: 'xi-mang', upper: [0xfbeecb, 0xf4e0b0, 0xe8cd97, 0xcfae78, 0xa88858], lower: [0xc4e2cb, 0xa9d0b6, 0x8dbb9f, 0x6f9d85, 0x507a67], worn: true };
const FRESH: Look = { floor: 'gach-men', upper: [0xfdf3dc, 0xf8e8c8, 0xeed8b0, 0xcfb288, 0xa3875f], lower: null, worn: false };
const PLAIN: Look = { floor: 'gach-tau', upper: [0xfbf0d8, 0xf5e4c2, 0xe9d1a6, 0xcdaf82, 0xa3875f], lower: [0xf6cfae, 0xeebd97, 0xdca67f, 0xb9835f, 0x8a5f45], worn: false };

/** Người đứng trong phòng: `x` là giữa hai bàn chân, `depth` là khoảng cách tới tường sau. */
export interface Guest { who: Figure; x: number; depth: number; flip?: boolean }
interface Item { base: number; draw: (px: Px) => void }

function floorTone(kind: Finish, x: number, v: number): Hex {
  if (kind === 'xi-mang') {
    const tone = smoothNoise(x / 17, v / 13, 5) * 0.65 + smoothNoise(x / 5, v / 4, 8) * 0.35;
    const joint = Math.abs(((v + 0.25) % 48) - 47.5) < 0.5 || Math.abs(((x + 0.25) % 48) - 47.5) < 0.5;
    return joint ? 0xa1978c : wash([0xd6cdbf, 0xc9bfb1, 0xb9aea1], tone * 1.3 - 0.15);
  }
  const col = Math.floor(x / TILE), row = Math.floor(v / TILE), a = x - col * TILE, b = v - row * TILE, e = Math.min(a, TILE - a), f = Math.min(b, TILE - b), rad = kind === 'gach-tau' ? 2.4 : 1;
  const edge = e < rad && f < rad ? rad - Math.hypot(rad - e, rad - f) : Math.min(e, f), clay = kind === 'gach-tau';
  if (edge < 0.4) return clay ? 0xb27a5c : 0xc9b795;
  const c = clay ? wash([0xecb592, 0xe0a27c, 0xd1906b], 0.1 + hash2(col, row, 6) * 0.8) : (col + row) % 2 ? 0xf3e6cb : 0xeadab9;
  if (edge < 1 && (a < 1 || b < 1)) return lift(c, 0.35);
  return !clay && hash2(col, row, 9) > 0.6 && a + b > 9 && a + b < 11.5 ? lift(c, 0.4) : c;
}

function shell(px: Px, w: number, look: Look): void {
  const paint = 27;
  px.polyFine([[0, 0], [w, 0], [w, WALL], [0, WALL]], (x, y) => {
    const h = WALL - y, brink = paint + Math.sin(x / 5) * 0.3;
    let c: Hex;
    if (h < 3.4) c = look.lower ? look.lower[3] : look.upper[3];
    else if (look.lower && h < brink) c = h > brink - 0.8 ? look.lower[0] : wash([look.lower[1], look.lower[2]], 0.1 + (1 - h / paint) * 0.6 + (look.worn ? smoothNoise(x / 11, h / 6, 4) - 0.5 : 0) * 0.6);
    else c = wash([look.upper[0], look.upper[1], look.upper[2]], 0.08 + Math.abs(x / w - 0.42) * 0.7 + (look.worn ? (smoothNoise(x / 14, h / 9, 9) - 0.5) * 0.4 : 0));
    if (look.worn) { const stain = 14 * Math.max(0, smoothNoise(x / 8, 2, 31) - 0.4) * 1.7 + smoothNoise(x / 2.5, 5, 8) * 1.4; if (y - 3 < stain) c = mixHex(c, 0xa88a58, y - 3 > stain - 0.8 ? 0.24 : 0.13); }
    // Hai góc phòng tối dần theo bậc.
    const corner = Math.min(x, w - x) - EDGE;
    return mixHex(c, SHADE, corner < 2 ? 0.14 : corner < 5 ? 0.07 : y < 6 ? 0.06 : 0);
  });
  px.polyFine([[0, WALL], [w, WALL], [w, ROOM_H], [0, ROOM_H]], (x, y) => {
    const v = y - WALL, corner = Math.min(x, w - x) - EDGE;
    return mixHex(floorTone(look.floor, x, v), SHADE, v < 2 ? 0.22 : v < 5 ? 0.1 : corner < 2.5 && x < w / 2 ? 0.16 : 0);
  });
}
/** Mặt cắt tường bên, trần và gờ cửa trước. Vẽ sau cùng. */
function frame(px: Px, w: number, door: number): void {
  const cap: Five = [0xfff3dc, 0xf0dcbb, 0xd9bf98, 0xa98a68, 0x6b5242], edge = mixHex(cap[4], UMBER, 0.4);
  px.rect(0, 0, w, EDGE, (_, y) => (y < 1 ? cap[0] : cap[1])); px.rect(0, EDGE, w, 0.5, edge);
  px.rect(0, 0, EDGE, ROOM_H, (x) => (x < 1 ? cap[0] : cap[1])); px.rect(EDGE, EDGE, 0.5, ROOM_H, edge);
  px.rect(w - EDGE, 0, EDGE, ROOM_H, (x) => (x > w - 2 ? cap[2] : cap[1])); px.rect(w - EDGE - 0.5, EDGE, 0.5, ROOM_H, edge);
  for (const [a, b] of [[0, door], [door + 24, w]] as const) { px.rect(a, ROOM_H - EDGE, b - a, EDGE, (_, y) => (y < ROOM_H - 2 ? cap[0] : cap[2])); px.rect(a, ROOM_H - EDGE - 0.5, b - a, 0.5, edge); }
  for (const x of [door - 0.5, door + 24]) px.rect(x, ROOM_H - EDGE, 0.5, EDGE, edge);
}

function glazed(x: number, h: number): Hex {
  const s = 5, row = Math.floor(h / s), col = Math.floor(x / s), a = x - col * s, b = h - row * s;
  if (a < 0.5 || b < 0.5) return GLAZE[3];
  return b > s - 0.9 ? PAPER : row === 5 ? mixHex(R.blue[0], GLAZE[0], 0.35) : hash2(col, row, 3) > 0.72 ? GLAZE[2] : GLAZE[1];
}
const wetFloor = (x: number, v: number): Hex => { const col = Math.floor(x / 8), row = Math.floor(v / 8); return x - col * 8 < 0.5 || v - row * 8 < 0.5 ? 0x7fa3b3 : (col + row) % 2 ? 0xb7d5df : 0x9cc2d1; };

interface Bath { x0: number; x1: number; depth: number; /** Mép trái lối cửa. */ gap: number; tiled: number; fresh: boolean }
/** Phần nằm sau vách: gạch ốp, nền, thiết bị. */
function bathInside(px: Px, b: Bath): void {
  px.polyFine([[b.x0, WALL - b.tiled], [b.x1, WALL - b.tiled], [b.x1, WALL], [b.x0, WALL]], (x, y) => (WALL - y > b.tiled - 1.4 ? R.blue[0] : mixHex(glazed(x - b.x0, WALL - y), SHADE, x - b.x0 < 5 ? 0.1 : 0.02)));
  px.polyFine([[b.x0, WALL], [b.x1, WALL], [b.x1, WALL + b.depth], [b.x0, WALL + b.depth]], (x, y) => mixHex(wetFloor(x - b.x0, y - WALL), SHADE, y < WALL + 3 ? 0.2 : x < b.x0 + 7 ? 0.12 : 0));
  const mid = b.x0 + 12;
  toiletBowl(px, mid, WALL + 15);
  if (b.fresh) { tap(px, b.x1 - 18, WALL - 12, true); mirror(px, b.x1 - 11.5, WALL - 32, 8.5, 12); washbasin(px, b.x1 - 7.4, WALL + 6); }
  else { tap(px, b.x1 - 10, WALL - 14); bucket(px, b.x1 - 7.5, WALL + 12); }
}
/** Vách lửng ngang ngực, có lối cửa và cánh cửa nhựa mở hé. */
function bathWalls(px: Px, b: Bath, look: Look): void {
  const foot = WALL + b.depth, top = foot - LOW, cap: Hex = 0xfff1d6, face = look.lower ?? look.upper, edge = mixHex(face[4], UMBER, 0.45);
  // Bóng vách đổ xuống nền phòng.
  px.tintPoly([[b.x0 - 4, foot], [b.gap, foot], [b.gap, foot + 3], [b.x0 - 3, foot + 3]], SHADE, 0.2);
  px.part(edge, (p) => {
    // Vách dọc chỉ thấy mặt cắt trên đầu.
    p.rect(b.x0 - EDGE, WALL - LOW, EDGE, b.depth, (x) => (x < b.x0 - 2 ? PAPER : cap));
    for (const [a, z] of [[b.x0 - EDGE, b.gap], [b.gap + 14, b.x1]] as const) {
      if (z - a < 1) continue;
      p.polyFine([[a, top - 3], [z, top - 3], [z, foot], [a, foot]], (x, y) => (y < top - 2 ? PAPER : y < top ? cap : y > foot - 3 ? face[3] : y < top + 1 ? face[2] : wash([face[0], face[1], face[2]], 0.15 + ((y - top) / LOW) * 0.5 + (x > z - 1.5 ? 0.4 : 0))));
    }
  });
  const gx = b.gap + 14, door: Five = IRON;
  px.tintPoly([[gx - 6, foot + 11], [gx + 1, foot], [gx + 1, foot + 5], [gx - 2, foot + 13]], SHADE, 0.24);
  px.part(line(door), (p) => p.polyFine([[gx - 1, top], [gx - 1, foot], [gx - 7, foot + 10], [gx - 7, top + 10]], (x, y) => { const u = (gx - 1 - x) / 6, h = foot + u * 10 - y; return h > LOW - 1 ? lift(door[0], 0.4) : u > 0.2 && u < 0.8 && ((h > 3 && h < 9) || (h > 11 && h < 18)) ? door[0] : door[1]; }));
  px.part(line(R.gold), (p) => p.ellipse(gx - 5.6, foot - 2.4, 0.7, 0.7, R.gold[0]));
}

function compose(w: number, look: Look, door: number, bath: Bath, wall: (px: Px) => void, items: Item[], guests: readonly Guest[]): Px {
  const px = finePx(w, ROOM_H);
  shell(px, w, look);
  wall(px);
  bathInside(px, bath);
  const all: Item[] = [...items, { base: WALL + bath.depth, draw: (p) => bathWalls(p, bath, look) },
    ...guests.map((g): Item => ({ base: WALL + g.depth, draw: (p) => { const { image, footX, footY, scale } = g.who; shadow(p, g.x, WALL + g.depth - 0.5, 10 * scale, 2.8 * scale, 0.42); p.blit(image, g.x - (g.flip ? image.w - footX : footX), WALL + g.depth - footY, g.flip); } }))];
  all.sort((a, b) => a.base - b.base).forEach((i) => i.draw(px));
  frame(px, w, door);
  return px;
}
const at = (depth: number, draw: (px: Px, base: number) => void): Item => ({ base: WALL + depth, draw: (px) => draw(px, WALL + depth) });
/** Vệt nắng từ cửa sổ rơi xuống sàn. */
const sun = (px: Px, x: number, w: number, depth: number): void => { for (const [s, a] of [[0, 0.12], [2, 0.12]] as const) px.tintPoly([[x + 6 + s, WALL + depth + s], [x + w + 6 - s, WALL + depth + s], [x + w + 18 - s, WALL + depth + 26 - s], [x + 18 + s, WALL + depth + 26 - s]], 0xfff3c4, a); };

/** Phòng Nhỏ cấp 1 (6 × 6 ô): trọ thô sơ cho một người, giặt phơi ở khu chung. */
export function smallLevel1(guests: readonly Guest[] = [], sleepers: readonly Figure[] = []): Px {
  return compose(96, OLD, 30, { x0: 55, x1: 93, depth: 40, gap: 78, tiled: 30, fresh: false }, (px) => {
    tubeLight(px, 34, 7, 30); windowBars(px, 8, 14, 24, 25); hooks(px, 33, 24); calendar(px, 70, 18);
    sun(px, 4, 24, 34);
  }, [
    at(32, (px, y) => floorMattress(px, 5, y, 45, 29, sleepers[0])),
    at(51, (px, y) => boxFan(px, 6, y)),
    at(76, (px, y) => lowTable(px, 6, y)),
    at(53, (px, y) => laundryBasket(px, 63, y)),
    at(80, (px, y) => suitcase(px, 74, y)),
    at(84, (px, y) => { doormat(px, 32, y + 1, 20, R.flame); slippers(px, 56, y + 1, R.blue[1]); }),
  ], guests);
}

/** Phòng Nhỏ cấp 5: gác lửng, đủ chỗ cho hai người ở ghép. */
export function smallLevel5(guests: readonly Guest[] = [], sleepers: readonly Figure[] = []): Px {
  return compose(96, FRESH, 38, { x0: 55, x1: 93, depth: 40, gap: 78, tiled: 34, fresh: true }, (px) => {
    tubeLight(px, 60, 8, 26); wallFan(px, 85, 20); wallShelf(px, 57, 27, 18); windowBars(px, 20, 5, 26, 18, R.pinkCloth);
    sun(px, 24, 24, 52);
  }, [
    at(28, (px, y) => { px.tintPoly([[3, WALL - 4], [53, WALL - 4], [53, WALL + 34], [3, WALL + 34]], SHADE, 0.13); studyDesk(px, 18, y, 32); }),
    at(40, (px, y) => deskChair(px, 33, y, R.leafCool)),
    { base: WALL + 41, draw: (px) => loft(px, 3, 53, WALL, 41, 47, sleepers) },
    at(66, (px, y) => ladder(px, 5, y, WALL + 41 - 47)),
    at(54, (px, y) => kitchen(px, 52, y, 24, { sink: true })),
    at(91, (px, y) => clothWardrobe(px, 5, y, 16, 27, R.purple)),
    at(89, (px, y) => shoeRack(px, 77, y)),
    at(66, (px, y) => laundryBasket(px, 84, y, R.blue)),
    at(54, (px, y) => waterJug(px, 46, y)),
    at(84, (px, y) => { doormat(px, 40, y + 1, 20, R.leafCool); }),
  ], guests);
}

/** Phòng Vừa cấp 1 (12 × 6 ô): hai người, nhà vệ sinh 3 × 3 ô liền góc giặt phơi riêng 2 × 3 ô. */
export function mediumLevel1(guests: readonly Guest[] = [], sleepers: readonly Figure[] = []): Px {
  const w = 192, bay = 107, wash0 = 141;
  return compose(w, PLAIN, 84, { x0: wash0, x1: w - EDGE, depth: 48, gap: 172, tiled: 34, fresh: false }, (px) => {
    tubeLight(px, 58, 7, 34); windowBars(px, 12, 11, 30, 26); wallShelf(px, 84, 30, 18); tubeLight(px, 152, 8, 24);
    sun(px, 40, 30, 50);
    // Góc giặt phơi: nền gạch ướt có gờ, tường ốp gạch, ô thoáng nhìn ra ngoài.
    px.polyFine([[bay, WALL - 22], [wash0 - 3, WALL - 22], [wash0 - 3, WALL], [bay, WALL]], (x, y) => (WALL - y > 20.6 ? R.blue[0] : glazed(x - bay, WALL - y)));
    px.polyFine([[bay, WALL], [wash0 - 3, WALL], [wash0 - 3, WALL + 46], [bay, WALL + 46]], (x, y) => mixHex(wetFloor(x - bay, y - WALL), SHADE, y < WALL + 3 ? 0.2 : x > wash0 - 9 ? 0.1 : 0));
    px.part(0x7d6a58, (p) => { p.rect(bay - 2.5, WALL, 2.5, 48, (x) => (x < bay - 1.5 ? PAPER : 0xe6d6b8)); p.rect(bay - 2.5, WALL + 45, wash0 - bay, 3, (_, y) => (y < WALL + 46 ? PAPER : 0xdcc9a8)); });
    dryingBay(px, bay + 2, 12, 27, 34);
    tap(px, bay + 7, WALL - 13);
  }, [
    at(52, (px, y) => doubleBed(px, 8, y, 38, 40, sleepers)),
    at(17, (px, y) => clothWardrobe(px, 52, y, 26, 42, R.blue)),
    at(22, (px, y) => standFan(px, 93, y)),
    at(14, (px, y) => basin(px, bay + 10, y, R.red, true)),
    at(32, (px, y) => { basin(px, bay + 18, y, R.blue, false); }),
    at(87, (px, y) => diningTable(px, 18, y)),
    at(82, (px, y) => stool(px, 11, y, R.red)),
    at(83, (px, y) => stool(px, 64, y, R.blue)),
    at(62, (px, y) => kitchen(px, 138, y, 34)),
    at(80, (px, y) => waterJug(px, 182, y)),
    at(88, (px, y) => shoeRack(px, 122, y)),
    at(84, (px, y) => { doormat(px, 86, y + 1, 20, R.flame); slippers(px, 110, y + 1, R.pinkCloth[1]); }),
  ], guests);
}

