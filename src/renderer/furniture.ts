/** Nội thất. Mỗi món là một sprite neo ở góc trái chân, vẽ trong khung w x h. */
import { GLASS, GOLD, INK, LAMP, LED_GREEN, P, type Ramp } from './palette';
import { box, dot, ellipse, frame, line, rect, slab, type Ctx } from './pixel';

export interface Sprite {
  key: string;
  w: number;
  h: number;
  draw: (c: Ctx) => void;
}

const S = (key: string, w: number, h: number, draw: (c: Ctx) => void): Sprite => ({ key, w, h, draw });

const legs = (c: Ctx, x: number, y: number, w: number, hgt: number, col: string) => {
  rect(c, x + 1, y - hgt, 2, hgt, col);
  rect(c, x + w - 3, y - hgt, 2, hgt, col);
};

// ---------------- Chỗ ngủ ----------------
export const mattress = (w: number) =>
  S(`mattress${w}`, w, 40, (c) => {
    // chiếu cói + nệm gấp
    slab(c, 0, 4, w, 36, P.woodPale);
    for (let y = 8; y < 38; y += 3) rect(c, 2, y, w - 4, 1, '#C9A368');
    box(c, 3, 34, w - 8, 24, 4, P.white, P.white.l);
    slab(c, 6, 8, w - 16, 7, P.blue);
    slab(c, 4, 19, w - 10, 13, P.green);
  });

export type BedKind = 'iron' | 'wood' | 'thick';
export const bed = (w: number, kind: BedKind, blanket: Ramp) =>
  S(`bed${w}${kind}${blanket.m}`, w, 56, (c) => {
    const fr = kind === 'iron' ? P.steel : P.wood;
    // đầu giường
    if (kind === 'iron') {
      rect(c, 1, 0, 2, 20, fr.m);
      rect(c, w - 3, 0, 2, 20, fr.m);
      rect(c, 1, 1, w - 2, 2, fr.m);
      for (let x = 6; x < w - 4; x += 5) rect(c, x, 3, 1, 9, fr.l);
    } else {
      slab(c, 0, 0, w, 18, P.woodDark);
      rect(c, 3, 3, w - 6, 2, P.wood.m);
    }
    box(c, 0, 52, w, 36, 8, fr, P.white.l);
    if (kind === 'wood') {
      frame(c, 4, 45, (w - 10) / 2, 6, fr.o);
      frame(c, w / 2 + 2, 45, (w - 10) / 2, 6, fr.o);
      dot(c, w / 4 + 2, 47, GOLD);
      dot(c, (3 * w) / 4 - 1, 47, GOLD);
    }
    legs(c, 0, 56, w, 4, fr.o);
    // gối
    const pillows = w > 40 ? 2 : 1;
    for (let i = 0; i < pillows; i++) slab(c, 4 + i * ((w - 8) / pillows), 11, (w - 8) / pillows - 2, 8, P.white);
    // chăn
    slab(c, 1, 22, w - 2, 22, blanket);
    rect(c, 2, 24, w - 4, 2, blanket.l);
    if (kind === 'thick') rect(c, 2, 34, w - 4, 2, blanket.d);
  });

export const nightstand = (lamp: boolean) =>
  S(`night${lamp}`, 14, 30, (c) => {
    box(c, 1, 30, 12, 7, 10, P.wood);
    dot(c, 7, 25, GOLD);
    if (lamp) {
      rect(c, 6, 8, 2, 6, P.woodDark.m);
      slab(c, 2, 1, 10, 8, P.mustard);
      rect(c, 4, 8, 6, 1, LAMP);
    }
  });

// ---------------- Lưu trữ ----------------
export const fabricWardrobe = (w: number) =>
  S(`fwd${w}`, w, 50, (c) => {
    box(c, 0, 50, w, 7, 40, P.blue);
    rect(c, w / 2, 12, 1, 36, P.blue.o);
    for (let y = 14; y < 46; y += 2) dot(c, w / 2 - 1, y, P.metal.l);
    rect(c, 2, 11, 1, 38, P.metal.l);
    rect(c, w - 3, 11, 1, 38, P.metal.d);
  });

