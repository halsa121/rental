import { makeCanvas, mix, noise, Pen, R, INK, sprite } from '../pixel';
import * as F from '../sprites/furniture';
import { cartonBox, trashBag } from '../sprites/vehicles';
import { pixelText, tinyNumber } from '../text';
import { BUILDING_W, CORE_W, FENCE_Y, GATE_W, GATE_X, GROUND_D, PARK_W, PARK_X, SIDEWALK_D, TRASH_W, TRASH_X, WALL_H, WICKET_W, WICKET_X } from './geometry';
import { paintStairs } from './floor';
import { paintShell, type Item } from './room';

const RED = R('#C93E36');
const LANE = [58, 88] as const;

/** Vị trí ô đỗ xe: dãy sau quay đầu vào tường, dãy trước chừa lối cổng. */
export const PARK_SLOTS: { x: number; fy: number }[] = (() => {
  const back: { x: number; fy: number }[] = [];
  const front: { x: number; fy: number }[] = [];
  for (let x = PARK_X + 14; x < PARK_X + PARK_W - 16; x += 15) {
    const c = (x + 7 - PARK_X) % 96;
    if (c > 7 && c < 90) back.push({ x, fy: 42 });
  }
  for (let x = PARK_X + 14; x < PARK_X + PARK_W - 16; x += 15) {
    if (x > WICKET_X - 18 && x < GATE_X + GATE_W + 8) continue;
    front.push({ x, fy: 122 });
  }
  return [...back, ...front];
})();
export const LANE_FY = (LANE[0] + LANE[1]) / 2 + 2;

export interface GroundView {
  gate: number;
  parking: number;
  trash: number;
  /** 0..1.4 */
  trashFill: number;
  wet: boolean;
}

