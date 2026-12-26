/**
 * Bố cục phòng cắt lớp 3 mặt tường.
 * Tọa độ trong phòng: u (ngang, 0..W), v (chiều sâu, 0 = chân tường sau, 96 = mép trước).
 */
import { ROOM_GRADES, TILE, type GradeId } from '../../data/config';
import * as F from '../furniture';
import type { Sprite } from '../furniture';
import { GLASS, GOLD, INK, LAMP, LED_GREEN, P, type Ramp } from '../palette';
import { box, dither, dot, ellipse, frame, hline, line, poly, rect, slab, vline, type Ctx } from '../pixel';

export const WALL = 72;
export const DEPTH = 96;
export const SIDE = 8;

export interface Item {
  sprite: Sprite;
  u: number;
  v: number;
  /** nâng khỏi sàn (đồ đặt trên gác lửng) */
  lift?: number;
  /** khóa sắp xếp theo chiều sâu, mặc định = v */
  sort?: number;
}

export interface Spot {
  u: number;
  v: number;
  kind: 'bed' | 'desk' | 'kitchen' | 'sofa' | 'wc' | 'laundry' | 'door' | 'idle';
  lift?: number;
}

export interface RoomLayout {
  W: number;
  bg: (c: Ctx) => void;
  items: Item[];
  spots: Spot[];
  lamps: { u: number; y: number; r: number }[];
  /** màn hình TV phát sáng */
  tv?: { u: number; y: number; w: number; h: number };
}

interface Style {
  wall: Ramp;
  floor: 'cement' | 'tile' | 'wood' | 'wood2';
  slats: boolean;
}

function styleOf(grade: GradeId, lv: number): Style {
  const big = grade === 'medium' || grade === 'mediumLarge' || grade === 'large';
  const woodAt = grade === 'mediumLarge' || grade === 'large' ? 7 : 8;
  const wall =
    lv === 1 ? (big ? P.cream : P.lime)
    : grade === 'medium' ? (lv >= 8 ? P.peach : P.sage)
    : grade === 'large' ? (lv >= 7 ? P.cream : P.tile)
    : grade === 'mediumLarge' ? (lv >= 7 ? P.cream : P.peach)
    : lv >= 8 ? P.peach : P.cream;
  const floor = lv >= woodAt ? (lv >= 10 ? 'wood2' : 'wood') : lv === 1 && !big ? 'cement' : 'tile';
  return { wall, floor, slats: lv >= (big ? 8 : 10) };
}

export function paintFloor(c: Ctx, x: number, y: number, w: number, h: number, kind: Style['floor'] | 'epoxy' | 'rough' | 'wet', seed = 0) {
  if (kind === 'cement' || kind === 'rough') {
    rect(c, x, y, w, h, P.cement.m);
    dither(c, x, y, w, h, P.cement.d, 6);
    for (let i = 0; i < (w * h) / 420; i++) {
      const px = x + ((i * 53 + seed * 17) % Math.max(1, w - 8));
      const py = y + ((i * 29 + seed * 7) % Math.max(1, h - 4));
      rect(c, px, py, 5 + (i % 4), 1, i % 2 ? P.cement.l : P.cement.d);
    }
  } else if (kind === 'tile' || kind === 'wet') {
    const r = kind === 'wet' ? P.block : P.tile;
    rect(c, x, y, w, h, r.m);
    for (let j = 0; j < h; j += TILE)
      for (let i = 0; i < w; i += TILE) {
        hline(c, x + i + 1, y + j + 1, Math.min(14, w - i - 1), r.l);
        vline(c, x + i, y + j, Math.min(TILE, h - j), r.d);
        hline(c, x + i, y + j, Math.min(TILE, w - i), r.d);
      }
  } else if (kind === 'epoxy') {
    rect(c, x, y, w, h, P.epoxy.m);
    dither(c, x, y, w, h, P.epoxy.l, 8);
  } else {
    const r = kind === 'wood2' ? P.woodDark : P.wood;
    rect(c, x, y, w, h, r.m);
    for (let j = 0; j < h; j += 8) {
      hline(c, x, y + j, w, r.d);
      hline(c, x, y + j + 1, w, r.l);
      for (let i = (j * 5) % 28; i < w; i += 40) vline(c, x + i, y + j + 1, Math.min(7, h - j - 1), r.d);
    }
  }
}

function windowPane(c: Ctx, x: number, y: number, w: number, h: number, curtain: 'none' | 'thin' | 'double', plant: boolean) {
  rect(c, x - 2, y - 2, w + 4, h + 4, P.woodDark.m);
  rect(c, x, y, w, h, GLASS);
  rect(c, x, y + h - 8, w, 8, '#9CC39A');
  line(c, x + 2, y + h - 10, x + w / 2 - 2, y + 3, '#E3F1F0');
  rect(c, x + w / 2, y, 1, h, P.woodDark.m);
  rect(c, x, y + h / 2, w, 1, P.woodDark.m);
  frame(c, x - 2, y - 2, w + 4, h + 4, INK);
  if (curtain !== 'none') {
    const r = curtain === 'double' ? P.mustard : P.pink;
    rect(c, x - 4, y - 5, w + 8, 2, P.woodDark.d);
    for (const cx of [x - 4, x + w - 3]) {
      rect(c, cx, y - 3, 7, h + (curtain === 'double' ? 9 : 4), r.m);
      vline(c, cx + 2, y - 3, h + 4, r.l);
      vline(c, cx + 5, y - 3, h + 4, r.d);
    }
  }
  if (plant) {
    rect(c, x - 4, y + h + 2, w + 8, 3, P.woodPale.m);
    for (const px of [x + 2, x + w - 8]) {
      rect(c, px + 1, y + h - 2, 4, 4, P.clay.m);
      rect(c, px, y + h - 6, 3, 4, P.leaf.m);
      rect(c, px + 3, y + h - 7, 3, 5, P.leaf.l);
    }
  }
}

