/** Tầng Trệt: sảnh cầu thang, nhà để xe, khu tập kết rác, cổng, vỉa hè và đường */
import { text, textWidth } from '../font';
import { COLUMN_W, G_DEPTH, G_WIDTH, ROAD, SIDEWALK, WALL, warp } from '../geom';
import { GOLD, INK, LAMP, LED_GREEN, LED_RED, P, YELLOW_WARN, type Ramp } from '../palette';
import { block, ellipse, hline, line, oval, panel, poly, rect, rrect, stroke, vline, type Ctx } from '../pixel';
import * as F from '../furniture';
import { stairs } from './laundry';
import { paintFloor, paintWall } from './room';

export { G_DEPTH, G_HEIGHT, G_WIDTH, ROAD, SIDEWALK } from '../geom';

export const PARK_X = COLUMN_W; // 192
export const TRASH_X = G_WIDTH - COLUMN_W; // 1152
export const GATE_U = { from: 92, to: 220 };
export const FENCE_V = G_DEPTH + 28;
export const LANE_V = 156;
export const ROAD_V = G_DEPTH + SIDEWALK + 40;
const PARK_W = TRASH_X - PARK_X;

const W = (x: number, v = 0) => Math.round(warp(x, v, G_DEPTH));

// ---------------- Vật nhỏ ----------------
export function camera(c: Ctx, x: number, y: number) {
  rect(c, x + 7, y - 8, 4, 9, P.metal.o);
  panel(c, x, y, 24, 14, P.white, 5);
  oval(c, x + 22, y + 7, 4, 4, P.steel);
}
function tubeLight(c: Ctx, x: number, y: number, on: boolean) {
  for (const k of [10, 56]) rect(c, x + k, 0, 2, y, P.steel.o);
  panel(c, x, y, 68, 10, P.metal, 4);
  rect(c, x + 5, y + 3, 58, 4, on ? LAMP : P.mustard.l);
  rect(c, x + 8, y + 10, 52, 3, 'rgba(255,241,191,0.4)');
}
function extinguisher(c: Ctx, x: number, y: number) {
  panel(c, x, y, 14, 30, P.red, 6);
  rect(c, x + 4, y - 6, 6, 7, P.steel.o);
  stroke(c, x + 9, y - 4, x + 17, y + 6, P.steel.d, 2);
  rect(c, x + 3, y + 10, 8, 9, P.cream.l);
}
function sign(c: Ctx, x: number, y: number, label: string, bg: Ramp, fg: string) {
  const w = textWidth(label) * 2 + 14;
  panel(c, x, y, w, 20, bg, 3);
  text(c, label, x + 7, y + 6, fg, 2);
}
function wallFan(c: Ctx, x: number, y: number) {
  oval(c, x, y, 18, 18, P.metal);
  ellipse(c, x, y, 14, 14, P.blue.l);
  for (let k = 0; k < 8; k++) line(c, x, y, x + Math.cos((k * Math.PI) / 4) * 13, y + Math.sin((k * Math.PI) / 4) * 13, P.metal.d);
  oval(c, x, y, 4, 4, P.steel);
  rect(c, x - 3, y + 18, 6, 8, P.metal.d);
}
function helmet(c: Ctx, x: number, y: number, r: Ramp) {
  rect(c, x + 9, y - 5, 2, 6, P.steel.o);
  rrect(c, x, y, 21, 16, r.o, 8);
  rrect(c, x + 1, y + 1, 19, 14, r.m, 7);
  rect(c, x + 5, y + 3, 7, 3, r.l);
  rect(c, x + 2, y + 10, 17, 4, P.steel.d);
}
function brickWall(c: Ctx, x: number, y: number, w: number, h: number) {
  rect(c, x, y, w, h, P.brick.m);
  for (let j = 0; j < h; j += 10) {
    hline(c, x, y + j, w, P.brick.o);
    for (let i = (j / 10) % 2 ? 0 : 11; i < w; i += 22) vline(c, x + i, y + j, Math.min(10, h - j), P.brick.o);
    for (let i = (j / 10) % 2 ? 3 : 14; i < w - 4; i += 22) rect(c, x + i, y + j + 2, 7, 2, P.brick.l);
  }
}

