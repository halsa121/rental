import type { RoomKind } from '../../engine/types';
import { has as hasF, ROOM_KINDS, type Feature } from '../../data/floors';
import { makeCanvas, mix, noise, Pen, R, INK, type Ramp } from '../pixel';
import * as F from '../sprites/furniture';
import { CAP, CELL, edgeL, HALL_Y, ROOM_D, WALL_H } from './geometry';

export interface Item {
  s: HTMLCanvasElement;
  x: number;
  y: number;
  z: number;
  /** Khung hình động (quạt, máy giặt, mèo). */
  a?: HTMLCanvasElement[];
  fps?: number;
}
export interface Spot {
  x: number;
  fy: number;
  lift?: number;
  back?: boolean;
  sit?: boolean;
  z?: number;
}
export interface RoomSpots {
  beds: (Spot & { w: number; loft: boolean; short: boolean })[];
  desk: Spot;
  cook: Spot;
  wc: Spot;
  relax: Spot[];
  eat: Spot[];
  laundry?: Spot;
  basket: Spot;
  door: Spot;
  crib: Spot;
  play: Spot;
}
export interface RoomArt {
  base: HTMLCanvasElement;
  items: Item[];
  spots: RoomSpots;
  w: number;
}
export interface RoomView {
  kind: RoomKind;
  level: number;
  variant: number;
  occupied: boolean;
  crib: boolean;
  kids: boolean;
  cat: boolean;
  leak: boolean;
  window: 'day' | 'night' | 'rain';
  wet: boolean;
}

const WALLS = ['#E8D5A6', '#B5D2B0', '#EDBE9F', '#AECDDD', '#D2BCDB', '#E9CF86', '#C3D6A0', '#E6B3B0'];
export function wallColor(v: RoomView): string {
  if (v.level === 1) return '#CDBF9F';
  if (v.level <= 3) return mix(WALLS[v.variant % 8], '#E8DFCB', 0.35);
  if (v.level >= 10) return '#EADFC8';
  return WALLS[v.variant % 8];
}

/** Đổ sàn theo hàng để hai mép sàn vát vào trong. */
function paintFloor(p: Pen, W: number, h: (f: Feature) => boolean, level: number, seed: number) {
  const rnd = noise(seed);
  const wood = h('woodFloor');
  const base = wood ? (level >= 10 ? '#A66F45' : '#C08A56') : h('tile') ? (level >= 4 ? '#E3D9C6' : '#D6C6AA') : '#ABA296';
  const m = R(base);
  for (let fy = 0; fy < ROOM_D; fy++) {
    const l = edgeL(fy);
    p.r(l, WALL_H + fy, W - l * 2, 1, base);
  }
  if (wood) {
    for (let fy = 0; fy < ROOM_D; fy += 8) {
      const l = edgeL(fy);
      const tint = fy % 16 ? mix(base, m[0], 0.28) : base;
      p.r(l, WALL_H + fy, W - l * 2, 7, tint).r(l, WALL_H + fy + 7, W - l * 2, 1, m[2]);
      for (let x = l + 10 + Math.floor(rnd() * 26); x < W - l; x += 30 + Math.floor(rnd() * 14)) p.r(x, WALL_H + fy, 1, 7, m[2]);
      for (let i = 0; i < W / 26; i++) p.r(l + 4 + rnd() * (W - 30), WALL_H + fy + 2 + Math.floor(rnd() * 4), 4 + rnd() * 6, 1, mix(base, m[2], 0.4));
    }
  } else if (h('tile')) {
    const line = mix(base, m[2], 0.55);
    for (let fy = 15; fy < ROOM_D; fy += 16) p.r(edgeL(fy), WALL_H + fy, W - edgeL(fy) * 2, 1, line);
    const n = Math.round(W / CELL) - 1;
    for (let i = 1; i < n; i++) {
      const xb = edgeL(0) + ((W - edgeL(0) * 2) * i) / n;
      const xf = edgeL(ROOM_D) + ((W - edgeL(ROOM_D) * 2) * i) / n;
      p.line(xb, WALL_H, xf, WALL_H + ROOM_D - 1, line);
    }
    if (level >= 4) for (let i = 0; i < W / 5; i++) p.r(12 + rnd() * (W - 28), WALL_H + rnd() * ROOM_D, 3, 1, m[0]);
  } else {
    for (let i = 0; i < W / 2; i++) p.r(12 + rnd() * (W - 28), WALL_H + rnd() * (ROOM_D - 2), 1 + rnd() * 5, 1, rnd() < 0.5 ? m[2] : m[0]);
    p.line(W * 0.4, WALL_H + 50, W * 0.55, WALL_H + 70, m[2]).line(W * 0.55, WALL_H + 70, W * 0.52, WALL_H + 90, m[2]);
  }
  // Bóng đổ của tường trái và tường sau lên sàn.
  const dark = wood ? mix(base, '#3B2A4A', 0.3) : mix(base, '#3B2A4A', 0.2);
  p.r(edgeL(0), WALL_H, W - edgeL(0) * 2, 2, dark).dither(edgeL(0), WALL_H + 2, W - edgeL(0) * 2, 1, dark);
  for (let fy = 0; fy < ROOM_D; fy++) p.r(edgeL(fy), WALL_H + fy, 2, 1, dark);
}