const tube = (c: Ctx, x: number, y: number, w: number) => {
  rect(c, x, y, w, 4, P.metal.d);
  rect(c, x + 2, y + 1, w - 4, 2, LAMP);
};
const aircon = (c: Ctx, x: number, y: number) => {
  slab(c, x, y, 30, 11, P.white);
  rect(c, x + 4, y + 7, 22, 1, P.metal.d);
  dot(c, x + 25, y + 4, LED_GREEN);
};
const painting = (c: Ctx, x: number, y: number) => {
  slab(c, x, y, 16, 13, P.woodDark);
  rect(c, x + 3, y + 3, 10, 7, P.blue.l);
  rect(c, x + 3, y + 7, 10, 3, P.leaf.m);
  rect(c, x + 9, y + 4, 2, 2, P.mustard.l);
};
const pegboard = (c: Ctx, x: number, y: number) => {
  slab(c, x, y, 22, 16, P.woodPale);
  for (let j = 3; j < 14; j += 4) for (let i = 3; i < 20; i += 4) dot(c, x + i, y + j, P.woodPale.o);
  rect(c, x + 3, y + 3, 6, 5, P.white.l);
  rect(c, x + 12, y + 7, 7, 6, P.blue.l);
  rect(c, x + 11, y + 2, 4, 4, P.pink.m);
};
const wallShelf = (c: Ctx, x: number, y: number) => {
  rect(c, x, y + 9, 24, 3, P.wood.m);
  hline(c, x, y + 11, 24, P.wood.o);
  [P.red, P.blue, P.mustard, P.sage, P.plum].forEach((r, i) => rect(c, x + 2 + i * 3, y + 1 + (i % 2) * 2, 2, 8 - (i % 2) * 2, r.m));
  rect(c, x + 19, y + 5, 3, 4, P.clay.m);
  rect(c, x + 18, y + 2, 5, 3, P.leaf.m);
};
const wallTv = (c: Ctx, x: number, y: number, w: number) => {
  slab(c, x, y, w, Math.round(w * 0.6), P.steel);
  rect(c, x + 2, y + 2, w - 4, Math.round(w * 0.6) - 4, '#3E5473');
  line(c, x + 4, y + Math.round(w * 0.4), x + w / 2, y + 4, '#6C88A8');
};
const router = (c: Ctx, x: number, y: number) => {
  rect(c, x, y + 4, 10, 4, P.white.m);
  vline(c, x + 1, y, 4, P.steel.d);
  vline(c, x + 8, y, 4, P.steel.d);
  dot(c, x + 3, y + 5, LED_GREEN);
};
const slatPanel = (c: Ctx, x: number, w: number) => {
  for (let i = 0; i < w; i += 5) {
    rect(c, x + i, 4, 3, WALL - 6, P.wood.m);
    vline(c, x + i, 4, WALL - 6, P.wood.l);
  }
};
const fairyLights = (c: Ctx, x: number, w: number) => {
  for (let i = 0; i <= w; i += 8) {
    const y = 9 + Math.round(3 * Math.sin((i / w) * Math.PI * 3));
    line(c, x + i, y, x + i + 8, 9 + Math.round(3 * Math.sin(((i + 8) / w) * Math.PI * 3)), P.woodDark.d);
    rect(c, x + i, y + 1, 2, 3, i % 16 ? LAMP : '#FFD98A');
  }
};

function shell(c: Ctx, W: number, st: Style, lv: number, seed: number) {
  const w = st.wall;
  // tường sau
  rect(c, 0, 0, W, WALL, w.m);
  rect(c, 0, 0, W, 5, w.l);
  rect(c, 0, WALL - 6, W, 6, w.d);
  if (lv === 1) {
    for (let i = 0; i < W / 22; i++) {
      const x = 10 + ((i * 41 + seed * 13) % (W - 24));
      const y = 10 + ((i * 23 + seed * 5) % 44);
      rect(c, x, y, 6 + (i % 5), 3, w.d);
      rect(c, x + 2, y + 3, 4, 2, w.d);
      dot(c, x + 4, y - 2, w.o);
    }
  } else dither(c, 0, WALL - 14, W, 8, w.d, 8);
  // sàn
  paintFloor(c, 0, WALL, W, DEPTH, st.floor, seed);
  rect(c, SIDE, WALL, W - SIDE * 2, 3, 'rgba(70,48,52,0.22)');
  hline(c, 0, WALL, W, INK);
}

/** Hai tường bên nghiêng vào trong, vẽ sau đồ treo tường */
function sideWalls(c: Ctx, W: number, w: Ramp) {
  const top = 24;
  poly(c, [[0, 0], [SIDE, 0], [0, top]], '#5A4340');
  poly(c, [[W, 0], [W - SIDE, 0], [W, top]], '#5A4340');
  poly(c, [[SIDE, 0], [SIDE, WALL], [0, WALL + DEPTH], [0, top]], w.l);
  poly(c, [[W - SIDE, 0], [W - SIDE, WALL], [W, WALL + DEPTH], [W, top]], w.d);
  line(c, SIDE, 0, 0, top, INK);
  line(c, W - SIDE - 1, 0, W - 1, top, INK);
  vline(c, SIDE, 0, WALL, w.o);
  vline(c, W - SIDE - 1, 0, WALL, w.o);
  line(c, SIDE, WALL, 0, WALL + DEPTH, w.o);
  line(c, W - SIDE - 1, WALL, W - 1, WALL + DEPTH, w.o);
  vline(c, 0, top, WALL + DEPTH - top, INK);
  vline(c, W - 1, top, WALL + DEPTH - top, INK);
}

