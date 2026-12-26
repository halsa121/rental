import type { Floor } from '../../engine/types';
import { LAUNDRY_LEVELS, LAYOUTS, ROOM_KINDS } from '../../data/floors';
import { makeCanvas, mix, Pen, R, INK, noise } from '../pixel';
import * as F from '../sprites/furniture';
import { BUILDING_W, CELL, CORE_W, FLOOR_H, HALL_Y, HALL_D, ROOM_D, SLAB, WALL_H } from './geometry';
import { paintShell, paintWindow, type Item, type RoomView } from './room';

const HALL_TILE = '#C9BCA6';

/** Cầu thang bộ hai vế: vế trái đi lên, ô phải đi xuống. */
export function paintStairs(p: Pen, o: { up: boolean; down: boolean; depth?: number }) {
  const D = o.depth ?? ROOM_D;
  const st = R('#B7AC9C');
  const y1 = WALL_H + Math.min(78, D - 14);
  if (o.up) {
    const n = 15;
    for (let i = n; i >= 0; i--) {
      const y = y1 - i * 8;
      const l = 10 - Math.round(i * 0.2);
      const c = mix(st[1], '#F6EFE0', i * 0.018);
      p.r(l, y, 17, 4, mix(c, '#FFF0C8', 0.25)).r(l, y + 4, 17, 4, mix(c, '#3B2A4A', 0.22)).r(l, y + 7, 17, 1, st[2]).r(l, y, 1, 8, st[3]);
    }
    p.r(27, y1 - 118, 2, 124, F.WOODD[1]).r(27, y1 - 118, 1, 124, F.WOOD[0]);
    for (let y = y1 - 110; y < y1 + 8; y += 10) p.r(28, y, 1, 10, F.STEEL[2]);
    p.box(26, y1 - 8, 5, 3, 16, F.WOODD);
  }
  if (o.down) {
    const y = WALL_H + 26;
    const h = y1 - y + 6;
    p.r(31, y, 16, h, '#3A3340');
    for (let i = 0; i < 6; i++) p.r(32, y1 - 2 - i * 8, 14, 5, mix('#9C9184', '#3A3340', i * 0.17)).r(32, y1 + 3 - i * 8, 14, 2, mix('#6F665F', '#3A3340', i * 0.17));
    p.frame(30, y - 1, 18, h + 2, INK).r(30, y - 12, 18, 2, F.STEEL[1]);
    for (let x = 30; x < 48; x += 4) p.r(x, y - 12, 1, 12, F.STEEL[2]);
  }
}

export interface FloorArt {
  base: HTMLCanvasElement;
  items: Item[];
  rail: HTMLCanvasElement;
}
export interface FloorView {
  floor: Floor;
  index: number;
  used: number;
  wet: boolean;
  window: RoomView['window'];
}

