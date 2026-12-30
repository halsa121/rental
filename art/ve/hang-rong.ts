import { DYES } from './canh';
import { PAPER, SHADE, lift, line, lowTable, shadow, stool, waterJug } from './do-dac';
import { FIT, FOOT_Y, MID_X, fitPerson, shrink, type Person, type Pose } from './nguoi';
import type { Worn } from './phu-kien';
import { finePx, hash2, mixHex, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';
import { BIKE_BASE, BIKE_X, MOTO_BASE, MOTO_X, paintBicycle, paintMoto } from './xe';

/** Người đi cùng xe hoặc gánh hàng. Kích thước tính bằng đơn vị cảnh, đã thu 80%. `foot` là chỗ chạm đất. */
export interface Mover { w: number; h: number; foot: readonly [number, number]; frames: number; fps: number; paint: (frame: number) => Px }

function seat(px: Px, who: Person, pose: Pose, frame: number, x: number, y: number): void {
  px.blit(fitPerson(who, pose, frame).image, x - (MID_X + 0.5) * FIT, y - (FOOT_Y + 1) * FIT);
}
const HATS = ['non_la', 'mu_luoi_trai', 'mu_vanh', 'mu_bao_hiem'];
const helmeted = (who: Person, dye: Hex): Person => {
  const worn = (who.worn ?? []).filter((w) => !HATS.includes(typeof w === 'string' ? w : w[0]));
  return { ...who, worn: [...worn, ['mu_bao_hiem', dye] as Worn] };
};

/** Xe máy có người lái, thêm người ngồi sau hoặc thùng hàng. */
export function rider(driver: Person, dye: string, helmet: Hex, extra: { pillion?: Person; pillionHelmet?: Hex; box?: Hex } = {}): Mover {
  const w = 60, h = 66, top = h - 37, base = top + (MOTO_BASE + 1) * FIT, up = base - 12 * FIT;
  return {
    w, h, foot: [MOTO_X * FIT, base], frames: 4, fps: 12,
    paint: (frame) => {
      const px = finePx(w, h);
      px.blit(shrink(paintMoto(DYES[dye] as Ramp, frame)), 0, top);
      if (extra.pillion) seat(px, helmeted(extra.pillion, extra.pillionHelmet ?? helmet), 'ride', frame + 1, (MOTO_X - 17) * FIT, up);
      if (extra.box !== undefined) {
        const c = extra.box, x = 1.5, y = up - 24 + (frame % 2) * 0.5;
        px.part(mixHex(c, SHADE, 0.7), (p) => p.slab(x, y, 16, 15, 1.4, (i, j) => (j < y + 1.5 || i < x + 1.2 ? lift(c, 0.4) : i > x + 13.5 || j > y + 13 ? mixHex(c, SHADE, 0.24) : c), undefined, 1, true));
        px.slab(x + 3.5, y + 5, 9, 4.5, 0.6, PAPER); px.rect(x + 5, y + 6.5, 6, 0.5, c); px.rect(x + 5, y + 8, 4, 0.5, c);
      }
      seat(px, helmeted(driver, helmet), 'ride', frame, (MOTO_X - 4) * FIT, up);
      return px;
    },
  };
}

export function cyclist(who: Person, color: Hex): Mover {
  const w = 46, h = 64, x = 2, top = h - 36, base = top + (BIKE_BASE + 1) * FIT;
  return {
    w, h, foot: [x + BIKE_X * FIT, base], frames: 8, fps: 10,
    paint: (frame) => {
      const px = finePx(w, h);
      px.blit(shrink(paintBicycle(color, frame)), x, top);
      seat(px, who, 'bike', frame, x + (BIKE_X - 1) * FIT, base - 0.5);
      return px;
    },
  };
}

const weaveOf = (x: number, y: number): Hex => ((Math.floor(x / 1.5) + Math.floor(y / 1.5)) % 2 ? R.woodPale[0] : R.woodPale[2]) as Hex;
function basket(px: Px, x: number, rim: number, wide = 10): void {
  px.part(line(R.woodPale), (p) => p.poly([[x - wide, rim], [x + wide, rim], [x + wide - 2.5, rim + 7.5], [x - wide + 2.5, rim + 7.5]], weaveOf));
  px.part(line(R.woodPale), (p) => p.ellipse(x, rim, wide, 2, (_, j) => (j < rim - 0.5 ? R.woodPale[1] : R.woodPale[3]) as Hex));
}

/** Gánh tàu hũ: đòn gánh trên vai, nồi một đầu, chén một đầu, nhún theo bước chân. */
export function shoulderPole(who: Person): Record<'walk' | 'idle', Mover> {
  const w = 78, h = 64, base = h - 4, mid = w / 2;
  const make = (pose: 'walk' | 'idle'): Mover => ({
    w, h, foot: [mid, base], frames: 8, fps: pose === 'walk' ? 10 : 3,
    paint: (frame) => {
      const px = finePx(w, h), bob = pose === 'walk' ? [0, 0.5, 1, 0.5][frame % 4]! : 0, pole = base - 18.5, rim = base - 8.5 + bob, ends = [13, w - 13] as const;
      for (const x of ends) shadow(px, x, base, 9, 2, 0.4);
      shadow(px, mid, base, 9, 2.2, 0.4);
      seat(px, who, pose, frame, mid, base);
      for (const x of ends) {
        for (const d of [-8.5, 0, 8.5]) px.curve([[x, pole + 1.5 + bob], [x + d, rim]], 0x8a6238, 0.6);
        if (x < mid) {
          px.part(line(R.clay), (p) => p.ellipse(x, rim - 2.4, 6.2, 3.8, (i, j) => (i < x - 2.5 && j < rim - 3 ? R.clay[0] : i > x + 3 || j > rim - 2 ? R.clay[3] : R.clay[1]) as Hex));
          px.part(line(R.clay), (p) => p.ellipse(x, rim - 5.4, 4.4, 1.3, 0xfdf3dc));
        } else {
          for (let i = 0; i < 3; i++) px.part(0x5d7f9c, (p) => p.slab(x - 6.5, rim - 2.5 - i * 1.8, 8, 2, 0.8, i % 2 ? 0xcfe0ea : 0xf4f1e6, undefined, 1, true));
          px.part(line(R.gold), (p) => p.slab(x + 3, rim - 6, 4, 6, 0.8, (i) => (i < x + 4.4 ? R.gold[0] : R.gold[2]) as Hex, undefined, 1, true));
        }
        basket(px, x, rim);
      }
      px.part(line(R.wood), (p) => p.curve([[ends[0] - 4, pole + 2 + bob], [mid - 12, pole - 0.4], [mid, pole - 1], [mid + 12, pole - 0.4], [ends[1] + 4, pole + 2 + bob]], R.wood[0] as Hex, 1.6));
      return px;
    },
  });
  return { walk: make('walk'), idle: make('idle') };
}

/** Dắt xe đạp chở mẹt trái cây. */
export function fruitBike(who: Person): Record<'walk' | 'idle', Mover> {
  const w = 62, h = 62, x = 14, top = h - 36, base = top + (BIKE_BASE + 1) * FIT;
  const make = (pose: 'walk' | 'idle'): Mover => ({
    w, h, foot: [x + BIKE_X * FIT, base], frames: 8, fps: pose === 'walk' ? 10 : 3,
    paint: (frame) => {
      const px = finePx(w, h);
      shadow(px, x + 25, base - 2, 8, 2, 0.4);
      seat(px, who, pose, frame, x + 25, base - 2);
      px.blit(shrink(paintBicycle(0x6fae5a, pose === 'walk' ? frame : 0)), x, top);
      const cx = x + 5, rim = base - 21;
      for (const d of [-9, 6]) px.curve([[cx + d, rim + 3], [cx + 3, base - 9]], 0x7c848e, 1);
      px.part(line(R.woodPale), (p) => p.ellipse(cx, rim + 1.4, 16, 3.6, weaveOf));
      const fruit: readonly (readonly [number, number, Hex])[] = [[-11, -1, 0x9fc45a], [-6, -2, 0xb7cf5a], [-1, -1, 0xf2a93c], [4, -2, 0xe0594a], [9, -1, 0x9fc45a], [-8, -5, 0xf2a93c], [-3, -5.5, 0x9fc45a], [2, -5.5, 0xe0594a], [6.5, -5, 0xf2c14a], [-1, -8.6, 0xb7cf5a]];
      for (const [dx, dy, c] of fruit) { const a = cx + dx, b = rim + dy; px.part(mixHex(c, SHADE, 0.6), (p) => p.ellipse(a, b, 2.9, 2.6, (i, j) => (i < a - 0.5 && j < b - 0.5 ? lift(c, 0.4) : j > b + 1 ? mixHex(c, SHADE, 0.16) : c))); px.curve([[a, b - 2.5], [a + 0.8, b - 3.6]], 0x5f7a3a, 0.5); }
      return px;
    },
  });
  return { walk: make('walk'), idle: make('idle') };
}

/** Quán trà đá vỉa hè: ô lớn, bàn thấp, mấy ghế nhựa, bình trà. Ghế khách ở `TEA_SEATS`. */
export const TEA_W = 112, TEA_H = 84;
export const TEA_SEATS = [22, 92] as const;
export function teaStall(): Px {
  const px = finePx(TEA_W, TEA_H), base = TEA_H - 3, mid = 58, top = 4, wide = 84, high = 19, n = 7;
  px.part(line(R.metal), (p) => p.rect(mid - 0.75, top + 6, 1.5, base - top - 12, (i) => (i < mid ? R.metal[0] : R.metal[2]) as Hex));
  shadow(px, mid, base - 5, 26, 5, 0.3);
  // Ô che tám múi, viền rủ.
  px.part(line(R.blue), (p) => {
    p.ellipse(mid, top + high, wide / 2, high, (i, j) => {
      if (j > top + high) return null;
      const half = Math.max(3, Math.sqrt(Math.max(0, 1 - ((j - top - high) / high) ** 2)) * wide / 2), k = Math.floor(((i - mid) / half + 1) * n / 2);
      const c = (k % 2 ? R.blue[1] : 0xfbeecb) as Hex;
      return i > mid + half * 0.55 ? mixHex(c, SHADE, 0.12) : i < mid - half * 0.4 && j < top + high * 0.7 ? lift(c, 0.3) : c;
    });
    for (let i = 0; i < n; i++) { const u = mid - wide / 2 + (i * wide) / n, c = (i % 2 ? R.blue[2] : 0xe9d6ac) as Hex; p.poly([[u, top + high - 0.5], [u + wide / n, top + high - 0.5], [u + wide / n - 1, top + high + 3], [u + wide / n / 2, top + high + 4.5], [u + 1, top + high + 3]], c); }
  });
  px.ellipse(mid, top - 0.6, 1.2, 1.2, R.gold[1]);
  stool(px, TEA_SEATS[0], base, R.red); stool(px, 38, base - 9, R.blue); stool(px, TEA_SEATS[1], base, R.red);
  lowTable(px, 42, base, 32, 13);
  waterJug(px, 80, base - 8);
  for (let i = 0; i < 3; i++) { const a = 60 + i * 4, b = base - 13 + hash2(i, 1); px.part(0x6f8f9c, (p) => p.slab(a, b - 3.4, 2.6, 3.8, 0.4, (_, j) => (j < b - 2 ? 0xe6f3f6 : 0xc99a4a), undefined, 1, true)); }
  return px;
}

type Cast = Record<string, Person>;
/** Mọi người có xe, có gánh trong game. */
export function movers(who: Cast): Record<string, Record<string, Mover>> {
  const p = (name: string): Person => { const found = who[name]; if (!found) throw new Error(`Chưa có người ${name}`); return found; };
  return {
    'xe-giao-hang': { go: rider(p('shipper'), 'xanh', 0x5fae7f, { box: 0x5fae7f }) },
    'xe-cho-con': { go: rider(p('boTre'), 'do', 0xf4f1e6, { pillion: p('beNho'), pillionHelmet: 0x5a93c6 }) },
    'xe-chi-ao-xanh': { go: rider(p('chiAoXanh'), 'den', 0xe58fb0) },
    'xe-doi-ban': { go: rider(p('anhAoCam'), 'kem', 0xd9584a, { pillion: p('coAoHong'), pillionHelmet: 0xf0c257 }) },
    'xe-dap-nu-sinh': { go: cyclist(p('nuSinhXeDap'), 0xe58fb0) },
    'ganh-tau-hu': shoulderPole(p('coGanh')),
    'xe-trai-cay': fruitBike(p('chiTraiCay')),
  };
}