/** Tường trái, sau, phải + mặt cắt vách ở phía trước. */
export function paintShell(p: Pen, W: number, wall: string, o: { skirt?: string; slats?: boolean; aged?: boolean; seed?: number; depth?: number; brass?: boolean }) {
  const D = o.depth ?? ROOM_D;
  const m = R(wall);
  const left = mix(wall, '#3B2A4A', 0.2);
  const right = mix(wall, '#FFF0C8', 0.22);
  p.r(CAP, 4, W - CAP * 2, WALL_H - 4, wall);
  const rnd = noise((o.seed ?? 1) * 97);
  if (o.aged) for (let i = 0; i < W / 7; i++) p.r(14 + rnd() * (W - 34), 8 + rnd() * 44, 2 + rnd() * 6, 1, rnd() < 0.6 ? m[2] : m[0]);
  else for (let x = 18; x < W - 12; x += 10) p.r(x, 6, 1, WALL_H - 10, mix(wall, m[0], 0.45));
  p.r(CAP, 4, W - CAP * 2, 2, m[2]);
  if (o.slats) for (let x = 12; x < W - 12; x += 4) p.r(x, 20, 3, 34, F.WOOD[1]).r(x, 20, 1, 34, F.WOOD[0]).r(x + 3, 20, 1, 34, F.WOODD[2]);
  if (o.slats) p.r(12, 19, W - 24, 1, o.brass ? F.BRASS : F.WOODD[1]);
  p.r(12, WALL_H - 4, W - 24, 4, o.skirt ?? m[2]).r(12, WALL_H - 4, W - 24, 1, mix(o.skirt ?? m[2], m[3], 0.4));
  const cut = '#D9CBB2';
  for (let y = 4; y < WALL_H + D; y++) {
    const inner = y <= WALL_H ? CAP + ((y - 4) * 9) / (WALL_H - 4) : CAP + 9 - (5 * (y - WALL_H)) / D;
    const outer = y <= D ? CAP : CAP + (4 * (y - D)) / WALL_H;
    const a = Math.round(outer);
    const b = Math.round(inner);
    p.r(0, y, a, 1, y <= D ? '#F1E8D6' : cut).r(a, y, b - a, 1, left);
    p.r(W - a, y, a, 1, y <= D ? '#F1E8D6' : mix(cut, '#3B2A4A', 0.12)).r(W - b, y, b - a, 1, right);
    if (y <= D) p.p(a, y, m[3]).p(W - a - 1, y, m[3]);
    else p.p(a, y, mix(cut, INK, 0.5)).p(W - a - 1, y, mix(cut, INK, 0.5));
  }
  p.line(CAP, 4, 12, WALL_H - 1, mix(left, m[3], 0.45)).line(W - CAP - 1, 4, W - 13, WALL_H - 1, mix(right, m[3], 0.4));
  p.line(12, WALL_H, CAP + 4, WALL_H + D - 1, mix(left, INK, 0.45)).line(W - 13, WALL_H, W - CAP - 5, WALL_H + D - 1, mix(right, INK, 0.35));
  p.r(0, D, CAP + 1, 1, m[3]).r(W - CAP - 1, D, CAP + 1, 1, m[3]);
  // Mép cắt đỉnh tường sau.
  p.r(0, 0, W, 4, '#F1E8D6').r(0, 0, W, 1, '#F6EFE0').r(CAP, 3, W - CAP * 2, 1, m[3]);
}

