import { INK, mix, noise, PAPER, Pen, R, sprite, type Ramp } from '../pixel';

export const WOOD = R('#B98555');
export const WOODL = R('#D9AC72');
export const WOODD = R('#8A5A3C');
export const STEEL = R('#9CA4B0');
export const WHITE = R('#E6E0D4');
export const DARK = R('#4A4854');
export const BRASS = '#D4A74C';
export const GLASS = R('#A9CFDA');
export const ACCENTS = ['#C9524E', '#4C82B8', '#5E9A66', '#E3A03F', '#8A69A8', '#D97F92'];
export const accent = (v: number) => R(ACCENTS[((v % 6) + 6) % 6]);

type S = HTMLCanvasElement;

/* ───────── Giường & gác ───────── */

export type BedKind = 'mat' | 'steel' | 'wood' | 'lux';
/** Giường nhìn từ chân giường lên đầu giường; gối ở mép trên. */
export const bed = (kind: BedKind, w: number, v: number): S =>
  sprite(`bed${kind}${w}${v}`, w, 64, (p) => {
    const sheet = R(kind === 'mat' ? '#DCCFB4' : '#EAE3D6');
    if (kind === 'mat') {
      p.slab(0, 14, w, 48, R('#C9A05E')); // chiếu cói
      for (let y = 17; y < 60; y += 4) p.r(2, y, w - 4, 1, '#B0864A');
      p.slab(2, 12, w - 4, 46, sheet);
    } else {
      const m = kind === 'steel' ? R('#6E8499') : kind === 'lux' ? WOODD : WOOD;
      if (kind === 'steel') {
        for (let x = 0; x < w; x += Math.floor((w - 2) / 4)) p.r(x, 2, 2, 14, m[1]);
        p.r(0, 2, w, 2, m[0]).r(0, 8, w, 1, m[2]).frame(0, 1, w, 4, m[3]);
      } else {
        p.slab(0, 0, w, 16, m);
        if (kind === 'lux') p.r(3, 3, w - 6, 8, R(ACCENTS[v % 6])[1]).r(3, 3, w - 6, 1, R(ACCENTS[v % 6])[0]).r(2, 13, w - 4, 1, BRASS);
      }
      p.slab(0, 11, w, 45, sheet);
      p.box(0, 50, w, 3, 9, m);
      if (kind !== 'steel') p.r(Math.floor(w / 2) - 3, 57, 6, 1, m[3]);
    }
    const n = w > 36 ? 2 : 1;
    const pw = n === 2 ? Math.floor((w - 8) / 2) : w - 8;
    for (let i = 0; i < n; i++) p.slab(3 + i * (pw + 2), 13, pw, 11, R('#F0EADD'));
  });
/** Chăn đắp: vẽ đè lên người đang ngủ. */
export const blanket = (w: number, v: number, bump: boolean, short = false): S =>
  sprite(`blk${w}${v}${bump}${short}`, w, 34, (p) => {
    const m = accent(v);
    const h = short ? 24 : 30;
    p.slab(1, 2, w - 2, h, m).r(2, 3, w - 4, 4, mix(m[1], PAPER, 0.6)).r(2, 7, w - 4, 1, m[2]);
    for (let y = 11; y < h - 1; y += 6) for (let x = 5 + ((y / 6) % 2) * 4; x < w - 5; x += 8) p.r(x, y, 2, 2, m[0]);
    if (bump) {
      const n = w > 36 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const bw = Math.floor((w - 6) / n) - 4;
        const x = 5 + i * (bw + 4);
        p.r(x, 9, 2, h - 12, m[0]).r(x + bw - 1, 9, 1, h - 11, m[2]).r(x + 2, 1, bw - 4, 2, m[0]);
      }
    }
  });