// ---------------- Nền tĩnh ----------------
export function groundBg(c: Ctx, gate: number, parking: number, trash: number, night: boolean) {
  const sy = WALL + G_DEPTH;
  // nền nhà xe
  const floor = parking >= 7 ? 'epoxy' : parking >= 5 ? 'wet' : 'cement';
  paintFloor(c, PARK_X, TRASH_X, WALL, G_DEPTH, floor, parking === 1 ? 5 : 2, G_DEPTH);
  const band = (a: number, b: number, va: number, vb: number, color: string) =>
    poly(c, [[W(a, va), WALL + va], [W(b, va), WALL + va], [W(b, vb), WALL + vb], [W(a, vb), WALL + vb]], color);
  if (parking >= 10) band(PARK_X, TRASH_X, 118, 196, '#96A2B4');
  if (parking >= 6) {
    // ô sạc xe điện
    for (let i = 0; i < 4; i++) band(PARK_X + 608 + i * 40, PARK_X + 642 + i * 40, 30, 104, '#F4D36A');
  }
  if (parking >= 3) {
    for (let x = PARK_X + 9; x < TRASH_X - 6; x += 37) {
      stroke(c, W(x, 26), WALL + 26, W(x, 108), WALL + 108, '#F4F0E4', 2);
      stroke(c, W(x, 184), WALL + 184, W(x, 256), WALL + 256, '#F4F0E4', 2);
    }
    for (let x = PARK_X + 16; x < TRASH_X - 20; x += 30) band(x, x + 17, LANE_V - 1, LANE_V + 3, parking >= 7 ? YELLOW_WARN : '#E6E0D0');
  }
  if (parking >= 7) for (const ax of [PARK_X + 180, PARK_X + 540, PARK_X + 850]) poly(c, [[W(ax, 140), WALL + 140], [W(ax + 28, 140), WALL + 140], [W(ax + 28, 134), WALL + 134], [W(ax + 48, 146), WALL + 146], [W(ax + 28, 158), WALL + 158], [W(ax + 28, 152), WALL + 152], [W(ax, 152), WALL + 152]], '#F4F0E4');
  if (parking >= 10) for (let i = 0; i < 10; i++) text(c, String(101 + i), W(PARK_X + 16 + i * 94, 118), WALL + 118, '#F4F0E4', 2);
  if (parking >= 9) for (let x = PARK_X + 14; x < TRASH_X - 34; x += 37) for (const v of [22, 250]) {
    rect(c, W(x, v), WALL + v, 24, 6, INK);
    for (let k = 0; k < 24; k += 8) rect(c, W(x, v) + k, WALL + v, 4, 6, YELLOW_WARN);
  }

  // tường sau nhà xe
  const x0 = W(PARK_X), x1 = W(TRASH_X);
  paintWall(c, x0, x1, 0, WALL, parking >= 2 ? P.cream : P.lime, parking, 4);
  if (parking >= 7) { rect(c, x0, WALL - 24, x1 - x0, 24, P.white.m); rect(c, x0, WALL - 28, x1 - x0, 5, YELLOW_WARN); }

  const at = (u: number) => x0 + u;
  for (let i = 0; i < (parking === 1 ? 1 : 4); i++) tubeLight(c, at(parking === 1 ? 420 : 90 + i * 232), 14, parking > 1);
  if (parking >= 10) rect(c, x0, 8, x1 - x0, 3, LAMP);
  // móc áo mưa
  if (parking >= 2 && parking < 8) for (let i = 0; i < 4; i++) {
    const x = at(214 + i * 34);
    rect(c, x + 9, 34, 3, 6, P.steel.o);
    poly(c, [[x + 4, 40], [x + 17, 40], [x + 24, 84], [x - 3, 84]], [P.blue.m, P.sage.m, P.plum.m, P.pink.m][i]);
    rect(c, x + 8, 44, 4, 36, 'rgba(90,52,30,0.18)');
  }
  // locker
  if (parking >= 8) for (let i = 0; i < 6; i++) { panel(c, at(208 + i * 28), 38, 27, 54, i % 2 ? P.blue : P.navy, 3); rect(c, at(228 + i * 28), 62, 3, 9, GOLD); rect(c, at(214 + i * 28), 46, 12, 2, INK); }
  // mũ bảo hiểm
  if (parking >= 4) {
    for (let k = 0; k < 2; k++) {
      rect(c, at(26), 52 + k * 32, 104, 4, P.steel.o);
      for (let i = 0; i < 4; i++) helmet(c, at(30 + i * 25), 55 + k * 32, [P.red, P.navy, P.mustard, P.green][(i + k) % 4]);
    }
  } else if (parking >= 2) for (let i = 0; i < 3; i++) helmet(c, at(40 + i * 34), 48, [P.red, P.navy, P.mustard][i]);
  // gương cầu lồi
  if (parking >= 3) { oval(c, at(374), 36, 15, 15, P.mustard); ellipse(c, at(374), 36, 11, 11, '#D3EAEC'); stroke(c, at(368), 40, at(378), 29, '#F4FBF8', 2); }
  if (parking >= 5) for (const u of [160, 900]) camera(c, at(u), 30);
  // trạm sạc
  if (parking >= 6) {
    sign(c, at(612), 34, 'SẠC XE ĐIỆN', P.green, P.white.l);
    for (let i = 0; i < (parking >= 10 ? 5 : 4); i++) {
      const x = at(604 + i * 36);
      panel(c, x, 60, 22, 30, P.white, 4);
      rect(c, x + 7, 66, 8, 7, i % 2 ? LED_GREEN : YELLOW_WARN);
      stroke(c, x + 11, 88, x + 18, 116, P.steel.o, 2);
    }
    wallFan(c, at(780), 52);
  } else if (parking >= 2) wallFan(c, at(520), 52);
  // chữa cháy
  if (parking >= 4) {
    sign(c, at(820), 34, 'PCCC', P.red, P.white.l);
    extinguisher(c, at(824), 66);
    extinguisher(c, at(846), 66);
  }
  if (parking >= 7) {
    panel(c, at(872), 40, 48, 54, P.red, 3);
    rrect(c, at(878), 46, 36, 42, P.red.l, 3);
    oval(c, at(896), 68, 13, 13, P.white);
    oval(c, at(896), 68, 4, 4, P.red);
    for (const u of [300, 690]) { ellipse(c, at(u), 8, 8, 4, P.white.l); rect(c, at(u) - 1, 10, 3, 3, LED_RED); }
  }
  if (parking >= 9) { panel(c, at(930), 30, 16, 16, P.red, 3); oval(c, at(938), 54, 4, 4, P.mustard); }

  // sảnh cầu thang
  paintFloor(c, 72, PARK_X, WALL, G_DEPTH, 'tile', 0, G_DEPTH);
  const lx0 = W(72), lx1 = W(PARK_X);
  paintWall(c, lx0, lx1, 0, WALL, P.peach, 5, 2);
  stairs(c, G_DEPTH);
  // bảng tin, hộp thư
  panel(c, lx0 + 6, 16, 58, 42, P.woodDark, 3);
  rect(c, lx0 + 11, 21, 48, 32, P.woodPale.m);
  for (const [u, v, r] of [[14, 24, P.white], [32, 26, P.mustard], [46, 23, P.blue], [18, 39, P.pink], [38, 40, P.white]] as const) panel(c, lx0 + u, v, 12, 11, r, 1);
  text(c, 'BẢNG TIN', lx0 + 13, 63, P.woodDark.o);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const x = lx0 + 70 + i * 15, y = 18 + j * 16;
    panel(c, x, y, 14, 14, gate >= 3 ? P.blue : P.metal, 2);
    rect(c, x + 3, y + 4, 8, 2, INK);
  }
  // bình nước, kệ bưu kiện, cây
  if (gate >= 2) c.drawImage(spriteOf(F.dispenser()), lx0 + 8, WALL - 52);
  if (gate >= 7) {
    for (let j = 0; j < 3; j++) rect(c, lx0 + 46, WALL - 40 + j * 22, 62, 4, P.woodPale.o);
    for (const [u, y, w, h] of [[50, -54, 18, 14], [72, -52, 14, 12], [90, -56, 14, 16], [54, -32, 22, 14], [84, -30, 18, 12], [58, -10, 18, 14]] as const) {
      block(c, lx0 + u, WALL + y + h, w, 3, h - 3, P.woodPale, 1);
      rect(c, lx0 + u + w / 2 - 2, WALL + y, 4, h - 2, P.cream.d);
    }
  } else {
    block(c, lx0 + 60, WALL + 12, 30, 9, 20, P.woodPale, 2);
    block(c, lx0 + 80, WALL + 22, 24, 7, 14, P.woodPale, 2);
  }
  c.drawImage(spriteOf(F.plant(2)), W(74, 200), WALL + 160);

  // cột chịu lực theo nhịp 6 ô
  for (let x = PARK_X; x <= TRASH_X; x += COLUMN_W) {
    const px = W(x);
    block(c, px - 9, WALL + 14, 18, 10, WALL + 4, parking >= 7 ? P.white : P.cement, 2);
    if (parking >= 3) for (let y = WALL - 8; y < WALL + 12; y += 8) rect(c, px - 7, y, 14, 4, y % 16 ? INK : YELLOW_WARN);
    if (parking >= 4 && x > PARK_X && x < TRASH_X && (x / COLUMN_W) % 2 === 0) extinguisher(c, px - 7, 56);
  }
  if (parking >= 9) { const x = W(TRASH_X - 46, 40); block(c, x, WALL + 44, 24, 12, 34, P.navy, 5); stroke(c, x + 12, WALL + 4, x - 12, WALL + 34, P.steel.o, 3); rect(c, x + 10, WALL + 16, 5, 4, LED_GREEN); }
  // nẹp đỉnh tường
  rect(c, W(0), 0, W(G_WIDTH) - W(0), 8, '#FBEFD0');
  hline(c, W(0), 0, W(G_WIDTH) - W(0), INK);
  hline(c, x0, WALL, x1 - x0, INK);

  trashRoomBg(c, trash);

  // tường bao ngoài bằng gạch
  for (const [X, dir] of [[0, 1], [G_WIDTH, -1]] as const) {
    const xb = W(X), xf = X;
    const q: [number, number][] = [[xb, 0], [xb + 10 * dir, 0], [xf + 10 * dir, WALL + G_DEPTH - 42], [xf + 10 * dir, WALL + G_DEPTH], [xf, WALL + G_DEPTH], [xf, WALL + G_DEPTH - 42]];
    poly(c, q, P.brick.m);
    for (let v = 8; v < G_DEPTH + 70; v += 14) {
      const t = v / (G_DEPTH + 70);
      const x = xb + (xf - xb) * t;
      line(c, x, v, x + 10 * dir, v, P.brick.o);
    }
    line(c, xb, 0, xf, WALL + G_DEPTH - 42, INK);
    line(c, xb + 10 * dir, 0, xf + 10 * dir, WALL + G_DEPTH - 42, INK);
    vline(c, xf + (dir > 0 ? 0 : -1), WALL + G_DEPTH - 42, 42, INK);
  }

  // vỉa hè
  hline(c, 0, sy, G_WIDTH, INK);
  rect(c, 0, sy + 1, G_WIDTH, SIDEWALK - 1, '#DCC7A4');
  for (let y = sy; y < sy + SIDEWALK - 8; y += 16) {
    for (let x = ((y - sy) / 16) % 2 ? -16 : 0; x < G_WIDTH; x += 32) {
      rect(c, x + 1, y + 1, 30, 14, (x + y) % 3 ? '#E6D4B4' : '#D7BF9A');
      rect(c, x + 2, y + 2, 28, 2, '#F0E2C6');
    }
  }
  if (gate >= 3) for (let y = 0; y < 26; y += 6) rect(c, GATE_U.from + 8, sy + 10 + y, GATE_U.to - GATE_U.from - 16, 2, '#A89272');
  // bó vỉa và đường
  rect(c, 0, sy + SIDEWALK - 10, G_WIDTH, 10, '#C9BBA2');
  rect(c, 0, sy + SIDEWALK - 10, G_WIDTH, 3, '#F0E6CE');
  const ry = sy + SIDEWALK;
  rect(c, 0, ry, G_WIDTH, ROAD, P.asphalt.m);
  rect(c, 0, ry, G_WIDTH, 5, P.asphalt.o);
  for (let i = 0; i < 700; i++) rect(c, (i * 197) % G_WIDTH, ry + 8 + ((i * 89) % (ROAD - 12)), 2, 1, i % 2 ? P.asphalt.l : P.asphalt.d);
  for (let x = 20; x < G_WIDTH; x += 92) rrect(c, x, ry + 40, 44, 5, '#EDE4CC', 2);
  for (const x of [260, 700, 1120]) { panel(c, x, ry + 6, 40, 11, P.steel, 2); for (let i = 5; i < 36; i += 7) rect(c, x + i, ry + 8, 3, 7, INK); }
  if (night && parking >= 8) rect(c, x0, WALL + 118, x1 - x0, 3, 'rgba(255,241,191,0.35)');
  // cây cảnh mép vỉa hè
  for (const x of [320, 560, 820, 1060]) if (gate >= 2) c.drawImage(spriteOf(F.plant(1)), x, sy + 4);
}

