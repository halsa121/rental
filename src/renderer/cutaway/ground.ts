/** Tầng Trệt: sảnh cầu thang (96px), nhà để xe (480px), khu tập kết rác (96px), cổng và mặt tiền */
import { BUILDING_CELLS, TILE } from '../../data/config';
import { GOLD, INK, LAMP, LED_GREEN, P, YELLOW_WARN, type Ramp } from '../palette';
import { box, dot, ellipse, frame, hline, line, poly, rect, slab, vline, type Ctx } from '../pixel';
import { text, textWidth } from '../font';
import { WALL, paintFloor } from './room';
import { stairs } from './laundry';

export const G_DEPTH = 128;
export const FRONT = 46;
export const ROAD = 32;
export const G_HEIGHT = WALL + G_DEPTH + FRONT + ROAD;
export const G_WIDTH = BUILDING_CELLS * TILE;
export const PARK_X = 96;
export const TRASH_X = 576;
export const GATE_U = { from: 44, to: 116 };
export const FENCE_V = 146;

export function groundBg(c: Ctx, gate: number, parking: number, trash: number, night: boolean) {
  // tường sau
  const wall = parking >= 2 ? P.cream : P.lime;
  rect(c, 0, 0, G_WIDTH, WALL, wall.m);
  rect(c, 0, 0, G_WIDTH, 6, P.block.d);
  rect(c, 0, WALL - 14, G_WIDTH, 14, parking >= 7 ? P.white.m : wall.d);
  if (parking >= 7) hline(c, PARK_X, WALL - 14, 480, YELLOW_WARN);
  if (parking === 1) for (let i = 0; i < 22; i++) rect(c, 110 + ((i * 97) % 440), 16 + ((i * 31) % 36), 9 + (i % 6), 3, P.lime.d);

  // nền nhà xe
  const floor = parking >= 7 ? 'epoxy' : parking >= 5 ? 'wet' : 'cement';
  paintFloor(c, PARK_X, WALL, 480, G_DEPTH, floor, parking === 1 ? 5 : 2);
  if (parking >= 10) rect(c, PARK_X, WALL + 50, 480, 34, '#8F9AAB');
  if (parking >= 3) {
    for (let x = PARK_X + 4; x < TRASH_X - 6; x += 18.8) {
      rect(c, x, WALL + 4, 1, 40, P.white.l);
      rect(c, x, WALL + 84, 1, 40, P.white.l);
    }
    for (let x = PARK_X + 8; x < TRASH_X - 8; x += 12) rect(c, x, WALL + 64, 7, 1, parking >= 7 ? YELLOW_WARN : P.white.d);
  }
  if (parking >= 7) for (const ax of [PARK_X + 80, PARK_X + 270, PARK_X + 420]) poly(c, [[ax, WALL + 72], [ax + 14, WALL + 72], [ax + 14, WALL + 68], [ax + 24, WALL + 74], [ax + 14, WALL + 80], [ax + 14, WALL + 76], [ax, WALL + 76]], P.white.l);
  if (parking >= 10) for (let i = 0; i < 10; i++) text(c, String(101 + i), PARK_X + 8 + i * 47, WALL + 46, P.white.l);
  if (parking >= 9) for (let x = PARK_X + 7; x < TRASH_X - 16; x += 18.8) for (const v of [8, 86]) { rect(c, x, WALL + v, 12, 3, INK); for (let k = 0; k < 12; k += 4) rect(c, x + k, WALL + v, 2, 3, YELLOW_WARN); }

  // đèn tuýp
  const lamps = parking === 1 ? [PARK_X + 230] : [PARK_X + 70, PARK_X + 230, PARK_X + 390];
  for (const x of lamps) { rect(c, x, 8, 34, 4, P.metal.d); rect(c, x + 2, 9, 30, 2, parking === 1 ? P.mustard.l : LAMP); }
  if (parking >= 10) { rect(c, PARK_X, 3, 480, 2, LAMP); }

  // móc áo mưa
  if (parking >= 2 && parking < 8) for (let i = 0; i < 5; i++) { const x = PARK_X + 130 + i * 20; dot(c, x + 3, 22, P.steel.o); poly(c, [[x + 1, 24], [x + 7, 24], [x + 10, 42], [x - 2, 42]], [P.blue.m, P.sage.m, P.plum.m, P.mustard.m, P.pink.m][i]); }
  // locker
  if (parking >= 8) for (let i = 0; i < 12; i++) { slab(c, PARK_X + 110 + i * 14, 20, 14, 24, i % 2 ? P.blue : P.navy); dot(c, PARK_X + 120 + i * 14, 32, GOLD); }
  // kệ mũ bảo hiểm
  if (parking >= 4) {
    const x = PARK_X + 16;
    for (let k = 0; k < 3; k++) { rect(c, x, 34 + k * 12, 44, 2, P.steel.m); for (let i = 0; i < 3; i++) { const r = [P.red, P.navy, P.mustard][(i + k) % 3]; ellipse(c, x + 8 + i * 14, 30 + k * 12, 5, 4, r.m); rect(c, x + 4 + i * 14, 32 + k * 12, 9, 1, r.o); } }
  }
  // gương cầu lồi
  if (parking >= 3) { ellipse(c, PARK_X + 192 + 3, 18, 7, 7, P.metal.d); ellipse(c, PARK_X + 192 + 3, 18, 5, 5, '#CFE7EA'); }
  // camera nhà xe
  if (parking >= 5) for (const x of [PARK_X + 74, PARK_X + 440]) camera(c, x, 14);
  // trạm sạc
  if (parking >= 6) {
    const x = PARK_X + 300;
    slab(c, x, 24, 84, 30, P.green);
    text(c, 'SẠC XE ĐIỆN', x + 20, 30, P.white.l);
    for (let i = 0; i < (parking >= 10 ? 5 : 4); i++) { slab(c, x + 6 + i * 16, 39, 10, 12, P.white); dot(c, x + 9 + i * 16, 42, i % 2 ? LED_GREEN : YELLOW_WARN); line(c, x + 11 + i * 16, 50, x + 14 + i * 16, 68, P.steel.o); }
    // quạt thông gió
    ellipse(c, x + 100, 30, 9, 9, P.metal.d); ellipse(c, x + 100, 30, 7, 7, P.steel.d); line(c, x + 95, 25, x + 105, 35, P.metal.l); line(c, x + 105, 25, x + 95, 35, P.metal.l);
  }
  // tủ chữa cháy, đầu báo khói
  if (parking >= 7) { slab(c, PARK_X + 448, 26, 24, 30, P.red); frame(c, PARK_X + 451, 29, 18, 22, P.red.l); text(c, 'PCCC', PARK_X + 453, 37, P.white.l); for (const x of [PARK_X + 160, PARK_X + 350]) { ellipse(c, x, 6, 4, 2, P.white.l); dot(c, x, 7, P.red.m); } }
  if (parking >= 9) { slab(c, PARK_X + 412, 12, 8, 8, P.red); ellipse(c, PARK_X + 416, 22, 2, 2, P.mustard.l); }

  // sảnh + cầu thang
  paintFloor(c, 36, WALL, 60, G_DEPTH, 'tile');
  rect(c, 36, 0, 60, WALL, P.peach.m);
  rect(c, 36, WALL - 10, 60, 10, P.peach.d);
  stairs(c);
  paintFloor(c, 0, WALL + 96, 36, G_DEPTH - 96, 'tile');
  slab(c, 42, 16, 34, 24, P.woodDark);
  rect(c, 45, 19, 28, 18, P.cream.l);
  text(c, 'NỘI QUY', 46, 23, P.woodDark.o);
  for (let y = 31; y < 36; y += 2) hline(c, 47, y, 24, P.cement.m);
  slab(c, 80, 18, 13, 20, P.metal);
  rect(c, 82, 22, 9, 6, INK);
  for (let i = 0; i < 4; i++) dot(c, 83 + i * 2, 24, LED_GREEN);
  if (gate >= 7) {
    slab(c, 42, 44, 46, 26, P.woodPale);
    hline(c, 43, 56, 44, P.woodPale.o);
    for (const [x, y, w] of [[46, 47, 12], [62, 49, 9], [48, 60, 14], [68, 59, 12]]) slab(c, x, y, w, 9, P.wood);
  }

  // cột chịu lực theo nhịp 6 ô
  for (let x = PARK_X; x <= TRASH_X; x += 96) {
    rect(c, x - 4, 0, 8, WALL + 4, parking >= 7 ? P.white.d : P.cement.m);
    vline(c, x - 4, 0, WALL + 4, P.cement.o);
    vline(c, x + 3, 0, WALL + 4, P.cement.o);
    vline(c, x - 3, 0, WALL + 4, P.cement.l);
    hline(c, x - 4, WALL + 4, 8, P.cement.o);
    if (parking >= 3) for (let y = WALL - 8; y < WALL + 4; y += 4) rect(c, x - 3, y, 6, 2, y % 8 ? INK : YELLOW_WARN);
    if (parking >= 4 && x > PARK_X && x < TRASH_X && (x / 96) % 2 === 0) { box(c, x - 3, 52, 6, 3, 14, P.red); rect(c, x - 1, 32, 2, 4, P.steel.o); slab(c, x - 4, 22, 9, 8, P.red); }
  }
  if (parking >= 9) { const x = TRASH_X - 24; box(c, x, WALL + 14, 12, 6, 16, P.navy); line(c, x + 6, WALL - 6, x - 6, WALL + 10, P.steel.o); dot(c, x + 6, WALL - 4, LED_GREEN); }

  trashRoomBg(c, trash);

  // mép cắt giữa nhà và mặt tiền
  hline(c, 0, WALL, G_WIDTH, INK);
  // vỉa hè + đường nhựa
  const sy = WALL + G_DEPTH;
  rect(c, 0, sy, G_WIDTH, FRONT, P.block.m);
  for (let y = sy; y < sy + FRONT; y += 10) { hline(c, 0, y, G_WIDTH, P.block.d); for (let x = ((y - sy) / 10) % 2 ? 0 : 10; x < G_WIDTH; x += 20) vline(c, x, y, 10, P.block.d); }
  rect(c, 0, sy + FRONT, G_WIDTH, 3, P.block.l);
  rect(c, 0, sy + FRONT + 3, G_WIDTH, ROAD - 3, P.asphalt.m);
  hline(c, 0, sy + FRONT + 3, G_WIDTH, P.asphalt.o);
  for (let x = 10; x < G_WIDTH; x += 46) rect(c, x, sy + FRONT + 17, 22, 2, P.white.d);
  if (gate >= 3) for (let y = 0; y < 12; y += 3) hline(c, GATE_U.from + 4, sy + 6 + y, GATE_U.to - GATE_U.from - 8, P.cement.o);
  if (night && parking >= 8) rect(c, PARK_X, WALL + 60, 480, 2, 'rgba(255,241,191,0.35)');
}