export function buildGround(v: GroundView): { base: HTMLCanvasElement; items: Item[] } {
  const [base, g] = makeCanvas(BUILDING_W, FENCE_Y + 2);
  const p = new Pen(g);
  const items: Item[] = [];
  const add = (s: HTMLCanvasElement, x: number, fy: number, zAdd = 0) => items.push({ s, x: Math.round(x), y: WALL_H + fy - s.height, z: WALL_H + fy + zAdd });
  lobby();
  parking();
  trash();
  return { base, items };

  /** Khoét lối đi qua vách, thẳng hàng với làn dắt xe của Nhà Để Xe. */
  function opening(x: number, floor: string) {
    p.r(x, WALL_H + 52, 14, 46, floor).r(x, WALL_H + 52, 14, 1, mix(floor, INK, 0.4)).r(x, WALL_H + 97, 14, 1, mix(floor, INK, 0.5));
    for (let y = 63; y < 96; y += 16) p.r(x, WALL_H + y, 14, 1, R(floor)[2]);
  }

  function lobby() {
    const q = p;
    const c = '#C9BCA6';
    q.r(0, WALL_H, CORE_W, GROUND_D, c);
    for (let y = 15; y < GROUND_D; y += 16) q.r(0, WALL_H + y, CORE_W, 1, R(c)[2]);
    for (let x = 15; x < CORE_W; x += 16) q.r(x, WALL_H, 1, GROUND_D, R(c)[2]);
    paintShell(q, CORE_W, '#D9E0C8', { seed: 3, depth: GROUND_D });
    opening(82, c);
    paintStairs(q, { up: true, down: false });
    q.slab(38, 14, 24, 18, F.WOOD, '#E3D3AC').r(41, 17, 6, 5, '#F0EADD').r(48, 17, 5, 7, '#F2D27A').r(54, 18, 5, 5, '#A9CFDA').r(41, 24, 9, 4, '#EBB3A8');
    q.slab(66, 12, 18, 22, F.STEEL);
    for (let i = 0; i < 6; i++) q.r(68 + (i % 3) * 5, 14 + Math.floor(i / 3) * 9, 4, 7, '#EDE8DF').p(69 + (i % 3) * 5, 16 + Math.floor(i / 3) * 9, '#C93E36').r(68 + (i % 3) * 5, 19 + Math.floor(i / 3) * 9, 4, 1, F.STEEL[3]);
    if (v.gate >= 4) q.slab(40, 36, 18, 13, R('#4C82B8'), '#EDE8DF').r(42, 38, 14, 2, '#C93E36').r(42, 41, 12, 1, '#7B828F').r(42, 43, 13, 1, '#7B828F').r(42, 45, 10, 1, '#7B828F');
    if (v.gate >= 7) {
      add(sprite('shipshelf', 34, 40, (s) => {
        s.r(0, 0, 34, 3, '#475061').r(0, 0, 34, 1, '#6B7890');
        for (const x of [1, 31]) s.r(x, 3, 2, 36, '#475061');
        for (const y of [16, 28, 37]) s.r(1, y, 32, 2, F.WOOD[1]).r(1, y + 2, 32, 1, F.WOOD[3]);
        s.g.drawImage(cartonBox(), 4, 6);
        s.g.drawImage(cartonBox(), 18, 18);
      }), 52, 40);
    } else add(F.chair('stool', 2), 60, 34);
    if (v.gate >= 9) add(F.plant('tall', 1), 70, 116);
  }

  function parking() {
    const L = v.parking;
    const x0 = PARK_X;
    const q = p;
    const floor = L >= 7 ? '#A8B0BC' : L >= 5 ? '#B3AA9C' : L >= 2 ? '#A9A196' : '#9C958B';
    const m = R(floor);
    q.r(x0, WALL_H, PARK_W, GROUND_D, floor);
    const rnd = noise(77);
    if (L >= 10) q.r(x0, WALL_H, PARK_W, 46, '#CBD1D9').r(x0, WALL_H + 90, PARK_W, 38, '#CBD1D9');
    if (L >= 7) for (let i = 0; i < 26; i++) q.r(x0 + rnd() * PARK_W, WALL_H + rnd() * GROUND_D, 10, 1, '#DCE1E6');
    else if (L >= 5) {
      for (let y = 7; y < GROUND_D; y += 8) q.r(x0, WALL_H + y, PARK_W, 1, mix(floor, m[2], 0.45));
      for (let x = 11; x < PARK_W; x += 12) q.r(x0 + x, WALL_H, 1, GROUND_D, mix(floor, m[2], 0.45));
    } else for (let i = 0; i < (L === 1 ? 260 : 120); i++) q.r(x0 + rnd() * PARK_W, WALL_H + rnd() * GROUND_D, 1 + rnd() * 7, 1, rnd() < 0.5 ? m[2] : m[0]);
    if (L === 1) for (const [x, y, w] of [[70, 60, 16], [210, 96, 22], [330, 70, 14], [430, 100, 18]]) q.oval(x0 + x, WALL_H + y, w, 4, mix(floor, '#454757', 0.35)).oval(x0 + x + 4, WALL_H + y, w - 7, 2, mix(floor, '#454757', 0.55));
    // Tường sau
    const wall = L >= 7 ? '#DDE2E4' : L >= 2 ? '#E2D9C4' : '#C6BAA0';
    q.r(x0, 0, PARK_W, WALL_H, wall).r(x0, WALL_H - 14, PARK_W, 14, L >= 7 ? '#7D8694' : mix(wall, '#8A7F78', 0.4));
    if (L >= 7) q.r(x0, WALL_H - 16, PARK_W, 2, '#E5B742');
    if (L < 3) for (let i = 0; i < 60; i++) q.r(x0 + rnd() * PARK_W, 8 + rnd() * 34, 2 + rnd() * 8, 1, mix(wall, '#8A7F78', 0.35));
    q.r(x0, 0, PARK_W, 4, '#F1E8D6').r(x0, 3, PARK_W, 1, INK).r(x0, WALL_H, PARK_W, 2, mix(floor, INK, 0.35));
    // Vạch kẻ
    if (L >= 3) {
      const line = L >= 7 ? '#F2EDE4' : '#E5DED0';
      for (const s of PARK_SLOTS) {
        const y = WALL_H + s.fy;
        q.r(s.x - 1, y - 32, 1, 34, line).r(s.x + 14, y - 32, 1, 34, line);
      }
      q.r(x0 + 8, WALL_H + 48, PARK_W - 16, 1, L >= 7 ? '#E5B742' : line).r(x0 + 8, WALL_H + 88, WICKET_X - x0 - 12, 1, L >= 7 ? '#E5B742' : line);
    }
    if (L >= 7) for (const x of [150, 230, 440, 520]) q.r(x, WALL_H + 67, 18, 3, '#F2EDE4').r(x + 14, WALL_H + 64, 3, 9, '#F2EDE4').r(x + 17, WALL_H + 66, 3, 5, '#F2EDE4').p(x + 20, WALL_H + 68, '#F2EDE4');
    if (L >= 10) PARK_SLOTS.forEach((s, i) => tinyNumber(g, String(i + 1), s.x + (i > 8 ? 3 : 5), WALL_H + s.fy + 4 - (s.fy > 100 ? 40 : 0), '#454B57'));
    if (L >= 9) for (const s of PARK_SLOTS) if (s.fy < 60) for (let i = 0; i < 12; i++) q.r(s.x + 1 + i, WALL_H + 7, 1, 3, i % 4 < 2 ? '#E5B742' : '#36394A');
    // Đèn
    const lights = L >= 8 ? [0, 1, 2, 3, 4] : L >= 2 ? [0, 2, 4] : [2];
    for (const i of lights) q.r(x0 + 30 + i * 96, 7, 36, 2, L === 1 ? '#D9CFA8' : '#FFF1BF').r(x0 + 28 + i * 96, 7, 2, 2, F.STEEL[2]).r(x0 + 66 + i * 96, 7, 2, 2, F.STEEL[2]);
    if (L >= 10) q.r(x0 + 4, 5, PARK_W - 8, 1, '#FFF1BF');
    if (L >= 2) {
      for (let i = 0; i < 6; i++) q.r(x0 + 14 + i * 11, 24, 2, 2, F.STEEL[2]);
      for (const [i, c] of [[0, '#E3B23F'], [2, '#4C82B8'], [3, '#5E9A66']] as const) q.r(x0 + 12 + i * 11, 26, 7, 14, c).r(x0 + 12 + i * 11, 26, 1, 14, mix(c, '#F6EFE0', 0.4)).r(x0 + 14 + i * 11, 40, 3, 2, c);
    }
    if (L >= 5) camera(x0 + 90, 12);
    if (L >= 6) {
      q.r(x0 + 390, 8, 84, 40, '#CFE0DB').r(x0 + 390, 8, 84, 2, '#5E9A66');
      for (let i = 0; i < 5; i++) {
        const x = x0 + 396 + i * 15;
        if (L >= 10) q.slab(x, 16, 9, 26, R('#EDE8DF')).r(x + 2, 19, 5, 6, '#2F3547').p(x + 4, 21, '#74B570').line(x + 8, 28, x + 11, 38, INK).r(x + 11, 12, 1, 34, '#A9CFDA');
        else q.slab(x, 24, 8, 9, F.WHITE).p(x + 2, 27, i % 2 ? '#74B570' : '#E5B742').r(x + 5, 27, 1, 3, INK);
      }
      q.map(x0 + 428, 10, ['..yy', '.yy.', 'yyyy', '.yy.', 'yy..'], { y: '#E5B742' });
      q.slab(x0 + 366, 12, 18, 18, F.STEEL).oval(x0 + 375, 21, 6, 6, F.DARK[1]).r(x0 + 370, 20, 11, 2, F.STEEL[0]).r(x0 + 374, 16, 2, 11, F.STEEL[0]);
    }
    if (L >= 7) q.slab(x0 + 200, 14, 22, 28, RED).r(x0 + 203, 18, 16, 3, '#F2EDE4').oval(x0 + 211, 31, 6, 6, '#8C2528').oval(x0 + 211, 31, 3, 3, '#ED6D5A');
    if (L >= 7) for (let i = 0; i < 5; i++) q.r(x0 + 46 + i * 96, 4, 6, 2, '#F2EDE4').p(x0 + 49 + i * 96, 6, '#E84A43');
    if (L >= 8) for (let i = 0; i < 12; i++) q.slab(x0 + 104 + (i % 6) * 14, 16 + Math.floor(i / 6) * 13, 14, 13, F.STEEL, '#7F93A6').r(x0 + 113 + (i % 6) * 14, 21 + Math.floor(i / 6) * 13, 2, 2, F.BRASS);
    if (L >= 9) q.r(x0 + 238, 14, 6, 6, '#C93E36').r(x0 + 239, 12, 4, 2, '#ED6D5A');
    // Cột chịu lực theo nhịp 6 ô
    for (let i = 0; i <= 5; i++) {
      const x = x0 + i * 96 - 5;
      q.r(x, 0, 10, WALL_H + 4, '#CFC4AF').r(x, 0, 2, WALL_H + 4, '#EFE6D2').r(x + 8, 0, 2, WALL_H + 4, '#A9998A');
      if (i === 0 || i === 5) continue;
      add(sprite(`col${L >= 4}${L >= 3 && i === 2}${L >= 9 && i === 4}${L >= 7}`, 24, 72, (s) => {
        s.box(7, 0, 10, 4, 66, R('#D8CBB4'));
        if (L >= 7) for (let k = 0; k < 14; k++) s.r(8, 56 + k, 8, 1, Math.floor((k + 2) / 4) % 2 ? '#E5B742' : '#36394A');
        if (L >= 4) s.r(9, 34, 6, 5, '#C93E36').r(10, 35, 4, 1, '#F2EDE4').r(9, 42, 5, 12, RED[1]).r(9, 42, 1, 12, RED[0]).r(10, 40, 3, 2, INK).r(13, 43, 2, 3, INK);
        if (L >= 3 && i === 2) s.oval(6, 16, 6, 6, '#E07B39').oval(6, 16, 5, 5, '#A9CFDA').line(3, 17, 7, 13, '#EAF5F4');
        if (L >= 9 && i === 4) s.slab(16, 46, 8, 18, R('#E5B742')).oval(20, 52, 2, 2, '#F2EDE4').line(18, 63, 22, 69, INK);
      }), x - 7, 58);
    }
    if (L >= 4) q.slab(x0 + 296, 22, 26, 20, F.STEEL).r(x0 + 298, 28, 22, 1, F.STEEL[3]).r(x0 + 299, 24, 6, 4, '#C9524E').r(x0 + 307, 24, 6, 4, '#4C82B8').r(x0 + 315, 24, 5, 4, '#E3A03F').r(x0 + 300, 34, 6, 5, '#5E9A66').r(x0 + 310, 34, 6, 5, '#EDE8DF');
  }

  function camera(x: number, y: number) {
    p.r(x, y, 9, 5, '#EDE8DF').r(x, y + 4, 9, 1, F.STEEL[2]).r(x + 8, y + 1, 2, 3, INK).r(x + 2, y - 3, 2, 3, F.STEEL[2]);
  }

  function trash() {
    const L = v.trash;
    const x0 = TRASH_X;
    const W = TRASH_W;
    const q = p;
    const floor = L >= 7 ? '#D9DEDC' : L >= 3 ? '#B8B4AA' : '#A29A8E';
    const m = R(floor);
    q.r(x0, WALL_H, W, GROUND_D, floor);
    if (L >= 3) {
      for (let y = 7; y < GROUND_D; y += 8) q.r(x0, WALL_H + y, W, 1, mix(floor, m[2], 0.5));
      for (let x = 7; x < W; x += 8) q.r(x0 + x, WALL_H, 1, GROUND_D, mix(floor, m[2], 0.5));
      q.r(x0 + 12, WALL_H + 58, W - 24, 3, '#7B828F');
      for (let x = 14; x < W - 14; x += 4) q.r(x0 + x, WALL_H + 58, 2, 3, '#4A4854');
    } else {
      const rnd = noise(9);
      for (let i = 0; i < 80; i++) q.r(x0 + 10 + rnd() * (W - 24), WALL_H + rnd() * GROUND_D, 1 + rnd() * 6, 1, rnd() < 0.6 ? m[2] : m[0]);
      if (v.trashFill > 0.5) q.oval(x0 + 44, WALL_H + 62, 20, 5, '#7F8A5A').oval(x0 + 54, WALL_H + 70, 12, 3, '#6F7A50');
    }
    paintShell(q.at(x0, 0), W, L >= 7 ? '#E4ECEA' : L >= 4 ? '#DCD9C6' : '#BFB396', { aged: L < 3, seed: 21, depth: GROUND_D, slats: L >= 10 });
    opening(x0, floor);
    if (L >= 7 && L < 10) for (let y = 10; y < WALL_H - 4; y += 6) q.r(x0 + 11, y, W - 22, 1, '#C5CFCB');
    if (L >= 3) q.r(x0 + 74, 38, 2, 14, F.STEEL[1]).r(x0 + 71, 38, 4, 2, F.STEEL[2]).r(x0 + 72, 36, 3, 2, '#C93E36').line(x0 + 71, 40, x0 + 68, 50, '#5E9A66');
    if (L >= 4) {
      q.r(x0 + 8, 6, W - 16, 8, '#6E8FA0').r(x0 + 8, 6, W - 16, 1, '#A9CFDA').r(x0 + 8, 13, W - 16, 1, INK);
      for (let x = 12; x < W - 10; x += 6) q.r(x0 + x, 7, 1, 6, '#56737F');
      q.slab(x0 + 20, 19, 26, 14, R('#5E9A66'), '#F0EADD').r(x0 + 23, 22, 20, 1, '#5E9A66').r(x0 + 23, 25, 15, 1, '#7B828F').r(x0 + 23, 28, 18, 1, '#7B828F');
    }
    if (L >= 7) q.slab(x0 + 52, 17, 16, 16, F.STEEL).oval(x0 + 60, 25, 5, 5, F.DARK[1]).r(x0 + 56, 24, 9, 2, F.STEEL[0]).r(x0 + 24, 15, 30, 2, '#FFF1BF');
    if (L >= 8) q.slab(x0 + 70, 18, 14, 18, F.WHITE).r(x0 + 72, 21, 4, 5, '#5D9459').r(x0 + 78, 21, 3, 6, '#4C82B8');
    // Thùng rác
    const bags = Math.round(Math.min(1.4, v.trashFill) * (L === 1 ? 10 : L < 5 ? 6 : 7));
    const over = L >= 5 ? Math.max(0, bags - 6) : L >= 2 ? Math.max(0, bags - 3) : bags;
    if (L === 1) {
      for (let i = 0; i < bags; i++) add(trashBag(), x0 + 20 + ((i * 17) % 52), 30 + ((i * 11) % 31));
    } else {
      const cols = L >= 6 ? ['#5D9459', '#E0B248', '#7B828F'] : L >= 5 ? ['#5D9459', '#5D9459', '#5D9459'] : L >= 3 ? ['#5D9459', '#5D9459'] : ['#5D9459'];
      const big = L >= 5;
      cols.forEach((c, i) => add(sprite(`tbin${c}${big}${L >= 8}${v.trashFill > 0.8}`, 24, 38, (s) => {
        const r = R(c);
        const w = big ? 22 : 18;
        const h = big ? 28 : 22;
        const y = 36 - h;
        if (v.trashFill > 0.8) s.r(4, y - 4, 12, 6, '#4A4854').r(6, y - 6, 5, 3, '#74717F');
        s.box(0, y, w, 5, h - 8, r).r(0, y - 1 + 5, w, 2, r[3]).r(3, y + 11, w - 8, 7, r[0]).r(5, y + 13, w - 12, 3, '#F0EADD');
        if (big) s.r(2, 35, 4, 3, INK).r(w - 6, 35, 4, 3, INK);
        if (L >= 8) s.r(8, 35, 7, 2, F.STEEL[1]);
      }), x0 + (cols.length === 3 ? 13 + i * 24 : 20 + i * 24), 42));
      for (let i = 0; i < over; i++) add(trashBag(), x0 + 18 + ((i * 13) % 52), 54 + ((i * 5) % 14));
    }
    if (L >= 2 && L < 10) add(sprite('broom', 12, 40, (s) => (s.r(5, 0, 2, 26, F.WOOD[1]).r(2, 26, 8, 12, '#C79A5C').r(3, 28, 1, 10, '#8A5A2C').r(6, 28, 1, 10, '#8A5A2C'))), x0 + 80 - 4, 30);
    if (L >= 9) add(sprite('cartonrack', 30, 26, (s) => {
      s.frame(0, 4, 30, 22, F.STEEL[2]);
      for (let i = 0; i < 5; i++) s.r(3 + i * 5, 2 + (i % 2) * 2, 4, 22, i % 2 ? '#C79A5C' : '#B0864A');
      s.slab(22, 14, 8, 12, R('#E07B39')).r(24, 17, 4, 2, '#F0EADD');
    }), x0 + 14, 84);
    if (L >= 6) {
      // Vách ngăn cắt lửng có cửa lùa ở phía trước.
      const [sc, sg] = makeCanvas(W - 14, 26);
      const s = new Pen(sg);
      const glass = L >= 10;
      for (let x = 0; x < W - 14; x++) {
        const door = x > 26 && x < 56;
        if (door) continue;
        if (glass) for (let y = 3 + (x % 2); y < 24; y += 2) s.p(x, y, '#D5ECEC');
        else if (x % 4 < 2) s.r(x, 2, 1, 22, x % 4 ? F.WOOD[2] : F.WOOD[1]);
      }
      s.r(0, 0, 27, 3, glass ? F.WOODD[1] : F.STEEL[1]).r(56, 0, W - 70, 3, glass ? F.WOODD[1] : F.STEEL[1]).r(0, 23, 27, 3, F.STEEL[2]).r(56, 23, W - 70, 3, F.STEEL[2]);
      s.r(26, 0, 2, 26, INK).r(55, 0, 2, 26, INK);
      add(sc, x0 + 7, 100);
      if (glass) for (const x of [8, 66]) add(F.plant('small', 1), x0 + x, 116);
    }
  }
}

