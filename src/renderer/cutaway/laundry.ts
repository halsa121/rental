/** Trục đầu tầng: cầu thang bộ (72px) + Khu Giặt Phơi Chung cấp 1-10 hoặc Sảnh Ban Công */
import * as F from '../furniture';
import { COLUMN_W, DEPTH, WALL, persp, warp } from '../geom';
import { GLASS, GOLD, INK, LAMP, LED_GREEN, P } from '../palette';
import { block, dot, ellipse, hline, line, oval, panel, poly, rect, rrect, stroke, vline, type Ctx } from '../pixel';
import { mapV, paintFloor, paintWall, type Item, type Spot } from './room';

export { COLUMN_W } from '../geom';
export const STAIR_W = 72;

export interface ColumnLayout {
  bg: (c: Ctx) => void;
  items: Item[];
  spots: Spot[];
  lamps: { u: number; y: number; r: number }[];
}

/** Cầu thang bộ có tay vịn, bậc cao dần về phía sau. Tọa độ tính từ mép trái tòa nhà. */
export function stairs(c: Ctx, depth: number = DEPTH) {
  const x0 = Math.round(warp(0, 0, depth)), x1 = Math.round(warp(STAIR_W, 0, depth));
  paintFloor(c, 0, STAIR_W, WALL, depth, 'tile', 0, depth);
  rect(c, x0, 0, x1 - x0, WALL, '#D9B48C');
  rect(c, x0, 0, x1 - x0, 7, '#FBEFD0');
  hline(c, x0, 0, x1 - x0, INK);
  // đồng hồ điện
  for (let i = 0; i < 4; i++) {
    const x = x0 + 8 + (i % 2) * 24, y = 14 + Math.floor(i / 2) * 22;
    panel(c, x, y, 19, 18, P.metal, 3);
    rect(c, x + 4, y + 4, 11, 6, '#4E6A8C');
    hline(c, x + 5, y + 13, 9, P.red.m);
  }
  const n = 10;
  const stepV = (depth - 44) / n;
  for (let i = n; i >= 0; i--) {
    const v = Math.round(depth - 14 - i * stepV);
    const rise = 6 + i * 8;
    const xl = warp(5, v, depth), w = 60 * persp(v, depth);
    block(c, xl, WALL + v, w, Math.round(stepV), rise, P.woodPale, 1, '#F1DDB4');
    rect(c, xl + 2, WALL + v - rise - 2, w - 4, 2, P.wood.m);
  }
  // tay vịn
  const at = (i: number) => {
    const v = depth - 14 - i * stepV;
    return { x: Math.round(warp(68, v, depth)), y: Math.round(WALL + v - (6 + i * 8)) };
  };
  for (let i = 0; i <= n; i += 2) {
    const p = at(i);
    rect(c, p.x - 2, p.y - 30, 4, 32, P.steel.o);
    rect(c, p.x - 1, p.y - 30, 1, 30, P.metal.l);
  }
  const a = at(0), b = at(n);
  stroke(c, a.x, a.y - 32, b.x, b.y - 32, P.woodDark.o, 6);
  stroke(c, a.x, a.y - 31, b.x, b.y - 31, P.wood.l, 2);
}

const cache = new Map<string, ColumnLayout>();
const item = (sprite: F.Sprite, u: number, v: number, sort?: number): Item => ({
  sprite, u: u * 2, v: mapV(v), sort: sort === undefined ? undefined : mapV(sort),
});
const spot = (kind: Spot['kind'], u: number, v: number): Spot => ({ kind, u: u * 2, v: mapV(v) });