/** Gác lửng gỗ + thang sắt. Mặt gác cao 36px so với sàn. */
export const loft = (w: number, lux: boolean, curtain: boolean, v: number): S =>
  sprite(`loft${w}${lux}${curtain}${v}`, w + 12, 100, (p) => {
    const m = lux ? WOODD : WOOD;
    p.slab(0, 10, w, 50, m, m[1]);
    for (let y = 15; y < 58; y += 6) p.r(1, y, w - 2, 1, m[2]);
    p.slab(3, 13, w - 6, 42, R('#EAE3D6')).slab(6, 17, w - 12, 11, R('#F0EADD'));
    p.box(0, 56, w, 2, 5, m);
    p.r(1, 63, 3, 33, m[1]).r(1, 63, 1, 33, m[0]).frame(0, 62, 5, 35, m[3]);
    p.r(w - 4, 63, 3, 33, m[1]).frame(w - 5, 62, 5, 35, m[3]);
    p.r(2, 0, w - 4, 1, STEEL[1]).r(2, 0, 1, 12, STEEL[2]);
    for (const x of [w + 1, w + 9]) p.r(x, 50, 2, 48, STEEL[1]).r(x + 1, 50, 1, 48, STEEL[2]);
    for (let y = 56; y < 96; y += 7) p.r(w + 1, y, 10, 2, STEEL[0]).r(w + 1, y + 2, 10, 1, STEEL[3]);
    if (curtain) {
      const c = accent(v + 2);
      for (let x = 2; x < 14; x += 4) p.r(x, 1, 3, 50, c[1]).r(x + 3, 1, 1, 50, c[2]).r(x, 1, 1, 50, c[0]);
      for (let x = 4; x < w - 4; x += 6) p.p(x, 59, '#F3D084');
    }
  });

/* ───────── Tủ, kệ ───────── */

export const fabricWardrobe = (w: number, v: number): S =>
  sprite(`fw${w}${v}`, w, 42, (p) => {
    const m = accent(v + 1);
    p.slab(0, 2, w, 38, m).r(2, 1, w - 4, 2, m[0]);
    p.r(Math.floor(w / 2), 6, 1, 32, m[3]);
    for (let y = 9; y < 36; y += 6) for (let x = 3; x < w - 2; x += 5) p.p(x + ((y / 3) % 2), y, m[0]);
    p.r(1, 40, 2, 2, STEEL[2]).r(w - 3, 40, 2, 2, STEEL[2]);
  });
export const wardrobe = (w: number, kind: 'wood' | 'glass' | 'lux', h = 46): S =>
  sprite(`wd${w}${kind}${h}`, w, h, (p) => {
    const m = kind === 'wood' ? WOOD : kind === 'lux' ? WOODD : WOODL;
    p.box(0, 0, w, 4, h - 5, m);
    const n = w > 26 ? 3 : w > 17 ? 2 : 1;
    const dw = Math.floor((w - 4) / n);
    for (let i = 0; i < n; i++) {
      const x = 2 + i * dw;
      p.frame(x, 7, dw, h - 12, m[2]);
      if (kind === 'glass') p.r(x + 1, 8, dw - 2, h - 14, GLASS[1]).line(x + 2, 20, x + dw - 3, 11, GLASS[0]).line(x + 2, 30, x + dw - 3, 21, GLASS[0]);
      p.r(x + dw - 3, Math.floor(h / 2), 1, 5, kind === 'wood' ? STEEL[0] : BRASS);
    }
  });
export const bookshelf = (w: number, h: number, v: number): S =>
  sprite(`bs${w}${h}${v}`, w, h, (p) => {
    p.box(0, 0, w, 3, h - 4, WOOD);
    const rnd = noise(v * 31 + w);
    for (let y = 5; y < h - 6; y += 10) {
      p.r(2, y, w - 4, 8, WOODD[2]);
      for (let x = 3; x < w - 4; ) {
        const bw = 2 + Math.floor(rnd() * 2);
        const bh = 5 + Math.floor(rnd() * 3);
        if (rnd() < 0.82) p.r(x, y + 8 - bh, bw, bh, ACCENTS[Math.floor(rnd() * 6)]).r(x, y + 8 - bh, 1, bh, mix(ACCENTS[Math.floor(rnd() * 6)], PAPER, 0.4));
        x += bw;
      }
    }
  });