/** Khung tầng: thang bộ, lô gia tiện ích đầu tầng, hành lang, sàn cắt lớp. Phòng vẽ chồng lên sau. */
export function buildFloorFrame(v: FloorView): FloorArt {
  const [base, g] = makeCanvas(BUILDING_W, FLOOR_H);
  const p = new Pen(g);
  const items: Item[] = [];
  const add = (s: HTMLCanvasElement, x: number, fy: number, zAdd = 0) => items.push({ s, x, y: WALL_H + fy - s.height, z: WALL_H + fy + zAdd });
  const shared = LAYOUTS[v.floor.layout].sharedLaundry;
  const lv = v.floor.laundryLevel;
  // Hành lang
  const t = R(HALL_TILE);
  p.r(0, HALL_Y, BUILDING_W, HALL_D, t[1]);
  for (let x = 0; x < BUILDING_W; x += 16) p.r(x, HALL_Y, 1, HALL_D, mix(t[1], t[2], 0.5));
  for (let y = 15; y < HALL_D; y += 16) p.r(0, HALL_Y + y, BUILDING_W, 1, mix(t[1], t[2], 0.5));
  const rnd = noise(v.index * 5 + 1);
  for (let i = 0; i < 70; i++) p.r(rnd() * BUILDING_W, HALL_Y + rnd() * HALL_D, 3, 1, t[0]);
  p.r(0, HALL_Y, BUILDING_W, 2, mix(t[1], '#3B2A4A', 0.25));
  // Mặt cắt bản sàn
  const y = HALL_Y + HALL_D;
  p.r(0, y, BUILDING_W, SLAB, '#D8CBB4').r(0, y, BUILDING_W, 2, '#F1E8D6').r(0, y + SLAB - 3, BUILDING_W, 3, '#A9998A').r(0, y + SLAB - 1, BUILDING_W, 1, INK).r(0, y + 2, BUILDING_W, 1, '#B9AA96');
  for (let x = 24; x < BUILDING_W; x += 48) p.r(x, y + 5, 10, 3, '#C4B59F');
  // Lõi đầu tầng
  p.r(0, WALL_H, CORE_W, ROOM_D, shared ? (lv >= 3 ? '#B9CFCB' : '#ABA296') : '#C08A56');
  if (shared) {
    const fl = R(lv >= 3 ? '#B9CFCB' : '#ABA296');
    if (lv >= 3) {
      for (let yy = 7; yy < ROOM_D; yy += 8) p.r(0, WALL_H + yy, CORE_W, 1, fl[2]);
      for (let x = 7; x < CORE_W; x += 8) p.r(x, WALL_H, 1, ROOM_D, fl[2]);
    } else p.oval(70, WALL_H + 40, 14, 5, mix(fl[1], '#6E8499', 0.35)).oval(66, WALL_H + 74, 9, 3, mix(fl[1], '#6E8499', 0.35)).r(50, WALL_H + 60, 40, 2, fl[2]);
  } else for (let yy = 7; yy < ROOM_D; yy += 8) p.r(0, WALL_H + yy, CORE_W, 1, F.WOODD[1]);
  paintShell(p, CORE_W, shared ? (lv >= 4 ? '#CFE0DB' : '#CDBF9F') : '#DCE3C4', { aged: shared && lv < 2, seed: v.index + 40, slats: shared && lv >= 10, brass: true });
  p.r(4, WALL_H, 44, ROOM_D, HALL_TILE);
  p.line(12, WALL_H, 7, WALL_H + ROOM_D - 1, INK).line(11, WALL_H, 7, WALL_H + 80, mix('#CDBF9F', INK, 0.3));
  paintStairs(p, { up: true, down: true });
  // Vách lửng tách cầu thang
  const [scr, sg] = makeCanvas(4, 90);
  const q = new Pen(sg);
  q.r(0, 0, 4, 58, '#F1E8D6').r(0, 58, 4, 24, '#D8CBB4').frame(0, 0, 4, 82, INK);
  items.push({ s: scr, x: 48, y: WALL_H + 58 - 82 + 24, z: WALL_H + 72 });

  if (shared) {
    const def = LAUNDRY_LEVELS[lv - 1];
    if (lv >= 4) for (let yy = 26; yy < WALL_H - 4; yy += 6) p.r(54, yy, 30, 1, '#A9C6C8');
    if (lv >= 8) p.r(54, 24, 30, 1, F.STEEL[1]);
    if (def.roof) {
      const c = lv >= 10 ? '#A9CFDA' : '#BFDDD8';
      p.r(52, 5, 34, 8, c).r(52, 5, 34, 1, '#EAF5F4').r(52, 13, 34, 1, F.STEEL[3]);
      for (let x = 56; x < 86; x += 6) p.r(x, 6, 1, 7, mix(c, '#F6EFE0', 0.5));
    } else paintWindow(p, 56, 12, 26, 18, v.window, F.STEEL);
    if (lv >= 2) p.r(60, 15, 18, 2, '#FFF1BF').r(59, 15, 1, 2, F.STEEL[2]).r(78, 15, 1, 2, F.STEEL[2]);
    if (def.washers) {
      const kind = lv >= 8 ? 'front' : 'top';
      const list = def.washers === 3 ? [52, 64, 76] : def.washers === 2 ? [53, 70] : [54];
      list.forEach((x, i) => {
        const dry = def.dryer && i < 2;
        add(F.washer(kind, dry, 0, false), def.washers === 3 ? 50 + i * 13 : x, 22);
        if (v.used > i * 2) Object.assign(items.at(-1)!, { a: [0, 1, 2, 3].map((k) => F.washer(kind, dry, k, true)), fps: 5 });
      });
      if (def.washers === 1) add(F.basin(), 70, 20);
    } else {
      add(F.basin(), 58, 20);
      add(F.tub('#C9524E'), 52, 34);
      add(F.tub('#4C82B8'), 70, 36);
    }
    const full = Math.min(1, v.used * 0.28);
    const wet = v.wet && !def.roof;
    const rk = F.clothesRack(38, { wire: lv === 1, smart: lv >= 7, full, v: v.index + 3, wet });
    if (lv >= 7) items.push({ s: rk, x: 51, y: 34, z: WALL_H + 78 });
    else add(rk, 51, 72);
    if (lv >= 2 && lv < 7) add(F.clothesRack(36, { full: full * 0.7, v: v.index + 9, wet }), 50, 92);
    if (lv >= 7) add(F.coffeeTable(24, lv >= 10), 60, 92);
    if (lv >= 5) for (let i = 0; i < 4; i++) p.r(56 + i * 7, 34, 5, 3, '#F0EADD').p(58 + i * 7, 35, '#C9524E');
    if (lv >= 9) p.slab(72, 26, 12, 7, F.DARK).r(74, 28, 3, 2, '#74B570').r(78, 28, 3, 2, '#E84A43');
    if (lv >= 10) add(F.plant('small', 1), 74, 95);
  } else {
    paintWindow(p, 56, 12, 26, 34, v.window, F.WOODD);
    for (let i = 0; i < 26; i += 4) p.r(56 + i, 32, 1, 14, F.DARK[1]);
    p.r(56, 31, 26, 1, F.DARK[1]);
    add(F.plant('tall', 1), 50, 24);
    add(F.plant('small', 0), 70, 16);
    add(F.shoeRack(), 72, 44);
    add(F.diningTable(24), 58, 74);
    add(F.chair('wood', 0), 50, 62);
    add(F.chair('wood', 0), 76, 62);
    add(F.plant('small', 1), 74, 94);
  }
  // Lan can hành lang: nan mảnh nhìn xuyên
  const [rail, rg] = makeCanvas(BUILDING_W, 18);
  const r = new Pen(rg);
  r.r(0, 0, BUILDING_W, 2, '#5D707D').r(0, 0, BUILDING_W, 1, '#8296A3').r(0, 15, BUILDING_W, 1, '#475061');
  for (let x = 2; x < BUILDING_W; x += 8) r.r(x, 2, 1, 14, '#475061');
  for (let x = 0; x < BUILDING_W; x += 96) r.r(x, 0, 2, 18, '#2C3240').r(BUILDING_W - 2, 0, 2, 18, '#2C3240');
  return { base, items, rail };
}