export function paintWindow(p: Pen, x: number, y: number, w: number, h: number, sky: RoomView['window'], frame: Ramp, curtain?: Ramp, layered = false) {
  const c = sky === 'night' ? ['#2E3A5E', '#3D4A74', '#F3D084'] : sky === 'rain' ? ['#8FA3B0', '#A5B6BF', '#C6D3D6'] : ['#9FD0E3', '#C5E5EC', '#F6EFE0'];
  p.r(x, y, w, h, c[0]).r(x, y + Math.floor(h / 2), w, Math.ceil(h / 2), c[1]);
  if (sky === 'night') p.p(x + 4, y + 4, c[2]).p(x + w - 6, y + 6, c[2]).p(x + 9, y + 9, c[2]);
  else if (sky === 'day') p.r(x + 4, y + 5, 7, 2, c[2]).r(x + 6, y + 4, 4, 1, c[2]).line(x + w - 9, y + h - 4, x + w - 4, y + 5, c[2]);
  else for (let i = 3; i < w - 2; i += 5) p.r(x + i, y + 3 + (i % 7), 1, 4, c[2]);
  p.r(x + Math.floor(w / 2), y, 1, h, frame[1]).frame(x - 1, y - 1, w + 2, h + 2, frame[3]).r(x - 2, y + h + 1, w + 4, 2, frame[0]).r(x - 2, y + h + 3, w + 4, 1, frame[3]);
  if (curtain) {
    const cw = Math.max(5, Math.floor(w * 0.2));
    p.r(x - 3, y - 4, w + 6, 2, F.WOODD[1]);
    for (const [cx, dir] of [[x - 3, 0], [x + w + 3 - cw, 1]]) {
      p.r(cx, y - 2, cw, h + 5, curtain[1]);
      for (let i = dir; i < cw; i += 3) p.r(cx + i, y - 2, 1, h + 5, curtain[2]);
      p.r(cx, y - 2, 1, h + 5, curtain[0]);
      if (layered) p.r(dir ? cx - 3 : cx + cw, y - 2, 3, h + 4, '#EFE7D8');
    }
  }
}

/** Buồng WC khép kín: vách cắt lửng để nhìn rõ thiết bị. */
function wc(p: Pen, add: Adder, x0: number, w: number, d: number, h: (f: Feature) => boolean, lux: boolean) {
  const tile = h('wcTile') ? (lux ? '#DDD9D2' : '#BFDCE0') : '#B9B2A6';
  const m = R(tile);
  p.r(x0, WALL_H, w, d, tile);
  for (let y = 7; y < d; y += 8) p.r(x0, WALL_H + y, w, 1, m[2]);
  for (let x = 8; x < w; x += 8) p.r(x0 + x, WALL_H, 1, d, m[2]);
  const top = h('wcGlass') || lux ? 6 : h('wcTile') ? 24 : 40;
  p.r(x0, top, w, WALL_H - top, mix(tile, '#F6EFE0', 0.3));
  for (let y = top + 5; y < WALL_H; y += 6) p.r(x0, y, w, 1, mix(tile, m[2], 0.6));
  for (let x = 6; x < w; x += 9) p.r(x0 + x, top, 1, WALL_H - top, mix(tile, m[2], 0.35));
  if (lux) p.line(x0 + 4, 16, x0 + 14, 30, '#C5BFB8').line(x0 + 14, 30, x0 + 20, 26, '#C5BFB8');
  p.r(x0, top, w, 1, m[3]);
  if (h('wcMirror')) p.slab(x0 + w - 14, 22, 10, 12, F.STEEL, '#CDE6EE').line(x0 + w - 11, 31, x0 + w - 7, 24, '#EAF5F4');
  if (h('wcShower')) p.r(x0 + 7, 12, 1, 24, F.STEEL[2]).r(x0 + 4, 11, 7, 2, F.STEEL[1]).p(x0 + 5, 14, '#CDE6EE').p(x0 + 8, 15, '#CDE6EE');
  else p.r(x0 + 6, 40, 5, 2, F.STEEL[2]).r(x0 + 9, 42, 1, 3, F.STEEL[2]);
  if (h('heater')) p.slab(x0 + 13, 9, 15, 9, F.WHITE).p(x0 + 25, 15, '#E84A43').r(x0 + 16, 18, 1, 6, F.STEEL[1]);
  add(F.toilet(), x0 + Math.floor(w / 2) - 5, 20);
  if (h('wcShower')) add(F.lavabo(), x0 + w - 13, 19);
  if (!h('wcTile')) add(F.bucket(), x0 + 3, 24);
  // Vách lửng: vách trái (cạnh) và vách trước có cửa.
  const [ph, pg] = makeCanvas(w + 6, 90);
  const q = new Pen(pg);
  const PH = 24;
  const glass = h('wcGlass');
  const wall = R(lux ? '#E3D8C4' : '#E2D6BE');
  q.r(0, 0, 3, d + 1, wall[0]).r(3, 0, 1, d, wall[2]).r(0, 0, 1, d + PH, wall[3]);
  q.r(0, d, 3, PH, wall[1]);
  const dx = 3;
  q.r(dx, d, 13, PH, F.WOODL[1]).frame(dx, d, 13, PH, F.WOODL[3]).r(dx + 2, d + 3, 9, 7, F.WOODL[2]).r(dx + 10, d + 13, 1, 3, F.STEEL[0]);
  if (glass) {
    for (let y = d; y < d + PH; y++) for (let x = 16 + (y % 2); x < w; x += 2) q.p(x, y, '#CDE6EE');
    q.r(16, d, w - 16, 1, F.STEEL[1]).r(16, d + PH - 1, w - 16, 1, F.STEEL[2]).r(w - 1, d, 1, PH, F.STEEL[2]).line(20, d + 18, 28, d + 5, '#EAF5F4');
  } else q.r(16, d, w - 16, 3, wall[0]).r(16, d + 3, w - 16, PH - 3, wall[1]).r(16, d + PH - 2, w - 16, 2, wall[2]).r(16, d + 3, w - 16, 1, wall[2]).r(16, d, w - 16, 1, '#F6EFE0');
  q.r(dx, d + PH - 1, w - dx, 1, wall[3]);
  add(ph, x0 - 1, d, 0, 90 - (d + PH));
}