export const shoeRack = (): S =>
  sprite('shoe', 16, 14, (p) => {
    p.box(0, 0, 16, 3, 9, WOODL);
    for (const [x, y, c] of [[2, 5, '#C9524E'], [8, 5, '#3B5278'], [2, 9, '#EDE8DF'], [8, 9, '#54464C']] as const) p.r(x, y, 5, 2, c).p(x, y - 1, c);
  });
export const slatScreen = (w: number, h: number, brass: boolean): S =>
  sprite(`slat${w}${h}${brass}`, w, h, (p) => {
    p.r(0, 0, w, 2, WOODD[1]).r(0, h - 3, w, 3, WOODD[1]);
    for (let x = 0; x < w - 1; x += 5) p.r(x, 0, 2, h, WOOD[1]).r(x, 0, 1, h, WOOD[0]).r(x + 2, 2, 1, h - 4, WOODD[2]);
    if (brass) p.r(0, 2, w, 1, BRASS);
  });

/* ───────── Bàn ghế ───────── */

export const lowTable = (): S => sprite('lowt', 26, 14, (p) => (p.box(0, 0, 26, 8, 2, WOODL), p.r(2, 10, 2, 4, WOODL[3]).r(22, 10, 2, 4, WOODL[3]).slab(5, 1, 8, 5, R('#EDE8DF')).r(16, 2, 4, 3, '#4C82B8')));
export const desk = (w: number, o: { lamp?: boolean; pc?: boolean; lux?: boolean; back?: boolean }): S =>
  sprite(`desk${w}${o.lamp}${o.pc}${o.lux}${o.back}`, w, 40, (p) => {
    const m = o.lux ? WOODD : WOODL;
    p.box(0, 15, w, 8, 3, m);
    for (const x of [1, w - 4]) p.r(x, 26, 3, 13, DARK[1]).r(x, 26, 1, 13, DARK[0]).r(x, 38, 3, 1, DARK[3]);
    if (w > 38) p.r(w - 15, 26, 11, 11, m[1]).frame(w - 15, 26, 11, 11, m[3]).r(w - 11, 31, 3, 1, m[3]);
    if (o.lux) p.r(1, 24, w - 2, 1, BRASS);
    const cx = Math.floor(w / 2) - 5;
    if (o.pc) {
      if (o.back) p.slab(cx - 3, 4, 17, 12, DARK, '#5E8FA8').r(cx - 1, 6, 6, 1, '#CDE6E4').r(cx - 1, 8, 9, 1, '#9CC6CC').r(cx + 4, 16, 3, 3, DARK[2]);
      else p.slab(cx - 2, 5, 15, 11, DARK).r(cx + 3, 16, 5, 2, DARK[2]);
    } else p.slab(cx, 16, 9, 6, R('#EDE8DF')).r(cx + 2, 18, 5, 1, '#9CA4B0');
    if (o.lamp) p.r(3, 9, 1, 8, DARK[1]).r(3, 8, 5, 1, DARK[1]).r(6, 8, 5, 3, '#E3A03F').r(6, 11, 5, 1, '#FFF1BF').r(2, 17, 4, 1, DARK[3]);
    p.r(w - 8, 14, 3, 4, '#C9524E').r(w - 8, 14, 3, 1, '#E08B80');
  });
export const chair = (kind: 'stool' | 'wood' | 'office', v: number): S =>
  sprite(`chair${kind}${v}`, 16, 28, (p) => {
    if (kind === 'stool') {
      const m = accent(v);
      p.box(1, 14, 13, 4, 2, m).r(2, 20, 2, 7, m[2]).r(11, 20, 2, 7, m[2]);
    } else if (kind === 'wood') {
      p.slab(1, 0, 14, 11, WOOD).r(4, 3, 8, 5, WOOD[2]).box(1, 12, 14, 4, 2, WOOD).r(2, 19, 2, 8, WOOD[3]).r(12, 19, 2, 8, WOOD[3]);
    } else {
      p.slab(1, 0, 14, 14, DARK).r(3, 2, 10, 9, mix(DARK[1], '#9CA4B0', 0.25)).box(1, 14, 14, 3, 2, DARK).r(7, 20, 2, 4, STEEL[1]).r(3, 24, 10, 1, STEEL[2]).r(2, 25, 2, 2, DARK[3]).r(12, 25, 2, 2, DARK[3]);
    }
  });
