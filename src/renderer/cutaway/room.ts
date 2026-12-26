/**
 * Phòng cắt lớp: tường sau, sàn có phối cảnh, vách ngăn xiên, tường trước thấp có cửa và cửa sổ.
 *
 * Bố cục được viết theo "đơn vị bố cục" (u: 0..cells*16, v: 0..96, y trên tường: 0..72) rồi đổi sang
 * điểm ảnh bằng put/spot/Map: u x2, v qua mapV, y qua mapY.
 */
import { ROOM_GRADES, type GradeId } from '../../data/config';
import * as F from '../furniture';
import type { Sprite } from '../furniture';
import { text, textWidth } from '../font';
import { CELL, DEPTH, FW, WALL, warp } from '../geom';
import { GLASS, GOLD, INK, LAMP, LED_GREEN, P, type Ramp } from '../palette';
import { block, dot, ellipse, hline, line, oval, panel, poly, rect, rrect, stroke, vline, type Ctx } from '../pixel';

export { DEPTH, WALL } from '../geom';

const SIDE = 8; // bề dày vách theo đơn vị bố cục
export const mapV = (v: number) => Math.round(16 + v * 1.45);
const mapY = (y: number) => Math.round(y * (WALL / 72));

export interface Item {
  sprite: Sprite;
  /** góc trái, điểm ảnh tính từ mép trái phòng */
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

/** Đổi tọa độ bố cục sang canvas của tầng cho một phòng bắt đầu tại X0 */
export interface Map2 {
  x: (u: number) => number; // trên tường sau
  fx: (u: number, v: number) => number; // trên sàn, v đã quy đổi
  X0: number;
  X1: number;
}

export const roomMap = (X0: number, X1: number): Map2 => ({
  X0,
  X1,
  x: (u) => Math.round(warp(X0 + u * 2, 0)),
  fx: (u, v) => Math.round(warp(X0 + u * 2, v)),
});

type Decor = (c: Ctx, m: Map2) => void;

export interface RoomLayout {
  W: number;
  wall: Ramp;
  bg: Decor;
  items: Item[];
  spots: Spot[];
  lamps: { u: number; y: number; r: number }[];
}

interface Style {
  wall: Ramp;
  floor: 'cement' | 'tile' | 'wood' | 'wood2';
  slats: boolean;
}

function styleOf(grade: GradeId, lv: number): Style {
  const big = ROOM_GRADES[grade].hasPrivateLaundry;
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

// ---------------- Sàn và tường ----------------
export type FloorKind = Style['floor'] | 'epoxy' | 'rough' | 'wet' | 'walk';

const PLANKS = ['#C98F57', '#D19A61', '#C28750', '#CD955D'];
const PLANKS2 = ['#A9714A', '#B47C52', '#A06945', '#AE774E'];

/**
 * Lát sàn hình thang theo phối cảnh. X0..X1 tính theo mặt bằng chưa áp phối cảnh,
 * y0 là chân tường, depth là chiều sâu dùng chung cho cả tầng.
 */
export function paintFloor(c: Ctx, X0: number, X1: number, y0: number, h: number, kind: FloorKind, seed = 0, depth = DEPTH) {
  const span = (a: number, b: number, v: number, y: number, color: string) => {
    const xa = Math.round(warp(a, v, depth));
    const xb = Math.round(warp(b, v, depth));
    if (xb > xa) rect(c, xa, y, xb - xa, 1, color);
  };
  const px = (X: number, v: number, y: number, color: string) => dot(c, Math.round(warp(X, v, depth)), y, color);
  for (let v = 0; v < h; v++) {
    const y = y0 + v;
    if (kind === 'wood' || kind === 'wood2') {
      const cols = kind === 'wood' ? PLANKS : PLANKS2;
      const joint = kind === 'wood' ? '#9B663C' : '#7C4F33';
      const P2 = 18;
      for (let k = Math.floor(X0 / P2); k * P2 < X1; k++) {
        const a = Math.max(X0, k * P2), b = Math.min(X1, (k + 1) * P2);
        const col = cols[Math.abs(k * 7 + seed) % 4];
        const cross = (v + Math.abs(k * 37)) % 64;
        span(a, b, v, y, cross === 0 ? joint : col);
        if (a === k * P2) px(a, v, y, joint);
        if (cross === 1) span(a + 1, b, v, y, kind === 'wood' ? '#DDAA70' : '#BD875C');
        else if ((v * 3 + k * 11) % 29 === 0) span(a + 5, a + 9, v, y, joint);
      }
    } else if (kind === 'tile' || kind === 'wet' || kind === 'walk') {
      const [base, hi, grout] =
        kind === 'tile' ? ['#EADFC6', '#F5EDDA', '#CDBB9A'] : kind === 'walk' ? ['#E6D5B6', '#F1E5CC', '#C6AE89'] : ['#D3DCD4', '#E4ECE4', '#A9B8B0'];
      const T = 32, TV = 24;
      const row = v % TV;
      span(X0, X1, v, y, row === 0 ? grout : base);
      if (row !== 0)
        for (let X = Math.ceil(X0 / T) * T; X < X1; X += T) {
          px(X, v, y, grout);
          if (row === 1) span(X + 2, Math.min(X1, X + T - 3), v, y, hi);
          else if (row < 9) px(X + 2, v, y, hi);
        }
    } else if (kind === 'epoxy') {
      span(X0, X1, v, y, v % 2 ? '#C3C4C2' : '#C0C2C0');
      for (let X = X0 + ((v * 53) % 61); X < X1; X += 67) px(X, v, y, '#D4D5D2');
    } else {
      span(X0, X1, v, y, kind === 'rough' ? '#B3A796' : '#BBB0A0');
      for (let X = X0 + ((v * 31 + seed * 7) % 23); X < X1; X += 29 + (v % 7)) {
        if ((X + v) % 3) span(X, Math.min(X1, X + 3 + (v % 4)), v, y, (X + v) % 2 ? '#A89C8B' : '#C8BEAE');
      }
    }
  }
}

/** Mặt tường sau: vôi ấm, chân tường sậm, chút loang */
export function paintWall(c: Ctx, x0: number, x1: number, y0: number, h: number, w: Ramp, lv: number, seed: number) {
  const W = x1 - x0;
  rect(c, x0, y0, W, h, w.m);
  rect(c, x0, y0, W, 10, w.l);
  const dado = Math.round(h * 0.3);
  rect(c, x0, y0 + h - dado, W, dado, w.d);
  rect(c, x0, y0 + h - dado, W, 2, w.l);
  rect(c, x0, y0 + h - 4, W, 4, 'rgba(90,52,30,0.18)');
  for (let i = 0; i < W * h / 700; i++) {
    const x = x0 + 2 + ((i * 97 + seed * 41) % Math.max(1, W - 6));
    const y = y0 + 12 + ((i * 53 + seed * 17) % Math.max(1, h - dado - 16));
    rect(c, x, y, 2, 1, i % 2 ? w.d : w.l);
  }
  if (lv === 1) {
    for (let i = 0; i < W / 46; i++) {
      const x = x0 + 10 + ((i * 83 + seed * 29) % Math.max(1, W - 34));
      const y = y0 + 18 + ((i * 47 + seed * 11) % Math.max(1, h - 40));
      rrect(c, x, y, 14 + (i % 3) * 5, 7, w.d, 3);
      rrect(c, x + 4, y + 6, 9, 5, w.d, 2);
      line(c, x + 10, y - 9, x + 6, y, w.o);
      line(c, x + 6, y, x + 9, y + 3, w.o);
    }
  }
}

/**
 * Vách ngăn chạy từ tường sau ra tường trước, nghiêng theo phối cảnh.
 * X là vị trí vách ở mép trước.
 */
export function divider(c: Ctx, X: number, w: Ramp, top = 0) {
  const xb = Math.round(warp(X, 0));
  const xf = Math.round(warp(X, DEPTH));
  const yb = top, yf = WALL + DEPTH - FW;
  const floorB = WALL, floorF = WALL + DEPTH;
  const lit = xf <= xb; // vách nửa trái quay mặt sáng về giữa
  const left: [number, number][] = [[xb - 5, yb], [xf - 5, yf], [xf - 9, floorF], [xb - 13, floorB]];
  const right: [number, number][] = [[xb + 5, yb], [xf + 5, yf], [xf + 9, floorF], [xb + 13, floorB]];
  const shadeL = lit ? w.d : w.m;
  const shadeR = lit ? w.l : w.d;
  poly(c, left, shadeL);
  poly(c, right, shadeR);
  line(c, xb - 13, floorB, xf - 9, floorF, w.o);
  line(c, xb + 12, floorB, xf + 8, floorF, w.o);
  line(c, xb - 13, floorB - 1, xb - 5, yb, w.o);
  line(c, xb + 12, floorB - 1, xb + 4, yb, w.o);
  // đầu vách màu kem cho thấy bề dày
  poly(c, [[xb - 5, yb], [xb + 5, yb], [xf + 5, yf], [xf - 5, yf]], '#FBEFD0');
  line(c, xb - 6, yb, xf - 6, yf, INK);
  line(c, xb + 5, yb, xf + 5, yf, INK);
  rect(c, xf - 5, yf, 10, floorF - yf, w.m);
  vline(c, xf - 6, yf, floorF - yf, INK);
  vline(c, xf + 5, yf, floorF - yf, INK);
}

// ---------------- Đồ treo tường ----------------
function windowPane(c: Ctx, m: Map2, u: number, yy: number, w: number, hh: number, curtain: 'none' | 'thin' | 'double', plant: boolean) {
  const x = m.x(u), y = mapY(yy) - 4, W = w * 2, H = Math.round(hh * 1.7);
  panel(c, x - 5, y - 5, W + 10, H + 10, P.woodDark, 4);
  rect(c, x, y, W, H, GLASS);
  rect(c, x, y, W, H / 3, '#D9EEEC');
  for (let i = 0; i < 4; i++) oval(c, x + 7 + i * ((W - 14) / 3), y + H - 7 - (i % 2) * 4, 7, 7, i % 2 ? P.leaf : P.green);
  stroke(c, x + 5, y + H - 18, x + W / 2 - 5, y + 6, '#F4FBF8', 2);
  rect(c, x + W / 2 - 2, y, 4, H, P.woodDark.m);
  rect(c, x, y + H / 2 - 2, W, 3, P.woodDark.m);
  rect(c, x - 7, y + H + 4, W + 14, 5, P.woodPale.m);
  rect(c, x - 7, y + H + 4, W + 14, 1, P.woodPale.l);
  rect(c, x - 6, y + H + 9, W + 12, 2, 'rgba(90,52,30,0.25)');
  if (curtain !== 'none') {
    const r = curtain === 'double' ? P.mustard : P.pink;
    rect(c, x - 12, y - 10, W + 24, 4, P.woodDark.o);
    for (const cx of [x - 11, x + W - 5]) {
      const ch = H + (curtain === 'double' ? 18 : 10);
      rrect(c, cx, y - 7, 16, ch, r.o, 4);
      rrect(c, cx + 1, y - 6, 14, ch - 2, r.m, 3);
      for (let k = 3; k < 14; k += 5) rect(c, cx + k, y - 4, 2, ch - 6, k === 8 ? r.d : r.l);
      rect(c, cx, y + H / 2, 16, 4, r.d);
    }
  }
  if (plant) for (const px of [x + 4, x + W - 18]) {
    block(c, px + 2, y + H + 5, 11, 3, 8, P.clay, 2);
    for (let k = 0; k < 4; k++) oval(c, px + 3 + k * 3, y + H - 8 - (k % 2) * 5, 3, 4, k % 2 ? P.leaf : P.green);
  }
  // vệt nắng hắt xuống sàn
  poly(c, [[x + 4, WALL], [x + W - 4, WALL], [x + W + 26, WALL + 78], [x + 30, WALL + 78]], 'rgba(255,238,190,0.16)');
}

function tube(c: Ctx, m: Map2, u: number, yy: number, w: number) {
  const x = m.x(u), y = mapY(yy);
  panel(c, x, y, w * 2, 9, P.metal, 3);
  rect(c, x + 5, y + 2, w * 2 - 10, 4, LAMP);
  rect(c, x + 2, y + 9, w * 2 - 4, 2, 'rgba(255,241,191,0.55)');
}
function aircon(c: Ctx, m: Map2, u: number, yy: number) {
  const x = m.x(u), y = mapY(yy) + 2;
  panel(c, x, y, 62, 24, P.white, 8);
  rect(c, x + 6, y + 15, 50, 2, P.metal.d);
  rect(c, x + 8, y + 18, 46, 2, P.metal.l);
  rect(c, x + 50, y + 7, 4, 3, LED_GREEN);
  stroke(c, x + 61, y + 16, x + 68, y + 30, P.white.o, 2);
}
function painting(c: Ctx, m: Map2, u: number, yy: number) {
  const x = m.x(u), y = mapY(yy);
  panel(c, x, y, 34, 28, P.woodDark, 2);
  rect(c, x + 4, y + 4, 26, 20, P.blue.l);
  oval(c, x + 12, y + 22, 9, 6, P.leaf);
  oval(c, x + 22, y + 23, 8, 5, P.green);
  oval(c, x + 23, y + 10, 3, 3, P.mustard);
}
function pegboard(c: Ctx, m: Map2, u: number, yy: number) {
  const x = m.x(u), y = mapY(yy) - 6;
  panel(c, x, y, 46, 34, P.woodPale, 3);
  for (let j = 6; j < 30; j += 7) for (let i = 6; i < 42; i += 7) dot(c, x + i, y + j, P.woodPale.o);
  panel(c, x + 6, y + 6, 13, 11, P.white, 1);
  panel(c, x + 25, y + 14, 15, 13, P.blue, 1);
  panel(c, x + 23, y + 4, 9, 9, P.pink, 1);
  for (const [px, py] of [[12, 6], [32, 14]]) oval(c, x + px, y + py, 1, 1, P.red);
}
function wallShelf(c: Ctx, m: Map2, u: number, yy: number) {
  const x = m.x(u), y = mapY(yy);
  [P.red, P.blue, P.mustard, P.sage, P.plum].forEach((r, i) => panel(c, x + 3 + i * 6, y + 2 + (i % 2) * 4, 6, 18 - (i % 2) * 4, r, 1));
  block(c, x + 36, y + 20, 10, 3, 8, P.clay, 2);
  oval(c, x + 41, y + 7, 7, 5, P.leaf);
  panel(c, x, y + 20, 52, 7, P.wood, 2);
  for (const bx of [x + 4, x + 44]) line(c, bx, y + 27, bx + 4, y + 33, P.wood.o);
}
function wallTv(c: Ctx, m: Map2, u: number, yy: number, w: number) {
  const x = m.x(u), y = mapY(yy), W = w * 2, H = Math.round(w * 1.2);
  panel(c, x, y, W, H, P.steel, 4);
  rect(c, x + 4, y + 4, W - 8, H - 8, '#3E5473');
  stroke(c, x + 8, y + H - 14, x + W / 2, y + 8, '#6C88A8', 3);
  rect(c, x + W - 9, y + H - 3, 3, 2, LED_GREEN);
}
function router(c: Ctx, m: Map2, u: number) {
  const x = m.x(u), y = 8;
  for (const k of [2, 18]) rect(c, x + k, y, 2, 9, P.steel.d);
  panel(c, x, y + 8, 22, 9, P.white, 3);
  for (let i = 0; i < 3; i++) dot(c, x + 6 + i * 4, y + 12, LED_GREEN);
}
function slatPanel(c: Ctx, m: Map2, u: number, w: number) {
  const x0 = m.x(u), x1 = m.x(u + w);
  for (let x = x0; x < x1 - 6; x += 11) {
    rect(c, x, 8, 8, WALL - 12, P.wood.o);
    rect(c, x + 1, 8, 6, WALL - 13, P.wood.m);
    rect(c, x + 1, 8, 2, WALL - 13, P.wood.l);
  }
}
function fairyLights(c: Ctx, m: Map2, u: number, w: number) {
  const x0 = m.x(u), W = w * 2;
  const yAt = (i: number) => 17 + Math.round(5 * Math.sin((i / W) * Math.PI * 3));
  for (let i = 0; i < W; i += 14) {
    line(c, x0 + i, yAt(i), x0 + i + 14, yAt(i + 14), P.woodDark.d);
    ellipse(c, x0 + i + 1, yAt(i) + 4, 3, 3, 'rgba(255,230,160,0.45)');
    oval(c, x0 + i + 1, yAt(i) + 4, 1, 2, i % 28 ? P.mustard : P.cream);
  }
}
function mirror(c: Ctx, m: Map2) {
  const x = m.x(1) + 6, y = WALL - 76;
  panel(c, x, y, 20, 72, P.woodDark, 8);
  rrect(c, x + 3, y + 4, 14, 64, '#D3EAEC', 6);
  stroke(c, x + 6, y + 40, x + 14, y + 16, '#F4FBF8', 2);
}
const ledStrip = (c: Ctx, m: Map2, color: string) => {
  const x = m.x(10), w = m.x((m.X1 - m.X0) / 2 - 10) - x;
  rect(c, x, 9, w, 3, color);
  rect(c, x, 12, w, 4, 'rgba(255,241,191,0.4)');
};
function hooks(c: Ctx, m: Map2, u: number) {
  const x = m.x(u), y = WALL - 66;
  panel(c, x - 6, y, 46, 6, P.woodDark, 2);
  const coat = (cx: number, r: Ramp, h: number) => { panel(c, cx, y + 6, 17, h, r, 5); rect(c, cx + 8, y + 8, 2, h - 6, r.d); };
  coat(x - 3, P.navy, 34);
  coat(x + 18, P.red, 27);
}

// ---------------- Nhà vệ sinh khép kín ----------------
/** [rộng, sâu] theo đơn vị bố cục */
function wcSize(grade: GradeId) {
  return { small: [40, 42], smallPlus: [48, 46], medium: [44, 46], mediumLarge: [54, 48], large: [62, 48] }[grade];
}
const laundrySize: Record<GradeId, number> = { small: 0, smallPlus: 0, medium: 36, mediumLarge: 42, large: 50 };

function wcBackground(c: Ctx, m: Map2, u: number, w: number, d: number, grade: GradeId, lv: number) {
  const big = ROOM_GRADES[grade].hasPrivateLaundry;
  const half = lv >= 4 || big;
  const full = lv >= 9 || (big && lv >= 8);
  const x = m.x(u), x1 = m.x(u + w), W = x1 - x;
  const depth = mapV(d);
  const tileTop = full ? 8 : half ? WALL - 62 : WALL;
  if (tileTop < WALL) {
    const r = full && lv >= 8 ? P.white : P.tile;
    rect(c, x, tileTop, W, WALL - tileTop, r.m);
    for (let y = tileTop; y < WALL; y += 13) hline(c, x, y, W, r.d);
    for (let i = 0; i < W; i += 16) vline(c, x + i, tileTop, WALL - tileTop, r.d);
    for (let i = 3; i < W; i += 16) rect(c, x + i, tileTop + 2, 1, 7, P.white.l);
    hline(c, x, tileTop, W, r.o);
  }
  paintFloor(c, m.X0 + u * 2, m.X0 + (u + w) * 2, WALL, depth, 'wet');
  rect(c, m.fx(u + w - 9, depth - 12), WALL + depth - 14, 12, 6, P.steel.m);
  const heater = lv >= (grade === 'small' ? 6 : grade === 'smallPlus' || grade === 'medium' ? 5 : grade === 'mediumLarge' ? 4 : 3);
  if (heater) {
    panel(c, x + 8, 18, 40, 24, P.white, 9);
    rect(c, x + 36, 26, 4, 4, P.red.m);
    stroke(c, x + 16, 42, x + 16, 54, P.metal.d, 2);
  }
  // vòi và sen
  if (lv >= 3 || big) {
    stroke(c, x + 16, 52, x + 16, 82, P.metal.o, 3);
    oval(c, x + 20, 52, 8, 4, P.metal);
    for (let i = 0; i < 4; i++) rect(c, x + 14 + i * 4, 58 + (i % 2) * 5, 1, 4, '#8FC0D8');
  } else {
    panel(c, x + 9, 86, 15, 6, P.metal, 2);
    rect(c, x + 19, 91, 4, 6, P.metal.d);
  }
  if (lv >= 2) {
    const mx = x + W - 34, mh = lv >= 8 && big ? 46 : 32;
    panel(c, mx, 36, 26, mh, P.metal, 6);
    rrect(c, mx + 3, 39, 20, mh - 6, '#D3EAEC', 4);
    stroke(c, mx + 6, 54, mx + 15, 43, '#F4FBF8', 2);
    if (lv >= 8 && big) { rect(c, mx - 2, 34, 30, 2, LAMP); rect(c, mx - 2, 36 + mh, 30, 2, LAMP); }
    rect(c, mx - 26, 58, 20, 3, P.metal.d);
    panel(c, mx - 23, 60, 14, 24, P.pink, 3);
  }
  if (lv >= 6) {
    panel(c, x + 30, 72, 24, 6, P.wood, 2);
    panel(c, x + 33, 58, 8, 14, P.blue, 3);
    panel(c, x + 43, 61, 8, 11, P.mustard, 3);
  }
  if (lv >= 9) tube(c, m, u + w / 2 - 8, 5, 16);
}

/** Vách lửng ngang ngực bao quanh WC, chừa cửa bên trái mặt trước */
function wcWall(w: number, d: number, lv: number, big: boolean): Sprite {
  const hgt = 46;
  const r = lv >= 8 ? P.white : lv >= 4 ? P.tile : P.cream;
  return {
    key: `wcwall${w}${d}${lv}${big}`,
    w,
    h: d + hgt + 8,
    draw: (c) => {
      const base = d + hgt + 8;
      const door = 30;
      rect(c, 4, base - 5, w - 4, 5, 'rgba(90,52,30,0.18)');
      // vách trái chạy sâu vào trong
      panel(c, 0, base - hgt - d, 10, d + 5, r, 2);
      rect(c, 0, base - hgt, 10, hgt, r.m);
      rect(c, 7, base - hgt, 3, hgt, r.d);
      vline(c, 0, base - hgt, hgt, r.o);
      vline(c, 9, base - hgt, hgt, r.o);
      hline(c, 0, base - 1, 10, r.o);
      // mặt trước, chừa cửa
      block(c, door + 8, base, w - door - 8, 8, hgt - 6, r, 2, '#FBEFD0');
      if (lv >= 4) {
        for (let y = base - hgt + 17; y < base - 4; y += 12) hline(c, door + 9, y, w - door - 11, r.d);
        for (let x = door + 24; x < w - 4; x += 16) vline(c, x, base - hgt + 7, hgt - 10, r.d);
      }
      if (big && lv >= 9) {
        // vách kính khu tắm đứng
        rect(c, door + 10, base - hgt - 36, 38, 34, 'rgba(196,226,228,0.45)');
        for (const x of [door + 9, door + 48]) rect(c, x, base - hgt - 38, 3, 37, P.steel.m);
        rect(c, door + 9, base - hgt - 39, 42, 3, P.steel.m);
        stroke(c, door + 15, base - hgt - 10, door + 32, base - hgt - 30, 'rgba(252,248,238,0.85)', 2);
      }
    },
  };
}

function privateLaundryBg(c: Ctx, m: Map2, u: number, w: number, d: number, lv: number, grade: GradeId) {
  // khung cửa lô gia mở ra trời
  const x = m.x(u), W = m.x(u + w) - x;
  const top = 20, H = 72;
  panel(c, x + 3, top - 4, W - 6, H + 8, P.steel, 4);
  rect(c, x + 7, top, W - 14, H, '#CBE5E4');
  rect(c, x + 7, top + H - 24, W - 14, 24, '#B7D4AE');
  for (let i = 0; i < 3; i++) oval(c, x + 16 + i * ((W - 32) / 2), top + H - 18, 9, 9, i % 2 ? P.leaf : P.green);
  ellipse(c, x + W - 28, top + 16, 11, 5, '#F4FBF8');
  if (lv >= (grade === 'medium' ? 5 : 4)) {
    rect(c, x + W / 2 - 1, top, 3, H, P.steel.m);
    stroke(c, x + 12, top + 40, x + 28, top + 10, '#F4FBF8', 2);
    panel(c, x, top - 13, W, 11, P.metal, 2);
    for (let i = x + 6; i < x + W - 6; i += 10) vline(c, i, top - 12, 9, P.metal.d);
  }
  // lan can
  rect(c, x + 6, top + H - 22, W - 12, 3, P.steel.o);
  for (let i = x + 11; i < x + W - 8; i += 9) rect(c, i, top + H - 20, 2, 20, P.steel.m);
  if (lv >= 10) for (let i = x + 10; i < x + W - 14; i += 17) oval(c, i + 4, top + H - 19, 7, 4, P.leaf);
  paintFloor(c, m.X0 + u * 2, m.X0 + (u + w) * 2, WALL, mapV(d), lv >= 8 ? 'wet' : 'tile');
}

// ---------------- Bố cục theo hạng và cấp ----------------
interface Ctx2 {
  items: Item[];
  spots: Spot[];
  lamps: RoomLayout['lamps'];
  wall: Decor[];
  rugs: Decor[];
}

interface PutExtra { lift?: number; sort?: number }
const put = (L: Ctx2, sprite: Sprite, u: number, v: number, extra: PutExtra = {}) =>
  L.items.push({
    sprite, u: u * 2, v: mapV(v),
    lift: extra.lift ? Math.round(extra.lift * 1.85) : undefined,
    sort: extra.sort !== undefined ? (extra.lift ? mapV(v) + extra.sort : mapV(extra.sort)) : undefined,
  });
const spot = (L: Ctx2, kind: Spot['kind'], u: number, v: number, lift?: number) =>
  // người không đứng sát mép trước, kẻo bị tường thấp che mất chân
  L.spots.push({ kind, u: u * 2, v: Math.min(mapV(v), DEPTH - FW - 14), lift: lift ? Math.round(lift * 1.85) : undefined });
const rug = (L: Ctx2, u: number, v: number, w: number, h: number, r: Ramp) =>
  L.rugs.push((c, m) => {
    const va = mapV(v), vb = mapV(v + h);
    const quad = (inset: number, color: string) =>
      poly(c, [
        [m.fx(u + inset, va), WALL + va + inset * 1.6], [m.fx(u + w - inset, va), WALL + va + inset * 1.6],
        [m.fx(u + w - inset, vb), WALL + vb - inset * 1.6], [m.fx(u + inset, vb), WALL + vb - inset * 1.6],
      ], color);
    quad(0, r.o);
    quad(1, r.m);
    quad(3, r.l);
    quad(5, r.m);
    const mid = WALL + (va + vb) / 2;
    for (let i = u + 9; i < u + w - 8; i += 9) {
      const x = m.fx(i, (va + vb) / 2);
      rect(c, x - 1, mid - 3, 3, 6, r.l);
      rect(c, x - 3, mid - 1, 7, 2, r.l);
    }
  });
const onWall = (L: Ctx2, f: Decor) => L.wall.push(f);
const lampAt = (L: Ctx2, u: number, y: number, r: number) =>
  L.lamps.push({ u: u * 2, y: y < 72 ? mapY(y) : WALL + mapV(y - 72), r: r * 2 });

function loft(L: Ctx2, u: number, w: number, lv: number) {
  onWall(L, (c, m) => {
    const hgt = 60, d = mapV(34);
    const x0 = m.x(u), x1 = m.x(u + w);
    const f0 = m.fx(u, d), f1 = m.fx(u + w, d);
    // bóng đổ dưới gác
    poly(c, [[x0, WALL], [x1, WALL], [f1, WALL + d], [f0, WALL + d]], 'rgba(90,52,30,0.2)');
    for (const x of [f0 + 3, f1 - 9]) { panel(c, x, WALL + d - hgt, 7, hgt, P.steel, 2); }
    // mặt gác
    poly(c, [[x0, WALL - hgt], [x1, WALL - hgt], [f1, WALL - hgt + d], [f0, WALL - hgt + d]], P.woodPale.m);
    for (let i = u + 8; i < u + w; i += 10) line(c, m.x(i), WALL - hgt, m.fx(i, d), WALL - hgt + d - 1, P.woodPale.d);
    panel(c, f0, WALL - hgt + d, f1 - f0, 12, P.wood, 2);
    // thang sắt áp tường
    const lx = f1 - 30;
    for (const x of [lx, lx + 20]) stroke(c, x, WALL - hgt + d - 8, x + 6, WALL + d + 8, P.steel.o, 3);
    for (let y = WALL - hgt + d + 4; y < WALL + d + 6; y += 11) rect(c, lx + 2, y, 24, 3, P.steel.m);
    // lan can
    rect(c, x0, WALL - hgt - 17, x1 - x0 - 34, 4, P.steel.o);
    for (let x = x0 + 3; x < x1 - 36; x += 15) rect(c, x, WALL - hgt - 14, 3, 15, P.steel.m);
    if (lv >= 9) {
      rect(c, x0, WALL - hgt - 54, x1 - x0, 4, P.woodDark.d);
      rrect(c, x0, WALL - hgt - 50, 20, 56, P.plum.o, 6);
      rrect(c, x0 + 1, WALL - hgt - 49, 18, 54, P.plum.m, 5);
      for (const k of [5, 12]) rect(c, x0 + k, WALL - hgt - 46, 3, 48, P.plum.l);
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
  if (!lofted) onWall(L, (c, m) => windowPane(c, m, plus ? 56 : 18, 24, plus ? 24 : 18, 24, lv >= 8 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 8));
  // chỗ ngủ
  if (lofted) {
    const lw = Math.min(zone, plus ? 68 : 38);
    loft(L, SIDE + 1, lw, lv);
    put(L, F.bed(Math.min(bw, lw - 6), 'thick', lv >= 10 ? P.mustard : P.blue), SIDE + 3, 30, { lift: 32, sort: 1 });
    spot(L, 'bed', SIDE + 3 + bw / 2, 30, 32);
    if (lv >= 9) { put(L, F.nightstand(true), SIDE + lw - 17, 22, { lift: 34, sort: 2 }); lampAt(L, SIDE + lw - 10, 72 - 34 - 20, 22); }
  } else if (lv >= 4 || (plus && lv >= 1)) {
    put(L, F.bed(bw, 'iron', lv >= 2 ? P.blue : P.sage), SIDE + 2, 50);
    spot(L, 'bed', SIDE + 2 + bw / 2, 42);
  } else {
    put(L, F.mattress(bw), SIDE + 2, 44);
    spot(L, 'bed', SIDE + 2 + bw / 2, 36);
  }
  // bàn làm việc
  if (lofted) {
    const du = SIDE + 4;
    const dw = plus ? 44 : 26;
    put(L, F.desk(dw, { k: true, lamp: true, laptop: lv >= 7 }), du, 40);
    put(L, F.chair(lv >= 8 ? 'cushion' : 'wood'), du + dw / 2 - 7, 53);
    spot(L, 'desk', du + dw / 2, 50);
    lampAt(L, du + 10, 72 + 14, 16);
  } else if (lv >= 3) {
    put(L, F.desk(plus ? 36 : 24, { lamp: true }), SIDE + 2, 74);
    put(L, F.chair('plastic'), SIDE + 8, 86);
    spot(L, 'desk', SIDE + 15, 83);
    lampAt(L, SIDE + 10, 72 + 48, 16);
  } else if (plus) {
    put(L, F.desk(26, {}), SIDE + 2, 76);
    put(L, F.chair('plastic'), SIDE + 8, 88);
    spot(L, 'desk', SIDE + 15, 85);
  } else {
    put(L, F.lowTable(), SIDE + 6, 74);
    spot(L, 'desk', SIDE + 17, 84);
  }
  // tủ
  const wu = plus ? SIDE + 40 : SIDE + 30;
  const wv = plus ? (lofted ? 66 : 28) : lofted ? 26 : 22;
  if (lv >= (plus ? 6 : 7)) put(L, F.wardrobe(plus ? 26 : 18, false), plus && lofted ? SIDE + 56 : wu, wv, { sort: plus ? wv : 16 });
  else if (lv >= 2) put(L, F.fabricWardrobe(plus ? 24 : 18), plus && lofted ? SIDE + 58 : wu, wv, { sort: plus ? wv : 16 });
  else onWall(L, (c, m) => hooks(c, m, plus ? 92 : 40));
  // bếp dọc vách WC
  const ku = wcX - (plus ? 2 : 0);
  if (lv >= 3 || plus) {
    put(L, F.kitchen(plus ? 44 : 30, {
      stove: lv >= (plus ? 5 : 6) ? 'induction' : lv >= 3 ? 'gas' : 'none',
      rice: lv >= 3, sink: lv >= 3 && plus, upper: lv >= 9, micro: lv >= 9 && plus, tile: lv >= 3,
    }), ku, wcD + 28);
    spot(L, 'kitchen', ku + 14, wcD + 40);
    if (lv >= 9 && !plus) put(L, F.kitchen(16, { stove: 'none', micro: false, rice: true }), ku - 16, wcD + 28);
  }
  if (lv >= 3) put(L, F.waterJug(), W - SIDE - 12, wcD + 48);
  if (lv >= 7) put(L, F.fridge(plus && lv >= 6 ? 'two' : 'mini'), W - SIDE - (plus ? 32 : 29), wcD + 52);
  else if (plus && lv >= 6) put(L, F.fridge('two'), W - SIDE - 32, wcD + 52);
  put(L, F.laundryBasket(lv >= 7), wcX - 13, wcD + 6);
  // quạt
  if (lv <= 3) put(L, F.boxFan(), plus ? 54 : 38, 60);
  else if (lv === 4 && plus) put(L, F.standFan(), 60, 62);
  else if (lv < (plus ? 5 : 6)) onWall(L, (c, m) => {
    const x = m.x(plus ? 100 : 44);
    oval(c, x, 38, 14, 13, P.metal);
    ellipse(c, x, 38, 10, 9, P.blue.l);
    line(c, x - 9, 38, x + 9, 38, P.metal.d);
    line(c, x, 29, x, 47, P.metal.d);
    oval(c, x, 38, 3, 3, P.steel);
  });
  // đèn và thiết bị tường
  onWall(L, (c, m) => tube(c, m, plus ? 30 : 16, 7, plus ? 34 : 22));
  lampAt(L, plus ? 48 : 28, 12, 44);
  if (lv >= (plus ? 5 : 6)) onWall(L, (c, m) => aircon(c, m, plus ? 88 : 46, lofted ? 10 : 14));
  if (lv >= 4 && !lofted) onWall(L, (c, m) => wallShelf(c, m, plus ? 24 : 44, 24));
  if (lv >= 7) onWall(L, (c, m) => router(c, m, W - SIDE - 14));
  if (lv >= 8) {
    onWall(L, (c, m) => pegboard(c, m, plus ? 96 : 52, lofted ? 34 : 36));
    rug(L, SIDE + 14, 58, plus ? 48 : 30, 26, plus ? P.red : P.mustard);
    onWall(L, (c, m) => mirror(c, m));
  }
  if (lv >= 10) { onWall(L, (c, m) => fairyLights(c, m, SIDE + 2, plus ? 60 : 34)); lampAt(L, SIDE + 24, 16, 24); }
  if (lv >= 2) put(L, F.trashBin(), W - SIDE - 12, 90);
  if (plus && lv >= 7) { put(L, F.armchair(), 56, 84); put(L, F.coffeeTable(18), 82, 88); spot(L, 'sofa', 67, 86); }
  if (plus && lv >= 9) put(L, F.foldTable(), 90, 94);
  if (!plus && lv >= 9) put(L, F.foldTable(), 46, 90);
  if (lv >= 8) put(L, F.plant(1), W - SIDE - 30, 92);
  spot(L, 'idle', W * 0.45, 72);
  spot(L, 'wc', wcX + 24, wcD - 10);
}

function mediumRoom(L: Ctx2, lv: number) {
  onWall(L, (c, m) => windowPane(c, m, 42, 22, 24, 28, lv >= 7 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 7));
  put(L, F.bed(42, lv >= 6 ? 'wood' : 'iron', lv >= 8 ? P.mustard : P.blue), 32, 50);
  spot(L, 'bed', 52, 42);
  put(L, lv >= 3 ? F.wardrobe(22, lv >= 9) : F.fabricWardrobe(22), SIDE + 1, 26);
  if (lv >= 3) {
    put(L, F.desk(40, { lamp: true, laptop: lv >= 7 }), SIDE + 2, 78);
    put(L, F.chair(lv >= 10 ? 'ergo' : 'wood'), SIDE + 5, 92);
    put(L, F.chair('wood'), SIDE + 25, 92);
    lampAt(L, SIDE + 8, 72 + 56, 18);
  } else {
    put(L, F.desk(28, {}), SIDE + 4, 78);
    put(L, F.chair('plastic'), SIDE + 4, 92);
    put(L, F.chair('plastic'), SIDE + 22, 92);
  }
  spot(L, 'desk', SIDE + 14, 89);
  put(L, F.kitchen(40, {
    stove: lv >= 4 ? 'induction' : 'gas', rice: lv >= 2, sink: true, upper: lv >= 9, hood: lv >= 9, micro: lv >= 9, tile: lv >= 2,
  }), 138, 70);
  spot(L, 'kitchen', 154, 82);
  if (lv >= 2) put(L, F.waterJug(), 170, 84);
  if (lv >= 4) {
    put(L, F.fridge('two'), 162, 95);
    put(L, F.diningTable(36, 2), 112, 92);
  }
  if (lv >= 6) {
    rug(L, 70, 52, 50, 36, P.red);
    put(L, F.coffeeTable(24), 82, 68);
    put(L, F.sofa(42, lv >= 8 ? P.sage : P.blue), 70, 94);
    spot(L, 'sofa', 92, 84);
  } else put(L, F.standFan(), 76, 64);
  if (lv >= 7) onWall(L, (c, m) => wallTv(c, m, 74, 20, 26));
  if (lv >= 8) {
    put(L, F.floorLamp(), 64, 62);
    lampAt(L, 70, 72 + 28, 24);
    put(L, F.bookshelf(16, 40), 80, 12);
    onWall(L, (c, m) => { slatPanel(c, m, 30, 48); windowPane(c, m, 42, 22, 24, 28, 'double', true); painting(c, m, 16, 12); });
  }
  if (lv >= 9) put(L, F.partition('slat', 30), 72, 42, { sort: 40 });
  if (lv >= 10) { put(L, F.airPurifier(), 102, 52); onWall(L, (c, m) => ledStrip(c, m, LAMP)); }
  if (lv >= 3) onWall(L, (c, m) => mirror(c, m));
  if (lv >= 5) onWall(L, (c, m) => aircon(c, m, 102, 6));
  onWall(L, (c, m) => tube(c, m, 34, 6, 32));
  lampAt(L, 50, 12, 50);
  lampAt(L, 150, 14, 36);
  if (lv >= 7) put(L, F.plant(2), 116, 56);
}

function mediumLargeRoom(L: Ctx2, lv: number) {
  onWall(L, (c, m) => windowPane(c, m, 36, 22, 26, 28, lv >= 6 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 10));
  put(L, F.bed(44, lv >= 5 ? 'wood' : 'iron', lv >= 10 ? P.mustard : P.sage), 30, 50);
  spot(L, 'bed', 52, 42);
  put(L, lv >= 2 ? F.wardrobe(22, lv >= 10) : F.fabricWardrobe(22), SIDE + 1, 28);
  if (lv >= 9) put(L, F.nightstand(true), 76, 26);
  if (lv >= 8) {
    put(L, F.officeTableL(46), 118, 66, { sort: 62 });
    put(L, F.chair('ergo'), 128, 78);
    spot(L, 'desk', 136, 75);
  } else {
    put(L, F.desk(34, { lamp: lv >= 4, laptop: lv >= 4 }), 120, 60);
    put(L, F.chair('wood'), 130, 73);
    spot(L, 'desk', 137, 70);
  }
  if (lv >= 4) lampAt(L, 128, 72 + 36, 20);
  put(L, F.kitchen(52, {
    stove: lv >= 3 ? 'induction' : 'gas', rice: true, sink: true, upper: lv >= 6, hood: lv >= 6, micro: lv >= 6, tile: true,
  }), 176, 72);
  spot(L, 'kitchen', 196, 84);
  if (lv >= 3) put(L, F.fridge('two'), 210, 95);
  if (lv >= 2) put(L, F.waterJug(), 196, 90);
  put(L, F.diningTable(lv >= 3 ? 46 : 36, lv >= 3 ? 4 : 2), 150, 94);
  spot(L, 'idle', 140, 88);
  if (lv >= 5) {
    rug(L, 84, 50, 60, 40, P.navy);
    onWall(L, (c, m) => wallTv(c, m, 92, 20, 32));
    put(L, F.coffeeTable(28), 96, 68);
    put(L, F.sofa(50, lv >= 8 ? P.mustard : P.blue), 84, 94);
    spot(L, 'sofa', 110, 84);
  } else put(L, F.standFan(), 92, 64);
  if (lv >= 7) {
    put(L, F.partition('slat', 34), 78, 48, { sort: 44 });
    put(L, F.floorLamp(), 138, 92);
    lampAt(L, 144, 72 + 56, 24);
    put(L, F.plant(2), SIDE + 48, 93);
    put(L, F.plant(1), 84, 32);
  }
  if (lv >= 9) {
    onWall(L, (c, m) => { slatPanel(c, m, 24, 50); windowPane(c, m, 36, 22, 26, 28, 'double', true); slatPanel(c, m, 88, 42); wallTv(c, m, 92, 20, 32); });
    put(L, F.airPurifier(), 74, 78);
  }
  if (lv >= 10) {
    put(L, F.coffeeCorner(), 66, 18);
    put(L, F.plant(2), 142, 22);
    onWall(L, (c, m) => ledStrip(c, m, GOLD));
  }
  if (lv >= 2) onWall(L, (c, m) => mirror(c, m));
  if (lv >= 4) onWall(L, (c, m) => aircon(c, m, 60, 6));
  onWall(L, (c, m) => tube(c, m, 110, 6, 28));
  lampAt(L, 50, 14, 44);
  lampAt(L, 124, 12, 50);
}

function largeRoom(L: Ctx2, lv: number) {
  onWall(L, (c, m) => windowPane(c, m, 40, 22, 26, 28, lv >= 7 ? 'double' : lv >= 2 ? 'thin' : 'none', lv >= 8));
  put(L, F.bed(46, 'wood', lv >= 10 ? P.plum : lv >= 7 ? P.mustard : P.pink), 30, 52);
  spot(L, 'bed', 52, 44);
  put(L, F.wardrobe(24, lv >= 9), SIDE + 1, 28);
  if (lv >= 7) { put(L, F.nightstand(true), 78, 34); put(L, F.nightstand(true), SIDE + 6, 60); lampAt(L, 84, 72 + 20, 20); }
  if (lv >= 5) {
    put(L, F.officeTableL(46), SIDE + 3, 84, { sort: 80 });
    put(L, F.chair(lv >= 9 ? 'ergo' : 'cushion'), SIDE + 12, 93);
    put(L, F.bookshelf(18, 44), SIDE + 52, 90);
    spot(L, 'desk', SIDE + 19, 90);
    lampAt(L, SIDE + 10, 72 + 58, 18);
  } else {
    put(L, F.desk(32, { lamp: true }), SIDE + 4, 82);
    put(L, F.chair('wood'), SIDE + 12, 93);
    spot(L, 'desk', SIDE + 19, 90);
  }
  if (lv >= 6) put(L, F.partition(lv >= 9 ? 'glass' : 'shelf', 40), 92, 50, { sort: 48 });
  if (lv >= 4) {
    rug(L, 102, 40, 68, 48, lv >= 8 ? P.plum : P.red);
    onWall(L, (c, m) => wallTv(c, m, lv >= 9 ? 112 : 118, 18, lv >= 9 ? 48 : 36));
    put(L, F.tvStand(48), 112, 12, { sort: 8 });
    put(L, F.coffeeTable(30), 122, 60);
    put(L, F.sofa(62, lv >= 10 ? P.cream : lv >= 7 ? P.sage : P.blue, true), 102, 93);
    spot(L, 'sofa', 130, 82);
  } else {
    put(L, F.coffeeTable(26), 122, 60);
    put(L, F.standFan(), 104, 58);
    put(L, F.chair('plastic'), 128, 80);
    spot(L, 'sofa', 135, 77);
  }
  put(L, F.kitchen(50, {
    stove: lv >= 2 ? 'induction' : 'gas', rice: lv >= 2, sink: true, upper: lv >= 3, hood: lv >= 6, micro: lv >= 6, tile: true,
  }), 230, 72);
  put(L, F.kitchen(22, { stove: 'none', tile: true, rice: false }), 256, 94);
  spot(L, 'kitchen', 250, 84);
  if (lv >= 2) put(L, F.fridge(lv >= 10 ? 'big' : 'two'), lv >= 10 ? 204 : 208, 70);
  put(L, F.diningTable(50, lv >= 3 ? 4 : 2), 180, 94);
  spot(L, 'idle', 190, 70);
  if (lv >= 6) put(L, F.dispenser(), 196, 56);
  if (lv >= 7) {
    onWall(L, (c, m) => { slatPanel(c, m, 24, 58); windowPane(c, m, 40, 22, 26, 28, 'double', lv >= 8); slatPanel(c, m, 106, 62); wallTv(c, m, lv >= 9 ? 112 : 118, 18, lv >= 9 ? 48 : 36); painting(c, m, 82, 20); });
    onWall(L, (c, m) => {
      const x = m.x(200);
      vline(c, x, 0, 36, P.steel.d);
      panel(c, x - 16, 34, 33, 17, P.mustard, 7);
      rect(c, x - 10, 51, 21, 4, LAMP);
    });
    lampAt(L, 200, 34, 34);
    put(L, F.plant(2), 166, 28);
  }
  if (lv >= 8) { put(L, F.plant(3), 88, 93); put(L, F.plant(1), 172, 56); }
  if (lv >= 9) { put(L, F.speaker(), 104, 16); put(L, F.speaker(), 162, 16); put(L, F.airPurifier(), 176, 32); }
  if (lv >= 10) {
    put(L, F.coffeeCorner(), 170, 18, { sort: 9 });
    put(L, F.dishwasher(), 190, 70);
    onWall(L, (c, m) => ledStrip(c, m, GOLD));
  }
  if (lv >= 2) onWall(L, (c, m) => mirror(c, m));
  if (lv >= 3) onWall(L, (c, m) => aircon(c, m, 72, 6));
  onWall(L, (c, m) => tube(c, m, 128, 6, 32));
  lampAt(L, 50, 14, 46);
  lampAt(L, 140, 14, 54);
  lampAt(L, 250, 30, 30);
}

function privateLaundry(L: Ctx2, grade: GradeId, lv: number, x: number, w: number, occupied: boolean, rainy: boolean) {
  const washerAt = grade === 'medium' ? 4 : grade === 'mediumLarge' ? 3 : 2;
  const frontAt = grade === 'medium' ? 7 : grade === 'mediumLarge' ? 6 : 5;
  const dryerAt = grade === 'medium' ? 10 : grade === 'mediumLarge' ? 9 : 8;
  if (lv >= washerAt) put(L, F.washer(lv >= frontAt ? 'front' : 'top', lv >= dryerAt, 0), x + w - 22, 16);
  else put(L, F.handBasin(), x + w - 21, 16);
  if (lv >= (grade === 'large' ? 2 : washerAt)) put(L, F.shelfUnit(14), x + 3, 8, { sort: 4 });
  const smart = lv >= (grade === 'large' ? 4 : 6);
  const double = lv >= (grade === 'medium' ? 2 : 1);
  put(L, F.dryingRack(w - 8, { kind: smart ? 'smart' : double ? 'double' : 'pole', full: occupied, seed: lv, wet: rainy && lv < (grade === 'medium' ? 5 : 4) }), x + 4, 40);
  spot(L, 'laundry', x + w / 2, 50);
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
  const W = g.cells * 16; // đơn vị bố cục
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
  put(L, F.toilet(), wcX + wcW - 18, 18);
  if (lv >= 3 || big) put(L, F.washSink(), wcX + wcW - 36, 10);
  if (lv < 3 && !big) put(L, F.bucket(), wcX + 8, 22);
  L.items.push({ sprite: wcWall(wcW * 2, mapV(wcD), lv, big), u: (wcX - 2) * 2, v: mapV(wcD + 2), sort: mapV(wcD) });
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
    W: W * 2,
    wall: st.wall,
    items: L.items,
    spots: L.spots,
    lamps: L.lamps,
    bg: (c, m) => {
      const x0 = Math.round(warp(m.X0, 0)), x1 = Math.round(warp(m.X1, 0));
      paintFloor(c, m.X0, m.X1, WALL, DEPTH, st.floor, o.seed % 7);
      paintWall(c, x0, x1, 0, WALL, st.wall, lv, o.seed % 7);
      // bóng mềm sát chân tường
      poly(c, [[x0, WALL], [x1, WALL], [x1 - 4, WALL + 12], [x0 + 4, WALL + 12]], 'rgba(90,52,30,0.16)');
      rect(c, x0, WALL - 1, x1 - x0, 2, st.wall.o);
      if (st.slats && (o.grade === 'small' || o.grade === 'smallPlus')) slatPanel(c, m, SIDE + 2, wcX - SIDE - 8);
      if (big) privateLaundryBg(c, m, wcX - lw, lw, wcD - 2, lv, o.grade);
      wcBackground(c, m, wcX, W - wcX, wcD, o.grade, lv);
      L.wall.forEach((f) => f(c, m));
      L.rugs.forEach((f) => f(c, m));
      // nẹp kem trên đỉnh tường sau
      rect(c, x0, 0, x1 - x0, 7, '#FBEFD0');
      rect(c, x0, 0, x1 - x0, 1, INK);
      rect(c, x0, 7, x1 - x0, 1, st.wall.o);
    },
  };
  layoutCache.set(key, layout);
  return layout;
}

/** Ô sàn trống chờ xây */
export function emptySlot(c: Ctx, m: Map2) {
  const { X0, X1 } = m;
  const x0 = Math.round(warp(X0, 0)), x1 = Math.round(warp(X1, 0));
  paintFloor(c, X0, X1, WALL, DEPTH, 'rough', 3);
  // tường bao thấp, phía sau còn trống
  rect(c, x0, WALL - 30, x1 - x0, 30, P.block.m);
  rect(c, x0, WALL - 34, x1 - x0, 5, '#FBEFD0');
  hline(c, x0, WALL - 35, x1 - x0, INK);
  for (let x = x0 + 4; x < x1; x += 22) vline(c, x, WALL - 29, 29, P.block.d);
  for (let x = x0 + 24; x < x1 - 14; x += 46) {
    rect(c, x, 24, 5, WALL - 58, P.clay.o);
    rect(c, x + 1, 24, 2, WALL - 58, P.clay.l);
  }
  rect(c, x0 + 20, 44, x1 - x0 - 40, 5, P.wood.o);
  rect(c, x0 + 20, 45, x1 - x0 - 40, 3, P.wood.l);
  for (let x = X0 + 16; x < X1 - 26; x += 26) {
    for (const v of [20, DEPTH - 30]) rect(c, warp(x, v), WALL + v, 14, 3, P.white.m);
  }
  // vật liệu xây dựng
  const mid = (X0 + X1) / 2;
  for (let i = 0; i < 6; i++) block(c, Math.round(warp(X0 + 26 + (i % 3) * 20 + (i > 2 ? 9 : 0), 90)), WALL + 98 - (i > 2 ? 12 : 0), 20, 9, 10, P.brick, 2);
  block(c, Math.round(warp(mid + 14, 140)), WALL + 146, 46, 16, 22, P.cement, 7);
  text(c, 'XI MĂNG', Math.round(warp(mid + 14, 140)) + 10, WALL + 130, P.cement.o);
  poly(c, [[warp(mid - 40, 150), WALL + 158], [warp(mid - 4, 150), WALL + 158], [warp(mid - 22, 130), WALL + 130]], P.mustard.d);
}

export interface FrontOpts {
  code: string;
  level: number;
  occupied: boolean;
  label?: string;
  lit?: boolean;
}

/** Vị trí giữa cửa ra hành lang, tính từ mép trái phòng */
export const doorU = (cells: number) => Math.round(cells * CELL * 0.45);

/** Tường trước thấp có cửa, cửa sổ lá sách; thảm, kệ dép ngoài hành lang */
export function frontWall(c: Ctx, X0: number, X1: number, o: FrontOpts) {
  const W = X1 - X0;
  const top = WALL + DEPTH - FW, base = WALL + DEPTH;
  rect(c, X0, top, W, FW, '#F9E7B8');
  rect(c, X0, base - 24, W, 24, '#EFC97F');
  rect(c, X0, base - 24, W, 2, '#D9AC62');
  if (o.level === 1) for (let i = 0; i < W / 40; i++) rrect(c, X0 + 8 + ((i * 71) % (W - 24)), base - 19 + (i % 3) * 4, 10, 4, '#D9AC62', 2);
  rect(c, X0, base - 3, W, 3, '#B9884E');
  // nóc tường
  rect(c, X0, top - 8, W, 8, '#FDF1D2');
  hline(c, X0, top - 9, W, INK);
  hline(c, X0, top, W, INK);
  hline(c, X0, base, W, INK);

  const du = X0 + Math.round(W * 0.45);
  // cửa gỗ
  const dw = 46, dh = 46;
  panel(c, du - dw / 2 - 3, base - dh - 3, dw + 6, dh + 3, P.woodPale, 2);
  panel(c, du - dw / 2, base - dh, dw, dh, P.woodDark, 2);
  for (const [y, h] of [[base - dh + 15, 11], [base - dh + 30, 13]]) {
    rect(c, du - 16, y, 32, h, P.woodDark.d);
    rect(c, du - 15, y + 1, 31, h - 2, P.wood.d);
    rect(c, du - 15, y + h - 2, 31, 1, P.wood.m);
  }
  rect(c, du + 12, base - 20, 7, 3, GOLD);
  rect(c, du - textWidth(o.code), base - dh + 4, textWidth(o.code) * 2 + 2, 11, P.cream.m);
  text(c, o.code, du - textWidth(o.code) + 1, base - dh + 5, P.woodDark.o, 2);
  // cửa sổ
  const windows = W > 360 ? [X0 + 40, du + 62, X1 - 100] : W > 240 ? [X0 + 24, du + 56] : [du + 40];
  for (const wx of windows) {
    if (wx + 50 > X1 - 12 || (wx < du + 30 && wx + 48 > du - 30)) continue;
    panel(c, wx, base - 45, 48, 29, P.white, 2);
    rect(c, wx + 4, base - 42, 40, 22, o.lit ? '#F9DB84' : '#9FBDB8');
    for (let y = base - 39; y < base - 22; y += 5) rect(c, wx + 4, y, 40, 2, o.lit ? '#EDBB55' : '#77999A');
    for (const k of [17, 30]) rect(c, wx + k, base - 42, 2, 22, P.white.m);
    rect(c, wx - 2, base - 17, 52, 4, P.white.d);
  }
  // công tắc
  panel(c, du + dw / 2 + 7, base - 30, 8, 10, P.white, 1);
  if (o.label) {
    const tw = textWidth(o.label) * 2 + 14;
    const lx = Math.round((X0 + X1 - tw) / 2);
    panel(c, lx, top - 26, tw, 20, P.mustard, 4);
    text(c, o.label, lx + 7, top - 21, P.woodDark.o, 2);
  }
  // thảm chùi chân
  const mat = [P.clay, P.green, P.blue, P.mustard, P.plum][Math.floor(X0 / CELL) % 5];
  panel(c, du - 27, base + 5, 54, 17, mat, 3);
  for (let x = du - 21; x < du + 22; x += 7) rect(c, x, base + 9, 3, 9, mat.d);
  if (o.occupied) {
    if (o.level >= 2 && W > 180) {
      const rx = Math.min(X1 - 62, du + 40);
      block(c, rx, base + 26, 46, 8, 22, P.woodPale, 2);
      rect(c, rx + 2, base + 15, 42, 2, P.woodPale.o);
      [P.navy, P.red, P.woodDark, P.white].forEach((r, i) => {
        panel(c, rx + 4 + i * 10, base - 2, 9, 6, r, 2);
        panel(c, rx + 4 + i * 10, base + 18, 9, 6, [P.green, P.pink, P.steel, P.mustard][i], 2);
      });
    }
    // dép để trước cửa
    const slip = [P.mustard, P.red, P.blue, P.white][Math.floor(X0 / CELL) % 4];
    for (const k of [0, 10]) { panel(c, du - 46 + k, base + 8, 8, 15, slip, 4); rect(c, du - 44 + k, base + 12, 4, 2, slip.o); }
  }
}