const spriteCache = new Map<string, HTMLCanvasElement>();
function spriteOf(s: F.Sprite) {
  let cv = spriteCache.get(s.key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = s.w;
    cv.height = s.h;
    s.draw(cv.getContext('2d')!);
    spriteCache.set(s.key, cv);
  }
  return cv;
}

function trashRoomBg(c: Ctx, lv: number) {
  const x0 = W(TRASH_X), x1 = W(G_WIDTH), w = x1 - x0;
  const wallR: Ramp = lv >= 7 ? P.tile : P.cement;
  paintFloor(c, TRASH_X, G_WIDTH, WALL, G_DEPTH, lv >= 7 ? 'tile' : lv >= 3 ? 'wet' : 'rough', 9, G_DEPTH);
  paintWall(c, x0, x1, 0, WALL, wallR, lv, 6);
  if (lv >= 7) { for (let y = 26; y < WALL; y += 16) hline(c, x0, y, w, P.tile.d); for (let i = 0; i < w; i += 22) vline(c, x0 + i, 26, WALL - 26, P.tile.d); }
  if (lv >= 3) {
    // rãnh thoát và vòi xịt
    for (let i = TRASH_X + 16; i < G_WIDTH - 16; i += 9) rect(c, W(i, 214), WALL + 214, 5, 9, P.metal.o);
    panel(c, x1 - 30, 82, 18, 20, P.blue, 4);
    stroke(c, x1 - 22, 102, x1 - 48, WALL + 30, P.green.d, 3);
  }
  if (lv >= 4) {
    rect(c, x0, 8, w, 22, '#A9BDB4');
    for (let i = 0; i < w; i += 11) rect(c, x0 + i, 8, 2, 22, '#8A9D98');
    hline(c, x0, 30, w, P.metal.o);
    sign(c, x0 + 14, 38, 'ĐẬY NẮP', P.white, P.green.d);
  } else sign(c, x0 + 14, 22, 'ĐỔ RÁC', P.white, P.red.d);
  if (lv >= 7) { oval(c, x0 + 140, 50, 16, 16, P.metal); ellipse(c, x0 + 140, 50, 11, 11, P.steel.d); stroke(c, x0 + 133, 43, x0 + 147, 57, P.metal.l, 2); panel(c, x0 + 70, 66, 40, 8, P.metal, 3); rect(c, x0 + 74, 68, 32, 3, LAMP); }
  // chổi và ky hốt
  if (lv >= 2) {
    stroke(c, x0 + 16, 60, x0 + 24, WALL + 26, P.woodDark.m, 4);
    poly(c, [[x0 + 14, WALL + 20], [x0 + 34, WALL + 20], [x0 + 40, WALL + 44], [x0 + 8, WALL + 44]], P.mustard.d);
    for (let i = 0; i < 6; i++) line(c, x0 + 15 + i * 4, WALL + 22, x0 + 10 + i * 6, WALL + 43, P.mustard.o);
    panel(c, x0 + 40, WALL + 24, 24, 16, P.red, 3);
  }
  if (lv >= 8) { panel(c, x0 + 112, 78, 38, 40, P.white, 4); rect(c, x0 + 119, 86, 8, 13, P.blue.m); rect(c, x0 + 134, 90, 9, 9, P.green.m); }
  if (lv >= 9) { panel(c, x0 + 44, 78, 48, 36, P.wood, 2); for (let i = 0; i < 4; i++) rect(c, x0 + 52 + i * 10, 84, 3, 24, P.woodPale.l); panel(c, x0 + 156, 80, 22, 30, P.red, 3); text(c, 'PIN', x0 + 161, 92, P.white.l); }
  // vách ngăn với nhà xe
  const xf = Math.round(warp(TRASH_X, 190, G_DEPTH));
  const hgt = lv >= 6 ? 96 : 40;
  const r = lv >= 10 ? P.tile : lv >= 6 ? P.wood : P.cement;
  poly(c, [[x0 - 6, WALL - hgt], [xf - 6, WALL + 190 - hgt], [xf - 6, WALL + 190], [x0 - 6, WALL]], r.d);
  poly(c, [[x0 - 6, WALL - hgt], [x0 + 6, WALL - hgt], [xf + 6, WALL + 190 - hgt], [xf - 6, WALL + 190 - hgt]], '#FBEFD0');
  rect(c, xf - 6, WALL + 190 - hgt, 12, hgt, r.m);
  if (lv >= 6 && lv < 10) for (let v = 16; v < 190; v += 14) { const x = x0 - 6 + (xf - x0) * (v / 190); line(c, x, WALL + v - hgt, x, WALL + v - 3, r.o); }
  if (lv >= 10) poly(c, [[x0 - 6, WALL - hgt - 30], [xf - 6, WALL + 160 - hgt], [xf - 6, WALL + 190 - hgt], [x0 - 6, WALL - hgt]], 'rgba(196,226,228,0.6)');
  line(c, x0 - 6, WALL - hgt, xf - 6, WALL + 190 - hgt, INK);
  line(c, x0 + 6, WALL - hgt, xf + 6, WALL + 190 - hgt, INK);
  vline(c, xf - 7, WALL + 190 - hgt, hgt, INK);
  vline(c, xf + 6, WALL + 190 - hgt, hgt, INK);
  hline(c, x0, WALL, w, INK);
}