export const diningTable = (w: number): S =>
  sprite(`dine${w}`, w, 24, (p) => {
    p.box(0, 0, w, 11, 2, WOOD).r(2, 14, 3, 9, WOOD[3]).r(w - 5, 14, 3, 9, WOOD[3]);
    p.oval(Math.floor(w / 2), 5, 5, 2, '#EDE8DF').oval(Math.floor(w / 2), 5, 3, 1, '#E3A03F').r(5, 3, 3, 3, '#4C82B8').r(w - 9, 4, 3, 3, '#5E9A66');
  });
export const beanbag = (v: number): S =>
  sprite(`bean${v}`, 24, 20, (p) => {
    const m = accent(v + 3);
    p.oval(12, 11, 11, 8, m[3]).oval(12, 11, 10, 7, m[1]).oval(10, 7, 6, 3, m[0]).r(5, 16, 14, 1, m[2]).r(15, 9, 5, 5, m[2]);
  });
/** Sofa nhìn từ phía sau (người ngồi quay mặt vào TV). */
export const sofaBack = (w: number, v: number, lux: boolean): S =>
  sprite(`sofa${w}${v}${lux}`, w, 24, (p) => {
    const m = lux ? R('#D9C9AE') : accent(v + 1);
    p.box(0, 3, 8, 5, 14, m).box(w - 8, 3, 8, 5, 14, m).box(5, 0, w - 10, 5, 16, m);
    p.r(Math.floor(w / 2), 7, 1, 12, m[2]).r(3, 23, 3, 1, INK).r(w - 6, 23, 3, 1, INK);
    if (lux) p.r(6, 20, w - 12, 1, BRASS);
  });
export const coffeeTable = (w: number, lux: boolean): S =>
  sprite(`coffee${w}${lux}`, w, 14, (p) => (p.box(0, 0, w, 7, 2, lux ? WOODD : WOODL), p.r(2, 10, 2, 3, INK).r(w - 4, 10, 2, 3, INK).r(5, 2, 4, 3, '#EDE8DF').r(w - 11, 2, 6, 3, '#C9524E')));

/* ───────── Bếp & điện máy ───────── */

