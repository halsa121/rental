import {
  GLAZE, IRON, PAPER, SHADE, UMBER, basin, boxFan, broom, bucket, calendar, clothWardrobe, deskChair, diningTable, doormat, doubleBed, dryingBay, floorMattress, hooks, kitchen, ladder,
  laundryBasket, lift, line, loft, lowTable, mirror, rentSign, shadow, shoeRack, slippers, standFan, stool, studyDesk, suitcase, tap, tee, toiletBowl, tubeLight, wallFan, wallShelf, wash, washbasin, waterJug, windowBars, type Five,
} from './do-dac';
import { ledMirror, showerGlass, towelRail, waterHeater } from './noi-that';
import type { Figure } from './nguoi';
import { finePx, hash2, mixHex, smoothNoise, type Hex, type Px } from './px';
import { R } from './ramps';

/**
 * Phòng trọ nhìn chếch từ trên, ba tường, để hở mặt trước. Sàn chia ô 16×16, sâu 6 ô; bề ngang 6, 9, 12, 15 hoặc 18 ô.
 * Tường sau cao `WALL`. Mỗi đơn vị là 2×2 điểm ảnh, còn nhân vật giữ 1 điểm = 1 đơn vị.
 */
export const TILE = 16, WALL = 70, DEPTH = 6 * TILE, ROOM_H = WALL + DEPTH;
/** Bề dày tường bên và mép tường trước, nằm trọn trong bề ngang phòng để các phòng ghép khít. */
export const EDGE = 3;
/** Vách nhà vệ sinh cắt ngang ngực người. */
export const LOW = 18;

export type Finish = 'xi-mang' | 'gach-tau' | 'gach-men' | 'san-go' | 'go-xuong-ca';
export interface Look { floor: Finish; upper: Five; lower: Five | null; worn: boolean }
export const OLD: Look = { floor: 'xi-mang', upper: [0xfbeecb, 0xf4e0b0, 0xe8cd97, 0xcfae78, 0xa88858], lower: [0xc4e2cb, 0xa9d0b6, 0x8dbb9f, 0x6f9d85, 0x507a67], worn: true };
export const FRESH: Look = { floor: 'gach-men', upper: [0xfdf3dc, 0xf8e8c8, 0xeed8b0, 0xcfb288, 0xa3875f], lower: null, worn: false };
export const PLAIN: Look = { floor: 'gach-tau', upper: [0xfbf0d8, 0xf5e4c2, 0xe9d1a6, 0xcdaf82, 0xa3875f], lower: [0xf6cfae, 0xeebd97, 0xdca67f, 0xb9835f, 0x8a5f45], worn: false };

/** Người đứng trong phòng: `x` là giữa hai bàn chân, `depth` là khoảng cách tới tường sau. */
export interface Guest { who: Figure; x: number; depth: number; flip?: boolean }
/** Người trong phòng; `null` là phòng đang trống, chỉ còn đồ gắn liền. */
export type Guests = readonly Guest[] | null;
/** `when` là chỉ vẽ khi phòng có khách (đồ khách mang tới) hoặc chỉ khi trống. */
export interface Item { base: number; when?: 'co-khach' | 'trong'; draw: (px: Px) => void }