export function camera(c: Ctx, x: number, y: number) {
  rect(c, x + 3, y - 4, 2, 4, P.metal.o);
  slab(c, x, y, 12, 7, P.white);
  rect(c, x + 10, y + 2, 3, 3, INK);
}

function trashRoomBg(c: Ctx, lv: number) {
  const x = TRASH_X, w = G_WIDTH - TRASH_X;
  const wallR: Ramp = lv >= 7 ? P.tile : P.cement;
  rect(c, x, 0, w, WALL, wallR.m);
  rect(c, x, 0, w, 6, P.block.d);
  if (lv >= 7) { for (let y = 14; y < WALL; y += 9) hline(c, x, y, w, P.tile.d); for (let i = 0; i < w; i += 12) vline(c, x + i, 14, WALL - 14, P.tile.d); }
  else for (let i = 0; i < 7; i++) rect(c, x + 8 + ((i * 29) % (w - 20)), 30 + ((i * 13) % 36), 9, 4, wallR.d);
  paintFloor(c, x, WALL, w, G_DEPTH, lv >= 7 ? 'tile' : lv >= 3 ? 'wet' : 'rough', 9);
  if (lv >= 3) {
    rect(c, x + 6, WALL + 108, w - 12, 4, P.metal.o);
    for (let i = x + 8; i < x + w - 8; i += 4) vline(c, i, WALL + 108, 4, P.metal.d);
    slab(c, x + w - 14, 46, 9, 10, P.blue);
    line(c, x + w - 10, 56, x + w - 22, WALL + 4, P.green.d);
  }
  if (lv >= 4) {
    rect(c, x, 6, w, 11, '#A9B9B4');
    for (let i = 0; i < w; i += 6) vline(c, x + i, 6, 11, '#8A9D98');
    hline(c, x, 17, w, P.metal.o);
    slab(c, x + 8, 22, 44, 14, P.white);
    text(c, 'ĐẬY NẮP', x + 17, 27, P.green.d);
  }
  if (lv >= 7) { ellipse(c, x + 72, 30, 8, 8, P.metal.d); ellipse(c, x + 72, 30, 6, 6, P.steel.d); line(c, x + 68, 26, x + 76, 34, P.metal.l); line(c, x + 76, 26, x + 68, 34, P.metal.l); rect(c, x + 40, 40, 18, 3, LAMP); }
  if (lv === 2 || lv >= 3) { line(c, x + 7, 40, x + 11, WALL + 8, P.woodDark.m); poly(c, [[x + 6, WALL + 6], [x + 15, WALL + 6], [x + 18, WALL + 16], [x + 4, WALL + 16]], P.mustard.d); }
  if (lv >= 8) { slab(c, x + 56, 46, 20, 24, P.white); rect(c, x + 60, 50, 4, 7, P.blue.m); rect(c, x + 68, 52, 5, 5, P.green.m); }
  if (lv >= 9) { slab(c, x + 24, 46, 24, 20, P.wood); for (let i = 0; i < 4; i++) vline(c, x + 28 + i * 5, 49, 14, P.woodPale.l); slab(c, x + 80, 48, 12, 16, P.red); text(c, 'PIN', x + 81, 54, P.white.l); }
  // vách ngăn với nhà xe
  if (lv >= 6) {
    const r = lv >= 10 ? P.tile : P.wood;
    for (let v = -WALL; v < 70; v += 5) rect(c, x - 3, WALL + v, 7, 3, v % 10 ? r.m : r.d);
    rect(c, x - 3, 0, 2, WALL + 70, r.l);
    if (lv >= 10) { rect(c, x - 3, WALL - 30, 7, 100, 'rgba(185,217,221,0.55)'); frame(c, x - 3, WALL - 30, 7, 100, P.steel.d); }
  } else {
    rect(c, x - 4, 0, 8, WALL + 64, P.cement.m);
    vline(c, x - 4, 0, WALL + 64, P.cement.o);
    vline(c, x + 3, 0, WALL + 64, P.cement.o);
    hline(c, x - 4, WALL + 64, 8, P.cement.o);
  }
  vline(c, G_WIDTH - 1, 0, WALL + G_DEPTH, INK);
}