/** Ô sàn trống chờ xây hoặc phòng đang thi công. */
export function buildEmptySlot(W: number, scaffold: boolean): HTMLCanvasElement {
  const [cv, g] = makeCanvas(W, HALL_Y + 4);
  const p = new Pen(g);
  p.r(0, WALL_H, W, ROOM_D, '#A79F95');
  const rnd = noise(W);
  for (let i = 0; i < W / 2; i++) p.r(10 + rnd() * (W - 24), WALL_H + rnd() * ROOM_D, 1 + rnd() * 5, 1, rnd() < 0.5 ? '#8E867D' : '#BAB2A6');
  paintShell(p, W, '#B9AE9E', { aged: true, seed: W });
  for (let y = 12; y < WALL_H - 6; y += 7) {
    p.r(13, y, W - 26, 1, '#A08C7C');
    for (let x = 16 + (y % 2) * 6; x < W - 14; x += 13) p.r(x, y, 1, 7, '#A08C7C');
  }
  p.r(24, WALL_H + 40, 22, 9, '#C2704A').frame(24, WALL_H + 40, 22, 9, INK);
  for (let x = 28; x < 46; x += 6) p.r(x, WALL_H + 41, 1, 7, '#8E4B32');
  p.oval(W - 34, WALL_H + 48, 12, 5, '#8E867D').oval(W - 34, WALL_H + 46, 8, 4, '#C9BCA6').r(W - 32, WALL_H + 30, 2, 15, F.WOOD[1]).r(W - 34, WALL_H + 28, 6, 4, F.STEEL[1]);
  if (scaffold) {
    for (let x = 14; x < W; x += 34) p.r(x, 6, 2, HALL_Y - 12, '#C98A3A').r(x + 1, 6, 1, HALL_Y - 12, '#9A6528');
    for (let y = 24; y < HALL_Y - 20; y += 42) p.r(8, y, W - 16, 3, '#D9A05B').r(8, y + 3, W - 16, 1, '#8A5A2C');
    p.dither(10, 30, W - 20, 30, '#5E9A66', 3);
  }
  return cv;
}
export const roomX = (floor: Floor, slot: number) => {
  let x = CORE_W;
  for (let i = 0; i < slot; i++) x += ROOM_KINDS[floor.rooms[i].kind].cells * CELL;
  return x;
};