export const kitchen = (w: number, o: { basic?: boolean; stove?: boolean; induction?: boolean; cooker?: boolean; kettle?: boolean; lux?: boolean; upper?: boolean; micro?: boolean; hood?: boolean; coffee?: boolean }): S =>
  sprite(`kit${w}${JSON.stringify(o)}`, w, 62, (p) => {
    const m = o.lux ? R('#D8C6A6') : o.basic ? R('#B7AEA2') : R('#DCD3C2');
    const y = 34;
    if (o.upper) {
      p.box(0, 0, w, 3, 13, o.lux ? WOODD : WOODL);
      for (let x = 9; x < w - 3; x += 10) p.r(x, 5, 1, 9, WOODD[2]);
      if (o.micro) p.slab(2, 5, 13, 9, DARK).r(4, 7, 7, 5, '#6E8499');
      if (o.hood) p.slab(w - 15, 9, 13, 7, STEEL).r(w - 13, 15, 9, 1, '#FFF1BF');
      p.r(0, 17, w, 17, mix('#EDE8DF', '#A9CFDA', 0.25));
      for (let yy = 21; yy < 34; yy += 5) p.r(0, yy, w, 1, '#C5CFCB');
    }
    p.box(0, y, w, 10, 17, R('#EDE8DF'), m);
    if (!o.basic) for (let x = 1; x < w - 8; x += 11) p.frame(x + 1, y + 13, 9, 13, m[2]).r(x + 7, y + 18, 1, 3, o.lux ? BRASS : STEEL[2]);
    if (!o.basic) p.slab(3, y + 2, 10, 6, STEEL, '#7E8896').r(8, y - 2, 1, 4, STEEL[2]).r(6, y - 2, 3, 1, STEEL[0]);
    const sx = w - 14;
    if (o.induction) p.slab(sx, y + 2, 12, 7, DARK).p(sx + 3, y + 5, '#E84A43').p(sx + 8, y + 5, '#E84A43');
    else if (o.stove) p.slab(sx, y + 2, 12, 7, STEEL).r(sx + 3, y + 4, 5, 2, DARK[1]).r(sx + 5, y + 3, 1, 1, '#4C82B8');
    else p.r(sx + 1, y + 2, 9, 5, STEEL[1]).r(sx + 2, y + 1, 7, 1, STEEL[0]);
    if (o.stove || o.induction) p.r(sx + 2, y - 3, 7, 5, '#C9524E').r(sx + 2, y - 3, 7, 1, '#E8A08F').r(sx + 9, y - 2, 2, 1, INK);
    if (o.cooker && w > 24) p.r(15, y - 1, 7, 6, '#EDE8DF').frame(14, y - 2, 9, 8, '#8A7F78').r(17, y + 2, 3, 1, '#C9524E');
    if (o.coffee) p.r(24, y - 5, 7, 9, DARK[1]).r(25, y - 2, 4, 3, '#E3A03F').r(24, y - 5, 7, 1, BRASS);
  });
export const fridge = (kind: 'mini' | 'two' | 'large'): S =>
  sprite(`fr${kind}`, kind === 'large' ? 24 : 16, kind === 'mini' ? 28 : kind === 'two' ? 42 : 48, (p) => {
    const w = kind === 'large' ? 24 : 16;
    const h = kind === 'mini' ? 28 : kind === 'two' ? 42 : 48;
    const m = kind === 'large' ? STEEL : WHITE;
    p.box(0, 0, w, 4, h - 5, m);
    if (kind === 'mini') p.r(3, 9, 1, 7, STEEL[2]);
    if (kind === 'two') p.r(1, 17, w - 2, 1, m[3]).r(3, 9, 1, 5, STEEL[2]).r(3, 21, 1, 8, STEEL[2]).r(9, 22, 3, 3, '#E3A03F').r(8, 27, 3, 2, '#5E9A66');
    if (kind === 'large') p.r(12, 5, 1, h - 8, m[3]).r(9, 14, 1, 12, '#EDE8DF').r(14, 14, 1, 12, '#EDE8DF').r(3, 12, 4, 6, DARK[1]);
  });
export const washer = (kind: 'top' | 'front', dryer: boolean, spin = 0, on = false): S =>
  sprite(`wash${kind}${dryer}${spin}${on}`, 18, dryer ? 46 : 26, (p) => {
    const one = (y: number, k: 'top' | 'front', m: Ramp) => {
      p.box(0, y, 18, k === 'top' ? 7 : 4, k === 'top' ? 18 : 20, m);
      if (k === 'top') p.slab(3, y + 2, 12, 5, GLASS).r(3, y + 11, 6, 1, m[2]).p(13, y + 11, on ? '#74B570' : '#E84A43');
      else {
        p.r(2, y + 6, 5, 2, m[2]).p(14, y + 6, on ? '#74B570' : '#E3A03F');
        p.oval(9, y + 15, 6, 6, STEEL[2]).oval(9, y + 15, 4, 4, '#5E8FA8');
        const [dx, dy] = [[-2, 0], [0, -2], [2, 0], [0, 2]][spin % 4];
        if (on) p.r(8 + dx, y + 14 + dy, 3, 3, '#C9524E').r(8 - dx, y + 14 - dy, 2, 2, '#F0EADD');
        p.p(7, y + 12, '#D5ECEC');
      }
    };
    if (dryer) one(0, 'front', R('#CBD1D9'));
    one(dryer ? 20 : 0, kind, WHITE);
  });