// ---------------- Rác ----------------
const bag = (c: Ctx, x: number, y: number, r: Ramp) => {
  ellipse(c, x, y - 2, 16, 4, 'rgba(90,52,30,0.25)');
  oval(c, x, y - 11, 14, 11, r);
  poly(c, [[x - 6, y - 26], [x + 2, y - 20], [x + 7, y - 27], [x + 4, y - 18], [x - 3, y - 18]], r.d);
  line(c, x - 7, y - 13, x - 2, y - 5, r.d);
};

const bin = (c: Ctx, x: number, y: number, r: Ramp, wheels: boolean, pedal: boolean, full: boolean) => {
  if (full) bag(c, x + 19, y - 46, P.steel);
  const lift = wheels ? 6 : 0;
  const h = wheels ? 42 : 34;
  ellipse(c, x + 20, y - 1, 22, 4, 'rgba(90,52,30,0.25)');
  block(c, x, y - lift, 38, 16, h, r, 6);
  const ly = y - lift - h - 16;
  panel(c, x - 2, ly - (full ? 10 : 0) - 4, 42, 13, r, 5);
  rect(c, x + 12, ly - (full ? 10 : 0) - 1, 14, 3, r.o);
  if (wheels) for (const wx of [x + 7, x + 31]) oval(c, wx, y - 4, 4, 4, P.steel);
  if (pedal) panel(c, x + 11, y - 5, 16, 6, P.metal, 2);
  rrect(c, x + 13, y - lift - h + 8, 12, 12, P.white.l, 3);
  rect(c, x + 17, y - lift - h + 11, 4, 6, r.m);
};