type Adder = (s: HTMLCanvasElement, x: number, fy: number, zAdd?: number, pad?: number) => void;

export function buildRoom(v: RoomView): RoomArt {
  const W = ROOM_KINDS[v.kind].cells * CELL;
  const h = (f: Feature) => hasF(v.kind, v.level, f);
  const [base, g] = makeCanvas(W, HALL_Y + 6);
  const p = new Pen(g);
  const items: Item[] = [];
  const add: Adder = (s, x, fy, zAdd = 0, pad = 0) => items.push({ s, x: Math.round(x), y: Math.round(WALL_H + fy - s.height + pad), z: WALL_H + fy + zAdd });
  const anim = (a: HTMLCanvasElement[], fps: number) => {
    const it = items.at(-1)!;
    it.a = a;
    it.fps = fps;
  };
  const lv = v.level;
  const lux = lv >= 9;
  const top = lv >= 10;
  const wall = wallColor(v);
  paintFloor(p, W, h, lv, v.variant * 13 + W);
  paintShell(p, W, wall, { aged: lv === 1, seed: v.variant, skirt: h('woodFloor') ? F.WOODD[1] : undefined, slats: h('slatWall'), brass: h('brass') || top });
  const small = v.kind === 'small' || v.kind === 'smallPlus';
  const spots = small ? smallRoom() : bigRoom();

  if (v.leak) for (const [x, y, w] of [[W * 0.4, 8, 16], [W * 0.4 + 3, 14, 22], [W * 0.4 + 6, 22, 12], [W * 0.4 + 9, 30, 6]]) p.r(x, y, w, 7, mix(wall, '#5B5A4A', 0.35));
  if (h('ledStrip')) for (let x = 14; x < W - 14; x += 5) p.r(x, 6 + (Math.floor(x / 5) % 2), 2, 1, '#F6D88E');
  // Mép chân tường trước cắt thấp, chừa lối cửa.
  const [curb, cg] = makeCanvas(W, 6);
  const q = new Pen(cg);
  const dx = spots.door.x - 11;
  for (const [a, b] of [[7, dx], [dx + 22, W - 7]]) q.r(a, 0, b - a, 2, '#F1E8D6').r(a, 2, b - a, 3, mix(wall, '#3B2A4A', 0.12)).r(a, 5, b - a, 1, INK);
  add(curb, 0, ROOM_D + 1, 1);
  p.slab(dx + 2, HALL_Y - 7, 18, 6, R(lux ? '#8A5A3C' : '#7FA07A'));
  return { base, items, spots, w: W };

  function common(bx: number, bw: number) {
    const cur = h('curtain') ? F.accent(v.variant + 2) : undefined;
    paintWindow(p, bx + 5, 18, Math.min(34, bw - 8), 22, v.window, h('woodFloor') ? F.WOODD : F.STEEL, cur, h('curtain2'));
    if (h('ac')) p.slab(bx + bw + (small ? -26 : 6), 7, 24, 8, F.WHITE).r(bx + bw + (small ? -24 : 8), 12, 20, 1, F.STEEL[1]).p(bx + bw + (small ? -5 : 27), 10, '#74B570');
    if (lv < 9) p.r(W / 2 - 12, 5, 24, 2, lv >= 5 ? '#FFF1BF' : '#E9E2CF').r(W / 2 - 13, 5, 1, 2, F.STEEL[2]).r(W / 2 + 12, 5, 1, 2, F.STEEL[2]);
    if (h('wifi')) p.slab(bx + bw + 2, 40, 8, 4, F.WHITE).p(bx + bw + 4, 42, '#74B570').r(bx + bw + 8, 36, 1, 4, INK);
  }

  function smallRoom(): RoomSpots {
    const plus = v.kind === 'smallPlus';
    const ww = plus ? 44 : 36;
    const wd = plus ? 42 : 38;
    const x0 = W - 12 - ww;
    const isLoft = h('loft');
    const bw = isLoft ? (plus ? 40 : 32) : plus ? 34 : 30;
    const bx = 13;
    common(bx, plus ? 40 : 32);
    if (h('rug')) p.oval(Math.floor(W * 0.46), WALL_H + 76, plus ? 22 : 15, 8, F.accent(v.variant)[2]).oval(Math.floor(W * 0.46), WALL_H + 76, plus ? 20 : 13, 6, F.accent(v.variant)[1]).oval(Math.floor(W * 0.46), WALL_H + 76, plus ? 13 : 8, 3, F.accent(v.variant)[0]);
    wc(p, add, x0, ww, wd, h, lv >= 10);
    if (isLoft) {
      add(F.loft(bw, lv >= 10, h('loftCurtain'), v.variant), bx, 48);
      add(F.blanket(bw - 6, v.variant, false, true), bx + 4, 18, 30.5, 0);
      add(F.desk(bw - 6, { lamp: true, pc: true, lux: lv >= 10, back: true }), bx + 2, 26);
      add(F.chair(h('officeChair') ? 'office' : 'wood', v.variant), bx + 9, 62);
    } else {
      add(F.bed(h('steelBed') ? 'steel' : 'mat', bw, v.variant), bx, 54);
      add(F.blanket(bw - 2, v.variant, false), bx + 1, 48, 6.5);
      if (h('desk')) {
        add(F.desk(plus ? 34 : 28, { lamp: h('lamp') }), 10, 94);
      } else add(F.lowTable(), 10, 90);
      if (h('lamp') && !h('desk')) add(F.chair('stool', v.variant), 38, 92);
      if (h('bookshelf')) p.r(bx + 34, 26, 12, 2, F.WOOD[1]).r(bx + 35, 20, 3, 6, '#C9524E').r(bx + 38, 21, 2, 5, '#4C82B8').r(bx + 41, 19, 3, 7, '#5E9A66');
    }
    const kx = plus ? x0 : 50;
    const kw = plus ? 28 : 25;
    if (h('kitchen')) add(F.kitchen(kw, { basic: !h('stove'), stove: h('stove'), induction: h('induction'), cooker: h('ricecooker'), lux, upper: h('upperCabinet'), micro: h('microwave') }), kx, wd + 20);
    const wx = plus ? 60 : 75;
    const wfy = plus ? 14 : wd + 22;
    if (h('woodWardrobe')) add(F.wardrobe(plus ? 24 : 15, lv >= 10 ? 'lux' : 'wood', plus ? 48 : 42), wx, wfy);
    else if (h('fabricWardrobe')) add(F.fabricWardrobe(plus ? 22 : 15, v.variant), wx, wfy);
    else p.r(x0 - 18, 24, 14, 2, F.WOODD[1]).r(x0 - 16, 26, 4, 10, '#4C82B8').r(x0 - 10, 26, 4, 8, '#C9524E');
    if (h('fridge')) add(F.fridge(plus ? 'two' : 'mini'), plus ? kx + kw + 1 : 74, plus ? wd + 19 : 88);
    if (h('bottle')) add(F.bottle20(), plus ? W - 24 : 62, plus ? 82 : 74);
    add(F.basket(lv >= 7 ? 'wicker' : 'plastic', v.occupied), plus ? x0 - 18 : 47, plus ? 44 : 72);
    if (h('shoeRack')) add(F.shoeRack(), plus ? 100 : 71, 95);
    if (!h('ac')) {
      const k = h('standFan') ? 'stand' : 'box';
      add(F.fan(k, 0), plus ? 62 : 44, plus ? 58 : 56);
      if (v.occupied) anim([F.fan(k, 0), F.fan(k, 1)], 9);
    }
    if (h('mirror')) add(F.mirror(), plus ? W - 24 : 8, plus ? 60 + 34 : 84);
    if (v.cat) {
      add(F.cat(0), plus ? 84 : 30, plus ? 78 : 72);
      anim([F.cat(0), F.cat(1)], 1.5);
    }
    if (h('pegboard')) p.slab(bx + bw + (plus ? 32 : -30), 24, 12, 14, R('#EDE8DF')).r(bx + bw + (plus ? 34 : -28), 27, 4, 4, '#C9524E').r(bx + bw + (plus ? 38 : -24), 31, 4, 4, '#4C82B8');
    if (h('plant')) add(F.plant('small', v.variant), plus ? 44 : 22, 95);
    if (h('beanbag')) add(F.beanbag(v.variant), 14, 92);
    if (h('dining')) add(F.coffeeTable(24, true), 40, 84);
    const cribAt = { x: plus ? 40 : 24, fy: plus ? 90 : 92 };
    if (v.crib) add(F.crib(v.variant), cribAt.x - 14, cribAt.fy);
    else if (v.kids) add(F.toys(), cribAt.x - 8, cribAt.fy);
    const bcx = bx + bw / 2;
    return {
      beds: [{ x: bcx, fy: isLoft ? -38 : -6, z: WALL_H + (isLoft ? 48.2 : 54.2), w: bw - 2, loft: isLoft, short: isLoft }],
      desk: isLoft ? { x: bcx, fy: 60, back: true, sit: true, z: WALL_H + 61 } : h('desk') ? { x: 27, fy: 82, sit: true } : { x: 23, fy: 78, sit: true },
      cook: { x: kx + 12, fy: wd + 26, back: true },
      wc: { x: x0 + ww / 2, fy: 30 },
      relax: [{ x: h('beanbag') ? 26 : 40, fy: h('beanbag') ? 88 : 76, sit: true, z: WALL_H + 93 }, { x: 56, fy: 82 }],
      eat: [{ x: 44, fy: 78, sit: true }, { x: 60, fy: 80, sit: true }],
      basket: { x: plus ? x0 - 10 : 52, fy: plus ? 52 : 80 },
      door: { x: plus ? 72 : 56, fy: 93 },
      crib: { x: cribAt.x + 2, fy: cribAt.fy - 11, z: WALL_H + cribAt.fy - 0.5 },
      play: cribAt,
    };
  }

  function bigRoom(): RoomSpots {
    const size = v.kind === 'medium' ? 0 : v.kind === 'mediumPlus' ? 1 : 2;
    const ww = [44, 52, 60][size];
    const lw = [34, 40, 48][size];
    const lx = W - 12 - lw;
    const x0 = lx - ww;
    const d = 46;
    const bw = 44;
    const bx = 14;
    common(bx, bw);
    const wardW = [18, 26, 34][size];
    const tvw = [24, 38, 46][size];
    const tvx = bx + bw + 2 + wardW + [1, 6, 14][size];
    const tcx = tvx + Math.floor(tvw / 2);
    if (h('rug')) {
      const rw = [36, 52, 70][size];
      const m = F.accent(v.variant);
      p.slab(tcx - rw / 2, WALL_H + 24, rw, 46, m).frame(tcx - rw / 2 + 3, WALL_H + 27, rw - 6, 40, m[0]).dither(tcx - rw / 2 + 6, WALL_H + 31, rw - 12, 32, m[2], 6);
    }
    wc(p, add, x0, ww, d, h, lv >= 8);
    loggia(lx, lw, d);
    add(F.bed(h('woodBed') ? (lv >= 8 ? 'lux' : 'wood') : 'steel', bw, v.variant), bx, 56);
    add(F.blanket(bw - 2, v.variant, false), bx + 1, 50, 6.5);
    const wk = h('glassWardrobe') || lux ? 'glass' : 'wood';
    if (h('woodWardrobe')) add(F.wardrobe(wardW, wk, 46), bx + bw + 2, 12);
    else add(F.fabricWardrobe(wardW, v.variant), bx + bw + 2, 12);
    if (h('tv')) {
      const th = Math.round(tvw * 0.56);
      p.slab(tvx, 18, tvw, th, F.DARK, '#2F3547').r(tvx + 3, 21, Math.floor(tvw * 0.4), 1, '#5E8FA8').r(tvx + 2, 18 + th - 4, tvw - 4, 2, '#4C6A5A');
      if (size > 0) add(F.coffeeTable(tvw, lux), tvx, 10);
    } else if (h('painting') || size === 2) p.slab(tvx + 4, 20, 20, 15, F.WOOD, '#9FD0E3').r(tvx + 6, 28, 16, 4, '#5E9A66').r(tvx + 15, 22, 3, 3, '#F3C76A');
    if (h('painting')) p.slab(tvx + tvw + (size ? 3 : -40), 18, 12, 14, F.WOODD, '#EDC7A0').r(tvx + tvw + (size ? 6 : -37), 22, 6, 6, '#C9524E');
    const sw = [38, 48, 62][size];
    if (h('sofa')) {
      if (h('coffeeTable')) add(F.coffeeTable([20, 26, 32][size], lux), tcx - [10, 13, 16][size], 40);
      add(F.sofaBack(sw, v.variant, lux), tcx - sw / 2, 68);
    }
    const kw = [28, 34, 38][size];
    add(F.kitchen(kw, { stove: h('stove'), induction: h('induction'), basic: !h('stove'), cooker: h('ricecooker'), kettle: h('kettle'), lux, upper: h('upperCabinet'), micro: h('microwave') && !(size === 0 && h('hood')), hood: h('hood'), coffee: h('coffee') }), x0, d + 18);
    if (h('fridge')) add(F.fridge(size === 2 ? 'large' : 'two'), x0 + kw + 1, d + 17);
    if (h('dispenser')) add(F.dispenser(), W - 24, 72);
    else if (h('bottle')) add(F.bottle20(), x0 + kw + (size === 2 ? 27 : 18), d + 18);
    const dw = [40, 46, 56][size];
    if (h('desk')) add(F.desk(dw, { lamp: h('lamp'), pc: lv >= 3, lux }), 11, 94);
    else add(F.lowTable(), 14, 92);
    const dinX = x0 + [10, 14, 20][size];
    if (h('dining')) {
      const s = h('woodWardrobe') ? 'wood' : 'stool';
      add(F.chair(s, v.variant), dinX - 14, 91);
      add(F.chair(s, v.variant), dinX + 36, 91);
      add(F.diningTable(34), dinX, 94);
    }
    if (h('partition')) add(F.slatScreen([34, 40, 44][size], 26, h('brass')), bx + 2, 66);
    else if (h('bookshelf')) add(F.bookshelf(26, 26, v.variant), bx + 8, 70);
    if (h('mirror')) add(F.mirror(), bx + bw + 4, [62, 62, 62][size]);
    if (h('floorLamp')) add(F.floorLamp(), tcx - sw / 2 - 12, 70);
    if (!h('ac')) {
      add(F.fan('stand', 0), bx + bw + 6, 74);
      if (v.occupied) anim([F.fan('stand', 0), F.fan('stand', 1)], 9);
    }
    if (h('shoeRack')) add(F.shoeRack(), [92, 98, 104][size], 95);
    if (h('plant')) {
      add(F.plant('tall', v.variant), W - 30, 94);
      if (size) add(F.plant('small', v.variant + 1), tvx + tvw + 2, 12);
    }
    if (h('purifier')) add(F.purifier(), bx + bw + 6, 78);
    const cribAt = { x: [84, 104, 130][size], fy: 92 };
    if (v.crib) add(F.crib(v.variant), cribAt.x + 2, cribAt.fy);
    else if (v.kids) add(F.toys(), cribAt.x, cribAt.fy);
    if (v.cat) {
      add(F.cat(0), tcx + sw / 2 - 4, 84);
      anim([F.cat(0), F.cat(1)], 1.5);
    }
    const doorX = 74;
    return {
      beds: [-10, 10].map((dx) => ({ x: bx + bw / 2 + dx, fy: -4, z: WALL_H + 56.2, w: bw - 2, loft: false, short: false })),
      desk: h('desk') ? { x: 11 + dw / 2, fy: 84, sit: true } : { x: 28, fy: 80, sit: true },
      cook: { x: x0 + 12, fy: d + 25, back: true },
      wc: { x: x0 + ww / 2 + 2, fy: 34 },
      relax: h('sofa') ? [-11, 9].map((dx) => ({ x: tcx + dx, fy: 66, sit: true, back: true })) : [{ x: tcx - 8, fy: 74 }, { x: tcx + 14, fy: 78 }],
      eat: [{ x: dinX - 7, fy: 90, sit: h('dining'), z: WALL_H + 92 }, { x: dinX + 43, fy: 90, sit: h('dining'), z: WALL_H + 92 }],
      laundry: { x: lx + lw / 2, fy: 42, back: true },
      basket: { x: lx + 8, fy: 52 },
      door: { x: doorX, fy: 93 },
      crib: { x: cribAt.x + 18, fy: cribAt.fy - 11, z: WALL_H + cribAt.fy - 0.5 },
      play: { x: cribAt.x + 8, fy: 82 },
    };

    function loggia(x: number, w: number, dep: number) {
      const t = R(lv >= 8 ? '#B9876A' : '#BDB3A4');
      p.r(x, WALL_H, w, dep, t[1]);
      for (let y = 7; y < dep; y += 8) p.r(x, WALL_H + y, w, 1, t[2]);
      paintWindow(p, x + 4, 14, w - 8, 34, v.window, F.STEEL);
      for (let i = 0; i < w - 8; i += 4) p.r(x + 4 + i, 36, 1, 12, F.DARK[1]);
      p.r(x + 4, 35, w - 8, 1, F.DARK[1]);
      if (h('loggiaRoof')) p.r(x + 1, 7, w - 2, 4, '#A9CFDA').r(x + 1, 7, w - 2, 1, '#D5ECEC').r(x + 1, 11, w - 2, 1, F.STEEL[2]);
      p.r(x, 4, 2, WALL_H - 4, F.WHITE[2]);
      const kind = h('washerFront') ? 'front' : 'top';
      if (h('washerTop')) {
        add(F.washer(kind, h('dryer')), x + 3, 20);
        if (v.occupied && kind === 'front' && v.variant % 2) anim([0, 1, 2, 3].map((i) => F.washer('front', h('dryer'), i, true)), 5);
      } else {
        add(F.tub('#C9524E'), x + 3, 18);
        p.r(x + 8, 44, 5, 2, F.STEEL[2]);
      }
      const rack = F.clothesRack(w - (h('washerTop') ? 20 : 8), { smart: h('smartRack'), full: v.occupied ? 0.9 : 0, v: v.variant, wet: v.wet && !h('loggiaRoof') });
      if (h('smartRack')) p.g.drawImage(rack, p.ox + x + (h('washerTop') ? 20 : 6), p.oy + 8);
      else add(rack, x + (h('washerTop') ? 19 : 6), 34);
      add(F.basket(lv >= 7 ? 'wicker' : 'plastic', v.occupied), x + 3, 42);
      if (lv >= 10) add(F.plant('small', 1), x + w - 20, 44);
      // Ngưỡng cửa lùa.
      p.r(x, WALL_H + dep - 1, w, 2, F.STEEL[1]).r(x, WALL_H + dep + 1, w, 1, F.STEEL[3]);
      if (h('loggiaRoof')) for (let y = WALL_H + dep - 22; y < WALL_H + dep; y++) for (let i = 1 + (y % 2); i < 9; i += 2) p.p(x + w - 10 + i, y, '#CDE6EE');
    }
  }
}