const bag = (c: Ctx, x: number, y: number, r: Ramp) => {
  ellipse(c, x, y - 5, 7, 5, r.o);
  ellipse(c, x, y - 5, 6, 4, r.m);
  rect(c, x - 2, y - 13, 4, 4, r.m);
  dot(c, x - 3, y - 7, r.l);
};

const bin = (c: Ctx, x: number, y: number, r: Ramp, wheels: boolean, pedal: boolean, full: boolean) => {
  if (full) bag(c, x + 9, y - 24, P.steel);
  box(c, x, y - (wheels ? 3 : 0), 18, 9, wheels ? 20 : 16, r);
  const ly = y - (wheels ? 3 : 0) - (wheels ? 20 : 16) - 9;
  slab(c, x - 1, ly - (full ? 5 : 0) - 2, 20, 7, r);
  if (wheels) { ellipse(c, x + 3, y - 2, 2, 2, INK); ellipse(c, x + 15, y - 2, 2, 2, INK); }
  if (pedal) rect(c, x + 5, y - 2, 8, 2, P.metal.o);
  rect(c, x + 7, y - 13, 4, 4, P.white.l);
};

/** Thùng và túi rác theo cấp và độ đầy 0..1 */
export function trashItems(lv: number, pct: number): { v: number; draw: (c: Ctx, ox: number, oy: number) => void }[] {
  const out: { v: number; draw: (c: Ctx, ox: number, oy: number) => void }[] = [];
  const at = (u: number, v: number, f: (c: Ctx, x: number, y: number) => void) => out.push({ v, draw: (c, ox, oy) => f(c, ox + u, oy + v) });
  const bags = (n: number) => {
    const spots = [[34, 40], [48, 46], [62, 38], [42, 56], [56, 58], [30, 62], [70, 54], [48, 70], [66, 72], [36, 80], [58, 84], [76, 78]];
    for (let i = 0; i < Math.min(n, spots.length); i++) at(spots[i][0], spots[i][1], (c, x, y) => bag(c, x, y, i % 3 === 0 ? P.blue : i % 3 === 1 ? P.steel : P.sage));
  };
  if (lv === 1) {
    bags(Math.round(pct * 12));
    if (pct > 0.8) at(50, 90, (c, x, y) => ellipse(c, x, y, 16, 3, 'rgba(90,100,60,0.4)'));
    return out;
  }
  const full = pct > 0.8;
  if (lv === 2 || lv === 3 || lv === 4) {
    at(22, 44, (c, x, y) => bin(c, x, y, P.green, false, false, pct > 0.45));
    at(48, 44, (c, x, y) => bin(c, x, y, P.green, false, false, pct > 0.7));
  } else if (lv === 5) {
    [16, 42, 68].forEach((u, i) => at(u, 46, (c, x, y) => bin(c, x, y, P.green, true, false, pct > 0.4 + i * 0.2)));
  } else {
    [P.green, P.mustard, P.metal].forEach((r, i) => at(14 + i * 26, 46, (c, x, y) => bin(c, x, y, r, lv < 8, lv >= 8, pct > 0.55 + i * 0.15)));
  }
  if (full && lv < 6) bags(Math.round((pct - 0.8) * 30));
  if (lv >= 9) at(30, 90, (c, x, y) => { box(c, x, y, 26, 8, 10, P.woodPale); for (let i = 3; i < 24; i += 6) rect(c, x + i, y - 24, 4, 7, P.wood.m); });
  if (lv >= 10) for (const u of [12, 36, 60]) at(u, 122, (c, x, y) => { box(c, x, y, 22, 5, 8, P.block); for (let i = 0; i < 4; i++) slab(c, x + 1 + i * 5, y - 20 - (i % 2) * 3, 6, 9, i % 2 ? P.leaf : P.green); });
  return out;
}

