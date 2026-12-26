/**
 * Nội thất. Tham số bề rộng tính theo "đơn vị bố cục" (1 đơn vị = 2 điểm ảnh).
 * Mỗi sprite neo ở góc trái chân.
 */
import { GLASS, GOLD, INK, LAMP, LED_GREEN, P, type Ramp } from './palette';
import { block, dot, ellipse, line, oval, panel, rect, rrect, stroke, type Ctx } from './pixel';

export interface Sprite {
  key: string;
  w: number;
  h: number;
  draw: (c: Ctx) => void;
}

const S = (key: string, w: number, h: number, draw: (c: Ctx) => void): Sprite => ({ key, w, h, draw });
const SHADOW = 'rgba(90,52,30,0.22)';
const shadow = (c: Ctx, w: number, h: number, inset = 2) => rrect(c, inset, h - 7, w - inset, 7, SHADOW, 3);

const legs = (c: Ctx, x: number, y: number, w: number, hgt: number, r: Ramp) => {
  for (const lx of [x + 2, x + w - 7]) {
    rect(c, lx, y - hgt, 5, hgt, r.o);
    rect(c, lx + 1, y - hgt, 3, hgt - 1, r.d);
  }
};

/** chăn gối dùng chung */
function bedding(c: Ctx, x: number, y: number, w: number, h: number, blanket: Ramp, pillows: number) {
  const pw = (w - 8) / pillows;
  for (let i = 0; i < pillows; i++) {
    panel(c, x + 4 + i * pw, y, pw - 3, 17, P.white, 6);
    rect(c, x + 9 + i * pw, y + 11, pw - 14, 1, P.white.d);
  }
  const by = y + 19;
  panel(c, x + 1, by, w - 2, h - 19, blanket, 5);
  rect(c, x + 3, by + 3, w - 6, 7, blanket.l);
  rect(c, x + 3, by + 10, w - 6, 1, blanket.d);
  // nếp gấp chăn
  line(c, x + 8, by + 18, x + w * 0.4, by + 24, blanket.d);
  line(c, x + w * 0.55, by + 22, x + w - 10, by + 17, blanket.d);
  line(c, x + 9, by + 19, x + w * 0.4, by + 25, blanket.l);
}

// ---------------- Chỗ ngủ ----------------
export const mattress = (w: number) =>
  S(`mattress${w}`, w * 2, 82, (c) => {
    const W = w * 2;
    shadow(c, W, 82);
    panel(c, 0, 6, W, 74, P.woodPale, 4); // chiếu cói
    for (let y = 10; y < 76; y += 4) rect(c, 3, y, W - 6, 1, P.woodPale.d);
    block(c, 5, 74, W - 12, 52, 9, P.white, 6);
    bedding(c, 8, 18, W - 18, 50, P.green, 1);
  });

export type BedKind = 'iron' | 'wood' | 'thick';
export const bed = (w: number, kind: BedKind, blanket: Ramp) =>
  S(`bed${w}${kind}${blanket.m}`, w * 2, 114, (c) => {
    const W = w * 2;
    const fr = kind === 'iron' ? P.steel : P.wood;
    shadow(c, W, 114, 4);
    if (kind === 'iron') {
      for (const x of [2, W - 8]) panel(c, x, 0, 6, 40, fr, 3);
      rect(c, 6, 4, W - 12, 4, fr.o);
      rect(c, 6, 5, W - 12, 2, fr.l);
      for (let x = 13; x < W - 10; x += 10) { rect(c, x, 8, 3, 18, fr.m); rect(c, x, 8, 1, 18, fr.l); }
    } else {
      panel(c, 0, 0, W, 40, P.woodDark, 8);
      panel(c, 7, 6, W - 14, 20, P.wood, 5);
    }
    block(c, 0, 106, W, 72, 17, fr, 5, P.white.m);
    for (const x of [3, W - 11]) rect(c, x, 106, 8, 7, fr.o);
    if (kind === 'wood' || kind === 'thick') {
      for (const x of [8, W / 2 + 3]) {
        panel(c, x, 92, W / 2 - 11, 11, fr, 2);
        rect(c, x + W / 4 - 10, 96, 8, 2, GOLD);
      }
    }
    bedding(c, 2, 22, W - 4, 66, blanket, W > 80 ? 2 : 1);
    if (kind === 'thick') { rect(c, 5, 68, W - 10, 5, blanket.d); rect(c, 5, 73, W - 10, 2, blanket.l); }
  });

export const nightstand = (lamp: boolean) =>
  S(`night${lamp}`, 28, 60, (c) => {
    shadow(c, 28, 60);
    block(c, 1, 58, 26, 12, 22, P.wood, 3);
    panel(c, 4, 40, 20, 9, P.wood, 2);
    rect(c, 12, 43, 4, 2, GOLD);
    if (lamp) {
      rect(c, 12, 14, 4, 14, P.woodDark.m);
      oval(c, 14, 28, 6, 2, P.woodDark);
      for (let i = 0; i < 13; i++) rect(c, 7 - i / 2, 3 + i, 14 + i, 1, i === 0 || i === 12 ? P.mustard.o : P.mustard.l);
      rect(c, 8, 16, 12, 2, LAMP);
    }
  });