// ---------------- Nhà vệ sinh khép kín ----------------
function wcSize(grade: GradeId) {
  return { small: [40, 42], smallPlus: [48, 46], medium: [44, 46], mediumLarge: [54, 48], large: [62, 48] }[grade];
}
const laundrySize: Record<GradeId, number> = { small: 0, smallPlus: 0, medium: 36, mediumLarge: 42, large: 50 };

function wcBackground(c: Ctx, x: number, w: number, d: number, grade: GradeId, lv: number) {
  const big = grade !== 'small' && grade !== 'smallPlus';
  const half = lv >= 4 || big;
  const full = lv >= 9 || (big && lv >= 8);
  const tileTop = full ? 4 : half ? WALL - 36 : WALL;
  if (tileTop < WALL) {
    const r = full && lv >= 8 ? P.white : P.tile;
    rect(c, x, tileTop, w, WALL - tileTop, r.m);
    for (let y = tileTop; y < WALL; y += 8) hline(c, x, y, w, r.d);
    for (let i = 0; i < w; i += 10) vline(c, x + i, tileTop, WALL - tileTop, r.d);
    if (big && lv >= 8) for (let i = 4; i < w - 8; i += 13) line(c, x + i, tileTop + 3, x + i + 7, tileTop + 16, '#B9C3C2');
  }
  paintFloor(c, x, WALL, w, d, 'wet');
  rect(c, x + w - 14, WALL + d - 8, 5, 3, P.steel.m);
  const heater = lv >= (grade === 'small' ? 6 : grade === 'smallPlus' || grade === 'medium' ? 5 : grade === 'mediumLarge' ? 4 : 3);
  if (heater) {
    slab(c, x + 4, 10, 18, 12, P.white);
    dot(c, x + 18, 14, P.red.m);
    line(c, x + 9, 22, x + 9, 30, P.metal.d);
  }
  // vòi và sen
  if (lv >= 3 || big) {
    line(c, x + 9, 30, x + 9, 46, P.metal.d);
    rect(c, x + 7, 28, 8, 3, P.metal.l);
    for (let i = 0; i < 3; i++) dot(c, x + 8 + i * 3, 33, '#9CC7DB');
  } else {
    rect(c, x + 6, 48, 6, 2, P.metal.d);
    rect(c, x + 10, 50, 2, 3, P.metal.d);
  }
  if (lv >= 2) {
    const mx = x + w - 17;
    slab(c, mx, 22, 13, lv >= 8 && big ? 24 : 16, P.metal);
    rect(c, mx + 2, 24, 9, lv >= 8 && big ? 20 : 12, '#CFE7EA');
    line(c, mx + 3, 32, mx + 8, 26, '#F1FAFA');
    if (lv >= 8 && big) frame(c, mx - 1, 21, 15, 26, LAMP);
    rect(c, x + w - 27, 34, 8, 2, P.metal.d);
    rect(c, x + w - 26, 36, 6, 10, P.pink.m);
  }
  if (lv >= 6) { rect(c, x + 16, 40, 10, 2, P.wood.m); rect(c, x + 17, 34, 3, 6, P.blue.m); rect(c, x + 22, 35, 3, 5, P.mustard.m); }
  if (lv >= 9) tube(c, x + w / 2 - 8, 5, 16);
}

/** Vách lửng ngang ngực bao quanh WC, có khe cửa bên trái mặt trước */
function wcWall(w: number, d: number, lv: number, big: boolean): Sprite {
  const hgt = 26;
  const r = lv >= 8 ? P.white : lv >= 4 ? P.tile : P.lime;
  return {
    key: `wcwall${w}${d}${lv}${big}`,
    w,
    h: d + hgt + 4,
    draw: (c) => {
      const base = d + hgt + 4;
      // vách trái chạy sâu vào trong
      rect(c, 0, 4, 4, d, r.l);
      vline(c, 0, 4, d, r.o);
      vline(c, 3, 4, d, r.d);
      rect(c, 0, d + 4, 4, hgt, r.m);
      frame(c, 0, 3, 4, d + 2, r.o);
      // mặt trước, chừa cửa
      const door = 14;
      box(c, door + 4, base, w - door - 4, 4, hgt - 2, r);
      for (let y = base - hgt + 8; y < base - 2; y += 8) hline(c, door + 5, y, w - door - 6, r.d);
      for (let x = door + 14; x < w - 2; x += 10) vline(c, x, base - hgt + 3, hgt - 5, r.d);
      rect(c, 0, base - hgt, 4, hgt, r.m);
      frame(c, 0, base - hgt - 2, 5, hgt + 2, r.o);
      if (big && lv >= 9) {
        // vách kính khu tắm đứng
        rect(c, door + 5, base - hgt - 18, 18, 16, 'rgba(185,217,221,0.45)');
        frame(c, door + 4, base - hgt - 19, 20, 19, P.steel.m);
        line(c, door + 7, base - hgt - 5, door + 16, base - hgt - 16, 'rgba(247,241,230,0.8)');
      }
    },
  };
}

function privateLaundryBg(c: Ctx, x: number, w: number, d: number, lv: number, grade: GradeId) {
  // khung cửa lô gia mở ra trời
  const top = 12;
  rect(c, x + 3, top, w - 6, 40, '#B4D5DD');
  rect(c, x + 3, top + 28, w - 6, 12, '#9CC39A');
  ellipse(c, x + w - 16, top + 9, 6, 3, '#EAF3F1');
  frame(c, x + 2, top - 1, w - 4, 42, P.steel.d);
  const glassAt = grade === 'medium' ? 5 : grade === 'mediumLarge' ? 4 : 4;
  if (lv >= glassAt) {
    vline(c, x + w / 2, top, 40, P.steel.m);
    line(c, x + 6, top + 22, x + 16, top + 6, '#EAF3F1');
    rect(c, x + 1, top - 6, w - 2, 5, P.metal.m);
    for (let i = x + 3; i < x + w - 3; i += 6) vline(c, i, top - 6, 5, P.metal.d);
  }
  // lan can
  hline(c, x + 3, top + 30, w - 6, P.metal.d);
  for (let i = x + 6; i < x + w - 4; i += 6) vline(c, i, top + 30, 10, P.metal.d);
  if (lv >= 10) for (let i = x + 4; i < x + w - 8; i += 9) { rect(c, i, top + 32, 6, 3, P.leaf.m); rect(c, i + 1, top + 35, 2, 6, P.leaf.d); }
  paintFloor(c, x, WALL, w, d, lv >= 8 ? 'wet' : 'tile');
  vline(c, x, WALL, d, P.tile.o);
}