export function sideBike(c: Ctx, x: number, y: number, kind: number, flip: boolean) {
  const body = [P.red, P.navy, P.white, P.metal, P.green][kind % 5];
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (flip) c.scale(-1, 1);
  if (kind % 4 === 3) {
    // xe đạp
    for (const wx of [-10, 10]) { ellipse(c, wx, -7, 7, 7, P.asphalt.o); ellipse(c, wx, -7, 5, 5, P.block.m); }
    line(c, -10, -7, -2, -15, body.m); line(c, -2, -15, 7, -15, body.m); line(c, 7, -15, 10, -7, body.m); line(c, -10, -7, 2, -7, body.m); line(c, 2, -7, -2, -15, body.m);
    rect(c, -5, -18, 7, 2, INK); line(c, 7, -15, 6, -21, P.metal.d); rect(c, 5, -22, 5, 2, INK);
  } else {
    for (const wx of [-10, 11]) { ellipse(c, wx, -5, 5, 5, INK); ellipse(c, wx, -5, 2, 2, P.metal.m); }
    slab(c, -15, -16, 20, 10, body);
    rect(c, -4, -10, 12, 4, body.d);
    slab(c, -13, -19, 15, 4, P.steel);
    slab(c, 6, -21, 7, 16, body);
    rect(c, 7, -25, 3, 5, INK);
    rect(c, 12, -18, 3, 3, LAMP);
    if (kind % 4 === 2) dot(c, -3, -12, LED_GREEN);
  }
  c.restore();
}