// ---------------- Lưu trữ ----------------
export const fabricWardrobe = (w: number) =>
  S(`fwd${w}`, w * 2, 100, (c) => {
    const W = w * 2;
    shadow(c, W, 100);
    block(c, 0, 98, W, 10, 80, P.blue, 7);
    rect(c, W / 2 - 1, 22, 2, 70, P.blue.o);
    for (let y = 26; y < 90; y += 4) rect(c, W / 2 - 3, y, 2, 2, P.metal.l);
    for (const x of [4, W - 7]) rect(c, x, 20, 2, 76, P.metal.m);
    for (let y = 34; y < 90; y += 18) for (let x = 9; x < W - 10; x += 12) if (Math.abs(x - W / 2) > 6) dot(c, x + ((y / 18) % 2) * 4, y, P.blue.l);
    for (const x of [3, W - 8]) rect(c, x, 96, 5, 4, P.metal.o);
  });

export const wardrobe = (w: number, glass: boolean) =>
  S(`wd${w}${glass}`, w * 2, 124, (c) => {
    const W = w * 2;
    shadow(c, W, 124);
    block(c, 0, 120, W, 14, 102, P.wood, 4);
    rect(c, 2, 18, W - 4, 4, P.woodDark.m);
    const n = W > 56 ? 3 : 2;
    const dw = Math.floor((W - 6) / n);
    for (let i = 0; i < n; i++) {
      const x = 3 + i * dw;
      panel(c, x, 24, dw, 88, P.wood, 2);
      if (glass && i === 1) {
        rect(c, x + 3, 28, dw - 6, 80, GLASS);
        stroke(c, x + 5, 66, x + dw - 8, 36, P.white.l, 2);
      } else {
        rect(c, x + 4, 30, dw - 8, 1, P.wood.d);
        rect(c, x + 4, 30, 1, 74, P.wood.d);
        rect(c, x + dw - 5, 30, 1, 74, P.wood.l);
        rect(c, x + 4, 104, dw - 8, 1, P.wood.l);
      }
      panel(c, i % 2 ? x + 3 : x + dw - 7, 62, 4, 12, P.mustard, 1);
    }
    for (const x of [3, W - 10]) rect(c, x, 119, 7, 4, P.wood.o);
  });

export const shoeRack = (tiers: number) =>
  S(`shoe${tiers}`, 40, 14 + tiers * 12, (c) => {
    const h = 14 + tiers * 12;
    shadow(c, 40, h);
    for (const x of [1, 35]) rect(c, x, 4, 4, h - 6, P.woodPale.o);
    for (let i = 0; i < tiers; i++) {
      const y = h - 8 - i * 12;
      panel(c, 0, y, 40, 5, P.woodPale, 1);
      const a = [P.red, P.navy, P.green][i % 3], b = [P.white, P.woodDark, P.pink][i % 3];
      for (const [x, r] of [[5, a], [12, a], [22, b], [29, b]] as const) panel(c, x, y - 6, 7, 7, r, 3);
    }
  });

export const bookshelf = (w: number, hh: number) =>
  S(`books${w}x${hh}`, w * 2, hh * 2, (c) => {
    const W = w * 2, H = hh * 2;
    shadow(c, W, H);
    block(c, 0, H - 2, W, 10, H - 18, P.woodDark, 3);
    const cols = [P.red, P.mustard, P.blue, P.sage, P.white, P.plum];
    for (let y = H - 8; y > 30; y -= 22) {
      rect(c, 3, y, W - 6, 3, P.woodDark.o);
      rect(c, 3, y - 19, W - 6, 19, '#5B3A2A');
      for (let x = 5, i = 0; x < W - 10; i++) {
        const bw = 4 + ((i * 7 + y) % 3);
        const bh = 12 + ((i * 5 + y) % 6);
        if ((i + y) % 6 !== 0) { const r = cols[(i + (y >> 2)) % cols.length]; rect(c, x, y - bh, bw, bh, r.o); rect(c, x + 1, y - bh + 1, bw - 2, bh - 1, r.m); rect(c, x + 1, y - bh + 4, bw - 2, 2, r.l); }
        x += bw;
      }
    }
  });