// ---------------- Bố cục theo hạng và cấp ----------------
interface Ctx2 {
  items: Item[];
  spots: Spot[];
  lamps: RoomLayout['lamps'];
  wall: ((c: Ctx) => void)[];
  rugs: ((c: Ctx) => void)[];
}

const put = (L: Ctx2, sprite: Sprite, u: number, v: number, extra: Partial<Item> = {}) => L.items.push({ sprite, u, v, ...extra });
const spot = (L: Ctx2, kind: Spot['kind'], u: number, v: number, lift?: number) => L.spots.push({ kind, u, v, lift });
const rug = (L: Ctx2, u: number, v: number, w: number, h: number, r: Ramp) =>
  L.rugs.push((c) => {
    slab(c, u, WALL + v, w, h, r);
    frame(c, u + 3, WALL + v + 3, w - 6, h - 6, r.l);
    for (let i = u + 7; i < u + w - 8; i += 8) { dot(c, i, WALL + v + h / 2, r.l); dot(c, i + 1, WALL + v + h / 2 + 1, r.d); }
  });
const onWall = (L: Ctx2, f: (c: Ctx) => void) => L.wall.push(f);
const lampAt = (L: Ctx2, u: number, y: number, r: number) => L.lamps.push({ u, y, r });

function loft(L: Ctx2, u: number, w: number, lv: number) {
  const hgt = 34, d = 34;
  onWall(L, (c) => {
    // sàn gác treo trên nền, vẽ ở lớp nền vì người đứng trước gác
    rect(c, u, WALL - hgt + d, w, 6, 'rgba(70,48,52,0.25)');
    box(c, u, WALL + d - hgt + 6, w, d, 6, P.wood, P.woodPale.m);
    for (let i = u + 6; i < u + w - 4; i += 9) vline(c, i, WALL - hgt + 1, d - 2, P.woodPale.d);
    for (const x of [u + 1, u + w - 4]) rect(c, x, WALL + d - hgt + 6, 3, hgt - 6, P.steel.m);
    // thang sắt áp tường
    const lx = u + w - 14;
    for (const x of [lx, lx + 9]) line(c, x, WALL - hgt + d - 4, x + 3, WALL + d + 4, P.steel.d);
    for (let y = WALL - hgt + d + 2; y < WALL + d + 2; y += 6) hline(c, lx + 1, y, 11, P.steel.m);
    // lan can
    hline(c, u, WALL - hgt - 8, w - 16, P.steel.m);
    for (let i = u + 1; i < u + w - 16; i += 8) vline(c, i, WALL - hgt - 8, 9, P.steel.d);
    if (lv >= 9) {
      rect(c, u, WALL - hgt - 28, 9, 30, P.plum.m);
      vline(c, u + 3, WALL - hgt - 28, 30, P.plum.l);
      vline(c, u + 7, WALL - hgt - 28, 30, P.plum.d);
      hline(c, u, WALL - hgt - 29, w, P.woodDark.d);
    }
  });
}