export const clothesRack = (w: number, o: { smart?: boolean; wire?: boolean; wet?: boolean; full: number; v: number }): S =>
  sprite(`rack${w}${JSON.stringify(o)}`, w, 44, (p) => {
    const bar = o.wire ? '#8A7F78' : STEEL[1];
    const rows = o.smart ? [2, 9] : [4];
    if (!o.smart) for (const x of [1, w - 3]) p.r(x, 4, 2, 39, STEEL[1]).r(x + 1, 4, 1, 39, STEEL[2]).r(x - 1, 42, 4, 2, STEEL[3]);
    const rnd = noise(o.v * 7 + 3);
    for (const [ri, y] of rows.entries()) {
      p.r(0, y, w, 1, bar);
      if (!o.wire) p.r(0, y + 1, w, 1, STEEL[3]);
      const n = Math.floor(((w - 6) / 9) * o.full);
      for (let i = 0; i < n; i++) {
        const base = ACCENTS[Math.floor(rnd() * 6)];
        const m = R(o.wet ? mix(base, '#2B3350', 0.42) : rnd() < 0.3 ? '#EDE8DF' : base);
        const x = 3 + i * 9 + ri * 3;
        const h = 12 + Math.floor(rnd() * 7);
        if (rnd() < 0.6) p.r(x, y + 2, 8, 4, m[1]).r(x + 1, y + 4, 6, h - 3, m[1]).r(x + 1, y + 4, 1, h - 3, m[0]).r(x + 6, y + 4, 1, h - 3, m[2]);
        else p.r(x + 1, y + 2, 6, h, m[1]).r(x + 1, y + 2, 6, 2, m[2]).r(x + 4, y + 7, 1, h - 5, m[3]);
        if (o.wet) p.p(x + 3, y + h + 4, '#8FB9CC');
      }
    }
  });
export const basin = (): S =>
  sprite('basin', 24, 22, (p) => {
    p.box(0, 2, 24, 9, 10, R('#A79F95')).r(3, 4, 8, 5, '#6E8499').r(13, 4, 8, 5, '#6E8499').r(6, 0, 1, 5, STEEL[1]).r(16, 0, 1, 5, STEEL[1]);
  });
export const tub = (c: string): S => sprite('tub' + c, 14, 8, (p) => (p.oval(7, 3, 7, 3, R(c)[3]).oval(7, 3, 6, 2, '#A9CFDA').r(1, 4, 12, 3, R(c)[1]).r(2, 7, 10, 1, R(c)[2])));
export const basket = (kind: 'plastic' | 'wicker', full: boolean): S =>
  sprite(`bskt${kind}${full}`, 14, 16, (p) => {
    const m = R(kind === 'plastic' ? '#D97F92' : '#C79A5C');
    if (full) p.r(2, 1, 5, 5, '#4C82B8').r(7, 0, 5, 6, '#EDE8DF').r(5, 2, 4, 4, '#E3A03F');
    p.slab(0, 4, 14, 12, m);
    for (let y = 7; y < 14; y += 3) for (let x = 2; x < 12; x += 3) p.p(x, y, m[3]);
    if (kind === 'wicker' && !full) p.box(0, 2, 14, 2, 2, m);
  });

/* ───────── Đồ nhỏ ───────── */

export const fan = (kind: 'box' | 'stand', spin: number): S =>
  sprite(`fan${kind}${spin}`, 16, 34, (p) => {
    const m = kind === 'box' ? R('#7FA9A0') : R('#7F93B5');
    const cy = kind === 'box' ? 25 : 8;
    if (kind === 'stand') p.r(7, 15, 2, 16, STEEL[2]).r(3, 31, 10, 2, STEEL[3]);
    else p.slab(1, 18, 14, 16, m);
    p.oval(8, cy, 7, 7, m[3]).oval(8, cy, 6, 6, '#D9E2E0');
    const a = spin % 2 ? [[-4, -1, 4, 2], [1, -1, 4, 2], [-1, -4, 2, 4], [-1, 1, 2, 4]] : [[-4, -4, 3, 3], [1, 1, 3, 3], [1, -4, 3, 3], [-4, 1, 3, 3]];
    for (const [x, y, w, h] of a) p.r(8 + x, cy + y, w, h, m[1]);
    p.r(7, cy - 1, 2, 2, m[3]);
  });