export const laundryBasket = (rattan: boolean) =>
  S(`basket${rattan}`, 28, 36, (c) => {
    const r = rattan ? P.woodPale : P.pink;
    shadow(c, 28, 36);
    rrect(c, 6, 4, 11, 12, P.blue.m, 4);
    rrect(c, 13, 7, 10, 10, P.white.m, 4);
    rect(c, 8, 6, 5, 2, P.blue.l);
    block(c, 2, 34, 24, 7, 18, r, 5, r.d);
    for (let x = 6; x < 24; x += 5) rect(c, x, 19, 2, 13, r.d);
    rect(c, 3, 24, 22, 2, r.l);
    if (rattan) panel(c, 1, 14, 26, 5, P.wood, 2);
  });

export const trashBin = () =>
  S('bin', 22, 32, (c) => {
    shadow(c, 22, 32);
    block(c, 3, 30, 17, 6, 19, P.metal, 4);
    panel(c, 1, 2, 21, 9, P.steel, 4);
    rect(c, 9, 4, 5, 2, P.steel.o);
    for (let x = 7; x < 18; x += 4) rect(c, x, 15, 1, 11, P.metal.d);
  });

// ---------------- Bàn ghế ----------------
const mug = (c: Ctx, x: number, y: number, r: Ramp) => { panel(c, x, y, 7, 8, r, 2); rect(c, x + 7, y + 2, 2, 4, r.o); };

export const lowTable = () =>
  S('lowtable', 46, 34, (c) => {
    shadow(c, 46, 34);
    legs(c, 0, 33, 44, 10, P.woodPale);
    block(c, 0, 25, 44, 18, 6, P.woodPale, 5);
    panel(c, 8, 9, 14, 9, P.white, 2);
    mug(c, 28, 8, P.red);
  });

export const desk = (w: number, opts: { lamp?: boolean; laptop?: boolean; k?: boolean } = {}) =>
  S(`desk${w}${opts.lamp}${opts.laptop}${opts.k}`, w * 2, 82, (c) => {
    const W = w * 2;
    shadow(c, W, 82);
    if (opts.k) {
      for (const x of [4, W - 16]) {
        rect(c, x, 50, 4, 30, P.steel.o);
        stroke(c, x + 4, 64, x + 12, 54, P.steel.m, 3);
        stroke(c, x + 4, 66, x + 12, 78, P.steel.m, 3);
      }
    } else legs(c, 0, 80, W, 30, P.woodDark);
    block(c, 0, 54, W, 20, 6, P.wood, 3);
    if (W > 56) { panel(c, W - 24, 55, 20, 13, P.wood, 2); rect(c, W - 17, 60, 6, 2, GOLD); }
    if (opts.lamp) {
      oval(c, 11, 40, 6, 2, P.steel);
      stroke(c, 10, 39, 10, 20, P.steel.d, 2);
      stroke(c, 11, 20, 20, 15, P.steel.d, 2);
      panel(c, 14, 9, 17, 11, P.mustard, 5);
      rect(c, 18, 20, 9, 2, LAMP);
    }
    if (opts.laptop) {
      panel(c, W / 2 - 11, 15, 30, 22, P.metal, 3);
      rect(c, W / 2 - 8, 18, 24, 15, '#4E6A8C');
      line(c, W / 2 - 4, 30, W / 2 + 8, 20, '#8FB4C9');
      panel(c, W / 2 - 14, 36, 36, 8, P.metal, 2);
      for (let x = W / 2 - 10; x < W / 2 + 18; x += 4) rect(c, x, 39, 2, 2, P.metal.d);
    } else {
      panel(c, W / 2 - 4, 35, 20, 9, P.white, 1);
      rect(c, W / 2 + 5, 36, 1, 7, P.white.d);
      mug(c, W - 17, 32, P.red);
      for (let i = 0; i < 3; i++) panel(c, W - 34 + i * 5, 24 + i, 6, 18 - i, [P.blue, P.mustard, P.green][i], 1);
    }
  });

export type ChairKind = 'plastic' | 'wood' | 'cushion' | 'ergo';
export const chair = (kind: ChairKind) =>
  S(`chair${kind}`, 30, 58, (c) => {
    const r = kind === 'plastic' ? P.red : kind === 'wood' ? P.wood : kind === 'cushion' ? P.sage : P.navy;
    shadow(c, 30, 58);
    if (kind === 'ergo') {
      panel(c, 5, 0, 20, 29, P.navy, 7);
      for (let y = 6; y < 24; y += 3) rect(c, 9, y, 12, 1, P.navy.o);
      block(c, 2, 42, 26, 10, 6, P.navy, 4);
      rect(c, 13, 42, 4, 10, P.metal.d);
      stroke(c, 5, 55, 24, 55, P.metal.o, 2);
      for (const x of [5, 14, 24]) oval(c, x, 56, 2, 2, P.steel);
      return;
    }
    for (const x of [6, 21]) rect(c, x, 6, 3, 26, r.o);
    panel(c, 4, 4, 22, 14, r, 4);
    legs(c, 2, 56, 26, 17, r);
    block(c, 2, 40, 26, 13, 6, r, 4);
  });