function smallRoom(L: Ctx2, lv: number, W: number, plus: boolean) {
  const loftAt = plus ? 4 : 5;
  const bw = plus ? 34 : 28;
  const wcX = W - SIDE - wcSize(plus ? 'smallPlus' : 'small')[0];
  const [, wcD] = wcSize(plus ? 'smallPlus' : 'small');
  const lofted = lv >= loftAt;
  const zone = wcX - SIDE - 2;
  // cửa sổ trên tường sau, phía khu ngủ
  if (!lofted) onWall(L, (c) => windowPane(c, plus ? 56 : 16, 24, plus ? 24 : 18, 24, lv >= 8 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 8));
  // chỗ ngủ
  if (lofted) {
    const lw = Math.min(zone, plus ? 68 : 38);
    loft(L, SIDE + 1, lw, lv);
    put(L, F.bed(Math.min(bw, lw - 6), 'thick', lv >= 10 ? P.mustard : P.blue), SIDE + 3, 30, { lift: 32, sort: 1 });
    spot(L, 'bed', SIDE + 3 + bw / 2, 30, 32);
    if (lv >= 9) { put(L, F.nightstand(true), SIDE + lw - 17, 22, { lift: 34, sort: 2 }); lampAt(L, SIDE + lw - 10, WALL - 34 - 20, 22); }
  } else if (lv >= 4 || (plus && lv >= 1)) {
    put(L, F.bed(bw, 'iron', lv >= 2 ? P.blue : P.sage), SIDE + 2, 56);
    spot(L, 'bed', SIDE + 2 + bw / 2, 46);
  } else {
    put(L, F.mattress(bw), SIDE + 2, 46);
    spot(L, 'bed', SIDE + 2 + bw / 2, 38);
  }
  // bàn làm việc
  if (lofted) {
    const du = SIDE + 4;
    const dw = plus ? 44 : 26;
    put(L, F.desk(dw, { k: true, lamp: true, laptop: lv >= 7 }), du, 40);
    put(L, F.chair(lv >= 8 ? 'cushion' : 'wood'), du + dw / 2 - 7, 52);
    spot(L, 'desk', du + dw / 2, 49);
    lampAt(L, du + 10, WALL + 14, 16);
  } else if (lv >= 3) {
    put(L, F.desk(plus ? 36 : 24, { lamp: true }), SIDE + 2, 74);
    put(L, F.chair('plastic'), SIDE + 8, 86);
    spot(L, 'desk', SIDE + 15, 83);
    lampAt(L, SIDE + 10, WALL + 48, 16);
  } else if (plus) {
    put(L, F.desk(26, {}), SIDE + 2, 76);
    put(L, F.chair('plastic'), SIDE + 8, 88);
    spot(L, 'desk', SIDE + 15, 85);
  } else {
    put(L, F.lowTable(), SIDE + 6, 74);
    spot(L, 'desk', SIDE + 17, 84);
  }
  // tủ
  const wu = plus ? SIDE + 40 : SIDE + 1;
  const wv = plus ? (lofted ? 66 : 30) : lofted || lv >= 4 ? 70 : 62;
  if (lv >= (plus ? 6 : 7)) put(L, F.wardrobe(plus ? 26 : 18, false), plus ? (lofted ? SIDE + 56 : SIDE + 38) : SIDE + 30, plus ? wv : lofted ? 30 : 24, { sort: plus ? wv : 18 });
  else if (lv >= 2) put(L, F.fabricWardrobe(plus ? 24 : 18), plus ? (lofted ? SIDE + 58 : wu) : SIDE + 30, plus ? wv : lofted ? 30 : 24, { sort: plus ? wv : 18 });
  else onWall(L, (c) => {
    // móc treo tường
    const x = plus ? 92 : 38;
    hline(c, x - 4, WALL - 36, 18, P.woodDark.d);
    rect(c, x - 2, WALL - 35, 8, 14, P.navy.m);
    rect(c, x + 8, WALL - 35, 6, 11, P.red.m);
  });
  // bếp dọc vách WC
  const ku = wcX - (plus ? 2 : 0);
  if (lv >= 3 || plus) {
    put(L, F.kitchen(plus ? 44 : 30, {
      stove: lv >= (plus ? 5 : 6) ? 'induction' : lv >= 3 ? 'gas' : 'none',
      rice: lv >= 3, sink: lv >= 3 && plus, upper: lv >= 9, micro: lv >= 9 && plus, tile: lv >= 3,
    }), ku, wcD + 26);
    spot(L, 'kitchen', ku + 14, wcD + 36);
    if (lv >= 9 && !plus) put(L, F.kitchen(16, { stove: 'none', micro: false, rice: true }), ku - 16, wcD + 26);
  }
  if (lv >= 3) put(L, F.waterJug(), W - SIDE - 11, wcD + 44);
  if (lv >= 7) put(L, F.fridge(plus && lv >= 6 ? 'two' : 'mini'), W - SIDE - (plus ? 30 : 27), wcD + 46);
  else if (plus && lv >= 6) put(L, F.fridge('two'), W - SIDE - 30, wcD + 46);
  put(L, F.laundryBasket(lv >= 7), wcX - 12, wcD + 4);
  // quạt
  if (lv <= 3) put(L, F.boxFan(), plus ? 54 : 38, 62);
  else if (lv === 4 && plus) put(L, F.standFan(), 60, 64);
  else if (lv < (plus ? 5 : 6)) onWall(L, (c) => { ellipse(c, plus ? 100 : 44, 22, 8, 7, P.metal.d); ellipse(c, plus ? 100 : 44, 22, 5, 5, P.blue.l); dot(c, plus ? 100 : 44, 22, P.steel.o); });
  // đèn và thiết bị tường
  onWall(L, (c) => tube(c, plus ? 30 : 14, 7, plus ? 34 : 24));
  lampAt(L, plus ? 48 : 28, 12, 44);
  if (lv >= (plus ? 5 : 6)) onWall(L, (c) => aircon(c, plus ? 90 : 44, lofted ? 10 : 14));
  if (lv >= 4 && !lofted) onWall(L, (c) => wallShelf(c, plus ? 26 : 38, 26));
  if (lv >= 7) onWall(L, (c) => router(c, W - SIDE - 12, 2));
  if (lv >= 8) {
    onWall(L, (c) => pegboard(c, plus ? 96 : 50, lofted ? 30 : 32));
    rug(L, SIDE + 14, 62, plus ? 48 : 30, 24, plus ? P.red : P.mustard);
    onWall(L, (c) => { slab(c, 1, WALL - 18, 6, 40, P.woodDark); rect(c, 2, WALL - 15, 3, 34, '#CFE7EA'); });
  }
  if (lv >= 10) { onWall(L, (c) => fairyLights(c, SIDE + 2, plus ? 60 : 34)); lampAt(L, SIDE + 24, 16, 24); }
  if (lv >= 2) {
    put(L, F.shoeRack(plus ? 3 : 2), SIDE + 1, 95);
    put(L, F.trashBin(), W - SIDE - 11, 94);
  }
  if (plus && lv >= 7) { put(L, F.armchair(), 56, 88); put(L, F.coffeeTable(18), 80, 90); spot(L, 'sofa', 66, 89); }
  else if (plus && lv >= 9) put(L, F.diningTable(34, 2), 74, 88);
  if (plus && lv >= 9) put(L, F.foldTable(), 88, 94);
  if (!plus && lv >= 9) put(L, F.foldTable(), 50, 92);
  if (lv >= 8) put(L, F.plant(1), W - SIDE - 26, 94);
  spot(L, 'idle', W * 0.45, 72);
  spot(L, 'wc', wcX + 24, wcD - 10);
}