/** Xe dựng, nhìn từ đuôi. (x, y) là tâm đáy. */
export function parkedBike(c: Ctx, x: number, y: number, kind: number, tilt: number) {
  x = Math.round(x); y = Math.round(y);
  const body = [P.red, P.navy, P.white, P.metal, P.green, P.mustard][kind % 6];
  ellipse(c, x, y - 1, 8, 3, 'rgba(60,45,50,0.25)');
  if (kind % 4 === 3) {
    rect(c, x - 1 + tilt, y - 34, 3, 12, INK);
    rect(c, x - 1, y - 13, 3, 13, INK);
    vline(c, x, y - 26, 16, body.m);
    vline(c, x + 1, y - 26, 16, body.d);
    rect(c, x - 6 + tilt, y - 30, 13, 2, P.metal.d);
    rect(c, x - 3, y - 18, 7, 4, INK);
    return;
  }
  rect(c, x - 2, y - 9, 5, 9, INK);
  rect(c, x - 2 + tilt, y - 37, 5, 8, INK);
  slab(c, x - 6 + Math.round(tilt / 2), y - 27, 13, 20, body);
  slab(c, x - 4 + Math.round(tilt / 2), y - 24, 9, 12, P.steel);
  rect(c, x - 3, y - 11, 7, 2, P.red.l);
  slab(c, x - 5 + tilt, y - 33, 11, 7, body);
  rect(c, x - 9 + tilt, y - 33, 19, 2, P.steel.d);
  rect(c, x - 10 + tilt, y - 36, 3, 3, P.metal.l);
  rect(c, x + 8 + tilt, y - 36, 3, 3, P.metal.l);
  if (kind % 4 === 2) dot(c, x, y - 20, LED_GREEN);
}

