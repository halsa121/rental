/** Trục đầu tầng: cầu thang (36px) + Khu Giặt Phơi Chung cấp 1-10 hoặc Sảnh Ban Công */
import * as F from '../furniture';
import { GLASS, GOLD, INK, LAMP, LED_GREEN, P } from '../palette';
import { box, dither, dot, ellipse, frame, hline, line, rect, slab, vline, type Ctx } from '../pixel';
import { DEPTH, WALL, paintFloor, type Item, type Spot } from './room';

export const COLUMN_W = 96;
export const STAIR_W = 36;

export interface ColumnLayout {
  bg: (c: Ctx) => void;
  items: Item[];
  spots: Spot[];
  lamps: { u: number; y: number; r: number }[];
}

/** Cầu thang bộ đi lên, bậc cao dần về phía sau */
export function stairs(c: Ctx) {
  rect(c, 0, 0, STAIR_W, WALL + DEPTH, '#8E7A6C');
  rect(c, 0, 0, STAIR_W, 4, '#B29B89');
  paintFloor(c, 0, WALL, STAIR_W, DEPTH, 'cement', 1);
  for (let i = 10; i >= 0; i--) {
    const v = 90 - i * 8;
    box(c, 3, WALL + v, 30, 8, 3 + i * 5, P.block);
    hline(c, 5, WALL + v - (3 + i * 5), 26, P.mustard.m);
  }
  // tay vịn
  line(c, 33, WALL + 72, 33, WALL - 48, P.steel.d);
  line(c, 34, WALL + 72, 34, WALL - 48, P.steel.m);
  for (let i = 0; i <= 10; i += 2) vline(c, 33, WALL + 90 - i * 8 - (3 + i * 5) - 18, 18, P.steel.d);
  line(c, 33, WALL + 72, 33, WALL - 48, P.steel.m);
  vline(c, 0, 0, WALL + DEPTH, INK);
}

const cache = new Map<string, ColumnLayout>();