/* ───────── Mặt tiền: vỉa hè, đường, hàng rào, cổng ───────── */

export function paintStreet(p: Pen, x0: number, x1: number, wet: boolean) {
  const walk = wet ? '#9C9288' : '#B8ADA0';
  const m = R(walk);
  const y = FENCE_Y;
  p.r(x0, y, x1 - x0, SIDEWALK_D, walk);
  for (let j = 0; j < SIDEWALK_D; j += 8) {
    p.r(x0, y + j + 7, x1 - x0, 1, mix(walk, m[2], 0.6));
    for (let x = x0 - (x0 % 16) + ((j / 8) % 2) * 8; x < x1; x += 16) p.r(x, y + j, 1, 7, mix(walk, m[2], 0.6));
  }
  p.r(x0, y + SIDEWALK_D - 5, x1 - x0, 3, wet ? '#C9C0B2' : '#E0D6C6').r(x0, y + SIDEWALK_D - 2, x1 - x0, 4, '#8E857B');
  const ry = y + SIDEWALK_D + 2;
  const road = wet ? '#464857' : '#636673';
  p.r(x0, ry, x1 - x0, 90, road);
  const rnd = noise(5 + x0);
  for (let i = 0; i < (x1 - x0) / 3; i++) p.r(x0 + rnd() * (x1 - x0), ry + 2 + rnd() * 80, 1 + rnd() * 3, 1, rnd() < 0.5 ? '#454754' : mix(road, '#9CA4B0', 0.25));
  for (let x = x0 - (x0 % 40); x < x1; x += 40) p.r(x, ry + 34, 22, 3, '#E0D6C6');
}