export const wardrobe = (w: number, glass: boolean) =>
  S(`wd${w}${glass}`, w, 62, (c) => {
    box(c, 0, 62, w, 8, 52, P.wood);
    const n = w > 28 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const dw = Math.floor((w - 4) / n);
      const x = 2 + i * dw;
      frame(c, x, 12, dw, 47, P.wood.o);
      if (glass && i === 1) {
        rect(c, x + 2, 14, dw - 4, 42, GLASS);
        line(c, x + 3, 30, x + dw - 4, 18, P.white.l);
      }
      rect(c, i % 2 ? x + 2 : x + dw - 3, 34, 1, 5, GOLD);
    }
  });

export const shoeRack = (tiers: number) =>
  S(`shoe${tiers}`, 16, 8 + tiers * 6, (c) => {
    const h = 8 + tiers * 6;
    box(c, 0, h, 16, 4, h - 6, P.woodPale);
    for (let i = 0; i < tiers; i++) {
      const y = h - 4 - i * 6;
      rect(c, 1, y, 14, 1, P.woodPale.o);
      rect(c, 2, y - 3, 4, 3, i % 2 ? P.red.m : P.navy.m);
      rect(c, 9, y - 3, 4, 3, i % 2 ? P.white.d : P.woodDark.d);
    }
  });

export const bookshelf = (w: number, h: number) =>
  S(`books${w}x${h}`, w, h, (c) => {
    box(c, 0, h, w, 5, h - 8, P.woodDark);
    const cols = [P.red.m, P.mustard.m, P.blue.m, P.sage.m, P.white.d, P.plum.m];
    for (let y = h - 3; y > 14; y -= 11) {
      rect(c, 2, y, w - 4, 1, P.woodDark.l);
      for (let x = 3, i = 0; x < w - 5; x += 3, i++) {
        if ((i + y) % 7 === 0) continue;
        rect(c, x, y - 6 - ((i * 3 + y) % 3), 2, 6 + ((i * 3 + y) % 3), cols[(i + y) % cols.length]);
      }
    }
  });

export const laundryBasket = (rattan: boolean) =>
  S(`basket${rattan}`, 14, 17, (c) => {
    const r = rattan ? P.woodPale : P.pink;
    rect(c, 3, 1, 5, 5, P.blue.m);
    rect(c, 7, 2, 4, 4, P.white.d);
    box(c, 1, 17, 12, 4, 9, r);
    for (let x = 3; x < 12; x += 3) rect(c, x, 9, 1, 7, r.d);
    if (rattan) slab(c, 0, 2, 14, 4, P.wood);
  });

export const trashBin = () =>
  S('bin', 10, 16, (c) => {
    box(c, 1, 16, 8, 3, 10, P.metal);
    slab(c, 0, 1, 10, 4, P.steel);
  });

// ---------------- Bàn ghế ----------------
export const lowTable = () =>
  S('lowtable', 22, 16, (c) => {
    box(c, 0, 12, 22, 8, 3, P.woodPale);
    legs(c, 0, 16, 22, 4, P.woodPale.o);
    rect(c, 5, 3, 6, 4, P.white.l);
    rect(c, 14, 4, 3, 3, P.red.m);
  });

export const desk = (w: number, opts: { lamp?: boolean; laptop?: boolean; k?: boolean } = {}) =>
  S(`desk${w}${opts.lamp}${opts.laptop}${opts.k}`, w, 40, (c) => {
    box(c, 0, 26, w, 9, 3, P.wood);
    if (opts.k) {
      for (const x of [2, w - 9]) {
        rect(c, x, 26, 2, 14, P.steel.m);
        line(c, x + 2, 32, x + 6, 27, P.steel.m);
        line(c, x + 2, 33, x + 6, 39, P.steel.m);
      }
    } else legs(c, 0, 40, w, 14, P.woodDark.m);
    if (opts.lamp) {
      rect(c, 3, 17, 5, 2, P.steel.m);
      line(c, 5, 16, 5, 9, P.steel.d);
      line(c, 5, 9, 9, 7, P.steel.d);
      slab(c, 7, 5, 8, 5, P.mustard);
      rect(c, 9, 10, 5, 1, LAMP);
    }
    if (opts.laptop) {
      slab(c, w / 2 - 4, 8, 14, 10, P.metal);
      rect(c, w / 2 - 2, 10, 10, 6, P.blue.l);
      slab(c, w / 2 - 5, 17, 16, 4, P.metal);
    } else {
      rect(c, w / 2, 17, 8, 3, P.white.l);
      rect(c, w - 9, 14, 3, 5, P.red.m);
    }
  });