function mediumRoom(L: Ctx2, lv: number) {
  onWall(L, (c) => windowPane(c, 40, 22, 24, 28, lv >= 7 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 7));
  put(L, F.bed(42, lv >= 6 ? 'wood' : 'iron', lv >= 8 ? P.mustard : P.blue), 32, 56);
  spot(L, 'bed', 46, 46);
  put(L, lv >= 3 ? F.wardrobe(22, lv >= 9) : F.fabricWardrobe(22), SIDE + 1, 34);
  // bàn làm việc
  if (lv >= 3) {
    put(L, F.desk(40, { lamp: true, laptop: lv >= 7 }), SIDE + 2, 80);
    put(L, F.chair(lv >= 10 ? 'ergo' : 'wood'), SIDE + 6, 92);
    put(L, F.chair('wood'), SIDE + 24, 92);
    lampAt(L, SIDE + 8, WALL + 56, 18);
  } else {
    put(L, F.desk(28, {}), SIDE + 4, 80);
    put(L, F.chair('plastic'), SIDE + 4, 92);
    put(L, F.chair('plastic'), SIDE + 22, 92);
  }
  spot(L, 'desk', SIDE + 14, 89);
  put(L, F.kitchen(40, {
    stove: lv >= 4 ? 'induction' : 'gas', rice: lv >= 2, sink: true, upper: lv >= 9, hood: lv >= 9, micro: lv >= 9, tile: lv >= 2,
  }), 138, 70);
  spot(L, 'kitchen', 150, 80);
  if (lv >= 2) put(L, F.waterJug(), 172, 84);
  if (lv >= 4) {
    put(L, F.fridge('two'), 166, 95);
    put(L, F.diningTable(36, 2), 112, 92);
  }
  if (lv >= 6) {
    rug(L, 72, 56, 46, 34, P.red);
    put(L, F.coffeeTable(24), 82, 70);
    put(L, F.sofa(42, lv >= 8 ? P.sage : P.blue), 72, 94);
    spot(L, 'sofa', 92, 82);
  } else put(L, F.standFan(), 76, 66);
  if (lv >= 7) onWall(L, (c) => wallTv(c, 72, 20, 26));
  if (lv >= 8) { put(L, F.floorLamp(), 62, 66); lampAt(L, 68, WALL + 28, 24); put(L, F.bookshelf(16, 40), 80, 14); onWall(L, (c) => { slatPanel(c, 30, 46); windowPane(c, 40, 22, 24, 28, 'double', true); painting(c, 16, 10); }); }
  if (lv >= 9) put(L, F.partition('slat', 30), 74, 44, { sort: 40 });
  if (lv >= 10) { put(L, F.airPurifier(), 100, 58); onWall(L, (c) => { hline(c, SIDE, 3, 184 - SIDE, LAMP); }); }
  if (lv >= 3) onWall(L, (c) => { slab(c, 1, WALL - 24, 6, 44, P.woodDark); rect(c, 2, WALL - 21, 3, 38, '#CFE7EA'); });
  if (lv >= 2) put(L, F.shoeRack(3), SIDE + 48, 95);
  if (lv >= 5) onWall(L, (c) => aircon(c, 100, 6));
  onWall(L, (c) => tube(c, 30, 6, 36));
  lampAt(L, 50, 12, 50);
  lampAt(L, 150, 14, 36);
  if (lv >= 7) put(L, F.plant(2), 116, 58);
}

function mediumLargeRoom(L: Ctx2, lv: number) {
  onWall(L, (c) => windowPane(c, 34, 22, 26, 28, lv >= 6 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 10));
  put(L, F.bed(44, lv >= 5 ? 'wood' : 'iron', lv >= 10 ? P.mustard : P.sage), 30, 56);
  spot(L, 'bed', 45, 46);
  put(L, lv >= 2 ? F.wardrobe(22, lv >= 10) : F.fabricWardrobe(22), SIDE + 1, 36);
  if (lv >= 9) put(L, F.nightstand(true), 75, 30);
  // bàn làm việc
  if (lv >= 8) {
    put(L, F.officeTableL(46), 120, 68, { sort: 64 });
    put(L, F.chair('ergo'), 130, 78);
    spot(L, 'desk', 137, 75);
  } else {
    put(L, F.desk(34, { lamp: lv >= 4, laptop: lv >= 4 }), 120, 62);
    put(L, F.chair('wood'), 130, 74);
    spot(L, 'desk', 137, 71);
  }
  if (lv >= 4) lampAt(L, 128, WALL + 36, 20);
  put(L, F.kitchen(52, {
    stove: lv >= 3 ? 'induction' : 'gas', rice: true, sink: true, upper: lv >= 6, hood: lv >= 6, micro: lv >= 6, tile: true,
  }), 178, 72);
  spot(L, 'kitchen', 192, 82);
  if (lv >= 3) put(L, F.fridge('two'), 214, 95);
  if (lv >= 2) put(L, F.waterJug(), 199, 92);
  put(L, F.diningTable(lv >= 3 ? 46 : 36, lv >= 3 ? 4 : 2), 154, 94);
  spot(L, 'idle', 140, 88);
  if (lv >= 5) {
    rug(L, 86, 54, 56, 38, P.navy);
    onWall(L, (c) => wallTv(c, 92, 20, 32));
    put(L, F.coffeeTable(28), 98, 70);
    put(L, F.sofa(50, lv >= 8 ? P.mustard : P.blue), 86, 94);
    spot(L, 'sofa', 110, 82);
  } else put(L, F.standFan(), 92, 66);
  if (lv >= 7) { put(L, F.partition('slat', 34), 78, 50, { sort: 44 }); put(L, F.floorLamp(), 138, 92); lampAt(L, 144, WALL + 56, 24); put(L, F.plant(2), SIDE + 48, 93); put(L, F.plant(1), 84, 34); }
  if (lv >= 9) { onWall(L, (c) => { slatPanel(c, 26, 46); windowPane(c, 34, 22, 26, 28, 'double', true); slatPanel(c, 88, 42); wallTv(c, 92, 20, 32); }); put(L, F.airPurifier(), 74, 80); }
  if (lv >= 10) { put(L, F.coffeeCorner(), 64, 20); put(L, F.plant(2), 142, 24); onWall(L, (c) => { hline(c, SIDE, 3, 232 - SIDE, GOLD); hline(c, SIDE, 4, 232 - SIDE, LAMP); }); }
  if (lv >= 2) {
    onWall(L, (c) => { slab(c, 1, WALL - 24, 6, 44, P.woodDark); rect(c, 2, WALL - 21, 3, 38, '#CFE7EA'); });
    put(L, F.shoeRack(3), SIDE + 26, 95);
  }
  if (lv >= 4) onWall(L, (c) => aircon(c, 58, 6));
  onWall(L, (c) => tube(c, 108, 6, 30));
  lampAt(L, 50, 14, 44);
  lampAt(L, 124, 12, 50);
}