export const officeTableL = (w: number) =>
  S(`ldesk${w}`, w * 2, 106, (c) => {
    const W = w * 2;
    shadow(c, W, 106);
    legs(c, 0, 90, W - 24, 28, P.steel);
    block(c, W - 28, 104, 28, 40, 6, P.wood, 3);
    legs(c, W - 28, 106, 28, 6, P.steel);
    block(c, 0, 78, W, 20, 6, P.wood, 3);
    panel(c, 14, 26, 40, 30, P.steel, 3);
    rect(c, 17, 29, 34, 22, '#4E6A8C');
    stroke(c, 22, 46, 44, 32, '#8FB4C9', 2);
    rect(c, 31, 56, 6, 7, P.steel.d);
    panel(c, 24, 61, 20, 6, P.steel, 2);
    panel(c, 18, 66, 30, 8, P.white, 2);
    mug(c, W - 20, 54, P.mustard);
    panel(c, W - 22, 72, 16, 10, P.white, 1);
  });

export const diningTable = (w: number, seats: number) =>
  S(`dining${w}${seats}`, w * 2, 82, (c) => {
    const W = w * 2;
    shadow(c, W, 82);
    const stool = (x: number, y: number) => { legs(c, x, y + 14, 22, 12, P.woodDark); block(c, x, y + 4, 22, 11, 5, P.wood, 6); };
    if (seats > 2) { stool(W / 2 - 30, 4); stool(W / 2 + 8, 4); }
    stool(0, 46);
    stool(W - 22, 46);
    legs(c, 16, 81, W - 32, 28, P.woodPale);
    block(c, 16, 58, W - 32, 28, 6, P.woodPale, 7);
    for (const [x, y] of [[W / 2 - 17, 37], [W / 2 + 15, 41]]) { oval(c, x, y, 9, 4, P.white); oval(c, x, y - 1, 4, 2, P.mustard); }
    panel(c, W / 2 - 5, 32, 9, 14, P.blue, 3);
    for (let i = 0; i < 4; i++) oval(c, W / 2 - 4 + i * 3, 27 - (i % 2) * 4, 3, 3, i % 2 ? P.leaf : P.green);
  });

export const foldTable = () =>
  S('fold', 38, 52, (c) => {
    stroke(c, 7, 26, 28, 50, P.steel.d, 3);
    stroke(c, 28, 26, 7, 50, P.steel.d, 3);
    block(c, 0, 28, 38, 16, 4, P.white, 4);
  });

// ---------------- Phòng khách ----------------
export const sofa = (w: number, r: Ramp, lshape = false) =>
  S(`sofa${w}${r.m}${lshape}`, w * 2, lshape ? 94 : 66, (c) => {
    const W = w * 2;
    const base = lshape ? 94 : 66;
    shadow(c, W, base);
    if (lshape) {
      block(c, W - 38, 62, 38, 30, 14, r, 8);
      panel(c, W - 32, 16, 24, 18, P.mustard, 6);
    }
    // lưng ghế quay về phía người xem
    block(c, 4, base - 6, W - 8, 16, 32, r, 9);
    block(c, 0, base - 4, 16, 30, 32, r, 8, r.m);
    block(c, W - 16, base - 4, 16, 30, 32, r, 8, r.m);
    const cw = (W - 36) / 2;
    for (let i = 0; i < 2; i++) {
      rrect(c, 18 + i * cw, base - 33, cw - 2, 24, r.d, 5);
      rrect(c, 19 + i * cw, base - 32, cw - 4, 21, r.m, 4);
      rect(c, 23 + i * cw, base - 31, cw - 12, 2, r.l);
    }
    panel(c, 20, base - 61, 24, 19, P.mustard, 7);
    rect(c, 26, base - 54, 12, 2, P.mustard.d);
    for (const x of [5, W - 11]) rect(c, x, base - 5, 6, 5, P.woodDark.o);
  });

export const coffeeTable = (w: number) =>
  S(`coffee${w}`, w * 2, 38, (c) => {
    const W = w * 2;
    shadow(c, W, 38);
    legs(c, 0, 37, W, 12, P.woodDark);
    block(c, 0, 29, W, 18, 6, P.wood, 7);
    panel(c, 9, 9, 17, 9, P.white, 1);
    mug(c, W - 24, 8, P.sage);
    oval(c, W - 36, 16, 5, 3, P.clay);
  });

export const armchair = () =>
  S('beanbag', 46, 46, (c) => {
    shadow(c, 46, 46);
    panel(c, 7, 0, 32, 32, P.mustard, 14);
    panel(c, 0, 17, 46, 28, P.mustard, 13);
    ellipse(c, 23, 27, 13, 5, P.mustard.d);
    ellipse(c, 23, 25, 12, 4, P.mustard.l);
  });