export type ChairKind = 'plastic' | 'wood' | 'cushion' | 'ergo';
export const chair = (kind: ChairKind) =>
  S(`chair${kind}`, 14, 28, (c) => {
    const r = kind === 'plastic' ? P.red : kind === 'wood' ? P.wood : kind === 'cushion' ? P.sage : P.steel;
    if (kind === 'ergo') {
      slab(c, 2, 0, 10, 14, P.steel);
      for (let y = 3; y < 12; y += 2) rect(c, 4, y, 6, 1, P.steel.d);
      box(c, 1, 21, 12, 5, 3, P.navy);
      rect(c, 6, 21, 2, 5, P.metal.d);
      rect(c, 2, 26, 10, 1, P.metal.o);
      dot(c, 2, 27, INK);
      dot(c, 11, 27, INK);
      return;
    }
    slab(c, 2, 4, 10, 10, r);
    box(c, 1, 20, 12, 6, 3, r);
    legs(c, 1, 28, 12, 8, r.o);
  });

export const officeTableL = (w: number) =>
  S(`ldesk${w}`, w, 52, (c) => {
    box(c, 0, 38, w, 9, 3, P.woodDark, P.wood.l);
    box(c, w - 12, 52, 12, 18, 3, P.woodDark, P.wood.l);
    legs(c, 0, 52, w - 10, 14, P.steel.d);
    slab(c, 6, 14, 18, 14, P.steel);
    rect(c, 8, 16, 14, 9, P.blue.l);
    rect(c, 13, 28, 4, 3, P.steel.d);
    rect(c, 9, 31, 14, 3, P.white.d);
    rect(c, w - 10, 28, 4, 5, P.mustard.m);
  });

export const diningTable = (w: number, seats: number) =>
  S(`dining${w}${seats}`, w, 40, (c) => {
    const tw = w - 16;
    for (const x of [0, w - 12]) {
      slab(c, x + 1, 8, 10, 10, P.woodDark);
      box(c, x, 26, 12, 6, 3, P.wood);
      legs(c, x, 36, 12, 10, P.woodDark.o);
    }
    box(c, 8, 28, tw, 12, 3, P.woodPale);
    legs(c, 8, 40, tw, 12, P.woodPale.o);
    ellipse(c, w / 2 - 6, 18, 4, 2, P.white.l);
    ellipse(c, w / 2 + 6, 19, 4, 2, P.white.l);
    rect(c, w / 2 - 1, 12, 3, 7, P.leaf.m);
    if (seats > 2) {
      slab(c, w / 2 - 14, 2, 10, 10, P.woodDark);
      slab(c, w / 2 + 4, 2, 10, 10, P.woodDark);
    }
  });

export const foldTable = () =>
  S('fold', 18, 26, (c) => {
    box(c, 0, 12, 18, 7, 2, P.white);
    line(c, 3, 12, 9, 25, P.steel.d);
    line(c, 14, 12, 9, 25, P.steel.d);
  });