function largeRoom(L: Ctx2, lv: number) {
  // phòng ngủ bên trái
  onWall(L, (c) => windowPane(c, 38, 22, 26, 28, lv >= 7 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 8));
  put(L, F.bed(46, 'wood', lv >= 10 ? P.plum : lv >= 7 ? P.mustard : P.pink), 30, 58);
  spot(L, 'bed', 46, 48);
  put(L, F.wardrobe(24, lv >= 9), SIDE + 1, 36);
  if (lv >= 7) { put(L, F.nightstand(true), 77, 38); put(L, F.nightstand(true), SIDE + 6, 62); lampAt(L, 84, WALL + 20, 20); }
  // bàn làm việc ở khoang ngủ
  if (lv >= 5) {
    put(L, F.officeTableL(46), SIDE + 3, 84, { sort: 80 });
    put(L, F.chair(lv >= 9 ? 'ergo' : 'cushion'), SIDE + 12, 93);
    put(L, F.bookshelf(18, 44), SIDE + 52, 90);
    spot(L, 'desk', SIDE + 19, 90);
    lampAt(L, SIDE + 10, WALL + 58, 18);
  } else {
    put(L, F.desk(32, { lamp: true }), SIDE + 4, 82);
    put(L, F.chair('wood'), SIDE + 12, 93);
    spot(L, 'desk', SIDE + 19, 90);
  }
  if (lv >= 6) put(L, F.partition(lv >= 9 ? 'glass' : 'shelf', 40), 92, 52, { sort: 48 });
  // phòng khách
  if (lv >= 4) {
    rug(L, 104, 46, 64, 44, lv >= 8 ? P.plum : P.red);
    onWall(L, (c) => wallTv(c, lv >= 9 ? 112 : 118, 18, lv >= 9 ? 48 : 36));
    put(L, F.tvStand(48), 112, 14, { sort: 8 });
    put(L, F.coffeeTable(30), 122, 62);
    put(L, F.sofa(62, lv >= 10 ? P.cream : lv >= 7 ? P.sage : P.blue, true), 104, 93);
    spot(L, 'sofa', 130, 78);
  } else {
    put(L, F.coffeeTable(26), 122, 62);
    put(L, F.standFan(), 104, 60);
    put(L, F.chair('plastic'), 126, 80);
    spot(L, 'sofa', 133, 77);
  }
  // bếp chữ L và bàn ăn
  put(L, F.kitchen(50, {
    stove: lv >= 2 ? 'induction' : 'gas', rice: lv >= 2, sink: true, upper: lv >= 3, hood: lv >= 6, micro: lv >= 6, tile: true,
  }), 230, 72);
  put(L, F.kitchen(22, { stove: 'none', tile: true, rice: false }), 258, 94);
  spot(L, 'kitchen', 244, 82);
  if (lv >= 2) put(L, F.fridge(lv >= 10 ? 'big' : 'two'), lv >= 10 ? 206 : 210, 70);
  put(L, F.diningTable(50, lv >= 3 ? 4 : 2), 180, 94);
  spot(L, 'idle', 188, 72);
  if (lv >= 6) put(L, F.dispenser(), 196, 58);
  if (lv >= 7) {
    onWall(L, (c) => { slatPanel(c, 26, 52); windowPane(c, 38, 22, 26, 28, 'double', lv >= 8); slatPanel(c, 106, 60); wallTv(c, lv >= 9 ? 112 : 118, 18, lv >= 9 ? 48 : 36); painting(c, 82, 20); });
    onWall(L, (c) => { vline(c, 200, 0, 22, P.steel.d); slab(c, 192, 22, 17, 9, P.mustard); rect(c, 195, 31, 11, 2, LAMP); });
    lampAt(L, 200, 34, 34);
    put(L, F.plant(2), 166, 30);
  }
  if (lv >= 8) { put(L, F.plant(3), 90, 93); put(L, F.plant(1), 170, 58); }
  if (lv >= 9) { put(L, F.speaker(), 104, 18); put(L, F.speaker(), 162, 18); put(L, F.airPurifier(), 176, 34); }
  if (lv >= 10) {
    put(L, F.coffeeCorner(), 168, 20, { sort: 9 });
    put(L, F.dishwasher(), 192, 70);
    onWall(L, (c) => { hline(c, SIDE, 2, 280 - SIDE, GOLD); hline(c, SIDE, 4, 280 - SIDE, LAMP); });
  }
  if (lv >= 2) {
    onWall(L, (c) => { slab(c, 1, WALL - 24, 6, 44, P.woodDark); rect(c, 2, WALL - 21, 3, 38, '#CFE7EA'); });
    put(L, F.shoeRack(3), 162, 95);
  }
  if (lv >= 3) onWall(L, (c) => aircon(c, 72, 6));
  onWall(L, (c) => tube(c, 126, 6, 36));
  lampAt(L, 50, 14, 46);
  lampAt(L, 140, 14, 54);
  lampAt(L, 250, 30, 30);
}