export const tvStand = (w: number) =>
  S(`tvstand${w}`, w * 2, 30, (c) => {
    const W = w * 2;
    shadow(c, W, 30);
    block(c, 0, 28, W, 9, 18, P.woodDark, 3);
    for (const x of [4, W / 2 + 2]) { panel(c, x, 13, W / 2 - 6, 12, P.wood, 2); rect(c, x + W / 4 - 8, 18, 8, 2, GOLD); }
  });

export const floorLamp = () =>
  S('flamp', 26, 92, (c) => {
    shadow(c, 26, 92);
    oval(c, 13, 88, 9, 3, P.woodDark);
    rect(c, 11, 22, 4, 66, P.woodDark.o);
    rect(c, 12, 22, 2, 66, P.woodDark.l);
    for (let i = 0; i < 24; i++) rect(c, 6 - i / 4, 1 + i, 14 + i / 2, 1, i === 0 || i === 23 ? P.mustard.o : i < 5 ? P.mustard.l : P.mustard.m);
    rect(c, 6, 25, 14, 3, LAMP);
  });

export const plant = (size: 1 | 2 | 3) =>
  S(`plant${size}`, 18 + size * 10, 22 + size * 20, (c) => {
    const W = 18 + size * 10, H = 22 + size * 20;
    shadow(c, W, H);
    block(c, W / 2 - 9, H - 1, 18, 7, 13, P.clay, 4, '#6B4632');
    rect(c, W / 2 - 10, H - 16, 20, 3, P.clay.l);
    const n = 7 + size * 7;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const rr = Math.sqrt(i / n);
      const x = W / 2 + Math.cos(a) * rr * (W / 2 - 7);
      const y = (H - 22) / 2 + 4 + Math.sin(a) * rr * ((H - 30) / 2);
      line(c, W / 2, H - 18, x, y, P.green.o);
      oval(c, x, y, 6, 4, i % 3 ? P.leaf : P.green);
      line(c, x - 3, y + 1, x + 3, y - 1, P.leaf.l);
    }
  });

export const partition = (kind: 'slat' | 'glass' | 'shelf', len: number) =>
  S(`part${kind}${len}`, 18, len * 2 + 90, (c) => {
    // vách chạy dọc theo chiều sâu phòng
    const L = len * 2, H = L + 90;
    const r = kind === 'glass' ? P.steel : P.wood;
    panel(c, 3, 0, 9, L + 6, r, 2);
    if (kind === 'slat') for (let y = L + 4; y < H - 4; y += 6) panel(c, 0, y, 16, 5, P.wood, 1);
    else if (kind === 'glass') {
      rect(c, 1, L, 15, 86, 'rgba(196,226,228,0.55)');
      stroke(c, 3, L + 60, 12, L + 18, 'rgba(252,248,238,0.9)', 2);
      for (const y of [L, H - 6]) panel(c, 0, y, 17, 5, P.steel, 1);
    } else {
      panel(c, 0, L, 17, 88, P.wood, 2);
      for (let y = L + 8; y < H - 14; y += 20) { rect(c, 3, y, 11, 13, P.woodDark.o); rect(c, 5, y + 4, 4, 9, y % 40 ? P.red.m : P.blue.m); rect(c, 10, y + 6, 3, 7, P.mustard.m); }
    }
  });

// ---------------- Bếp và thiết bị ----------------
export const kitchen = (w: number, o: { stove: 'none' | 'gas' | 'induction'; rice?: boolean; sink?: boolean; upper?: boolean; micro?: boolean; hood?: boolean; tile?: boolean }) =>
  S(`kit${w}${Object.values(o).join()}`, w * 2, 118, (c) => {
    const W = w * 2;
    shadow(c, W, 118);
    if (o.tile) for (let y = 44; y < 74; y += 9) for (let x = 1; x < W - 6; x += 11) { rect(c, x, y, 10, 8, P.tile.m); rect(c, x, y, 10, 2, P.tile.l); }
    if (o.upper) {
      block(c, 0, 34, W, 6, 26, P.woodPale, 3);
      for (let x = 3; x < W - 16; x += 26) { panel(c, x, 10, 23, 21, P.woodPale, 2); rect(c, x + 17, 22, 3, 5, GOLD); }
    }
    if (o.hood) { panel(c, 8, 34, 38, 11, P.metal, 4); rect(c, 14, 46, 26, 2, LAMP); }
    const body = o.tile || o.upper ? P.wood : P.cement;
    block(c, 0, 116, W, 22, 30, body, 3, P.white.m);
    for (let x = 4; x < W - 18; x += 28) { panel(c, x, 90, 25, 21, body, 2); rect(c, x + 19, 96, 3, 7, GOLD); }
    if (o.stove !== 'none') {
      if (o.stove === 'gas') {
        block(c, 8, 87, 34, 12, 6, P.metal, 3);
        for (const x of [17, 33]) oval(c, x, 75, 5, 2, P.steel);
      } else {
        panel(c, 8, 67, 34, 17, P.steel, 3);
        ellipse(c, 25, 75, 11, 5, P.red.d);
        ellipse(c, 25, 75, 7, 3, P.steel.d);
      }
      // nồi
      block(c, 14, 76, 22, 8, 10, P.steel, 6);
      oval(c, 25, 61, 9, 3, P.clay);
      rect(c, 36, 68, 9, 3, P.steel.o);
    }
    if (o.sink && W > 60) {
      panel(c, 48, 68, 28, 17, P.metal, 4);
      rrect(c, 51, 71, 22, 10, P.blue.d, 4);
      stroke(c, 61, 68, 61, 56, P.metal.o, 3);
      stroke(c, 61, 56, 69, 58, P.metal.o, 3);
    }
    if (o.rice && W > 48) {
      block(c, W - 26, 86, 22, 9, 16, P.white, 9);
      rect(c, W - 20, 62, 10, 3, P.white.o);
      rect(c, W - 17, 77, 5, 4, o.micro ? LED_GREEN : P.red.m);
    }
    if (o.micro && W > 88) {
      block(c, W - 60, 86, 32, 8, 19, P.steel, 3);
      rect(c, W - 56, 70, 18, 11, '#3E5473');
      for (let y = 70; y < 81; y += 4) rect(c, W - 35, y, 3, 2, P.metal.l);
    }
  });