/** Hàng rào và trụ: phần tĩnh, nan mảnh để nhìn xuyên vào nhà xe. */
export function buildFence(L: number, name: string, full: boolean): HTMLCanvasElement {
  const H = 78;
  const [cv, g] = makeCanvas(BUILDING_W, H);
  const p = new Pen(g);
  const base = H - 2;
  const bar = L >= 7 ? R('#475061') : L >= 2 ? R('#5D707D') : R('#8A7565');
  const h = L >= 5 ? 32 : 26;
  const seg = (a: number, b: number) => {
    const wall = L >= 8 ? R('#8D8F96') : L >= 3 ? R('#E3D8BE') : R('#BDB09A');
    p.box(a, base - 9, b - a, 2, 7, wall);
    p.r(a, base - h, b - a, 2, bar[1]).r(a, base - h, b - a, 1, bar[0]);
    for (let x = a + 4; x < b - 2; x += L >= 7 ? 6 : 9) p.r(x, base - h - (L >= 5 ? 3 : 0), 1, h - 9 + (L >= 5 ? 3 : 0), bar[1]);
    if (L < 2) for (let x = a + 11; x < b - 6; x += 37) p.r(x, base - h, 3, 2, '#A8623A');
    if (L >= 10) p.r(a, base - 11, b - a, 1, F.BRASS);
  };
  const wick = L >= 4;
  seg(0, wick ? WICKET_X - 4 : GATE_X - 12);
  if (wick) seg(WICKET_X + WICKET_W + 2, GATE_X - 12);
  seg(GATE_X + GATE_W + 12, BUILDING_W);
  if (L >= 5) for (const x of [40, 180, 470, 620]) p.r(x, base - h - 5, 4, 3, '#FFF1BF').r(x, base - h - 2, 4, 1, INK);
  // Trụ cổng
  const pil = L >= 10 ? R('#3F4B66') : L >= 8 ? R('#8D8F96') : L >= 3 ? R('#E3D8BE') : L === 2 ? R('#CFC4AF') : R('#B5A58C');
  for (const x of [GATE_X - 12, GATE_X + GATE_W]) {
    p.box(x, base - 50, 12, 5, 44, pil);
    if (L === 1) p.r(x + 3, base - 38, 5, 3, '#A8623A').r(x + 6, base - 22, 4, 4, '#A8623A').r(x + 2, base - 14, 6, 1, pil[2]);
    if (L >= 8) for (let y = base - 42; y < base - 6; y += 8) p.r(x + 1, y, 10, 1, pil[2]).r(x + ((y / 8) % 2 ? 4 : 7), y, 1, 8, pil[2]);
    if (L >= 8) p.r(x + 4, base - 40, 4, 30, F.WOOD[1]).r(x + 5, base - 40, 1, 30, F.WOOD[0]);
    if (L >= 10) p.r(x, base - 46, 12, 1, F.BRASS).r(x, base - 8, 12, 1, F.BRASS);
    if (L >= 2) p.oval(x + 6, base - 54, 4, 4, '#C98A3A').oval(x + 6, base - 54, 3, 3, '#FFF1BF');
    if (L >= 8) p.g.drawImage(F.plant('small', 1), x < GATE_X ? x - 20 : x + 12, base - 20);
  }
  if (L >= 2) p.r(GATE_X + GATE_W + 3, base - 30, 5, 6, '#EDE8DF').p(GATE_X + GATE_W + 5, base - 27, '#C93E36');
  if (L >= 9) p.slab(GATE_X + GATE_W + 1, base - 34, 9, 14, F.DARK, '#5E8FA8').r(GATE_X + GATE_W + 3, base - 24, 5, 2, '#CDE6EE');
  if (L >= 3) p.slab(GATE_X - 30, base - 26, 15, 11, R('#C93E36')).r(GATE_X - 27, base - 22, 9, 1, INK);
  if (L >= 5) p.r(GATE_X - 20, base - 52, 9, 5, '#EDE8DF').r(GATE_X - 22, base - 51, 2, 3, INK).r(GATE_X - 13, base - 47, 2, 4, F.STEEL[2]);
  if (L >= 8) p.r(GATE_X + GATE_W + 11, base - 52, 9, 5, '#EDE8DF').r(GATE_X + GATE_W + 20, base - 51, 2, 3, INK);
  // Mái che cổng
  if (L >= 4) {
    const c = L >= 10 ? F.WOODD : L >= 7 ? R('#475061') : R('#B5533C');
    p.box(GATE_X - 18, base - 66, GATE_W + 36, 7, 3, c);
    for (let x = GATE_X - 14; x < GATE_X + GATE_W + 16; x += 6) p.r(x, base - 65, 1, 6, c[1]);
    if (L >= 10) p.r(GATE_X - 18, base - 57, GATE_W + 36, 1, F.BRASS);
  }
  // Biển hiệu
  const cx = GATE_X + GATE_W / 2;
  if (L === 1) {
    p.slab(GATE_X - 66, base - 25, 50, 15, R('#EDE3C8')).r(GATE_X - 62, base - 21, 41, 1, '#C93E36').r(GATE_X - 60, base - 18, 36, 1, '#3B5278').r(GATE_X - 57, base - 15, 30, 1, '#3B5278');
  } else {
    const t = pixelText(name.toUpperCase().slice(0, 22), L >= 7 ? '#5A2F1E' : '#F2EDE4');
    const w = Math.max(60, t.width + 10);
    const y = L >= 4 ? base - 77 : base - 72;
    p.slab(cx - w / 2, y, w, 15, L >= 7 ? R('#F6D88E') : R('#2F6B8A'));
    if (L >= 10) p.frame(cx - w / 2 - 1, y - 1, w + 2, 17, F.BRASS);
    p.g.drawImage(t, Math.round(cx - t.width / 2), y + 1);
    if (L < 4) p.r(GATE_X - 6, y + 14, 2, 14, F.STEEL[2]).r(GATE_X + GATE_W + 4, y + 14, 2, 14, F.STEEL[2]);
  }
  if (L >= 9) {
    const t = pixelText(full ? 'HẾT PHÒNG' : 'CÒN PHÒNG', full ? '#E84A43' : '#74B570');
    p.slab(GATE_X + GATE_W + 108, base - 36, t.width + 6, 14, F.DARK, '#2C3240');
    p.g.drawImage(t, GATE_X + GATE_W + 111, base - 36);
  }
  return cv;
}
/** Cánh cổng chính, open 0..1 (đã easing). Vẽ từ chân hàng rào y. */
export function drawGate(p: Pen, L: number, open: number, wicket: number) {
  const y = FENCE_Y;
  const bar = L >= 10 ? R('#3F4B66') : L >= 7 ? R('#475061') : L >= 2 ? R('#5D707D') : R('#8A7565');
  const leaf = (x: number, w: number, h: number) => {
    if (w < 3) return;
    p.frame(x, y - h, w, h - 2, bar[2]).r(x, y - h, w, 2, bar[1]).r(x, y - 5, w, 3, bar[1]).r(x, y - Math.floor(h / 2), w, 1, bar[1]);
    const n = Math.max(1, Math.round(w / 6));
    for (let i = 1; i < n; i++) p.r(x + Math.round((w * i) / n), y - h + 2, 1, h - 6, bar[1]);
    if (L >= 8) p.r(x, y - h + 8, w, 3, F.WOOD[1]);
    if (L >= 10) p.r(x, y - h + 12, w, 1, F.BRASS);
  };
  const H = L >= 5 ? 36 : 32;
  if (L >= 8) leaf(GATE_X + Math.round((GATE_W - 12) * open), GATE_W, H);
  else {
    const w = Math.round((GATE_W / 2) * (1 - open * 0.82));
    leaf(GATE_X, w, H);
    leaf(GATE_X + GATE_W - w, w, H);
    if (L < 6 && open < 0.05) p.r(GATE_X + GATE_W / 2 - 3, y - 19, 6, 5, F.BRASS).r(GATE_X + GATE_W / 2 - 2, y - 22, 4, 3, F.STEEL[1]);
  }
  if (L >= 4) {
    p.r(WICKET_X - 4, y - 40, 4, 40, bar[1]).r(WICKET_X + WICKET_W, y - 40, 4, 40, bar[1]).r(WICKET_X - 4, y - 42, WICKET_W + 8, 3, bar[1]);
    leaf(WICKET_X, Math.round(WICKET_W * (1 - wicket * 0.8)), 38);
    if (L >= 6) p.slab(WICKET_X + WICKET_W, y - 26, 6, 9, F.DARK).p(WICKET_X + WICKET_W + 3, y - 23, '#74B570');
  }
  if (L >= 3) for (let i = 0; i < GATE_W; i += 6) p.r(GATE_X + i, y + 2, 3, 5, '#A9998A');
}