function privateLaundry(L: Ctx2, grade: GradeId, lv: number, x: number, w: number, occupied: boolean, rainy: boolean) {
  const washerAt = grade === 'medium' ? 4 : grade === 'mediumLarge' ? 3 : 2;
  const frontAt = grade === 'medium' ? 7 : grade === 'mediumLarge' ? 6 : 5;
  const dryerAt = grade === 'medium' ? 10 : grade === 'mediumLarge' ? 9 : 8;
  if (lv >= washerAt) {
    put(L, F.washer(lv >= frontAt ? 'front' : 'top', lv >= dryerAt, 0), x + w - 20, 16);
  } else put(L, F.handBasin(), x + w - 20, 16);
  if (lv >= (grade === 'large' ? 2 : washerAt)) put(L, F.shelfUnit(14), x + 3, 8, { sort: 4 });
  const smart = lv >= (grade === 'medium' ? 6 : grade === 'mediumLarge' ? 6 : 4);
  const double = lv >= (grade === 'medium' ? 2 : 1);
  put(L, F.dryingRack(w - 8, { kind: smart ? 'smart' : double ? 'double' : 'pole', full: occupied, seed: lv, wet: rainy && lv < (grade === 'medium' ? 5 : 4) }), x + 4, 40);
  spot(L, 'laundry', x + w / 2, 48);
}

export interface RoomOpts {
  grade: GradeId;
  level: number;
  occupied: boolean;
  rainy: boolean;
  seed: number;
}

const layoutCache = new Map<string, RoomLayout>();

export function roomLayout(o: RoomOpts): RoomLayout {
  const key = `${o.grade}|${o.level}|${o.occupied}|${o.rainy}|${o.seed % 7}`;
  const hit = layoutCache.get(key);
  if (hit) return hit;

  const g = ROOM_GRADES[o.grade];
  const W = g.cells * TILE;
  const lv = o.level;
  const L: Ctx2 = { items: [], spots: [], lamps: [], wall: [], rugs: [] };
  const [wcW, wcD] = wcSize(o.grade);
  const wcX = W - SIDE - wcW;
  const lw = laundrySize[o.grade];
  const big = g.hasPrivateLaundry;

  if (o.grade === 'small') smallRoom(L, lv, W, false);
  else if (o.grade === 'smallPlus') smallRoom(L, lv, W, true);
  else if (o.grade === 'medium') mediumRoom(L, lv);
  else if (o.grade === 'mediumLarge') mediumLargeRoom(L, lv);
  else largeRoom(L, lv);

  // thiết bị WC: mọi phòng đều có WC khép kín
  put(L, F.toilet(), wcX + wcW - 16, 22);
  if (lv >= 3 || big) put(L, F.washSink(), wcX + wcW - 30, 14);
  if (lv < 3 && !big) put(L, F.bucket(), wcX + 8, 24);
  L.items.push({ sprite: wcWall(wcW, wcD, lv, big), u: wcX - 2, v: wcD + 2, sort: wcD });
  if (big) {
    privateLaundry(L, o.grade, lv, wcX - lw, lw, o.occupied, o.rainy);
    if (L.spots.every((s) => s.kind !== 'wc')) spot(L, 'wc', wcX + 24, wcD - 10);
  }

  if (!o.occupied) {
    // phòng trống: bỏ đồ cá nhân
    L.items = L.items.filter((i) => !/^(basket|books|parcels|coffee-corner)/.test(i.sprite.key));
  }
  spot(L, 'door', W * 0.45, 96);

  const st = styleOf(o.grade, lv);
  const layout: RoomLayout = {
    W,
    items: L.items,
    spots: L.spots,
    lamps: L.lamps,
    bg: (c) => {
      shell(c, W, st, lv, o.seed % 7);
      if (st.slats && (o.grade === 'small' || o.grade === 'smallPlus')) slatPanel(c, SIDE + 2, wcX - SIDE - 8);
      if (big) privateLaundryBg(c, wcX - lw, lw, wcD - 2, lv, o.grade);
      wcBackground(c, wcX, W - SIDE - wcX, wcD, o.grade, lv);
      L.wall.forEach((f) => f(c));
      L.rugs.forEach((f) => f(c));
      sideWalls(c, W, st.wall);
      // ngưỡng cửa thấp ở mép trước, chừa lối ra hành lang
      const door = Math.round(W * 0.45);
      for (const [a, b] of [[0, door - 12], [door + 12, W]]) {
        rect(c, a, WALL + DEPTH - 3, b - a, 3, st.wall.d);
        hline(c, a, WALL + DEPTH - 3, b - a, st.wall.o);
      }
    },
  };
  layoutCache.set(key, layout);
  return layout;
}

/** Ô sàn trống chờ xây */
export function emptySlot(c: Ctx, W: number) {
  paintFloor(c, 0, WALL, W, DEPTH, 'rough', 3);
  c.strokeStyle = '#EDE8DF';
  for (let x = 4; x < W - 8; x += 12) { rect(c, x, WALL + 6, 7, 1, P.white.d); rect(c, x, WALL + DEPTH - 8, 7, 1, P.white.d); rect(c, x, WALL - 40, 7, 1, P.metal.d); }
  for (const x of [3, W - 6]) { rect(c, x, WALL - 46, 3, 50, P.clay.d); rect(c, x, WALL - 46, 1, 50, P.clay.l); }
  // vật liệu xây dựng
  for (let i = 0; i < 3; i++) box(c, 14 + i * 9, WALL + 40 - (i % 2) * 6, 9, 5, 5, P.clay);
  box(c, W - 36, WALL + 66, 22, 8, 12, P.cement);
  rect(c, W - 32, WALL + 45, 14, 3, P.cement.l);
}