export function laundryLayout(level: number, occupied: boolean, rainy: boolean, spin: number, floorNo: number): ColumnLayout {
  const key = `${level}|${occupied}|${rainy}|${level >= 8 ? spin : 0}|${floorNo}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const lv = level;
  const items: Item[] = [];
  const put = (sprite: F.Sprite, u: number, v: number, sort?: number) => items.push(item(sprite, u, v, sort));
  const wet = rainy && lv < 4;

  if (lv <= 2) {
    put(F.handBasin(), 38, 18);
    put(F.handBasin(), 60, 18);
    put(F.basins(), 70, 46);
  } else {
    const n = lv >= 5 ? 3 : 2;
    for (let i = 0; i < n; i++) put(F.washer(lv >= 8 ? 'front' : 'top', lv >= 6 && i < 2, spin), 37 + i * 20, 20);
  }
  if (lv <= 1) put(F.basins(), 40, 48);
  if (lv >= 2 && lv <= 5) put(F.shelfUnit(14), 80, lv >= 5 ? 50 : 24, lv >= 5 ? 50 : 20);
  if (lv >= 7) put(F.foldTable(), 76, 52);
  put(F.dryingRack(48, { kind: lv >= 7 ? 'smart' : lv >= 2 ? 'pole' : 'wire', wet, full: occupied, seed: floorNo }), 40, 76);
  if (lv >= 10) { put(F.plant(1), 40, 96); put(F.plant(1), 62, 96); put(F.plant(1), 82, 96); }
  if (lv >= 9) put(F.foldTable(), 38, 52);

  const layout: ColumnLayout = {
    items,
    spots: [spot('laundry', 50, 36), spot('laundry', 72, 36), spot('laundry', 62, 88)],
    lamps: lv >= 2 ? [{ u: 136, y: 20, r: lv >= 8 ? 80 : 56 }] : [],
    bg: (c) => {
      const x = Math.round(warp(STAIR_W, 0)), x1 = Math.round(warp(COLUMN_W, 0));
      const w = x1 - x;
      // sàn
      paintFloor(c, STAIR_W, COLUMN_W, WALL, DEPTH, lv >= 3 ? 'tile' : lv === 2 ? 'wet' : 'rough', floorNo);
      // tường sau
      paintWall(c, x, x1, 0, WALL, lv >= 10 ? P.navy : lv >= 8 ? P.white : lv >= 3 ? P.cream : P.lime, lv, floorNo);
      if (lv >= 4 && lv < 8) {
        rect(c, x, WALL - 50, w, 50, P.tile.m);
        for (let y = WALL - 50; y < WALL; y += 12) hline(c, x, y, w, P.tile.d);
        for (let i = 0; i < w; i += 16) vline(c, x + i, WALL - 50, 50, P.tile.d);
      }
      if (lv >= 8 && lv < 10) for (let y = 16; y < WALL; y += 10) { hline(c, x, y, w, P.white.d); for (let i = y % 20; i < w; i += 22) vline(c, x + i, y, 10, P.white.d); }
      if (lv >= 10) for (let i = 4; i < w - 4; i += 11) { rect(c, x + i, 26, 6, WALL - 26, P.wood.m); vline(c, x + i, 26, WALL - 26, P.wood.l); }
      if (lv === 1) { line(c, x + 8, WALL + 74, x1 - 6, WALL + 80, P.cement.o); ellipse(c, x + 52, WALL + 66, 28, 8, 'rgba(91,124,155,0.3)'); }
      if (wet) for (let i = 0; i < 7; i++) ellipse(c, x + 16 + ((i * 43) % (w - 30)), WALL + 90 + ((i * 29) % 90), 10, 4, 'rgba(91,124,155,0.4)');
      // mái che
      if (lv >= 4) {
        const glass = lv >= 10;
        rect(c, x, 0, w, 24, glass ? '#C4E2E4' : '#C9D5CC');
        for (let i = 0; i < w; i += glass ? 26 : 9) rect(c, x + i, 0, 2, 24, glass ? P.steel.m : '#A9B9B4');
        rect(c, x, 24, w, 4, glass ? P.steel.d : P.metal.d);
        rect(c, x, 28, w, 4, 'rgba(90,52,30,0.16)');
      }
      // đèn
      if (lv >= 2) { panel(c, x + 24, 32, lv >= 8 ? 72 : 40, 8, P.metal, 3); rect(c, x + 28, 34, lv >= 8 ? 64 : 32, 3, LAMP); }
      // biển số chỗ phơi
      if (lv >= 5) for (let i = 0; i < 3; i++) { panel(c, x + 8 + i * 38, 46, 30, 16, P.white, 3); for (let k = 0; k <= i; k++) rect(c, x + 16 + i * 38 + k * 6, 50, 3, 8, P.navy.m); }
      // quạt thông gió
      if (lv >= 6) { oval(c, x + w - 18, 52, 12, 12, P.metal); ellipse(c, x + w - 18, 52, 8, 8, P.steel.d); stroke(c, x + w - 23, 47, x + w - 13, 57, P.metal.l, 2); }
      // thu phí QR
      if (lv >= 9) {
        panel(c, x + 6, 66, 22, 28, P.steel, 3);
        for (let i = 0; i < 9; i++) rect(c, x + 11 + (i % 3) * 4, 71 + Math.floor(i / 3) * 4, 2, 2, P.white.l);
        rect(c, x + 11, 87, 4, 3, LED_GREEN); rect(c, x + 19, 87, 4, 3, P.red.l);
      }
      if (lv >= 10) hline(c, x, 28, w, GOLD);
      // nẹp đỉnh tường
      rect(c, x, 0, w, 7, lv >= 4 ? P.metal.m : '#FBEFD0');
      hline(c, x, 0, w, INK);
      hline(c, x, WALL, w, INK);
    },
  };
  if (cache.size > 200) cache.clear();
  cache.set(key, layout);
  return layout;
}

/** Sảnh ban công thư giãn của Sàn 2 phòng */
export function loungeLayout(): ColumnLayout {
  return {
    items: [
      item(F.plant(3), 38, 22),
      item(F.bookshelf(20, 34), 64, 18),
      item(F.boxes(), 70, 44),
      item(F.coffeeTable(20), 50, 66),
      item(F.chair('wood'), 40, 70),
      item(F.chair('wood'), 76, 70),
      item(F.plant(2), 80, 96),
      item(F.plant(1), 40, 96),
    ],
    spots: [spot('idle', 60, 80)],
    lamps: [{ u: 132, y: 30, r: 60 }],
    bg: (c) => {
      const x = Math.round(warp(STAIR_W, 0)), x1 = Math.round(warp(COLUMN_W, 0));
      const w = x1 - x;
      paintFloor(c, STAIR_W, COLUMN_W, WALL, DEPTH, 'wood');
      paintWall(c, x, x1, 0, WALL, P.cream, 5, 1);
      panel(c, x + 10, 16, w - 20, 76, P.woodDark, 5);
      rect(c, x + 16, 22, w - 32, 64, GLASS);
      for (let i = 0; i < 4; i++) oval(c, x + 26 + i * ((w - 52) / 3), 78 - (i % 2) * 6, 11, 10, i % 2 ? P.leaf : P.green);
      stroke(c, x + 22, 60, x + 48, 28, '#F4FBF8', 2);
      rect(c, x + w / 2 - 2, 22, 4, 64, P.woodDark.m);
      // thảm
      poly(c, [[x + 16, WALL + 96], [x1 - 12, WALL + 96], [x1 - 6, WALL + 158], [x + 10, WALL + 158]], P.sage.o);
      poly(c, [[x + 19, WALL + 99], [x1 - 15, WALL + 99], [x1 - 9, WALL + 155], [x + 13, WALL + 155]], P.sage.m);
      rrect(c, x + 30, WALL + 112, w - 56, 30, P.sage.l, 8);
      for (let i = 0; i < 4; i++) dot(c, x + 40 + i * 14, WALL + 126, P.sage.d);
      rect(c, x, 0, w, 7, '#FBEFD0');
      hline(c, x, 0, w, INK);
      hline(c, x, WALL, w, INK);
    },
  };
}