/** Thùng và túi rác theo cấp và độ đầy 0..1 */
export function trashItems(lv: number, pct: number): { v: number; draw: (c: Ctx, ox: number, oy: number) => void }[] {
  const out: { v: number; draw: (c: Ctx, ox: number, oy: number) => void }[] = [];
  const at = (u: number, v: number, f: (c: Ctx, x: number, y: number) => void) =>
    out.push({ v, draw: (c, ox, oy) => f(c, ox + warp(TRASH_X + u, v, G_DEPTH) - TRASH_X, oy + v) });
  const bags = (n: number) => {
    const spots = [[72, 92], [100, 104], [128, 88], [88, 124], [116, 130], [62, 140], [144, 120], [98, 156], [136, 164], [74, 180], [118, 186], [154, 176]];
    for (let i = 0; i < Math.min(n, spots.length); i++) at(spots[i][0], spots[i][1], (c, x, y) => bag(c, x, y, i % 3 === 0 ? P.blue : i % 3 === 1 ? P.steel : P.sage));
  };
  if (lv === 1) {
    bags(Math.round(pct * 12));
    if (pct > 0.8) at(104, 196, (c, x, y) => ellipse(c, x, y, 34, 7, 'rgba(90,100,60,0.4)'));
    return out;
  }
  const full = pct > 0.8;
  if (lv <= 4) {
    at(56, 100, (c, x, y) => bin(c, x, y, P.green, false, false, pct > 0.45));
    at(106, 100, (c, x, y) => bin(c, x, y, P.green, false, false, pct > 0.7));
  } else if (lv === 5) {
    [40, 92, 144].forEach((u, i) => at(u, 104, (c, x, y) => bin(c, x, y, P.green, true, false, pct > 0.4 + i * 0.2)));
  } else {
    [P.green, P.mustard, P.metal].forEach((r, i) => at(36 + i * 52, 104, (c, x, y) => bin(c, x, y, r, lv < 8, lv >= 8, pct > 0.55 + i * 0.15)));
  }
  if (full && lv < 6) bags(Math.round((pct - 0.8) * 30));
  // chồng thùng các-tông
  if (lv >= 3) at(124, 188, (c, x, y) => {
    block(c, x, y, 48, 14, 14, P.woodPale, 2);
    block(c, x + 3, y - 20, 42, 12, 12, P.woodPale, 2);
    rect(c, x + 20, y - 44, 6, 40, P.cream.d);
  });
  if (lv >= 9) at(52, 190, (c, x, y) => { block(c, x, y, 52, 16, 20, P.wood, 2); for (let i = 6; i < 48; i += 12) rect(c, x + i, y - 46, 8, 14, P.woodPale.m); });
  if (lv >= 10) for (const u of [24, 72, 120]) at(u, 248, (c, x, y) => {
    block(c, x, y, 44, 10, 16, P.block, 4);
    for (let i = 0; i < 6; i++) oval(c, x + 6 + i * 7, y - 30 - (i % 2) * 6, 7, 7, i % 2 ? P.leaf : P.green);
  });
  return out;
}

// ---------------- Xe ----------------
const BODY = [P.red, P.navy, P.white, P.metal, P.green, P.mustard];
const wheel = (c: Ctx, x: number, y: number, r: number) => {
  ellipse(c, x, y, r, r, INK);
  ellipse(c, x, y, r - 3, r - 3, P.metal.d);
  ellipse(c, x, y, r - 5, r - 5, P.steel.d);
};

export function sideBike(c: Ctx, x: number, y: number, kind: number, flip: boolean) {
  const body = BODY[kind % 5];
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (flip) c.scale(-1, 1);
  ellipse(c, 0, 0, 30, 5, 'rgba(90,52,30,0.25)');
  if (kind % 4 === 3) {
    // xe đạp
    for (const wx of [-20, 20]) {
      ellipse(c, wx, -14, 14, 14, INK);
      ellipse(c, wx, -14, 11, 11, '#E8DCC4');
      for (let k = 0; k < 4; k++) line(c, wx, -14, wx + Math.cos((k * Math.PI) / 4) * 10, -14 + Math.sin((k * Math.PI) / 4) * 10, P.metal.d);
      for (let k = 4; k < 8; k++) line(c, wx, -14, wx + Math.cos((k * Math.PI) / 4) * 10, -14 + Math.sin((k * Math.PI) / 4) * 10, P.metal.d);
    }
    for (const [a, b, d, e] of [[-20, -14, -4, -30], [-4, -30, 14, -30], [14, -30, 20, -14], [-20, -14, 4, -14], [4, -14, -4, -30], [4, -14, 14, -30]]) stroke(c, a, b, d, e, body.m, 3);
    panel(c, -11, -38, 14, 6, P.woodDark, 2);
    stroke(c, 14, -30, 12, -42, P.metal.d, 3);
    panel(c, 9, -46, 12, 6, P.woodDark, 2);
  } else {
    wheel(c, -21, -11, 11);
    wheel(c, 22, -11, 11);
    // thân xe tay ga
    rrect(c, -31, -33, 40, 21, body.o, 9);
    rrect(c, -30, -32, 38, 19, body.m, 8);
    rect(c, -24, -30, 22, 3, body.l);
    rect(c, -26, -17, 30, 3, body.d);
    panel(c, -10, -20, 26, 8, P.steel, 2);
    panel(c, -27, -39, 32, 8, P.steel, 4);
    rrect(c, 11, -42, 16, 32, body.o, 7);
    rrect(c, 12, -41, 14, 30, body.m, 6);
    rect(c, 15, -38, 4, 20, body.l);
    stroke(c, 18, -41, 14, -52, P.metal.d, 3);
    panel(c, 9, -56, 12, 6, P.steel, 2);
    oval(c, 26, -34, 3, 4, P.mustard);
    rect(c, -32, -27, 4, 6, P.red.m);
    panel(c, 14, -20, 18, 8, body, 4);
    if (kind % 4 === 2) rect(c, -8, -26, 4, 3, LED_GREEN);
  }
  c.restore();
}