// ---------------- Phòng khách ----------------
export const sofa = (w: number, r: Ramp, lshape = false) =>
  S(`sofa${w}${r.m}${lshape}`, w, lshape ? 46 : 32, (c) => {
    const base = lshape ? 46 : 32;
    // ghế quay lưng về phía người xem, hướng tới TV
    box(c, 0, base - 3, w, 10, 14, r);
    box(c, 0, base - 3, 7, 16, 16, r, r.m);
    box(c, w - 7, base - 3, 7, 16, 16, r, r.m);
    for (let x = 8; x < w - 12; x += (w - 14) / 2) frame(c, x, base - 15, (w - 14) / 2 - 1, 11, r.d);
    if (lshape) {
      box(c, w - 18, 26, 18, 14, 8, r);
      slab(c, w - 15, 8, 11, 8, P.mustard);
    }
    slab(c, 9, base - 29, 11, 9, P.mustard);
    rect(c, 2, base - 3, 3, 3, P.woodDark.o);
    rect(c, w - 5, base - 3, 3, 3, P.woodDark.o);
  });

export const coffeeTable = (w: number) =>
  S(`coffee${w}`, w, 18, (c) => {
    box(c, 0, 13, w, 8, 3, P.wood);
    legs(c, 0, 18, w, 5, P.woodDark.o);
    rect(c, 5, 3, 7, 4, P.white.l);
    rect(c, w - 9, 2, 4, 5, P.sage.d);
    dot(c, w - 8, 1, P.leaf.l);
  });

export const armchair = () =>
  S('beanbag', 22, 22, (c) => {
    slab(c, 3, 0, 16, 16, P.mustard);
    slab(c, 0, 8, 22, 14, P.mustard);
    rect(c, 6, 12, 10, 2, P.mustard.d);
  });

export const tvStand = (w: number) =>
  S(`tvstand${w}`, w, 14, (c) => {
    box(c, 0, 14, w, 5, 9, P.woodDark);
    frame(c, 2, 7, w / 2 - 3, 6, P.woodDark.o);
    frame(c, w / 2 + 1, 7, w / 2 - 3, 6, P.woodDark.o);
  });

export const floorLamp = () =>
  S('flamp', 12, 44, (c) => {
    slab(c, 0, 0, 12, 11, P.mustard);
    rect(c, 3, 9, 6, 2, LAMP);
    rect(c, 5, 11, 2, 30, P.woodDark.m);
    ellipse(c, 6, 42, 5, 1, P.woodDark.o);
  });

export const plant = (size: 1 | 2 | 3) =>
  S(`plant${size}`, 8 + size * 4, 10 + size * 9, (c) => {
    const w = 8 + size * 4, h = 10 + size * 9;
    box(c, w / 2 - 4, h, 8, 3, 6, P.clay);
    for (let i = 0; i < size * 5; i++) {
      const x = (i * 7) % (w - 5), y = (i * 11) % (h - 13);
      slab(c, x, y, 6, 6, i % 3 ? P.leaf : P.green);
    }
  });

export const partition = (kind: 'slat' | 'glass' | 'shelf', len: number) =>
  S(`part${kind}${len}`, 8, len + 44, (c) => {
    // vách chạy dọc theo chiều sâu phòng
    const h = len + 44;
    const r = kind === 'glass' ? P.steel : P.wood;
    rect(c, 1, 0, 4, len, r.d);
    rect(c, 2, 0, 2, len, r.l);
    if (kind === 'slat') for (let y = len; y < h - 2; y++) { rect(c, 0, y, 8, 1, y % 2 ? P.wood.m : P.wood.d); }
    else if (kind === 'glass') {
      rect(c, 1, len, 6, 42, GLASS);
      line(c, 2, len + 28, 6, len + 8, P.white.l);
    } else {
      rect(c, 0, len, 8, 42, P.wood.m);
      for (let y = len + 4; y < h - 4; y += 10) { rect(c, 1, y, 6, 6, P.woodDark.d); rect(c, 2, y + 2, 4, 4, y % 20 ? P.red.m : P.blue.m); }
    }
    frame(c, 0, len, 8, 44, r.o);
  });