export const bottle20 = (): S => sprite('b20', 12, 20, (p) => (p.slab(1, 5, 10, 14, R('#7FB4CE')).r(4, 1, 4, 4, '#4C82B8').r(3, 9, 6, 1, '#CDE6EE').r(3, 13, 6, 1, '#CDE6EE')));
export const dispenser = (): S => sprite('disp', 14, 38, (p) => (p.r(3, 0, 8, 11, '#8FC0D8').frame(2, 0, 10, 11, '#4F7488').r(4, 1, 1, 8, '#D5ECEC').box(0, 10, 14, 3, 24, WHITE).r(3, 16, 2, 3, '#C9524E').r(9, 16, 2, 3, '#4C82B8').r(3, 21, 8, 5, DARK[2])));
export const bin = (c = '#5E9A66'): S => sprite('bin' + c, 11, 15, (p) => (p.slab(0, 0, 11, 4, R(c)).r(1, 4, 9, 10, R(c)[1]).r(1, 4, 1, 10, R(c)[0]).r(8, 4, 2, 10, R(c)[2]).frame(0, 3, 11, 12, R(c)[3])));
export const plant = (kind: 'small' | 'tall' | 'tet', v = 0): S =>
  sprite(`plant${kind}${v % 2}`, 22, kind === 'small' ? 20 : 40, (p) => {
    const H = kind === 'small' ? 20 : 40;
    const pot = R(v % 2 ? '#EDE8DF' : '#C2704A');
    const g = R('#5D9459');
    if (kind === 'tet') {
      p.r(10, 12, 2, 20, WOODD[1]).line(10, 22, 4, 10, WOODD[1]).line(11, 20, 18, 8, WOODD[1]);
      const rnd = noise(5);
      for (let i = 0; i < 34; i++) p.r(2 + rnd() * 17, 2 + rnd() * 18, 2, 2, i % 3 ? '#F2A0B0' : '#E8687F');
      p.r(5, 17, 2, 3, '#C93E36').r(15, 15, 2, 3, '#C93E36');
    } else if (kind === 'tall') {
      p.r(10, 16, 2, 16, g[2]);
      for (const [x, y, w, h] of [[2, 10, 8, 4], [12, 7, 8, 4], [6, 2, 5, 8], [11, 1, 5, 7], [3, 17, 7, 3], [12, 16, 8, 3], [8, 9, 6, 6]]) p.r(x, y, w, h, g[1]).r(x, y, w, 1, g[0]).r(x, y + h - 1, w, 1, g[2]);
    } else for (const [x, y, w, h] of [[5, 3, 5, 7], [11, 2, 5, 8], [3, 7, 5, 4], [14, 7, 5, 4], [8, 6, 6, 5]]) p.r(x, y, w, h, g[1]).r(x, y, w, 1, g[0]).p(x + w - 1, y + h - 1, g[2]);
    p.slab(5, H - 10, 12, 3, pot).r(6, H - 7, 10, 6, pot[1]).r(6, H - 7, 2, 6, pot[0]).r(14, H - 7, 2, 6, pot[2]).r(6, H - 1, 10, 1, pot[3]);
  });