export const gasTank = () => S('gastank', 22, 36, (c) => { block(c, 1, 34, 20, 7, 19, P.blue, 7); panel(c, 6, 2, 10, 9, P.metal, 2); });

export const waterJug = () =>
  S('jug', 24, 50, (c) => {
    shadow(c, 24, 50);
    block(c, 2, 48, 20, 8, 14, P.metal, 3);
    panel(c, 1, 2, 22, 28, P.blue, 8);
    rect(c, 5, 9, 4, 15, P.blue.l);
    for (const y of [13, 20]) rect(c, 3, y, 18, 1, P.blue.d);
    rect(c, 9, 38, 5, 4, P.red.m);
  });

export const dispenser = () =>
  S('disp', 28, 84, (c) => {
    shadow(c, 28, 84);
    panel(c, 5, 0, 18, 26, P.blue, 7);
    rect(c, 9, 6, 3, 13, P.blue.l);
    block(c, 1, 82, 26, 10, 48, P.white, 4);
    rect(c, 6, 40, 4, 5, P.red.m);
    rect(c, 17, 40, 4, 5, P.blue.d);
    panel(c, 6, 49, 16, 12, P.cement, 2);
  });

export const fridge = (kind: 'mini' | 'two' | 'big') => {
  const W = kind === 'mini' ? 34 : kind === 'two' ? 40 : 52;
  const H = kind === 'mini' ? 66 : kind === 'two' ? 100 : 116;
  return S(`fridge${kind}`, W, H, (c) => {
    const r = kind === 'big' ? P.metal : P.white;
    shadow(c, W, H);
    block(c, 0, H - 2, W, 13, H - 18, r, 5);
    if (kind === 'big') {
      rect(c, W / 2 - 1, 18, 2, H - 24, r.o);
      for (const x of [W / 2 - 6, W / 2 + 3]) panel(c, x, 40, 4, 26, P.steel, 2);
      panel(c, 8, 44, 11, 14, P.steel, 2);
    } else {
      if (kind === 'two') { rect(c, 1, 50, W - 2, 2, r.o); panel(c, 5, 28, 4, 16, P.metal, 2); }
      panel(c, 5, H - 40, 4, 20, P.metal, 2);
    }
    rect(c, W - 14, 22, 7, 7, P.red.m);
    rect(c, W - 17, 33, 9, 11, P.mustard.l);
  });
};

export const boxFan = () =>
  S('boxfan', 34, 38, (c) => {
    shadow(c, 34, 38);
    block(c, 1, 36, 32, 7, 27, P.blue, 7);
    oval(c, 17, 23, 11, 11, P.white);
    for (let y = 14; y < 33; y += 4) rect(c, 8, y, 18, 1, P.white.d);
    oval(c, 17, 23, 3, 3, P.steel);
  });

export const standFan = () =>
  S('standfan', 36, 84, (c) => {
    shadow(c, 36, 84);
    oval(c, 18, 80, 13, 3, P.metal);
    rect(c, 15, 34, 6, 46, P.metal.o);
    rect(c, 16, 34, 3, 46, P.metal.l);
    ellipse(c, 18, 19, 18, 18, P.metal.o);
    ellipse(c, 18, 19, 16, 16, P.blue.l);
    for (let k = 0; k < 8; k++) line(c, 18, 19, 18 + Math.cos((k * Math.PI) / 4) * 15, 19 + Math.sin((k * Math.PI) / 4) * 15, P.metal.m);
    for (const [dx, dy] of [[-7, -5], [8, -3], [-1, 8]]) ellipse(c, 18 + dx, 19 + dy, 5, 4, P.white.m);
    oval(c, 18, 19, 4, 4, P.steel);
  });