// ---------------- Bếp và thiết bị ----------------
export const kitchen = (w: number, o: { stove: 'none' | 'gas' | 'induction'; rice?: boolean; sink?: boolean; upper?: boolean; micro?: boolean; hood?: boolean; tile?: boolean }) =>
  S(`kit${w}${Object.values(o).join()}`, w, 58, (c) => {
    if (o.upper) {
      box(c, 0, 16, w, 3, 13, P.woodPale);
      for (let x = 2; x < w - 6; x += 13) { frame(c, x, 4, 12, 11, P.woodPale.o); dot(c, x + 9, 11, GOLD); }
    }
    if (o.hood) { slab(c, 4, 17, 18, 5, P.metal); rect(c, 7, 22, 12, 1, LAMP); }
    if (o.tile) for (let y = 24; y < 36; y += 4) for (let x = 1; x < w - 2; x += 5) rect(c, x, y, 4, 3, P.tile.l);
    box(c, 0, 58, w, 10, 14, o.tile || o.upper ? P.wood : P.cement, P.white.d);
    for (let x = 3; x < w - 8; x += 14) { frame(c, x, 46, 12, 10, o.upper ? P.wood.o : P.cement.o); dot(c, x + 9, 50, GOLD); }
    if (o.stove !== 'none') {
      if (o.stove === 'gas') { box(c, 4, 43, 16, 5, 3, P.metal); rect(c, 7, 34, 3, 2, P.steel.o); rect(c, 14, 34, 3, 2, P.steel.o); }
      else { slab(c, 4, 36, 17, 7, P.steel); ellipse(c, 12, 39, 5, 2, P.red.d); }
      box(c, 7, 37, 9, 4, 5, P.steel);
    }
    if (o.sink && w > 30) { slab(c, 24, 36, 13, 7, P.metal); rect(c, 26, 38, 9, 3, P.blue.d); rect(c, 30, 31, 2, 6, P.metal.d); rect(c, 30, 31, 5, 2, P.metal.d); }
    if (o.rice && w > 24) { box(c, w - 12, 42, 10, 4, 8, P.white); dot(c, w - 7, 37, o.micro ? LED_GREEN : P.red.m); }
    if (o.micro && w > 44) { box(c, w - 28, 42, 15, 4, 9, P.steel); rect(c, w - 26, 35, 8, 5, P.blue.d); }
  });

export const gasTank = () =>
  S('gastank', 10, 16, (c) => {
    box(c, 0, 16, 10, 3, 9, P.blue);
    rect(c, 3, 1, 4, 3, P.metal.d);
  });

export const waterJug = () =>
  S('jug', 11, 24, (c) => {
    box(c, 1, 24, 9, 4, 7, P.metal);
    slab(c, 0, 1, 11, 13, P.blue);
    rect(c, 2, 4, 2, 8, P.blue.l);
    dot(c, 5, 19, P.red.m);
  });

export const dispenser = () =>
  S('disp', 13, 40, (c) => {
    slab(c, 2, 0, 9, 12, P.blue);
    box(c, 0, 40, 13, 5, 24, P.white);
    dot(c, 4, 22, P.red.m);
    dot(c, 8, 22, P.blue.d);
    rect(c, 3, 25, 7, 5, P.white.d);
  });

export const fridge = (kind: 'mini' | 'two' | 'big') => {
  const w = kind === 'mini' ? 16 : kind === 'two' ? 18 : 24;
  const h = kind === 'mini' ? 32 : kind === 'two' ? 48 : 56;
  return S(`fridge${kind}`, w, h, (c) => {
    const r = kind === 'big' ? P.metal : P.white;
    box(c, 0, h, w, 6, h - 8, r);
    if (kind === 'big') { rect(c, w / 2, 9, 1, h - 11, r.o); rect(c, w / 2 - 3, 18, 1, 14, r.o); rect(c, w / 2 + 3, 18, 1, 14, r.o); rect(c, 4, 20, 4, 5, P.steel.d); }
    else {
      if (kind === 'two') { rect(c, 1, 24, w - 2, 1, r.o); rect(c, 3, 14, 1, 7, r.o); }
      rect(c, 3, h - 18, 1, 9, r.o);
    }
    rect(c, w - 6, 10, 3, 3, P.red.m);
  });
};

export const boxFan = () =>
  S('boxfan', 16, 18, (c) => {
    box(c, 0, 18, 16, 4, 13, P.blue, P.blue.l);
    ellipse(c, 8, 11, 5, 4, P.white.d);
    ellipse(c, 8, 11, 1, 1, P.steel.m);
  });