/** Xe dựng, nhìn từ đuôi. (x, y) là tâm đáy. */
export function parkedBike(c: Ctx, x: number, y: number, kind: number, tilt: number) {
  x = Math.round(x); y = Math.round(y);
  const body = BODY[kind % 6];
  const t = tilt * 2;
  ellipse(c, x, y - 2, 17, 5, 'rgba(90,52,30,0.25)');
  if (kind % 4 === 3) {
    rrect(c, x - 3 + t, y - 66, 7, 24, INK, 3);
    rrect(c, x - 4, y - 28, 8, 28, INK, 3);
    rect(c, x - 2, y - 52, 5, 32, body.o);
    rect(c, x - 1, y - 52, 3, 32, body.m);
    rect(c, x - 13 + t, y - 58, 27, 4, P.metal.d);
    for (const hx of [x - 16 + t, x + 11 + t]) panel(c, hx, y - 60, 7, 7, P.woodDark, 2);
    panel(c, x - 7, y - 36, 15, 8, P.woodDark, 3);
    return;
  }
  const mx = x + Math.round(t / 2);
  rrect(c, x - 5, y - 20, 11, 20, INK, 4);
  rrect(c, x - 4 + t, y - 74, 9, 16, INK, 4);
  rrect(c, mx - 13, y - 54, 27, 40, body.o, 10);
  rrect(c, mx - 12, y - 53, 25, 38, body.m, 9);
  rect(c, mx - 8, y - 50, 4, 26, body.l);
  rect(c, mx + 7, y - 48, 4, 28, body.d);
  panel(c, mx - 9, y - 48, 19, 22, P.steel, 7);
  rect(c, mx - 4, y - 45, 4, 14, P.steel.l);
  panel(c, mx - 7, y - 24, 15, 7, P.red, 3);
  panel(c, mx - 6, y - 17, 13, 6, P.white, 1);
  rrect(c, x - 10 + t, y - 66, 21, 14, body.o, 6);
  rrect(c, x - 9 + t, y - 65, 19, 12, body.m, 5);
  rect(c, x - 18 + t, y - 63, 37, 3, P.steel.d);
  for (const hx of [x - 22 + t, x + 15 + t]) panel(c, hx, y - 66, 8, 8, P.steel, 3);
  for (const hx of [x - 19 + t, x + 16 + t]) { rect(c, hx + 1, y - 73, 2, 8, P.steel.o); oval(c, hx + 2, y - 75, 4, 3, P.metal); }
  if (kind % 4 === 2) rect(c, mx - 1, y - 40, 4, 3, LED_GREEN);
}

export function parkingSlot(i: number): { u: number; v: number } {
  // 2 hàng, mỗi hàng 25 ô; lấp ô cách ô trước để xe không chồng lên nhau khi còn chỗ
  const k = i % 50;
  const half = k < 26 ? 0 : 1; // 13 ô chẵn mỗi hàng, rồi 12 ô lẻ
  const j = half ? k - 26 : k;
  const perRow = half ? 12 : 13;
  return { u: PARK_X + 28 + (2 * (j % perRow) + half) * 37, v: j < perRow ? 90 : 244 };
}

/** Xe vượt sức chứa: dựng tạm giữa lối đi */
export function overflowSlot(i: number): { u: number; v: number } {
  return { u: PARK_X + 60 + ((i * 7) % 16) * 56, v: 162 + (Math.floor(i / 16) % 2) * 30 + ((i * 5) % 9) };
}