/** Sàn gỗ: ván dài so le; `go-xuong-ca` là ván lát xương cá của phòng cao cấp. */
function plankTone(kind: Finish, x: number, v: number): Hex {
  const fish = kind === 'go-xuong-ca', step = 8;
  if (fish) {
    const col = Math.floor(x / 12), u = x - col * 12, t = v + (col % 2 ? u : 12 - u) * 0.8, row = Math.floor(t / step), b = t - row * step;
    if (u < 0.5 || b < 0.6) return 0xa8743f;
    return lift(wash([0xdca66a, 0xcf955a, 0xbf8349], 0.1 + hash2(col, row, 6) * 0.8), b < 1.2 ? 0.25 : 0);
  }
  const row = Math.floor(v / step), shift = hash2(row, 3, 7) * 40, col = Math.floor((x + shift) / 40), a = x + shift - col * 40, b = v - row * step;
  if (b < 0.5 || a < 0.5) return 0xb07c49;
  const c = wash([0xe6b984, 0xdaa871, 0xcd985f], 0.08 + hash2(col, row, 6) * 0.84);
  return b < 1 ? lift(c, 0.3) : smoothNoise(x / 9, v / 1.3 + row * 5, 12) > 0.66 ? mixHex(c, 0xb07c49, 0.3) : c;
}
export function floorTone(kind: Finish, x: number, v: number): Hex {
  if (kind === 'san-go' || kind === 'go-xuong-ca') return plankTone(kind, x, v);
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

export function shell(px: Px, w: number, look: Look): void {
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
/** Màu mặt cắt tường, dùng chung cho cả toà nhà. */
export const CAP: Five = [0xfff3dc, 0xf0dcbb, 0xd9bf98, 0xa98a68, 0x6b5242];
const edge = mixHex(CAP[4], UMBER, 0.4), cap = CAP;
/** Mặt cắt trần và hai tường bên, để hở mặt trước. */
export function openFrame(px: Px, w: number): void {
  px.rect(0, 0, w, EDGE, (_, y) => (y < 1 ? cap[0] : cap[1])); px.rect(0, EDGE, w, 0.5, edge);
  px.rect(0, 0, EDGE, ROOM_H, (x) => (x < 1 ? cap[0] : cap[1])); px.rect(EDGE, EDGE, 0.5, ROOM_H, edge);
  px.rect(w - EDGE, 0, EDGE, ROOM_H, (x) => (x > w - 2 ? cap[2] : cap[1])); px.rect(w - EDGE - 0.5, EDGE, 0.5, ROOM_H, edge);
}
/** Như `openFrame`, thêm gờ trước có lối cửa. Vẽ sau cùng. */
function frame(px: Px, w: number, door: number): void {
  openFrame(px, w);
  for (const [a, b] of [[0, door], [door + 24, w]] as const) { px.rect(a, ROOM_H - EDGE, b - a, EDGE, (_, y) => (y < ROOM_H - 2 ? cap[0] : cap[2])); px.rect(a, ROOM_H - EDGE - 0.5, b - a, 0.5, edge); }
  for (const x of [door - 0.5, door + 24]) px.rect(x, ROOM_H - EDGE, 0.5, EDGE, edge);
}

export function glazed(x: number, h: number): Hex {
  const s = 5, row = Math.floor(h / s), col = Math.floor(x / s), a = x - col * s, b = h - row * s;
  if (a < 0.5 || b < 0.5) return GLAZE[3];
  return b > s - 0.9 ? PAPER : row === 5 ? mixHex(R.blue[0], GLAZE[0], 0.35) : hash2(col, row, 3) > 0.72 ? GLAZE[2] : GLAZE[1];
}
export const wetFloor = (x: number, v: number): Hex => { const col = Math.floor(x / 8), row = Math.floor(v / 8); return x - col * 8 < 0.5 || v - row * 8 < 0.5 ? 0x7fa3b3 : (col + row) % 2 ? 0xb7d5df : 0x9cc2d1; };

/** Gạch vân đá khổ lớn của nhà vệ sinh cao cấp. */
export function marble(x: number, h: number): Hex {
  const col = Math.floor(x / 14), row = Math.floor(h / 11), a = x - col * 14, b = h - row * 11;
  if (a < 0.5 || b < 0.5) return 0xb9b3a8;
  const vein = Math.abs(Math.sin(x / 7 + h / 5 + smoothNoise(x / 6, h / 6, 9) * 5));
  return vein < 0.09 ? 0xcfc6b8 : vein < 0.2 ? 0xe5ded1 : hash2(col, row, 4) > 0.6 ? 0xf0eadf : 0xf7f2e8;
}
/** Các mục sau `fresh` là phần nâng cấp thêm. */
interface Bath { x0: number; x1: number; depth: number; /** Mép trái lối cửa. */ gap: number; tiled: number; fresh: boolean; mirror?: boolean; towel?: boolean; heater?: boolean; led?: boolean; glass?: boolean; stone?: boolean; trim?: boolean }
/** Phần nằm sau vách: gạch ốp, nền, thiết bị. */
function bathInside(px: Px, b: Bath): void {
  px.polyFine([[b.x0, WALL - b.tiled], [b.x1, WALL - b.tiled], [b.x1, WALL], [b.x0, WALL]], (x, y) => (WALL - y > b.tiled - 1.4 ? (b.trim ? 0xd4a74c : b.stone ? PAPER : R.blue[0]) : mixHex(b.stone ? marble(x - b.x0, WALL - y) : glazed(x - b.x0, WALL - y), SHADE, x - b.x0 < 5 ? 0.1 : 0.02)));
  px.polyFine([[b.x0, WALL], [b.x1, WALL], [b.x1, WALL + b.depth], [b.x0, WALL + b.depth]], (x, y) => mixHex(b.stone ? mixHex(marble(x - b.x0, y - WALL), 0xa9b4b4, 0.35) : wetFloor(x - b.x0, y - WALL), SHADE, y < WALL + 3 ? 0.2 : x < b.x0 + 7 ? 0.12 : 0));
  const mid = b.x0 + 12;
  if (b.heater) waterHeater(px, b.x0 + 5, WALL - Math.min(b.tiled, 40) + 5);
  if (b.towel && !b.fresh) towelRail(px, mid + 4, WALL - 27);
  else if (b.towel && b.x1 - b.x0 > 50) towelRail(px, mid + 11, WALL - 27);
  toiletBowl(px, mid, WALL + 15);
  if (b.fresh) { tap(px, b.x1 - 18, WALL - 12, true); if (b.led) ledMirror(px, b.x1 - 13, WALL - 34, 10.5, 14); else mirror(px, b.x1 - 11.5, WALL - 32, 8.5, 12); if (b.glass) showerGlass(px, b.x0 + 20.5, WALL - 27, 27, 26, b.trim); washbasin(px, b.x1 - 7.4, WALL + 6); }
  else { if (b.mirror) mirror(px, b.x1 - 10.5, WALL - 30, 7.5, 10); tap(px, b.x1 - 10, WALL - 14); bucket(px, b.x1 - 7.5, WALL + 12); }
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

export function compose(w: number, look: Look, door: number, bath: Bath, wall: (px: Px, empty: boolean) => void, items: Item[], guests: Guests, sign: Item = rentSignAt(Math.min(door + 29, w - 34))): Px {
  const empty = guests === null;
  const px = finePx(w, ROOM_H);
  shell(px, w, look);
  wall(px, empty);
  bathInside(px, bath);
  const all: Item[] = [...items, sign, { base: WALL + bath.depth, draw: (p) => bathWalls(p, bath, look) },
    ...(guests ?? []).map((g): Item => ({ base: WALL + g.depth, draw: (p) => { const { image, footX, footY, scale } = g.who; shadow(p, g.x, WALL + g.depth - 0.5, 10 * scale, 2.8 * scale, 0.42); p.blit(image, g.x - (g.flip ? image.w - footX : footX), WALL + g.depth - footY, g.flip); } }))];
  all.filter(({ when }) => !when || when === (empty ? 'trong' : 'co-khach')).sort((a, b) => a.base - b.base).forEach((i) => i.draw(px));
  frame(px, w, door);
  return px;
}
export const at = (depth: number, draw: (px: Px, base: number) => void): Item => ({ base: WALL + depth, draw: (px) => draw(px, WALL + depth) });
export const own = (depth: number, draw: (px: Px, base: number) => void): Item => ({ ...at(depth, draw), when: 'co-khach' });
/** Phòng trống có biển cho thuê dựng cạnh cửa và cây chổi tựa tường. */
export const rentSignAt = (x: number, depth = 88): Item => ({ ...at(depth, (px, y) => rentSign(px, x, y)), when: 'trong' });
export const broomAt = (x: number): Item => ({ ...at(4, (px, y) => broom(px, x, y)), when: 'trong' });
/** Vệt nắng từ cửa sổ rơi xuống sàn. */
export const sun = (px: Px, x: number, w: number, depth: number): void => { for (const [s, a] of [[0, 0.12], [2, 0.12]] as const) px.tintPoly([[x + 6 + s, WALL + depth + s], [x + w + 6 - s, WALL + depth + s], [x + w + 18 - s, WALL + depth + 26 - s], [x + 18 + s, WALL + depth + 26 - s]], 0xfff3c4, a); };

/** Mép trái lối ra vào của từng hình phòng; cửa rộng `DOOR_W`. */
export const DOOR_W = 24;
export const DOORS = { smallLevel1: 30, smallLevel5: 38, widerLevel1: 62, mediumLevel1: 84, studioLevel1: 108, largeLevel1: 136 } as const;

/** Phòng Nhỏ cấp 1 (6 × 6 ô): trọ thô sơ cho một người, giặt phơi ở khu chung. */
export function smallLevel1(guests: Guests = [], sleepers: readonly Figure[] = []): Px {
  return compose(96, OLD, DOORS.smallLevel1, { x0: 55, x1: 93, depth: 40, gap: 78, tiled: 30, fresh: false }, (px, empty) => {
    tubeLight(px, 34, 7, 30); windowBars(px, 8, 14, 24, 25); if (!empty) { hooks(px, 33, 24); calendar(px, 70, 18); }
    sun(px, 4, 24, 34);
  }, [
    broomAt(44),
    own(32, (px, y) => floorMattress(px, 5, y, 45, 29, sleepers[0])),
    own(51, (px, y) => boxFan(px, 6, y)),
    own(76, (px, y) => lowTable(px, 6, y)),
    own(53, (px, y) => laundryBasket(px, 63, y)),
    own(80, (px, y) => suitcase(px, 74, y)),
    own(84, (px, y) => { doormat(px, 32, y + 1, 20, R.flame); slippers(px, 56, y + 1, R.blue[1]); }),
  ], guests);
}

/** Phòng Nhỏ cấp 5: gác lửng, đủ chỗ cho hai người ở ghép. */
export function smallLevel5(guests: Guests = [], sleepers: readonly Figure[] = []): Px {
  return compose(96, FRESH, DOORS.smallLevel5, { x0: 55, x1: 93, depth: 40, gap: 78, tiled: 34, fresh: true }, (px, empty) => {
    tubeLight(px, 60, 8, 26); wallFan(px, 85, 20); if (!empty) wallShelf(px, 57, 27, 18); windowBars(px, 20, 5, 26, 18, R.pinkCloth);
    sun(px, 24, 24, 52);
  }, [
    own(28, (px, y) => { px.tintPoly([[3, WALL - 4], [53, WALL - 4], [53, WALL + 34], [3, WALL + 34]], SHADE, 0.13); studyDesk(px, 18, y, 32); }),
    own(40, (px, y) => deskChair(px, 33, y, R.leafCool)),
    { base: WALL + 41, draw: (px) => loft(px, 3, 53, WALL, 41, 47, sleepers) },
    at(66, (px, y) => ladder(px, 5, y, WALL + 41 - 47)),
    at(54, (px, y) => kitchen(px, 52, y, 24, { sink: true })),
    own(91, (px, y) => clothWardrobe(px, 5, y, 16, 27, R.purple)),
    own(89, (px, y) => shoeRack(px, 77, y)),
    own(66, (px, y) => laundryBasket(px, 84, y, R.blue)),
    own(54, (px, y) => waterJug(px, 46, y)),
    own(84, (px, y) => { doormat(px, 40, y + 1, 20, R.leafCool); }),
  ], guests);
}

/** Góc giặt phơi riêng từ `bay` tới vách nhà vệ sinh `end`: nền gạch ướt có gờ, tường ốp gạch, ô thoáng nhìn ra ngoài. */
function laundryCorner(px: Px, bay: number, end: number, empty: boolean): void {
  px.polyFine([[bay, WALL - 22], [end, WALL - 22], [end, WALL], [bay, WALL]], (x, y) => (WALL - y > 20.6 ? R.blue[0] : glazed(x - bay, WALL - y)));
  px.polyFine([[bay, WALL], [end, WALL], [end, WALL + 46], [bay, WALL + 46]], (x, y) => mixHex(wetFloor(x - bay, y - WALL), SHADE, y < WALL + 3 ? 0.2 : x > end - 6 ? 0.1 : 0));
  px.part(0x7d6a58, (p) => { p.rect(bay - 2.5, WALL, 2.5, 48, (x) => (x < bay - 1.5 ? PAPER : 0xe6d6b8)); p.rect(bay - 2.5, WALL + 45, end - bay + 3, 3, (_, y) => (y < WALL + 46 ? PAPER : 0xdcc9a8)); });
  const w = Math.min(end - bay - 4, 40);
  dryingBay(px, bay + 2, 12, w, 34, !empty);
  if (w > 34 && !empty) tee(px, bay + 34, 18, R.leafCool, 0.8);
  tap(px, bay + 7, WALL - 13);
}

/** Phòng Nhỏ+ cấp 1 (9 × 6 ô): một người, nhà vệ sinh 3 × 3 ô, giặt phơi ở khu chung. */
export function widerLevel1(guests: Guests = [], sleepers: readonly Figure[] = []): Px {
  const w = 144;
  return compose(w, { ...OLD, upper: PLAIN.upper }, DOORS.widerLevel1, { x0: 96, x1: w - EDGE, depth: 48, gap: 124, tiled: 32, fresh: false }, (px, empty) => {
    tubeLight(px, 52, 7, 34); windowBars(px, 10, 13, 30, 25); if (!empty) { hooks(px, 46, 22); calendar(px, 80, 20); } tubeLight(px, 106, 8, 24);
    sun(px, 8, 30, 34);
  }, [
    broomAt(52),
    own(32, (px, y) => floorMattress(px, 5, y, 52, 29, sleepers[0])),
    own(22, (px, y) => boxFan(px, 70, y)),
    own(80, (px, y) => diningTable(px, 12, y, 34, 16)),
    own(74, (px, y) => stool(px, 48, y, R.blue)),
    at(62, (px, y) => kitchen(px, 93, y, 25)),
    own(66, (px, y) => laundryBasket(px, 80, y)),
    own(86, (px, y) => suitcase(px, 116, y)),
    own(84, (px, y) => { doormat(px, 64, y + 1, 20, R.leafCool); slippers(px, 88, y + 1, R.flame[1]); }),
  ], guests);
}

/** Phòng Vừa cấp 1 (12 × 6 ô): hai người, nhà vệ sinh 3 × 3 ô liền góc giặt phơi riêng 2 × 3 ô. */
export function mediumLevel1(guests: Guests = [], sleepers: readonly Figure[] = []): Px {
  const w = 192, bay = 107, wash0 = 141;
  return compose(w, PLAIN, DOORS.mediumLevel1, { x0: wash0, x1: w - EDGE, depth: 48, gap: 172, tiled: 34, fresh: false }, (px, empty) => {
    tubeLight(px, 58, 7, 34); windowBars(px, 12, 11, 30, 26); if (!empty) wallShelf(px, 84, 30, 18); tubeLight(px, 152, 8, 24);
    sun(px, 40, 30, 50);
    laundryCorner(px, bay, wash0 - EDGE, empty);
  }, [
    broomAt(64),
    at(52, (px, y) => doubleBed(px, 8, y, 38, 40, sleepers)),
    own(17, (px, y) => clothWardrobe(px, 52, y, 26, 42, R.blue)),
    own(22, (px, y) => standFan(px, 93, y)),
    own(14, (px, y) => basin(px, bay + 10, y, R.red, true)),
    own(32, (px, y) => { basin(px, bay + 18, y, R.blue, false); }),
    own(87, (px, y) => diningTable(px, 18, y)),
    own(82, (px, y) => stool(px, 11, y, R.red)),
    own(83, (px, y) => stool(px, 64, y, R.blue)),
    at(62, (px, y) => kitchen(px, 138, y, 34)),
    own(80, (px, y) => waterJug(px, 182, y)),
    own(88, (px, y) => shoeRack(px, 122, y)),
    own(84, (px, y) => { doormat(px, 86, y + 1, 20, R.flame); slippers(px, 110, y + 1, R.pinkCloth[1]); }),
  ], guests);
}

/** Phòng To Vừa cấp 1 (15 × 6 ô): hai người, nhà vệ sinh 3,5 × 3 ô, lô gia giặt phơi 2,5 × 3 ô. */
export function studioLevel1(guests: Guests = [], sleepers: readonly Figure[] = []): Px {
  const w = 240, wash0 = 181, bay = 138;
  return compose(w, { ...PLAIN, floor: 'gach-men' }, DOORS.studioLevel1, { x0: wash0, x1: w - EDGE, depth: 48, gap: 220, tiled: 34, fresh: false }, (px, empty) => {
    tubeLight(px, 66, 7, 38); windowBars(px, 12, 11, 34, 26); if (!empty) wallShelf(px, 96, 28, 20); tubeLight(px, 196, 8, 28);
    sun(px, 44, 34, 46);
    laundryCorner(px, bay, wash0 - EDGE, empty);
  }, [
    broomAt(64),
    at(52, (px, y) => doubleBed(px, 8, y, 38, 40, sleepers)),
    own(17, (px, y) => clothWardrobe(px, 54, y, 30, 42, R.leafCool)),
    own(26, (px, y) => studyDesk(px, 92, y, 32)),
    own(39, (px, y) => deskChair(px, 104, y, R.blue)),
    own(54, (px, y) => standFan(px, 62, y)),
    own(14, (px, y) => basin(px, bay + 10, y, R.red, true)),
    own(32, (px, y) => { basin(px, bay + 22, y, R.blue, false); }),
    own(87, (px, y) => diningTable(px, 22, y)),
    own(82, (px, y) => stool(px, 14, y, R.red)),
    own(83, (px, y) => stool(px, 68, y, R.blue)),
    at(62, (px, y) => kitchen(px, 176, y, 42, { sink: true })),
    own(84, (px, y) => waterJug(px, 228, y)),
    own(88, (px, y) => shoeRack(px, 150, y)),
    own(84, (px, y) => { doormat(px, 110, y + 1, 20, R.flame); slippers(px, 134, y + 1, R.blue[1]); }),
  ], guests);
}

/** Phòng Lớn cấp 1 (18 × 6 ô): chỗ ngủ và chỗ sinh hoạt tách nhau, nhà vệ sinh 4 × 3 ô, ban công giặt phơi 3 × 3 ô. */
export function largeLevel1(guests: Guests = [], sleepers: readonly Figure[] = []): Px {
  const w = 288, wash0 = 221, bay = 170;
  return compose(w, { ...FRESH, lower: null }, DOORS.largeLevel1, { x0: wash0, x1: w - EDGE, depth: 48, gap: 268, tiled: 34, fresh: true }, (px, empty) => {
    tubeLight(px, 60, 7, 38); tubeLight(px, 124, 7, 34); windowBars(px, 12, 9, 38, 27, R.blue); windowBars(px, 102, 13, 30, 24); if (!empty) wallShelf(px, 142, 30, 20); tubeLight(px, 240, 8, 30);
    sun(px, 48, 38, 44); sun(px, 112, 30, 40);
    laundryCorner(px, bay, wash0 - EDGE, empty);
  }, [
    broomAt(66),
    at(54, (px, y) => doubleBed(px, 8, y, 40, 42, sleepers)),
    own(18, (px, y) => clothWardrobe(px, 56, y, 34, 44, R.purple)),
    own(26, (px, y) => studyDesk(px, 100, y, 34)),
    own(39, (px, y) => deskChair(px, 112, y, R.red)),
    own(24, (px, y) => standFan(px, 152, y)),
    own(14, (px, y) => basin(px, bay + 10, y, R.red, true)),
    own(32, (px, y) => { basin(px, bay + 30, y, R.blue, false); }),
    own(88, (px, y) => diningTable(px, 66, y, 42, 18)),
    own(70, (px, y) => stool(px, 76, y, R.blue)), own(70, (px, y) => stool(px, 98, y, R.red)),
    own(84, (px, y) => stool(px, 57, y, R.red)), own(84, (px, y) => stool(px, 117, y, R.blue)),
    own(88, (px, y) => suitcase(px, 12, y)),
    at(62, (px, y) => kitchen(px, 216, y, 50, { sink: true })),
    own(84, (px, y) => waterJug(px, 276, y)),
    own(88, (px, y) => shoeRack(px, 178, y)),
    own(84, (px, y) => { doormat(px, 138, y + 1, 20, R.leafCool); slippers(px, 162, y + 1, R.pinkCloth[1]); }),
  ], guests);
}