export const floorLamp = (): S => sprite('flamp', 14, 44, (p) => (p.r(6, 12, 2, 29, DARK[1]).r(2, 41, 10, 2, DARK[3]).r(3, 2, 8, 2, '#F6D88E').r(2, 4, 10, 5, '#F3C76A').r(1, 9, 12, 3, '#E3A84A').frame(1, 1, 12, 12, '#8A5A2C')));
export const mirror = (): S => sprite('mir', 14, 42, (p) => (p.slab(0, 0, 14, 40, WOOD).r(2, 2, 10, 35, GLASS[1]).line(3, 18, 10, 8, '#E3F1F0').line(3, 22, 10, 12, '#E3F1F0').r(1, 40, 3, 2, WOOD[3]).r(10, 40, 3, 2, WOOD[3])));
export const purifier = (): S => sprite('pur', 12, 24, (p) => (p.box(0, 0, 12, 4, 18, WHITE).r(3, 8, 6, 9, STEEL[0]).r(3, 10, 6, 1, STEEL[2]).r(3, 13, 6, 1, STEEL[2]).p(6, 2, '#74B570')));
export const crib = (v: number): S =>
  sprite(`crib${v}`, 32, 30, (p) => {
    p.slab(0, 4, 32, 16, WOODL, '#EFE7D8').slab(3, 6, 26, 12, accent(v + 5)).r(4, 7, 8, 5, '#F0EADD');
    p.r(0, 15, 32, 2, WOODL[0]).r(0, 27, 32, 2, WOODL[1]);
    for (let x = 0; x < 32; x += 5) p.r(x, 15, 2, 14, WOODL[1]).r(x + 1, 16, 1, 13, WOODL[2]);
  });
export const toys = (): S => sprite('toys', 20, 10, (p) => (p.r(0, 4, 6, 6, '#C9524E').r(0, 4, 6, 1, '#E89A8C').r(7, 5, 5, 5, '#E3A03F').r(3, 0, 5, 4, '#4C82B8').oval(16, 6, 3, 3, '#5E9A66')));
export const cat = (f: number): S =>
  sprite(`cat${f % 2}`, 18, 16, (p) => {
    const m = R('#D9A05B');
    p.oval(9, 11, 6, 4, m[3]).oval(9, 11, 5, 3, m[1]).r(11, 3, 6, 6, m[1]).frame(10, 2, 8, 8, m[3]).p(11, 1, m[3]).p(16, 1, m[3]).p(12, 5, INK).p(15, 5, INK).r(6, 9, 1, 3, m[2]).r(8, 9, 1, 3, m[2]);
    p.line(4, 11, f % 2 ? 1 : 2, f % 2 ? 6 : 8, m[1]);
  });
export const issueMark = (): S => sprite('issue', 15, 17, (p) => (p.slab(0, 0, 15, 14, R('#E5B742')).r(7, 3, 2, 5, INK).r(7, 10, 2, 2, INK).r(6, 14, 3, 2, '#E5B742')));

/* ───────── WC ───────── */

export const toilet = (): S => sprite('wc', 13, 22, (p) => (p.box(1, 0, 11, 3, 7, WHITE).p(9, 5, STEEL[2]).oval(6, 14, 6, 4, WHITE[3]).oval(6, 14, 5, 3, WHITE[0]).oval(6, 14, 3, 1, '#A9CFDA').r(4, 18, 5, 3, WHITE[2])));
export const lavabo = (): S => sprite('lav', 12, 22, (p) => (p.box(0, 6, 12, 5, 4, WHITE).r(3, 8, 6, 2, '#A9CFDA').r(5, 3, 1, 4, STEEL[1]).r(4, 16, 4, 6, WHITE[2])));
export const bucket = (): S => sprite('bkt', 11, 12, (p) => (p.oval(5, 3, 5, 2, '#2E5C84').oval(5, 3, 4, 1, '#A9CFDA').r(1, 4, 9, 7, '#4C82B8').r(1, 4, 2, 7, '#8DB4D6').r(8, 4, 2, 7, '#35608A').r(6, 0, 4, 2, '#C9524E')));

export function sparkle(p: Pen, x: number, y: number, c = '#FFF1BF') {
  p.r(x, y - 3, 1, 7, c).r(x - 3, y, 7, 1, c).p(x - 1, y - 1, c).p(x + 1, y + 1, c);
}