// ---------------- Cổng ----------------
/** Cổng và hàng rào mặt tiền. open: 0 đóng, 1 mở hết. (ox, oy) là góc sàn tầng trệt. */
export function drawGate(c: Ctx, ox: number, oy: number, lv: number, open: number, night: boolean, hasRoom: boolean, t: number) {
  const base = oy + FENCE_V + 8;
  const x0 = ox + GATE_U.from, x1 = ox + GATE_U.to;
  const bar = lv === 1 ? '#8C6253' : lv < 7 ? '#3F6466' : lv >= 10 ? '#34436A' : '#4A4650';
  const barL = lv === 1 ? '#C08D70' : lv < 7 ? '#6E9C98' : '#77808E';
  const hgt = lv >= 5 ? 60 : 46;
  // hàng rào
  const fence = (a: number, b: number) => {
    if (lv >= 3 && lv < 7) { rect(c, a, base - 16, b - a, 16, P.cream.m); rect(c, a, base - 16, b - a, 4, P.cream.l); hline(c, a, base - 17, b - a, P.cream.o); }
    else if (lv >= 7) { brickWall(c, a, base - 14, b - a, 14); rect(c, a, base - 18, b - a, 4, P.cream.m); }
    for (let x = a + 3; x < b - 2; x += lv === 1 ? 18 : 14) { rect(c, x, base - hgt - 6, 4, hgt + 4, bar); rect(c, x + 1, base - hgt - 4, 1, hgt, barL); oval(c, x + 2, base - hgt - 7, 2, 2, lv >= 10 ? P.mustard : P.steel); }
    rect(c, a, base - hgt, b - a, 4, bar);
    rect(c, a, base - 10, b - a, 4, bar);
  };
  fence(ox + 4, x0 - 16);
  fence(x1 + 16, ox + TRASH_X - 660);
  fence(ox + TRASH_X - 8, ox + TRASH_X + 24);
  fence(ox + G_WIDTH - 24, ox + G_WIDTH - 4);
  // cánh cổng
  const gw = x1 - x0;
  const leaf = (lx: number, w: number) => {
    if (w < 8) return;
    rect(c, lx, base - hgt - 8, w, 5, bar);
    rect(c, lx, base - 8, w, 5, bar);
    rect(c, lx, base - hgt - 8, 5, hgt + 5, bar);
    rect(c, lx + w - 5, base - hgt - 8, 5, hgt + 5, bar);
    for (let x = lx + 10; x < lx + w - 6; x += lv >= 7 ? 10 : 14) { rect(c, x, base - hgt - 6, 4, hgt, bar); rect(c, x + 1, base - hgt - 4, 1, hgt - 4, barL); }
    rect(c, lx, base - hgt / 2 - 6, w, 4, bar);
    if (lv === 1) for (let x = lx + 6; x < lx + w - 8; x += 22) rect(c, x, base - 22, 6, 4, '#C07254');
    if (lv >= 10) rect(c, lx, base - hgt - 8, w, 2, GOLD);
  };
  const wicket = lv >= 4 ? 44 : 0;
  const main = gw - wicket;
  if (lv >= 8) leaf(x0 - Math.round(open * (main - 16)), main);
  else {
    const w = Math.max(8, Math.round((main / 2) * (1 - open * 0.85)));
    leaf(x0, w);
    leaf(x0 + main - w, w);
  }
  if (wicket) leaf(x1 - wicket + Math.round(open * 28), Math.round(wicket * (1 - open * 0.7)));
  if (lv === 1 && open < 0.1) { panel(c, x0 + main / 2 - 8, base - 32, 16, 14, P.mustard, 3); rect(c, x0 + main / 2 - 4, base - 38, 3, 8, P.metal.d); rect(c, x0 + main / 2 + 2, base - 38, 3, 8, P.metal.d); }
  // trụ cổng
  const pillar = lv >= 10 ? P.navy : lv >= 8 ? P.cement : lv >= 2 ? P.cream : P.clay;
  for (const px of [x0 - 18, x1]) {
    block(c, px, base + 4, 18, 9, hgt + 14, pillar, 3);
    panel(c, px - 2, base - hgt - 24, 22, 7, pillar, 2);
    if (lv === 1) { rect(c, px + 4, base - 40, 8, 4, P.lime.l); rect(c, px + 2, base - 18, 10, 4, P.lime.d); }
    if (lv >= 8) rect(c, px + 4, base - hgt - 8, 4, hgt + 6, P.wood.m);
    if (lv >= 10) rect(c, px + 2, base - hgt - 8, 14, 2, GOLD);
    if (lv >= 2) { panel(c, px + 2, base - hgt - 40, 14, 16, P.mustard, 6); if (night) rect(c, px + 5, base - hgt - 36, 8, 9, LAMP); }
  }
  // biển cho thuê
  const sx0 = ox + 8;
  if (lv === 1) { panel(c, sx0, base - 50, 74, 30, P.white, 2); text(c, 'CHO THUÊ', sx0 + 6, base - 44, P.red.d, 2); text(c, 'PHÒNG', sx0 + 18, base - 30, P.red.d, 2); }
  else if (lv < 7) { panel(c, sx0, base - 54, 76, 36, P.navy, 3); text(c, 'CHO THUÊ', sx0 + 7, base - 47, P.white.l, 2); text(c, 'PHÒNG TRỌ', sx0 + 4, base - 32, P.mustard.l, 2); }
  else {
    panel(c, sx0 - 2, base - 92, 80, 38, night ? P.mustard : P.woodDark, 5);
    text(c, 'XÓM TRỌ', sx0 + 11, base - 84, night ? P.woodDark.o : P.cream.l, 2);
    text(c, 'CHO THUÊ', sx0 + 8, base - 68, night ? P.woodDark.o : GOLD, 2);
  }
  if (lv >= 2) { panel(c, x1 + 5, base - 46, 9, 12, P.white, 2); rect(c, x1 + 8, base - 40, 3, 3, LED_RED); }
  if (lv >= 3) { panel(c, x1 + 24, base - 42, 26, 20, P.green, 3); rect(c, x1 + 29, base - 36, 16, 3, INK); }
  if (lv >= 4) {
    for (const px of [x0 - 11, x1 + 7]) rect(c, px, base - 134, 4, 50, P.steel.d);
    const roof = lv >= 10 ? P.navy : P.clay;
    poly(c, [[x0 - 30, base - 130], [x1 + 30, base - 130], [x1 + 20, base - 148], [x0 - 20, base - 148]], roof.m);
    for (let x = x0 - 24; x < x1 + 24; x += 12) line(c, x + 4, base - 147, x, base - 131, roof.d);
    rect(c, x0 - 30, base - 130, gw + 60, 4, roof.o);
    hline(c, x0 - 20, base - 148, gw + 40, roof.o);
    panel(c, x1 + 56, base - 60, 32, 36, P.white, 2);
    for (let y = base - 52; y < base - 30; y += 6) rect(c, x1 + 61, y, 22, 2, P.cement.d);
  }
  if (lv >= 5) {
    camera(c, x0 - 34, base - hgt - 34);
    if (night && Math.floor(t * 1.5) % 2) rect(c, x0 - 30, base - hgt - 30, 4, 4, LED_RED);
  }
  if (lv >= 8) camera(c, x1 + 20, base - hgt - 34);
  if (lv >= 6) { panel(c, x1 - wicket + 2, base - 42, 13, 20, P.steel, 3); rect(c, x1 - wicket + 6, base - 36, 5, 5, LED_GREEN); }
  if (lv >= 7) {
    const sx = x1 + 98;
    for (const px of [sx, sx + 70]) rect(c, px, base - 70, 4, 70, P.steel.d);
    panel(c, sx - 6, base - 78, 86, 10, P.clay, 2);
    for (let k = 0; k < 2; k++) {
      rect(c, sx, base - 36 + k * 26, 74, 4, P.woodPale.o);
      block(c, sx + 6 + k * 12, base - 36 + k * 26, 22, 6, 12, P.woodPale, 1);
      block(c, sx + 40 - k * 8, base - 36 + k * 26, 18, 6, 9, P.wood, 1);
    }
  }
  if (lv >= 8) for (const px of [x0 - 44, x1 + 186]) c.drawImage(spriteOf(F.plant(2)), px, base - 58);
  if (lv >= 9) {
    panel(c, x0 - 16, base - 126, gw + 32, 22, P.steel, 3);
    const msg = hasRoom ? 'CÒN PHÒNG' : 'HẾT PHÒNG';
    text(c, msg, x0 - 16 + (gw + 32 - textWidth(msg) * 2) / 2, base - 118, hasRoom ? '#9CE29A' : '#FF9C8C', 2);
    panel(c, x1 + 3, base - 32, 12, 18, P.metal, 3);
  }
  if (lv >= 10) for (const px of [x1 + 210, x1 + 300, x1 + 390]) {
    block(c, px, base + 8, 64, 10, 14, P.block, 4);
    for (let i = 0; i < 6; i++) { oval(c, px + 8 + i * 10, base - 20 - (i % 2) * 4, 8, 8, P.leaf); rect(c, px + 7 + i * 10, base - 25 - (i % 2) * 4, 3, 3, [P.pink.l, P.mustard.l][i % 2]); }
    if (night) rect(c, px + 4, base + 2, 56, 2, LAMP);
  }
}