export const airPurifier = () =>
  S('purifier', 26, 50, (c) => {
    shadow(c, 26, 50);
    block(c, 1, 48, 24, 10, 34, P.white, 6);
    for (let y = 24; y < 42; y += 4) rect(c, 6, y, 14, 2, P.white.d);
    rect(c, 17, 17, 4, 3, LED_GREEN);
  });

export const speaker = () =>
  S('speaker', 16, 38, (c) => {
    block(c, 0, 36, 15, 6, 29, P.woodDark, 2);
    oval(c, 7, 27, 4, 4, P.steel);
    oval(c, 7, 15, 2, 2, P.steel);
  });

export const boxes = () =>
  S('parcels', 46, 50, (c) => {
    shadow(c, 46, 50);
    const box = (x: number, y: number, w: number, h: number) => {
      block(c, x, y, w, 9, h, P.woodPale, 2);
      rect(c, x + w / 2 - 3, y - h - 8, 6, h + 6, P.cream.d);
    };
    box(0, 48, 28, 19);
    box(19, 49, 27, 14);
    box(4, 23, 23, 12);
  });

export const coffeeCorner = () =>
  S('coffee-corner', 42, 70, (c) => {
    shadow(c, 42, 70);
    block(c, 0, 68, 42, 13, 29, P.woodDark, 3);
    block(c, 4, 33, 19, 6, 20, P.steel, 4);
    rect(c, 8, 18, 11, 6, GOLD);
    mug(c, 27, 24, P.white);
    for (let i = 0; i < 4; i++) dot(c, 29 + (i % 2) * 2, 20 - i * 3, P.white.d);
  });

export const dishwasher = () =>
  S('dishw', 38, 54, (c) => {
    shadow(c, 38, 54);
    block(c, 1, 52, 36, 15, 35, P.metal, 3);
    panel(c, 6, 27, 26, 5, P.steel, 2);
    rect(c, 28, 21, 4, 3, LED_GREEN);
  });

// ---------------- Nhà vệ sinh ----------------
export const toilet = () =>
  S('toilet', 30, 46, (c) => {
    shadow(c, 30, 46);
    panel(c, 3, 0, 24, 20, P.white, 4);
    rect(c, 13, 3, 6, 3, P.metal.d);
    panel(c, 9, 30, 12, 15, P.white, 3);
    oval(c, 15, 27, 12, 8, P.white);
    ellipse(c, 15, 26, 8, 5, P.white.d);
    ellipse(c, 15, 27, 5, 3, P.blue.l);
  });

export const washSink = () =>
  S('sink', 30, 52, (c) => {
    shadow(c, 30, 52);
    panel(c, 11, 26, 8, 25, P.white, 3);
    oval(c, 15, 22, 13, 8, P.white);
    ellipse(c, 15, 21, 9, 4, P.blue.l);
    stroke(c, 14, 6, 14, 18, P.metal.o, 3);
    stroke(c, 14, 6, 19, 10, P.metal.d, 2);
    for (const x of [6, 22]) oval(c, x, 14, 2, 2, P.metal);
  });

export const bucket = () =>
  S('bucket', 34, 30, (c) => {
    shadow(c, 34, 30);
    block(c, 1, 28, 22, 8, 17, P.red, 5, P.red.d);
    ellipse(c, 12, 7, 8, 3, P.blue.l);
    line(c, 3, 8, 12, 1, P.metal.d);
    line(c, 12, 1, 21, 8, P.metal.d);
    panel(c, 21, 18, 12, 9, P.blue, 4);
  });

// ---------------- Giặt phơi ----------------
export const handBasin = () =>
  S('handbasin', 38, 44, (c) => {
    shadow(c, 38, 44);
    block(c, 0, 42, 38, 16, 17, P.cement, 3);
    oval(c, 19, 17, 13, 5, P.blue);
    stroke(c, 17, 0, 17, 10, P.metal.o, 3);
    stroke(c, 17, 1, 28, 1, P.metal.o, 3);
    rect(c, 26, 4, 2, 9, 'rgba(143,180,201,0.8)');
  });

export const basins = () =>
  S('basins', 48, 26, (c) => {
    block(c, 0, 24, 26, 10, 9, P.red, 9, P.red.d);
    ellipse(c, 13, 10, 9, 3, P.blue.l);
    block(c, 24, 26, 22, 9, 8, P.green, 8, P.green.d);
    ellipse(c, 35, 13, 7, 2, P.blue.l);
  });