export function parkingSlot(i: number): { u: number; v: number } {
  // hàng sau rồi hàng trước, mỗi hàng 25 chỗ; vượt quá thì dựng tràn lối đi
  if (i < 50) return { u: PARK_X + 14 + (i % 25) * 18.8, v: i < 25 ? 40 : 122 };
  return { u: PARK_X + 30 + ((i - 50) % 16) * 28, v: 80 };
}

/** Cổng và hàng rào mặt tiền. open: 0 đóng, 1 mở hết. (ox, oy) là góc sàn tầng trệt. */
export function drawGate(c: Ctx, ox: number, oy: number, lv: number, open: number, night: boolean, hasRoom: boolean, t: number) {
  const base = oy + FENCE_V + 4;
  const x0 = ox + GATE_U.from, x1 = ox + GATE_U.to;
  const bar = lv === 1 ? '#8C6A5C' : lv < 7 ? '#3F6466' : lv >= 10 ? '#34436A' : '#475061';
  const barL = lv === 1 ? '#B07D64' : lv < 7 ? '#5E8A88' : '#5D707D';
  const hgt = lv >= 5 ? 30 : 22;
  // hàng rào
  const fence = (a: number, b: number) => {
    if (lv >= 3 && lv < 7) rect(c, a, base - 8, b - a, 8, P.cream.m), hline(c, a, base - 8, b - a, P.cream.o);
    else if (lv >= 7) rect(c, a, base - 6, b - a, 6, P.block.d), hline(c, a, base - 6, b - a, P.block.o);
    hline(c, a, base - hgt, b - a, bar);
    hline(c, a, base - 4, b - a, bar);
    for (let x = a; x < b; x += lv === 1 ? 9 : 7) { vline(c, x, base - hgt - 3, hgt + 2, bar); dot(c, x, base - hgt - 4, lv >= 10 ? GOLD : barL); }
  };
  fence(ox + 2, x0 - 6);
  fence(x1 + 6, ox + G_WIDTH - 98);
  fence(ox + G_WIDTH - 8, ox + G_WIDTH - 2);
  // cánh cổng: trượt từ cấp 8, mở bản lề ở cấp thấp hơn
  const gw = x1 - x0;
  const leaf = (lx: number, w: number) => {
    if (w < 3) return;
    frame(c, lx, base - hgt - 4, w, hgt + 3, bar);
    for (let x = lx + 4; x < lx + w - 2; x += lv >= 7 ? 5 : 7) vline(c, x, base - hgt - 3, hgt + 1, bar);
    hline(c, lx, base - hgt / 2 - 2, w, barL);
    if (lv === 1) for (let x = lx + 3; x < lx + w - 3; x += 11) rect(c, x, base - 10, 3, 2, '#B96E52');
    if (lv >= 10) hline(c, lx, base - hgt - 4, w, GOLD);
  };
  const wicket = lv >= 4 ? 22 : 0;
  const main = gw - wicket;
  if (lv >= 8) leaf(x0 - Math.round(open * (main - 8)), main);
  else {
    const w = Math.max(3, Math.round((main / 2) * (1 - open * 0.85)));
    leaf(x0, w);
    leaf(x0 + main - w, w);
  }
  if (wicket) leaf(x1 - wicket + Math.round(open * 14), Math.round(wicket * (1 - open * 0.7)));
  if (lv === 1 && open < 0.1) { slab(c, x0 + main / 2 - 4, base - 16, 8, 7, P.mustard); frame(c, x0 + main / 2 - 2, base - 20, 5, 5, P.metal.d); }
  // trụ cổng
  const pillar = lv >= 10 ? P.navy : lv >= 8 ? P.cement : lv >= 2 ? P.cream : P.clay;
  for (const px of [x0 - 8, x1]) {
    box(c, px, base + 2, 9, 5, hgt + 8, pillar);
    if (lv === 1) { rect(c, px + 2, base - 20, 4, 2, P.lime.l); rect(c, px + 1, base - 9, 5, 2, P.lime.d); }
    if (lv >= 8) { rect(c, px + 2, base - hgt - 4, 2, hgt + 3, P.wood.m); }
    if (lv >= 10) hline(c, px + 1, base - hgt - 4, 7, GOLD);
    if (lv >= 2) { slab(c, px + 1, base - hgt - 18, 7, 7, P.mustard); if (night) rect(c, px + 2, base - hgt - 16, 5, 4, LAMP); }
  }
  // biển cho thuê
  if (lv === 1) { slab(c, ox + 4, base - 24, 34, 16, P.white); text(c, 'CHO THUÊ', ox + 6, base - 19, P.red.d); }
  else if (lv < 7) { slab(c, ox + 1, base - 26, 42, 17, P.navy); text(c, 'PHÒNG TRỌ', ox + 4, base - 20, P.white.l); }
  else {
    slab(c, ox + 1, base - 46, 42, 20, night ? P.mustard : P.woodDark);
    text(c, 'XÓM TRỌ', ox + 8, base - 39, night ? P.woodDark.o : P.cream.l);
  }
  if (lv >= 2) { rect(c, x1 + 3, base - 22, 3, 4, P.white.l); dot(c, x1 + 4, base - 20, P.red.m); }
  if (lv >= 3) { slab(c, x1 + 12, base - 20, 12, 9, P.green); hline(c, x1 + 14, base - 17, 8, INK); }
  if (lv >= 4) {
    for (const px of [x0 - 5, x1 + 3]) vline(c, px, base - 66, 24, P.steel.d);
    poly(c, [[x0 - 14, base - 64], [x1 + 14, base - 64], [x1 + 10, base - 72], [x0 - 10, base - 72]], lv >= 10 ? '#475C82' : '#B96E52');
    hline(c, x0 - 14, base - 64, gw + 28, INK);
    slab(c, x1 + 28, base - 30, 16, 18, P.white);
    for (let y = base - 26; y < base - 15; y += 3) hline(c, x1 + 31, y, 10, P.cement.d);
  }
  if (lv >= 5) {
    camera(c, x0 - 16, base - hgt - 16);
    if (night && Math.floor(t * 1.5) % 2) dot(c, x0 - 14, base - hgt - 14, '#E84A43');
  }
  if (lv >= 8) camera(c, x1 + 10, base - hgt - 16);
  if (lv >= 6) { slab(c, x1 - wicket + 1, base - 20, 7, 10, P.steel); dot(c, x1 - wicket + 4, base - 17, LED_GREEN); }
  if (lv >= 7) {
    const sx = x1 + 48;
    for (const px of [sx, sx + 34]) vline(c, px, base - 34, 34, P.steel.d);
    rect(c, sx - 3, base - 37, 41, 4, P.clay.m);
    for (let k = 0; k < 2; k++) { rect(c, sx, base - 18 + k * 12, 35, 2, P.woodPale.m); slab(c, sx + 3 + k * 6, base - 27 + k * 12, 11, 9, P.wood); slab(c, sx + 20 - k * 4, base - 26 + k * 12, 9, 8, P.woodPale); }
  }
  if (lv >= 8) for (const px of [x0 - 24, x1 + 90]) { box(c, px, base + 4, 10, 5, 7, P.clay); slab(c, px - 1, base - 18, 12, 11, P.leaf); }
  if (lv >= 9) {
    slab(c, x0 - 8, base - 62, gw + 16, 11, P.steel);
    const msg = hasRoom ? 'CÒN PHÒNG' : 'HẾT PHÒNG';
    text(c, msg, x0 - 8 + (gw + 16 - textWidth(msg)) / 2, base - 58, hasRoom ? '#9CE29A' : '#FF9C8C');
    slab(c, x1 + 1, base - 17, 7, 9, P.metal);
  }
  if (lv >= 10) for (const px of [x1 + 104, x1 + 150, x1 + 196]) { box(c, px, base + 6, 32, 6, 7, P.block); for (let i = 0; i < 5; i++) { rect(c, px + 3 + i * 6, base - 12 - (i % 2) * 2, 4, 6, P.leaf.m); dot(c, px + 4 + i * 6, base - 14 - (i % 2) * 2, [P.pink.l, P.mustard.l][i % 2]); } if (night) rect(c, px + 2, base, 28, 1, LAMP); }
}