// ---------------- Phố tiện ích đối diện ----------------
export const AMENITY_SLOTS: Record<string, [string, Ramp, Ramp]> = {
  mart: ['SIÊU THỊ MINI', P.red, P.cream],
  parkingExt: ['BÃI XE', P.navy, P.cement],
  laundryShop: ['GIẶT LÀ', P.blue, P.white],
  cafe: ['CƠM - CÀ PHÊ', P.woodDark, P.peach],
  gym: ['PHÒNG GYM', P.plum, P.metal],
  playground: ['SÂN CHƠI', P.green, P.woodPale],
};
export const AMENITY_X = (i: number) => 48 + i * 236;
export const AMENITY_W = 196;

export function amenityStrip(c: Ctx, ids: string[], y: number, width: number, night: boolean) {
  rect(c, 0, y, width, 196, '#A3BE83');
  rect(c, 0, y, width, 8, '#C9BBA2');
  rect(c, 0, y, width, 3, '#F0E6CE');
  for (let x = 12; x < width; x += 31) {
    const gy = y + 16 + ((x * 7) % 160);
    rect(c, x, gy, 2, 5, '#85A667'); rect(c, x + 3, gy + 1, 2, 4, '#B9D096');
  }
  Object.keys(AMENITY_SLOTS).forEach((id, i) => {
    const x = AMENITY_X(i);
    const [name, roof, wall] = AMENITY_SLOTS[id];
    const label = (ty: number, color: string) => text(c, name, x + AMENITY_W / 2 - textWidth(name), ty, color, 2);
    if (!ids.includes(id)) {
      for (let k = 0; k < AMENITY_W; k += 18) { rect(c, x + k, y + 30, 10, 3, '#E9F0D6'); rect(c, x + k, y + 172, 10, 3, '#E9F0D6'); }
      for (let k = 30; k < 172; k += 18) { rect(c, x, y + k, 3, 10, '#E9F0D6'); rect(c, x + AMENITY_W - 3, y + k, 3, 10, '#E9F0D6'); }
      panel(c, x + 56, y + 78, 84, 42, P.woodPale, 4);
      text(c, 'ĐẤT TRỐNG', x + 63, y + 88, P.woodDark.o, 2);
      text(c, 'XÂY ĐƯỢC', x + 67, y + 104, P.green.o, 2);
      rect(c, x + 95, y + 120, 6, 22, P.woodDark.m);
      return;
    }
    if (id === 'playground') {
      rrect(c, x, y + 36, AMENITY_W, 140, P.woodPale.l, 14);
      stroke(c, x + 24, y + 150, x + 76, y + 92, P.red.m, 8);
      rect(c, x + 76, y + 90, 6, 62, P.steel.m);
      rect(c, x + 68, y + 88, 24, 6, P.red.d);
      rect(c, x + 108, y + 72, 74, 6, P.steel.d);
      for (const k of [108, 178]) rect(c, x + k, y + 72, 5, 84, P.steel.d);
      for (const k of [130, 156]) rect(c, x + k, y + 78, 3, 46, P.metal.d);
      panel(c, x + 126, y + 124, 36, 9, P.mustard, 3);
      oval(c, x + 24, y + 62, 18, 16, P.leaf);
      label(y + 20, P.woodDark.o);
      return;
    }
    if (id === 'parkingExt') {
      rrect(c, x, y + 34, AMENITY_W, 142, P.asphalt.l, 6);
      for (let k = 0; k < 6; k++) { rect(c, x + 8 + k * 32, y + 60, 2, 100, '#EDE4CC'); parkedBike(c, x + 24 + k * 31, y + 160, k, 0); }
      label(y + 20, P.navy.o);
      return;
    }
    block(c, x, y + 180, AMENITY_W, 34, 76, wall, 3);
    poly(c, [[x - 8, y + 72], [x + AMENITY_W + 8, y + 72], [x + AMENITY_W - 8, y + 26], [x + 8, y + 26]], roof.m);
    for (let k = x + 16; k < x + AMENITY_W - 8; k += 18) line(c, k, y + 28, k - 4, y + 70, roof.d);
    rect(c, x - 8, y + 70, AMENITY_W + 16, 5, roof.o);
    hline(c, x + 8, y + 26, AMENITY_W - 16, roof.o);
    // biển hiệu và mái hiên sọc
    panel(c, x + 14, y + 80, AMENITY_W - 28, 22, roof, 4);
    label(y + 87, P.white.l);
    for (let k = 0; k < AMENITY_W - 16; k += 16) rrect(c, x + 8 + k, y + 106, 16, 12, k % 32 ? P.cream.l : roof.l, 5);
    panel(c, x + 14, y + 124, 96, 48, P.woodDark, 3);
    rect(c, x + 19, y + 129, 86, 38, night ? '#F9DB84' : '#C4E2E4');
    stroke(c, x + 26, y + 160, x + 46, y + 134, '#F4FBF8', 2);
    for (let k = 0; k < 5; k++) panel(c, x + 24 + k * 16, y + 148, 13, 18, [P.red, P.blue, P.green, P.plum, P.mustard][k], 3);
    panel(c, x + 134, y + 122, 42, 58, P.wood, 3);
    rect(c, x + 141, y + 129, 28, 22, night ? '#F9DB84' : '#C4E2E4');
    rect(c, x + 164, y + 156, 5, 7, GOLD);
  });
}