export type WasherKind = 'top' | 'front';
export const washer = (kind: WasherKind, dryer: boolean, spin: number) =>
  S(`washer${kind}${dryer}${spin}`, 42, dryer ? 122 : 70, (c) => {
    const H = dryer ? 122 : 70;
    shadow(c, 42, H);
    const unit = (base: number, k: WasherKind, sp: number, isDryer: boolean) => {
      block(c, 0, base, 42, 16, 42, isDryer ? P.metal : P.white, 5);
      panel(c, 3, base - 40, 36, 9, P.steel, 2);
      rect(c, 30, base - 37, 4, 3, LED_GREEN);
      oval(c, 9, base - 36, 2, 2, P.mustard);
      if (k === 'front') {
        ellipse(c, 21, base - 17, 14, 13, P.metal.o);
        ellipse(c, 21, base - 17, 12, 11, P.metal.l);
        ellipse(c, 21, base - 17, 9, 8, '#4E6A8C');
        const pos = [[-4, -2], [2, -4], [4, 2], [-2, 4]][sp % 4];
        ellipse(c, 21 + pos[0], base - 17 + pos[1], 4, 3, isDryer ? P.mustard.m : P.red.m);
        ellipse(c, 21 - pos[0], base - 17 - pos[1], 3, 2, P.white.m);
        line(c, 15, base - 19, 19, base - 23, P.white.l);
      } else {
        panel(c, 5, base - 55, 32, 12, P.blue, 3);
        rect(c, 16, base - 50, 10, 2, P.blue.o);
        rect(c, 6, base - 20, 30, 1, P.white.d);
      }
    };
    unit(H - 2, kind, spin, false);
    if (dryer) unit(H - 50, 'front', (spin + 2) % 4, true);
  });

const CLOTHES = [P.red, P.blue, P.white, P.mustard, P.sage, P.pink, P.navy];
export const dryingRack = (w: number, o: { kind: 'wire' | 'pole' | 'double' | 'smart'; wet?: boolean; full?: boolean; seed?: number }) =>
  S(`rack${w}${o.kind}${o.wet}${o.full}${o.seed}`, w * 2, 100, (c) => {
    const W = w * 2;
    const two = o.kind === 'smart';
    const fr = o.kind === 'wire' ? P.woodDark : P.metal;
    shadow(c, W, 100);
    for (const x of [0, W - 5]) { rect(c, x, 8, 5, 88, fr.o); rect(c, x + 1, 8, 2, 88, fr.l); }
    for (const x of [0, W - 14]) panel(c, x, 93, 14, 6, fr, 2);
    const shirt = (x: number, y: number, r: Ramp, long: boolean) => {
      const col = o.wet ? r.d : r.m;
      rect(c, x + 6, y - 3, 1, 4, fr.o);
      rrect(c, x, y, 14, long ? 27 : 23, r.o, 3);
      rrect(c, x + 1, y + 1, 12, long ? 25 : 21, col, 2);
      for (const sx of [x - 4, x + 13]) { rrect(c, sx, y + 2, 5, 11, r.o, 2); rect(c, sx + 1, y + 3, 3, 8, col); }
      rect(c, x + 4, y, 6, 3, r.d);
      rect(c, x + 9, y + 5, 3, long ? 19 : 15, r.d);
      if (long) rect(c, x + 6, y + 17, 2, 10, r.o);
      if (o.wet) for (const [dx, dy] of [[3, 30], [9, 36]]) rect(c, x + dx, y + dy, 2, 3, P.blue.m);
    };
    const bar = (y: number, seed: number) => {
      if (o.kind === 'wire') { stroke(c, 2, y, W / 2, y + 4, INK, 1); stroke(c, W / 2, y + 4, W - 2, y, INK, 1); }
      else { rect(c, 0, y, W, 4, fr.o); rect(c, 1, y + 1, W - 2, 2, fr.l); }
      if (o.full === false) return;
      for (let x = 10, i = 0; x < W - 20; x += 19, i++) {
        const k = (i * 5 + seed) % CLOTHES.length;
        shirt(x, y + 6, CLOTHES[k], k % 3 === 0);
      }
    };
    bar(14, o.seed ?? 1);
    if (two || o.kind === 'double') bar(50, (o.seed ?? 1) + 3);
    if (o.kind === 'double') { rect(c, 0, 2, W, 4, fr.o); rect(c, 1, 3, W - 2, 2, fr.l); }
    if (two) panel(c, W / 2 - 13, 0, 26, 10, P.white, 3);
  });

export const shelfUnit = (w: number) =>
  S(`shelf${w}`, w * 2, 62, (c) => {
    const W = w * 2;
    shadow(c, W, 62);
    block(c, 0, 60, W, 9, 45, P.woodPale, 2);
    rect(c, 2, 37, W - 4, 3, P.woodPale.o);
    for (let x = 4; x < W - 10; x += 12) {
      panel(c, x, 21, 10, 17, x % 24 === 4 ? P.blue : P.mustard, 3);
      panel(c, x, 45, 10, 13, P.white, 2);
    }
  });