export const standFan = () =>
  S('standfan', 16, 40, (c) => {
    ellipse(c, 8, 8, 8, 7, P.metal.d);
    ellipse(c, 8, 8, 6, 5, P.blue.l);
    ellipse(c, 8, 8, 2, 2, P.steel.m);
    rect(c, 7, 15, 2, 22, P.metal.m);
    ellipse(c, 8, 38, 6, 1, P.metal.o);
  });

export const airPurifier = () =>
  S('purifier', 12, 24, (c) => {
    box(c, 0, 24, 12, 5, 17, P.white);
    for (let y = 12; y < 21; y += 2) rect(c, 3, y, 6, 1, P.white.d);
    dot(c, 9, 9, LED_GREEN);
  });

export const speaker = () =>
  S('speaker', 7, 18, (c) => {
    box(c, 0, 18, 7, 3, 14, P.woodDark);
    ellipse(c, 3, 13, 2, 2, INK);
    dot(c, 3, 6, INK);
  });

export const boxes = () =>
  S('parcels', 22, 24, (c) => {
    box(c, 0, 24, 14, 5, 9, P.woodPale);
    box(c, 9, 24, 13, 4, 7, P.wood);
    box(c, 2, 11, 11, 4, 6, P.woodPale);
    rect(c, 6, 16, 2, 7, P.cream.l);
  });

export const coffeeCorner = () =>
  S('coffee-corner', 20, 34, (c) => {
    box(c, 0, 34, 20, 6, 14, P.woodDark);
    box(c, 2, 16, 9, 3, 10, P.steel);
    rect(c, 4, 9, 5, 3, GOLD);
    rect(c, 13, 12, 4, 4, P.white.l);
    dot(c, 14, 9, P.white.d);
    dot(c, 15, 7, P.white.d);
  });

export const dishwasher = () =>
  S('dishw', 18, 26, (c) => {
    box(c, 0, 26, 18, 7, 17, P.metal);
    rect(c, 3, 12, 12, 2, P.steel.m);
    dot(c, 14, 10, LED_GREEN);
  });

// ---------------- Nhà vệ sinh ----------------
export const toilet = () =>
  S('toilet', 13, 22, (c) => {
    slab(c, 1, 0, 11, 9, P.white);
    ellipse(c, 6, 13, 6, 4, P.white.o);
    ellipse(c, 6, 12, 5, 3, P.white.l);
    ellipse(c, 6, 12, 3, 1, P.blue.l);
    rect(c, 3, 16, 7, 6, P.white.d);
  });

export const washSink = () =>
  S('sink', 13, 24, (c) => {
    box(c, 0, 14, 13, 5, 4, P.white);
    ellipse(c, 6, 7, 4, 1, P.blue.l);
    rect(c, 6, 2, 1, 4, P.metal.d);
    rect(c, 5, 14, 3, 10, P.white.d);
  });

export const bucket = () =>
  S('bucket', 16, 14, (c) => {
    box(c, 1, 14, 10, 4, 8, P.red);
    ellipse(c, 6, 4, 4, 1, P.blue.l);
    slab(c, 10, 8, 6, 4, P.blue);
  });

// ---------------- Giặt phơi ----------------
export const handBasin = () =>
  S('handbasin', 18, 20, (c) => {
    box(c, 0, 20, 18, 7, 8, P.cement);
    ellipse(c, 9, 8, 6, 2, P.blue.d);
    rect(c, 8, 0, 2, 5, P.metal.d);
    rect(c, 8, 0, 6, 2, P.metal.d);
  });

export const basins = () =>
  S('basins', 22, 12, (c) => {
    ellipse(c, 7, 6, 7, 4, P.red.m);
    ellipse(c, 7, 5, 5, 2, P.red.d);
    ellipse(c, 16, 8, 6, 3, P.green.m);
    ellipse(c, 16, 7, 4, 1, P.blue.l);
  });