export function laundryLayout(level: number, occupied: boolean, rainy: boolean, spin: number, floorNo: number): ColumnLayout {
  const key = `${level}|${occupied}|${rainy}|${level >= 8 ? spin : 0}|${floorNo}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const lv = level;
  const items: Item[] = [];
  const spots: Spot[] = [];
  const put = (sprite: F.Sprite, u: number, v: number, sort?: number) => items.push({ sprite, u, v, sort });
  const wet = rainy && lv < 4;

  if (lv <= 2) {
    put(F.handBasin(), 44, 18);
    put(F.handBasin(), 64, 18);
    put(F.basins(), 70, 40);
  } else {
    const n = lv >= 5 ? 3 : 2;
    for (let i = 0; i < n; i++) put(F.washer(lv >= 8 ? 'front' : 'top', lv >= 6 && i < 2, spin), 38 + i * 19, 20);
  }
  if (lv <= 1) put(F.basins(), 40, 44);
  if (lv === 2 || lv === 3 || lv === 4 || lv === 5) put(F.shelfUnit(14), lv >= 3 ? 80 : 80, lv >= 5 ? 46 : 22, lv >= 5 ? 46 : 18);
  if (lv >= 7) put(F.foldTable(), 76, 48);
  put(F.dryingRack(50, { kind: lv >= 7 ? 'smart' : lv >= 2 ? 'pole' : 'wire', wet, full: occupied, seed: floorNo }), 40, 72);
  if (lv >= 10) { put(F.plant(1), 40, 96); put(F.plant(1), 62, 96); put(F.plant(1), 82, 96); }
  if (lv >= 9) put(F.foldTable(), 40, 50);

  spots.push({ kind: 'laundry', u: 50, v: 32 }, { kind: 'laundry', u: 70, v: 32 }, { kind: 'laundry', u: 62, v: 84 });

  const layout: ColumnLayout = {
    items,
    spots,
    lamps: lv >= 2 ? [{ u: 66, y: 10, r: lv >= 8 ? 40 : 28 }] : [],
    bg: (c) => {
      const x = STAIR_W;
      const w = COLUMN_W - STAIR_W;
      // tường sau
      const wall = lv >= 10 ? '#4A6670' : lv >= 8 ? P.white.m : lv >= 3 ? P.cream.m : P.lime.m;
      rect(c, x, 0, w, WALL, wall);
      if (lv <= 1) for (let i = 0; i < 5; i++) rect(c, x + 6 + i * 11, 20 + ((i * 17) % 30), 7, 4, P.lime.d);
      if (lv >= 4 && lv < 8) { rect(c, x, WALL - 30, w, 30, P.tile.m); for (let y = WALL - 30; y < WALL; y += 8) hline(c, x, y, w, P.tile.d); for (let i = 0; i < w; i += 10) vline(c, x + i, WALL - 30, 30, P.tile.d); }
      if (lv >= 8 && lv < 10) for (let y = 14; y < WALL; y += 6) { hline(c, x, y, w, P.white.d); for (let i = (y % 12) * 1; i < w; i += 14) vline(c, x + i, y, 6, P.white.d); }
      if (lv >= 10) for (let i = 2; i < w; i += 6) { rect(c, x + i, 16, 3, WALL - 16, P.wood.m); vline(c, x + i, 16, WALL - 16, P.wood.l); }
      // sàn
      paintFloor(c, x, WALL, w, DEPTH, lv >= 3 ? 'tile' : lv === 2 ? 'wet' : 'rough', floorNo);
      if (lv === 1) { rect(c, x + 4, WALL + 34, w - 8, 3, P.cement.o); ellipse(c, x + 26, WALL + 28, 14, 4, 'rgba(91,124,155,0.35)'); }
      if (wet) for (let i = 0; i < 6; i++) ellipse(c, x + 10 + ((i * 23) % (w - 18)), WALL + 40 + ((i * 17) % 50), 5, 2, 'rgba(91,124,155,0.45)');
      // mái
      if (lv >= 4) {
        const glass = lv >= 10;
        rect(c, x, 0, w, 14, glass ? 'rgba(185,217,221,0.9)' : '#C7D3CE');
        for (let i = 0; i < w; i += glass ? 15 : 5) vline(c, x + i, 0, 14, glass ? P.steel.m : '#A9B9B4');
        hline(c, x, 14, w, glass ? P.steel.d : P.metal.o);
        rect(c, x, 15, w, 2, 'rgba(70,48,52,0.2)');
      }
      // đèn
      if (lv >= 2) { rect(c, x + 14, 18, lv >= 8 ? 36 : 18, 3, P.metal.d); rect(c, x + 15, 19, lv >= 8 ? 34 : 16, 1, LAMP); }
      // biển số chỗ phơi
      if (lv >= 5) for (let i = 0; i < 3; i++) { slab(c, x + 4 + i * 19, 24, 16, 8, P.white); for (let k = 0; k <= i; k++) rect(c, x + 8 + i * 19 + k * 3, 26, 2, 4, P.navy.m); }
      if (lv >= 5 && lv < 8) for (let i = 0; i < 3; i++) { rect(c, x + 36 + i * 8, 36, 1, 3, P.metal.d); rect(c, x + 34 + i * 8, 39, 5, 3, P.navy.m); }
      // quạt thông gió
      if (lv >= 6) { ellipse(c, x + 52, 26, 7, 7, P.metal.d); ellipse(c, x + 52, 26, 5, 5, P.steel.d); line(c, x + 49, 23, x + 55, 29, P.metal.l); line(c, x + 55, 23, x + 49, 29, P.metal.l); }
      // lưới chống bụi
      if (lv >= 7) for (let i = 0; i < 18; i += 4) hline(c, x + 2, WALL - 16 + i / 2, 12, P.metal.m);
      // thu phí QR và bảng đèn
      if (lv >= 9) {
        slab(c, x + 3, 36, 12, 14, P.steel);
        for (let i = 0; i < 9; i++) dot(c, x + 6 + (i % 3) * 2, 39 + Math.floor(i / 3) * 2, P.white.l);
        dot(c, x + 7, 47, LED_GREEN); dot(c, x + 10, 47, P.red.l);
      }
      if (lv === 3 || lv === 4) slab(c, x + 44, 34, 8, 10, P.mustard);
      if (lv >= 10) { rect(c, x, 0, 2, WALL, P.steel.d); hline(c, x, 15, w, GOLD); }
      // lan can thấp mép trước
      hline(c, x, WALL + DEPTH - 8, w, lv >= 10 ? GOLD : P.metal.d);
      for (let i = x + 4; i < x + w; i += 7) vline(c, i, WALL + DEPTH - 8, 6, P.metal.d);
      vline(c, x, 0, WALL, INK);
      vline(c, COLUMN_W - 1, 0, WALL, INK);
      hline(c, x, WALL, w, INK);
    },
  };
  if (cache.size > 200) cache.clear();
  cache.set(key, layout);
  return layout;
}

/** Sảnh ban công thư giãn của Sàn 2 phòng */
export function loungeLayout(): ColumnLayout {
  const items: Item[] = [
    { sprite: F.plant(3), u: 40, v: 20 },
    { sprite: F.bookshelf(20, 34), u: 66, v: 18 },
    { sprite: F.boxes(), u: 68, v: 42 },
    { sprite: F.coffeeTable(20), u: 50, v: 62 },
    { sprite: F.chair('wood'), u: 40, v: 66 },
    { sprite: F.chair('wood'), u: 74, v: 66 },
    { sprite: F.plant(2), u: 80, v: 96 },
    { sprite: F.plant(1), u: 40, v: 96 },
  ];
  return {
    items,
    spots: [{ kind: 'idle', u: 60, v: 76 }],
    lamps: [{ u: 66, y: 20, r: 30 }],
    bg: (c) => {
      const x = STAIR_W, w = COLUMN_W - STAIR_W;
      rect(c, x, 0, w, WALL, P.cream.m);
      rect(c, x + 6, 10, w - 12, 40, GLASS);
      line(c, x + 10, 40, x + 24, 14, '#EAF3F1');
      frame(c, x + 5, 9, w - 10, 42, P.woodDark.d);
      vline(c, x + w / 2, 10, 40, P.woodDark.d);
      paintFloor(c, x, WALL, w, DEPTH, 'wood');
      slab(c, x + 8, WALL + 46, 44, 30, P.sage);
      for (let i = x + 2; i < x + w; i += 7) vline(c, i, WALL + DEPTH - 12, 10, P.woodDark.m);
      hline(c, x, WALL + DEPTH - 12, w, P.woodDark.l);
      dither(c, x, WALL - 8, w, 8, P.cream.d, 8);
      vline(c, x, 0, WALL, INK);
      vline(c, COLUMN_W - 1, 0, WALL, INK);
      hline(c, x, WALL, w, INK);
    },
  };
}