/** Phố tiện ích đối diện */
export function amenityStrip(c: Ctx, ids: string[], y: number, width: number, night: boolean) {
  rect(c, 0, y, width, 92, '#8FAE83');
  rect(c, 0, y, width, 4, P.block.m);
  for (let x = 8; x < width; x += 23) { dot(c, x, y + 10 + ((x * 7) % 70), P.leaf.m); dot(c, x + 1, y + 10 + ((x * 7) % 70), P.leaf.l); }
  const info: Record<string, [string, Ramp, Ramp]> = {
    mart: ['SIÊU THỊ MINI', P.red, P.cream],
    parkingExt: ['BÃI XE', P.navy, P.cement],
    laundryShop: ['GIẶT LÀ', P.blue, P.white],
    cafe: ['CƠM - CÀ PHÊ', P.woodDark, P.peach],
    gym: ['PHÒNG GYM', P.plum, P.metal],
    playground: ['SÂN CHƠI', P.green, P.woodPale],
  };
  const order = Object.keys(info);
  order.forEach((id, i) => {
    const x = 24 + i * 120;
    if (!ids.includes(id)) {
      for (let k = 0; k < 90; k += 10) { rect(c, x + k, y + 22, 6, 1, P.white.d); rect(c, x + k, y + 80, 6, 1, P.white.d); }
      text(c, 'ĐẤT TRỐNG', x + 27, y + 48, P.green.o);
      return;
    }
    const [name, roof, wall] = info[id];
    if (id === 'playground') {
      rect(c, x, y + 24, 96, 56, P.woodPale.l);
      line(c, x + 10, y + 70, x + 36, y + 40, P.red.m); line(c, x + 11, y + 70, x + 37, y + 40, P.red.d);
      vline(c, x + 37, y + 40, 30, P.steel.m);
      hline(c, x + 52, y + 38, 36, P.steel.d); vline(c, x + 52, y + 38, 34, P.steel.d); vline(c, x + 87, y + 38, 34, P.steel.d);
      vline(c, x + 66, y + 39, 22, P.metal.d); vline(c, x + 76, y + 39, 22, P.metal.d); slab(c, x + 64, y + 60, 15, 4, P.mustard);
      text(c, name, x + 30, y + 14, P.woodDark.o);
      return;
    }
    if (id === 'parkingExt') {
      rect(c, x, y + 22, 96, 60, P.asphalt.l);
      for (let k = 0; k < 6; k++) parkedBike(c, x + 12 + k * 14, y + 74, k, 0);
      text(c, name, x + 36, y + 14, P.navy.o);
      return;
    }
    box(c, x, y + 82, 96, 20, 34, wall);
    poly(c, [[x - 4, y + 34], [x + 100, y + 34], [x + 94, y + 14], [x + 2, y + 14]], roof.m);
    for (let k = x + 4; k < x + 96; k += 12) line(c, k, y + 15, k - 2, y + 33, roof.d);
    slab(c, x + 6, y + 36, 84, 12, roof);
    text(c, name, x + 48 - textWidth(name) / 2, y + 40, P.white.l);
    slab(c, x + 8, y + 52, 40, 24, night ? P.mustard : P.tile);
    slab(c, x + 58, y + 52, 18, 30, P.woodDark);
    for (let k = 0; k < 4; k++) rect(c, x + 12 + k * 9, y + 64, 5, 9, [P.red.m, P.blue.m, P.green.m, P.plum.m][k]);
  });
}