export type WasherKind = 'top' | 'front';
export const washer = (kind: WasherKind, dryer: boolean, spin: number) =>
  S(`washer${kind}${dryer}${spin}`, 18, dryer ? 56 : 32, (c) => {
    const h = dryer ? 56 : 32;
    const unit = (base: number, k: WasherKind, sp: number, isDryer: boolean) => {
      box(c, 0, base, 18, 7, 20, isDryer ? P.metal : P.white);
      rect(c, 2, base - 19, 14, 3, P.steel.m);
      dot(c, 13, base - 18, LED_GREEN);
      dot(c, 4, base - 18, GOLD);
      if (k === 'front') {
        ellipse(c, 9, base - 8, 6, 6, P.steel.d);
        ellipse(c, 9, base - 8, 4, 4, GLASS);
        const pos = [[-2, -1], [1, -2], [2, 1], [-1, 2]][sp % 4];
        rect(c, 9 + pos[0] - 1, base - 8 + pos[1] - 1, 3, 3, isDryer ? P.mustard.m : P.red.m);
        rect(c, 9 - pos[0] - 1, base - 8 - pos[1], 2, 2, P.navy.m);
      } else slab(c, 2, base - 27, 14, 7, P.blue);
    };
    unit(h, kind, spin, false);
    if (dryer) unit(h - 24, 'front', (spin + 2) % 4, true);
  });

const CLOTHES = [P.red, P.blue, P.white, P.mustard, P.sage, P.pink, P.navy];
export const dryingRack = (w: number, o: { kind: 'wire' | 'pole' | 'double' | 'smart'; wet?: boolean; full?: boolean; seed?: number }) =>
  S(`rack${w}${o.kind}${o.wet}${o.full}${o.seed}`, w, 50, (c) => {
    const two = o.kind === 'smart';
    const frameR = o.kind === 'wire' ? P.woodDark : P.metal;
    rect(c, 0, 6, 2, 44, frameR.d);
    rect(c, w - 2, 6, 2, 44, frameR.d);
    const bar = (y: number, seed: number) => {
      if (o.kind === 'wire') { line(c, 1, y, w / 2, y + 2, INK); line(c, w / 2, y + 2, w - 2, y, INK); }
      else { rect(c, 0, y, w, 2, frameR.l); rect(c, 0, y + 1, w, 1, frameR.d); }
      if (o.full === false) return;
      for (let x = 3, i = 0; x < w - 8; x += 9, i++) {
        const k = (i * 5 + seed) % CLOTHES.length;
        const r = CLOTHES[k];
        const col = o.wet ? r.d : r.m;
        if (k % 3 === 0) { rect(c, x, y + 2, 7, 11, col); rect(c, x + 3, y + 8, 1, 6, frameR.d); }
        else { rect(c, x, y + 2, 7, 10, col); rect(c, x - 1, y + 3, 1, 4, col); rect(c, x + 7, y + 3, 1, 4, col); }
        rect(c, x + 5, y + 3, 2, 8, r.d);
        if (o.wet) { dot(c, x + 2, y + 15, P.blue.m); dot(c, x + 5, y + 18, P.blue.m); }
      }
    };
    bar(8, o.seed ?? 1);
    if (two || o.kind === 'double') bar(25, (o.seed ?? 1) + 3);
    if (o.kind === 'double') rect(c, 0, 1, w, 2, frameR.l);
    if (two) slab(c, w / 2 - 6, 0, 12, 5, P.white);
    rect(c, 0, 48, 6, 2, frameR.o);
    rect(c, w - 6, 48, 6, 2, frameR.o);
  });

export const shelfUnit = (w: number) =>
  S(`shelf${w}`, w, 30, (c) => {
    box(c, 0, 30, w, 4, 22, P.woodPale);
    rect(c, 1, 19, w - 2, 1, P.woodPale.o);
    for (let x = 2; x < w - 5; x += 6) {
      rect(c, x, 11, 4, 8, x % 12 === 2 ? P.blue.m : P.mustard.m);
      rect(c, x, 23, 4, 6, P.white.m);
    }
  });
