import {
  GLAZE, IRON, PAPER, PLASTIC, PORCELAIN, SHADE, UMBER, block, cover, grain, lay, leg, lift, line, outside, pillow, shadow, solid, tee, type Five,
} from './do-dac';
import type { Figure } from './nguoi';
import { clump, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';

/** Nội thất của các phòng đã nâng cấp. Cùng quy ước với do-dac.ts: `x` là mép trái hoặc tâm, `base` là chân món đồ. */
export const CREAM: Five = [0xfbf3e2, 0xf1e4ca, 0xdfcba8, 0xb89d7a, 0x856d53];
export const WALNUT: Five = [0xc98f5c, 0xb07645, 0x925c35, 0x704427, 0x4f2f1d];
export const BRASS: Five = [0xf3d48c, 0xd4a74c, 0xb5862f, 0x8c6424, 0x64461c];
const STEEL: Five = [0xeef3f3, 0xd3dde0, 0xb0bfc5, 0x81939c, 0x566771];
const GLOW = 0xffdf94;

/** Quầng sáng ấm nhiều bậc, không chuyển mềm. */
export function glow(px: Px, x: number, y: number, r: number, a = 0.12): void {
  for (const k of [1, 0.7, 0.42]) px.tintEllipse(x, y, r * k, r * k * 0.8, GLOW, a);
}
const board = (px: Px, x: number, y: number, w: number, h: number, ramp: Ramp, fill?: (i: number, j: number) => Hex, r = 0.8): void => {
  const [a, b, c] = ramp as Five;
  px.part(line(ramp), (p) => p.slab(x, y, w, h, r, (i, j) => (i < x + 0.8 || j < y + 0.8 ? lift(a, 0.3) : i > x + w - 1 || j > y + h - 1 ? c : fill ? fill(i, j) : b), undefined, 1, true));
};

// ───── Trên tường, trên trần ─────

export function airCon(px: Px, x: number, y: number, w = 26): void {
  px.tintPoly([[x + 1, y + 9], [x + w + 1, y + 9], [x + w, y + 12], [x + 2, y + 12]], SHADE, 0.16);
  px.part(line(PLASTIC), (p) => p.slab(x, y, w, 9, 2, (i, j) => (j < y + 1 || i < x + 1 ? PAPER : j > y + 6 ? (j > y + 7 ? 0x8fa3ab : PLASTIC[1]) : i > x + w - 1.6 ? PLASTIC[2] : PLASTIC[0]), undefined, 1, true));
  px.slab(x + w - 6.5, y + 3, 3.4, 1.2, 0.4, 0x7bb05a);
  for (const k of [0.28, 0.5, 0.72]) px.curve([[x + w * k, y + 11], [x + w * k - 1, y + 13], [x + w * k + 0.6, y + 15]], 0xd7eef4, 0.5);
}
/** Đèn ốp trần LED ánh ấm. */
export function ledPanel(px: Px, x: number, y: number, w: number): void {
  for (const [out, long, a] of [[10, 26, 0.09], [5, 16, 0.1], [0, 9, 0.12]] as const) px.tintPoly(roundCorners([[x + 1, y + 2], [x + w - 1, y + 2], [x + w + out, y + 2 + long], [x - out, y + 2 + long]], 6), 0xffeab4, a);
  px.part(line(BRASS), (p) => p.slab(x, y, w, 2.4, 1, 0xfff3cf, undefined, 1, true));
}
/** Dây LED hắt sáng chạy ngang, quầng sáng đổ xuống dưới. */
export function ledStrip(px: Px, x: number, y: number, w: number, fall = 14): void {
  for (const k of [1, 0.6, 0.3]) px.tintPoly([[x, y], [x + w, y], [x + w, y + fall * k], [x, y + fall * k]], GLOW, 0.12);
  px.rect(x, y, w, 1, 0xfff0b8);
}
/** Dây đèn nhỏ thả võng. */
export function stringLights(px: Px, x: number, y: number, w: number): void {
  const n = Math.round(w / 6), sag = (t: number) => y + Math.abs(Math.sin(t * Math.PI * 2)) * 4;
  px.curve(Array.from({ length: n * 2 + 1 }, (_, i) => [x + (w * i) / (n * 2), sag(i / (n * 2))] as const), 0x7d6a58, 0.5);
  for (let i = 1; i < n; i++) { const lx = x + (w * i) / n, ly = sag(i / n) + 1.4; px.tintEllipse(lx, ly, 3.4, 3, GLOW, 0.35); px.ellipse(lx, ly, 0.8, 1, 0xfff0b8); }
}
export function router(px: Px, x: number, y: number): void {
  px.part(line(PLASTIC), (p) => { for (const i of [1, 7]) p.slab(x + i, y - 4.4, 1, 4.6, 0.4, PLASTIC[2]); p.slab(x, y, 9, 3, 1, (_, j) => (j < y + 1 ? PAPER : PLASTIC[1]), undefined, 1, true); });
  px.speck(x + 3, y + 1.6, R.leaf[1]); px.speck(x + 4.6, y + 1.6, R.leaf[1]);
}
export function pegboard(px: Px, x: number, y: number, w = 17, h = 15): void {
  px.tintPoly([[x + 1, y + 1], [x + w + 1.4, y + 1], [x + w + 1.4, y + h + 1.6], [x + 1, y + h + 1.6]], SHADE, 0.15);
  board(px, x, y, w, h, CREAM, (i, j) => (Math.floor(i * 2) % 5 === 0 && Math.floor(j * 2) % 5 === 0 ? CREAM[3] : CREAM[1]));
  for (const [i, j, c] of [[2.4, 2.4, R.blue], [8.6, 3.2, R.pinkCloth], [4.6, 8.4, R.leafCool], [11, 8.2, R.gold]] as const) if (i + 4.4 < w && j + 5 < h) px.part(mixHex(c[3], UMBER, 0.3), (p) => p.slab(x + i, y + j, 4, 4, 0.4, (_, v) => (v < y + j + 2.4 ? lift(c[0], 0.3) : PAPER), undefined, 1, true));
}
/** Tranh canvas: đồi núi và mặt trời. */
export function picture(px: Px, x: number, y: number, w = 18, h = 14, frame: Ramp = WALNUT): void {
  px.tintPoly([[x + 1, y + 1], [x + w + 1.4, y + 1], [x + w + 1.4, y + h + 1.6], [x + 1, y + h + 1.6]], SHADE, 0.16);
  px.part(line(frame), (p) => p.slab(x, y, w, h, 0.6, (i, j) => {
    if (Math.min(i - x, x + w - i, j - y, y + h - j) < 1.4) return j < y + 1.4 || i < x + 1.4 ? (frame[0] as Hex) : (frame[1] as Hex);
    const u = (i - x) / w, v = (j - y) / h;
    return Math.hypot((u - 0.66) * w, (v - 0.36) * h) < 2.2 ? 0xf9b34e : v > 0.62 + Math.sin(u * 7) * 0.09 ? R.leafCool[2] : v > 0.5 + Math.sin(u * 5 + 2) * 0.12 ? 0x9cc3a4 : 0xfbe3bd;
  }, undefined, 1, true));
}
export function television(px: Px, x: number, y: number, w = 32, h = 18): void {
  px.tintPoly([[x + 1, y + 2], [x + w + 2, y + 2], [x + w + 2, y + h + 2.4], [x + 2, y + h + 2.4]], SHADE, 0.2);
  px.part(0x2f3640, (p) => p.slab(x, y, w, h, 1, (i, j) => {
    if (Math.min(i - x, x + w - i, j - y, y + h - j - 0.6) < 1) return 0x4b5560;
    const u = i - x + (j - y);
    return u > w * 0.5 && u < w * 0.5 + 4 ? 0x7fa8bd : u > w * 0.72 && u < w * 0.72 + 1.6 ? 0x7fa8bd : j > y + h * 0.66 ? 0x3d6a80 : 0x4c7f97;
  }, undefined, 1, true));
  px.speck(x + w - 2.4, y + h - 1, R.red[1]);
}
/** Mảng lam gỗ đứng ốp tường. `trim` là chỉ đồng viền hai mép. */
export function slats(px: Px, x: number, y: number, w: number, h: number, trim = false): void {
  px.rect(x, y, w, h, (i, j) => { const u = (((i - x) % 4) + 4) % 4; return u < 1 ? WALNUT[3] : u < 1.6 ? WALNUT[0] : mixHex(WALNUT[1], WALNUT[0], smoothNoise(i / 3, j / 16, 4) * 0.7); });
  px.rect(x, y, w, 0.5, line(WALNUT)); px.rect(x, y + h - 0.5, w, 0.5, line(WALNUT));
  for (const e of [x, x + w - 1]) px.rect(e, y, 1, h, trim ? BRASS[1] : WALNUT[4]);
  if (trim) px.rect(x, y, w, 1, BRASS[0]);
}
/** Cửa sổ kính khung gỗ không song sắt; `drape` là rèm dài hai lớp. */
export function glassWindow(px: Px, x: number, y: number, w: number, h: number, drape?: Ramp, long = 0, frame: Ramp = CREAM): void {
  px.tintPoly([[x + 1, y + 2], [x + w + 1.5, y + 2], [x + w + 1.5, y + h + 2.6], [x + 1, y + h + 2.6]], SHADE, 0.16);
  const [a, b, c] = frame as Five, view = outside(x + 2, y + 2, w - 4, h - 4);
  px.part(line(frame), (p) => p.slab(x, y, w, h, 1.2, (i, j) => (i < x + 1.8 || j < y + 1.8 ? a : i > x + w - 2 || j > y + h - 2 ? c : Math.abs(i - x - w / 2) < 0.8 ? b : view(i, j)), undefined, 1, true));
  if (!drape) { board(px, x - 1.5, y + h, w + 3, 2, frame); return; }
  const [d0, d1, d2] = drape as Five, foot = y + h + long;
  px.tintPoly([[x + 5, y + 2], [x + w - 5, y + 2], [x + w - 5, y + h - 1], [x + 5, y + h - 1]], PAPER, 0.28);
  const fold = (i: number) => { const v = (((i - x) % 3) + 3) % 3; return v < 0.9 ? lift(d0, 0.3) : v > 2.2 ? d2 : v > 1.6 ? d1 : d0; };
  px.part(line(drape), (p) => { p.polyFine(roundCorners([[x - 3, y - 1], [x + 6, y - 1], [x + 5, foot], [x - 3.4, foot]], 0.8), fold); p.polyFine(roundCorners([[x + w - 6, y - 1], [x + w + 3, y - 1], [x + w + 3.4, foot], [x + w - 5, foot]], 0.8), fold); });
  px.part(line(BRASS), (p) => p.slab(x - 5, y - 2.6, w + 10, 1.6, 0.8, (_, j) => (j < y - 1.8 ? BRASS[0] : BRASS[2]), undefined, 1, true));
}
/** Đèn tường hai bên đầu giường. */
export function sconce(px: Px, x: number, y: number): void {
  glow(px, x, y + 2, 9, 0.16);
  px.part(line(BRASS), (p) => { p.slab(x - 0.6, y - 4, 1.4, 4, 0.4, BRASS[1]); p.polyFine([[x - 1.8, y - 1], [x + 1.8, y - 1], [x + 3, y + 3.6], [x - 3, y + 3.6]], (i) => (i < x - 1 ? 0xfff6da : 0xffe6a8)); });
}
export function pendant(px: Px, x: number, y: number, drop: number): void {
  px.rect(x - 0.25, y, 0.5, drop, 0x6b5242); glow(px, x, y + drop + 5, 10, 0.12);
  px.part(line(BRASS), (p) => p.polyFine(roundCorners([[x - 1.2, y + drop], [x + 1.2, y + drop], [x + 5, y + drop + 5], [x - 5, y + drop + 5]], 1), (i) => (i < x - 1.4 ? BRASS[0] : i > x + 2.4 ? BRASS[2] : BRASS[1])));
  px.slab(x - 3.4, y + drop + 5, 6.8, 1.2, 0.6, 0xfff3cf);
}

// ───── Ngủ ─────

const QUILTS: Record<'check' | 'plain' | 'line', (ramp: Five) => (i: number, j: number) => Hex> = {
  check: (q) => (i, j) => ((Math.floor(i / 4) + Math.floor(j / 4)) % 2 === 0 ? lift(q[0], 0.35) : mixHex(q[0], q[1], 0.35)),
  plain: (q) => (i, j) => mixHex(q[0], q[1], smoothNoise(i / 6, j / 9, 3) > 0.56 ? 0.45 : 0.25),
  line: (q) => (_, j) => (Math.floor(j) % 6 < 1 ? lift(q[0], 0.45) : mixHex(q[0], q[1], 0.35)),
};
const SHEET: Five = [0xfaf3e2, 0xeee2ca, 0xd8c6ab, 0xb09a80, 0x7d6a58];

/** Giường sắt đơn kê ngang, đầu giường bên trái. */
export function ironCot(px: Px, x: number, base: number, w: number, d: number, quilt: Five = R.leafCool as unknown as Five): void {
  const h = 9, y = base - d;
  shadow(px, x + w / 2, base - 0.5, w / 2 + 1.5, 3.4, 0.42);
  px.part(line(IRON), (p) => { for (const lx of [x, x + w - 2.2]) leg(p, lx, base - 8, base, IRON[1], 2.2); p.slab(x, base - 7, w, 2, 0.8, (_, j) => (j < base - 6 ? IRON[0] : IRON[2]), undefined, 1, true); });
  block(px, x + 0.6, base - 5, w - 1.2, d - h + 2, 4, SHEET, solid(SHEET[0]), solid(SHEET[1]), 2);
  const top = y - 0.6, end = base - 6;
  pillow(px, x + 3.6, top + 4, 8.5, end - top - 8.4, 0x9ccbe8);
  const weave = QUILTS.check(quilt), q = x + 15;
  px.part(line(quilt), (p) => p.slab(q, top + 0.6, x + w - q - 0.4, end - top + 0.6, 2, (i, j) => (i < q + 3 ? (i < q + 1 ? PAPER : 0xf1ead6) : j > end - 2.6 ? mixHex(weave(i, j), quilt[2], 0.55) : i > x + w - 2.4 ? mixHex(weave(i, j), quilt[2], 0.35) : weave(i, j)), undefined, 1, true));
  px.part(line(IRON), (p) => { for (const j of [y - 7, base - 15]) p.slab(x - 0.6, j, 2.2, base - 6 - j - (j < base - 20 ? d - 12 : 0), 1, (i) => (i < x + 0.4 ? IRON[0] : IRON[2]), undefined, 1, true); p.slab(x - 0.4, y - 7, 1.8, d - 6, 0.8, (i) => (i < x + 0.4 ? IRON[0] : IRON[2]), undefined, 1, true); });
}

/** Giường gỗ đôi có hộc kéo, đầu giường áp tường sau. */
export function woodBed(px: Px, x: number, base: number, w: number, d: number, opts: { wood?: Five; quilt?: Five; weave?: keyof typeof QUILTS; thick?: number; padded?: boolean; trim?: boolean } = {}, sleepers: readonly Figure[] = []): void {
  const { wood = R.woodPale as unknown as Five, quilt = R.blue as unknown as Five, weave = 'line', thick = 0, padded = false, trim = false } = opts;
  const h = 9 + thick, y = base - d - h;
  shadow(px, x + w / 2, base - 1, w / 2 + 2, 4, 0.42);
  board(px, x - 0.6, y - 12, w + 1.2, 18, wood, padded ? (i, j) => (((i - x) % 9) < 0.8 ? CREAM[3] : j < y - 9 ? CREAM[0] : CREAM[1]) : grain(wood, 6), 1.4);
  if (trim) px.rect(x, y - 11.4, w, 0.8, BRASS[1]);
  block(px, x, base, w, d - 2, 8, wood, undefined, (i, j) => (j > base - 6.6 && j < base - 1.6 && Math.abs(i - x - w / 2) > 0.7 ? (j < base - 6 ? wood[3] : wood[0]) : wood[2]), 1.2);
  for (const k of [0.27, 0.73]) px.slab(x + w * k - 2.4, base - 4.6, 4.8, 1, 0.4, trim ? BRASS[1] : wood[4]);
  block(px, x + 1.4, base - 7, w - 2.8, d - 3, 2 + thick, SHEET, solid(SHEET[0]), solid(SHEET[1]), 2.4);
  for (const [i, tint] of [[0, 0xf3c9b0], [1, 0xc3dbe0]] as const) pillow(px, x + 3.4 + i * (w / 2 - 1.6), y + 3, w / 2 - 5, 8, tint);
  const at = [x + w * 0.27, x + w * 0.74], bodies = sleepers.map((_, n) => at[n] as number);
  const q = sleepers.reduce((low, who, n) => Math.max(low, lay(px, who, at[n] as number, y + 1.5)), y + 14.5);
  cover(px, x + 0.6, q, w - 1.2, base - 7, quilt, QUILTS[weave](quilt), bodies, y + 34, 7.4);
}
/** Rèm kéo và đèn ngủ của gác lửng; `x0`, `x1`, `back`, `front` là mép gác. */
export function loftCurtain(px: Px, x0: number, x1: number, back: number, front: number, c: Five): void {
  const top = back - 9, fold = (i: number) => { const v = (((i - x0) % 3) + 3) % 3; return v < 0.9 ? lift(c[0], 0.3) : v > 2.1 ? c[2] : c[1]; };
  glow(px, x1 - 8, back + 6, 13, 0.16);
  px.part(line(BRASS), (p) => { p.slab(x0 + 12, top, x1 - x0 - 11, 1.4, 0.6, BRASS[1]); });
  px.part(line(c), (p) => p.polyFine(roundCorners([[x1 - 7, top + 1], [x1 + 0.6, top + 1], [x1 + 1, front + 1], [x1 - 4.6, front + 1]], 0.8), fold));
  px.part(line(c), (p) => p.polyFine(roundCorners([[x0 + 11.6, top + 1], [x0 + 16, top + 1], [x0 + 14.6, front - 14], [x0 + 11.4, front - 14]], 0.8), fold));
}

// ───── Tủ, kệ ─────

/** Tủ quần áo gỗ hai cánh. `mirror` là một cánh gương, `glass` là cánh kính khói. */
export function wardrobe(px: Px, x: number, base: number, w: number, h: number, opts: { wood?: Five; mirror?: boolean; glass?: boolean; trim?: boolean } = {}): void {
  const { wood = R.woodPale as unknown as Five, mirror = false, glass = false, trim = false } = opts, y = base - h, mid = x + w / 2;
  shadow(px, x + w / 2, base - 1, w / 2 + 1.6, 3, 0.42);
  block(px, x, base, w, 7, h, wood, solid(lift(wood[0], 0.25)), (i, j) => {
    if (j > base - 2.4) return wood[3];
    const u = i < mid ? i - x : i - mid, half = w / 2, edge = Math.min(u, half - u, j - y, base - 2.4 - j), hit = glass || (mirror && i > mid);
    if (hit && edge > 1.6) { const v = (i - x) + (j - y) * 0.7; return glass ? (((j - y) % 12) < 1 ? 0x8fa3a6 : v % 22 < 3 ? 0xbfd6d8 : 0x9fbcc2) : v % 26 < 5 ? PAPER : 0xb9dde8; }
    return edge < 0.7 ? wood[2] : edge < 1.6 ? wood[0] : grain(wood, 5)(j, i);
  }, 1.4);
  px.rect(mid - 0.25, y + 1, 0.5, h - 3, line(wood));
  for (const i of [-2.2, 1.4]) px.slab(mid + i, y + h * 0.46, 0.9, 5, 0.4, trim ? BRASS[1] : wood[4]);
  if (trim) px.rect(x + 0.5, y + 0.4, w - 1, 0.8, BRASS[1]);
}
/** Tủ giày thấp, mặt trên để chậu cây nhỏ. */
export function shoeCabinet(px: Px, x: number, base: number, w = 20, wood: Five = R.woodPale as unknown as Five): void {
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.4, 2.4, 0.38);
  block(px, x, base, w, 6, 14, wood, undefined, (i, j) => { const u = (i - x) % (w / 2), v = (j - base + 14) % 6.6; return u < 0.8 || v < 0.8 ? wood[3] : v < 2 ? wood[0] : wood[1]; }, 1.2);
  plant(px, x + w - 5, base - 15, 0.45);
  px.part(line(R.red), (p) => { p.slab(x + 3, base - 18.6, 5, 2.4, 1, R.red[1]); });
}
/** Kệ sách đứng. `open` là kệ hở lưng, dùng làm vách ngăn. */
export function bookcase(px: Px, x: number, base: number, w: number, h: number, wood: Five = R.woodPale as unknown as Five, open = false): void {
  const books: readonly Hex[] = [R.red[1], R.gold[1], R.leafCool[1], R.blue[1], R.purple[0], R.clay[0], 0xf1e4ca], y = base - h, rows = Math.max(2, Math.round(h / 11)), step = (h - 1.6) / rows;
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.6, 2.6, 0.4);
  if (!open) px.rect(x, y, w, h, wood[3]);
  px.part(line(wood), (p) => {
    for (const lx of [x, x + w - 1.6]) p.slab(lx, y, 1.6, h, 0.4, (i) => (i < lx + 0.7 ? wood[0] : wood[2]), undefined, 1, true);
    if (w > 26) p.slab(x + w / 2 - 0.7, y, 1.4, h, 0.4, wood[1]);
    for (let r = 0; r <= rows; r++) p.slab(x, y + r * step, w, 1.6, 0.4, (_, j) => (j < y + r * step + 0.7 ? lift(wood[0], 0.25) : wood[1]), undefined, 1, true);
  });
  for (let r = 1; r <= rows; r++) {
    const foot = y + r * step;
    for (let at = x + 2.4, i = 0; at < x + w - 4; i++) {
      const roll = hash2(i, r, Math.round(x) + 3), t = 1.5 + hash2(i, r, 8), tall = Math.min(step - 3, 4.6 + hash2(i, r, 5) * 3);
      if (roll > 0.86 || (w > 26 && Math.abs(at - x - w / 2) < 2.4)) { at += 3; continue; }
      if (roll < 0.12) { plant(px, at + 2, foot, 0.34); at += 5; continue; }
      const c = books[(i + r * 3) % books.length] as Hex; px.part(mixHex(c, UMBER, 0.55), (p) => p.slab(at, foot - tall, t, tall, 0.4, (u) => (u < at + 0.6 ? lift(c, 0.3) : c), undefined, 1, true)); at += t + 0.8;
    }
  }
}
/** Vách nan gỗ thưa đứng trên sàn, nhìn xuyên qua được. */
export function slatScreen(px: Px, x: number, base: number, w: number, h: number, wood: Five = R.woodPale as unknown as Five, trim = false): void {
  shadow(px, x + w / 2, base - 0.4, w / 2 + 1, 1.6, 0.34);
  px.part(line(wood), (p) => {
    for (let i = x + 1; i < x + w - 1; i += 4) p.slab(i, base - h, 1.4, h, 0.4, (u) => (u < i + 0.6 ? wood[0] : wood[2]), undefined, 1, true);
    for (const j of [base - h, base - 2.4]) p.slab(x, j, w, 2, 0.5, (_, v) => (v < j + 0.8 ? (trim ? BRASS[0] : lift(wood[0], 0.25)) : trim ? BRASS[2] : wood[1]), undefined, 1, true);
  });
}
/** Gương toàn thân tựa tường. */
export function standMirror(px: Px, x: number, base: number, w = 11, h = 34, frame: Five = R.woodPale as unknown as Five): void {
  shadow(px, x + w / 2, base - 0.4, w / 2 + 1.4, 1.8, 0.36);
  px.part(line(frame), (p) => p.slab(x, base - h, w, h, 2.4, (i, j) => { const e = Math.min(i - x, x + w - i, j - base + h, base - j); if (e < 1.2) return i < x + 1.2 || j < base - h + 1.2 ? frame[0] : frame[2]; const v = i - x + (j - base + h) * 0.6; return v % 17 < 3 ? PAPER : 0xb9dde8; }, undefined, 1, true));
}

// ───── Bàn ghế ─────

/** Bàn làm việc: `w` rộng thì đủ hai chỗ. `ell` bàn chữ L bên phải; `full` là có đồ của khách. */
export function workDesk(px: Px, x: number, base: number, w: number, opts: { full: boolean; wood?: Five; seats?: 1 | 2; monitor?: boolean; ell?: number; trim?: boolean }): void {
  const { full, wood = R.wood as unknown as Five, seats = 1, monitor = false, ell = 0, trim = false } = opts, top = base - 16, d = 12, metal: Five = trim ? BRASS : IRON;
  shadow(px, x + w / 2, base - 1, w / 2 + 1, 3, 0.4);
  if (ell) { shadow(px, x + w - 5, base + ell - 1, 7, 2.4, 0.4); }
  px.part(line(metal), (p) => { for (const lx of [x + 1.4, x + w - 3.4]) { leg(p, lx, top, base, metal[2], 2); } if (ell) for (const lx of [x + w - 11, x + w - 2.6]) leg(p, lx, top + ell, base + ell, metal[2], 1.8); });
  block(px, x, top + 2.4, w, d, 2.4, wood, grain(wood, 3), solid(wood[1]), 1.4);
  if (ell) block(px, x + w - 12, top + 2.4 + ell, 12, ell + 1, 2.4, wood, grain(wood, 9), solid(wood[1]), 1.2);
  const lamp = (dx: number) => {
    px.part(line(R.gold), (p) => { p.ellipse(dx, top - 4, 2.6, 1.1, R.gold[1]); p.curve([[dx, top - 4.6], [dx - 1.4, top - 9], [dx + 1.4, top - 12]], R.gold[2], 1); p.polyFine(roundCorners([[dx + 0.2, top - 13.6], [dx + 3, top - 14], [dx + 5.6, top - 9.8], [dx, top - 9.4]], 1), (i) => (i < dx + 2 ? R.gold[0] : R.gold[1])); });
    px.tintEllipse(dx + 4, top - 4, 5.6, 2.8, 0xfff3b0, 0.35);
  };
  lamp(x + 5);
  if (!full) return;
  const screen = (lx: number) => {
    const ly = top - 3;
    if (monitor) px.part(0x3b444e, (p) => { p.slab(lx + 5, ly - 4, 3, 4.6, 0.5, 0x8d9aa3); p.slab(lx + 2, ly, 9, 1.4, 0.6, 0xaebbc1); p.slab(lx - 1, ly - 13, 15, 10, 0.8, (i, j) => (Math.min(i - lx + 1, lx + 14 - i, j - ly + 13, ly - 3 - j) < 0.9 ? 0x4b5560 : i + j < lx + ly - 3 ? 0xbfe6f4 : 0x7dbfdc), undefined, 1, true); });
    else px.part(0x4b5560, (p) => { p.slab(lx, ly - 8.4, 11, 8, 0.9, (i, j) => (Math.min(i - lx, lx + 11 - i, j - ly + 8.4, ly - 0.4 - j) < 0.9 ? 0x59646f : i + j < lx + ly - 2 ? 0xbfe6f4 : 0x8ecbe2), undefined, 1, true); p.polyFine([[lx, ly - 0.4], [lx + 11, ly - 0.4], [lx + 12, ly + 2], [lx - 1, ly + 2]], (_, j) => (j < ly + 1.4 ? 0xc6d0d6 : 0x8d9aa3)); });
  };
  screen(x + 12);
  if (seats === 2) { screen(x + w - 17); px.part(line(R.red), (p) => p.slab(x + w / 2 + 1, top - 7, 3.6, 4, 0.8, (i) => (i < x + w / 2 + 2 ? R.red[0] : R.red[1]), undefined, 1, true)); }
  else if (w > 28) for (const [i, c] of [R.leafCool, R.red].entries()) px.part(line(c), (p) => p.slab(x + w - 7.6 + i * 0.6, top - 5 - i * 2, 6, 2, 0.6, (_, j) => (j < top - 4.4 - i * 2 ? c[0] : c[1]), undefined, 1, true));
}
/** Ghế xoay lưới nhìn từ sau lưng. */
export function officeChair(px: Px, x: number, base: number, mesh = true): void {
  const dark: Five = [0x8d9ba5, 0x6c7a85, 0x515d68, 0x3e4852, 0x2f3740];
  shadow(px, x, base - 0.6, 8, 2.6, 0.42);
  px.part(line(dark), (p) => { p.curve([[x - 6, base - 0.8], [x, base - 3], [x + 6, base - 0.8]], dark[2], 1.4); p.slab(x - 0.8, base - 8, 1.8, 6, 0.6, dark[1]); });
  block(px, x - 6.4, base - 7, 12.8, 6, 2, dark, solid(dark[1]), solid(dark[2]), 2);
  px.part(line(dark), (p) => { p.slab(x - 8, base - 13, 2, 5, 0.8, dark[1]); p.slab(x + 6, base - 13, 2, 5, 0.8, dark[2]); });
  px.part(line(dark), (p) => p.slab(x - 5.6, base - 25, 11.2, 14, 3, (i, j) => (Math.min(i - x + 5.6, x + 5.6 - i, j - base + 25, base - 11 - j) < 1.2 ? (i < x ? dark[0] : dark[2]) : mesh ? ((Math.floor(i * 2) + Math.floor(j * 2)) % 2 ? dark[1] : dark[3]) : dark[1]), undefined, 1, true));
}
/** Ghế gỗ có đệm, quay mặt vào bàn bên phải (`side` 1) hoặc bên trái (-1). */
export function sideChair(px: Px, x: number, base: number, side: 1 | -1, cloth: Ramp, wood: Five = R.woodPale as unknown as Five): void {
  const bx = side === 1 ? x - 5 : x + 3;
  shadow(px, x, base - 0.5, 6.6, 2, 0.4);
  px.part(line(wood), (p) => { for (const lx of [x - 5, x + 3.2]) leg(p, lx, base - 8, base, wood[2], 1.8); });
  block(px, x - 5.4, base - 6.6, 10.8, 6, 2, cloth, solid(cloth[0] as Hex), solid(cloth[1] as Hex), 1.4);
  px.part(line(wood), (p) => p.slab(bx, base - 22, 2.2, 16, 0.8, (i) => (i < bx + 0.9 ? wood[0] : wood[2]), undefined, 1, true));
}
/** Thảm trải sàn, `y` là mép trên. */
export function rug(px: Px, x: number, y: number, w: number, h: number, c: Ramp): void {
  const [a, b, s] = c as Five;
  px.part(line(c), (p) => p.slab(x, y, w, h, 2.4, (i, j) => {
    const e = Math.min(i - x, x + w - i, j - y, y + h - j);
    if (e < 1.4) return s;
    if (e < 2.6) return PAPER;
    const u = Math.abs(((i - x - w / 2) % 12) + (i < x + w / 2 ? 12 : 0) - 6) + Math.abs(((j - y - h / 2) % 10) + (j < y + h / 2 ? 10 : 0) - 5);
    return u < 2.2 ? lift(a, 0.6) : u < 4 ? b : mixHex(a, PAPER, 0.25);
  }, undefined, 1, true));
}
/** Sofa quay mặt vào tường sau, nơi đặt tivi: gần người xem là lưng ghế, phía trong là nệm ngồi và gối tựa. */
export function sofa(px: Px, x: number, base: number, w: number, c: Five): void {
  const n = Math.max(2, Math.round((w - 8) / 15)), part = (w - 8) / n, back = base - 17, seat = back - 11;
  shadow(px, x + w / 2, base - 0.6, w / 2 + 2, 3, 0.42);
  // Mép nệm ngồi phía tivi, rồi từng ô nệm
  px.part(line(c), (p) => p.slab(x + 3, seat, w - 6, 13, 1.6, c[2], undefined, 1, true));
  for (let k = 0; k < n; k++) { const sx = x + 4 + k * part; px.part(c[3], (p) => p.slab(sx + 0.3, seat + 0.8, part - 0.6, 11, 1.8, (i, j) => (j < seat + 2.2 || i < sx + 1.6 ? lift(c[0], 0.3) : i > sx + part - 2 ? c[1] : c[0]), undefined, 1, true)); }
  // Gối tựa nhô lên sau lưng ghế
  for (const [i, t] of [[6, R.flame], [w - 15, R.gold]] as const) px.part(line(t), (p) => p.slab(x + i, back - 5.6, 9, 8, 2, (u, v) => (u < x + i + 1.6 || v < back - 4.2 ? lift(t[0], 0.25) : t[1]), undefined, 1, true));
  // Hai tay ghế chạy từ lưng ra phía tivi
  for (const lx of [x, x + w - 5]) px.part(line(c), (p) => p.slab(lx, seat - 2, 5, 17, 2, (i, j) => (j < seat - 0.4 || i < lx + 1.4 ? lift(c[0], 0.35) : i > lx + 3.6 ? c[1] : c[0]), undefined, 1, true));
  // Chân gỗ, lưng ghế: gờ trên bắt sáng, đường may chia theo ô nệm
  px.part(line(R.wood), (p) => { for (const lx of [x + 3, x + w - 6]) p.slab(lx, base - 3, 3, 3, 0.5, R.wood[2]); });
  px.part(line(c), (p) => p.slab(x, back, w, 15.4, 2.4, (i, j) => (j < back + 1.6 ? lift(c[0], 0.38) : j < back + 4 ? c[0] : j > base - 4 ? c[3] : i < x + 1.6 ? c[0] : i > x + w - 2.4 ? c[3] : c[2]), undefined, 1, true));
  px.rect(x + 2.5, back + 4, w - 5, 0.5, c[3]);
  for (let k = 1; k < n; k++) px.rect(x + 4 + k * part - 0.25, back + 4.5, 0.5, 8.5, c[3]);
}
export function beanBag(px: Px, x: number, base: number, c: Five): void {
  shadow(px, x, base - 0.6, 10, 3, 0.42);
  px.part(line(c), (p) => { p.ellipse(x, base - 6, 9.6, 6, (i, j) => (i < x - 5 || j < base - 10 ? lift(c[0], 0.2) : i > x + 5 || j > base - 2.6 ? c[2] : c[1])); p.ellipse(x - 0.6, base - 13, 7, 6, (i, j) => (i < x - 3 && j < base - 12 ? lift(c[0], 0.3) : i > x + 3.4 ? c[2] : c[0])); });
  px.curve([[x - 5, base - 8.4], [x, base - 6.8], [x + 5.4, base - 8.6]], c[3], 0.6);
}
/** Bàn trà thấp: cốc, lọ hoa hoặc tạp chí. */
export function coffeeTable(px: Px, x: number, base: number, w = 24, wood: Five = R.woodPale as unknown as Five, full = true, trim = false): void {
  const top = base - 7, metal: Five = trim ? BRASS : wood;
  shadow(px, x + w / 2, base - 1, w / 2 + 1.6, 3.4, 0.42);
  px.part(line(metal), (p) => { for (const lx of [x + 2, x + w - 4]) leg(p, lx, top, base, metal[2]); });
  block(px, x, top + 2, w, 10, 2.2, wood, grain(wood, 7), solid(wood[2]), 2);
  if (!full) return;
  px.part(line(R.blue), (p) => p.slab(x + 3, top - 5.4, 7, 4.6, 0.5, (i) => (i < x + 5 ? R.blue[1] : lift(R.blue[0], 0.3)), undefined, 1, true));
  px.part(0x71848f, (p) => { p.slab(x + 12.4, top - 5.4, 3, 2.8, 0.9, PORCELAIN[1]); p.ellipse(x + 13.4, top - 5.4, 1.1, 0.4, 0xb98a52); });
  if (w > 20) plant(px, x + w - 4.4, top - 3, 0.36, 0xf9b6c4);
}
/** Bàn ăn nhỏ gấp gọn. */
export function foldTable(px: Px, x: number, base: number, w = 22, full = true, wood: Five = R.woodPale as unknown as Five): void {
  const top = base - 12;
  shadow(px, x + w / 2, base - 1, w / 2 + 1.4, 3, 0.4);
  px.part(line(IRON), (p) => { p.line(x + 3, top, x + w - 4, base - 1, IRON[2], 1.4); p.line(x + w - 4, top, x + 3, base - 1, IRON[1], 1.4); });
  block(px, x, top + 2, w, 11, 2, wood, grain(wood, 11), solid(wood[2]), 1.6);
  if (!full) return;
  px.part(line(R.red), (p) => { p.polyFine(roundCorners([[x + 4, top - 5], [x + 11, top - 5], [x + 9.4, top - 2], [x + 5.6, top - 2]], 1), (i) => (i < x + 6.4 ? lift(R.red[0], 0.2) : R.red[1])); p.ellipse(x + 7.5, top - 5.2, 3.5, 1.3, 0xfff0b8); });
  px.part(0x71848f, (p) => p.slab(x + w - 7, top - 6, 3, 3.4, 0.9, PORCELAIN[1]));
}

// ───── Điện máy ─────

export function fridge(px: Px, x: number, base: number, w: number, h: number, c: Five = STEEL, two = true): void {
  const y = base - h, split = y + h * 0.36;
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.4, 2.6, 0.42);
  block(px, x, base, w, 7, h, c, solid(lift(c[0], 0.3)), (i, j) => (two && Math.abs(j - split) < 0.6 ? c[4] : j > base - 2 ? c[3] : i < x + 2.4 ? lift(c[0], 0.4) : i > x + w - 3 ? c[2] : c[1]), 1.8);
  for (const [a, b] of two ? [[split - 6, 4.4], [split + 2.4, 7]] as const : [[y + h * 0.3, 7]] as const) px.slab(x + 2.4, a, 1, b, 0.4, c[4]);
  px.slab(x + w - 6, y + 3, 3, 2.4, 0.4, R.gold[1]); px.slab(x + w - 5.4, y + 6.4, 2.6, 2.2, 0.4, R.pinkCloth[0]);
}
/** Máy giặt. `top` là cửa trên, `front` là lồng ngang; `dryer` là máy sấy chồng phía trên. */
export function washer(px: Px, x: number, base: number, kind: 'top' | 'front', opts: { dryer?: boolean; w?: number; c?: Five; meter?: boolean; coin?: boolean } = {}): void {
  const { dryer = false, w = 16, c = PLASTIC, meter = false, coin = false } = opts, h = 18, y = base - h;
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.6, 2.4, 0.42);
  const drum = (cy: number, cloth: readonly Hex[]) => {
    const cx = x + w / 2;
    px.part(line(STEEL), (p) => p.ellipse(cx, cy, 5.4, 5.4, (i, j) => (i + j < cx + cy - 3 ? STEEL[0] : STEEL[2])));
    px.ellipse(cx, cy, 3.9, 3.9, 0x4c7f97); px.ellipse(cx + 0.4, cy + 1.4, 3, 2, cloth[0] as Hex); px.ellipse(cx - 1.4, cy + 1.8, 1.7, 1.2, cloth[1] as Hex);
    px.curve([[cx - 2.6, cy - 1], [cx - 1, cy - 2.8]], 0xd7eef4, 0.7);
  };
  const panel = (j: number) => { px.slab(x + 1.6, j, w - 3.2, 2.2, 0.6, c[2]); px.speck(x + w - 4, j + 1, R.leaf[1]); px.speck(x + w - 5.6, j + 1, R.leaf[1]); px.slab(x + 2.4, j + 0.4, 4, 1.2, 0.4, PAPER); };
  if (kind === 'top') {
    block(px, x, base, w, 11, h, c, (i, j) => (Math.min(i - x, x + w - i) > 2 && j > y - 8 && j < y - 1.4 ? (j < y - 7 ? c[3] : i + j < x + y + 3 ? 0xbfdfe8 : 0x9cc6d5) : c[0]), solid(c[1]), 1.8);
    px.part(line(c), (p) => p.slab(x + 0.6, y - 13.4, w - 1.2, 4, 1, (_, j) => (j < y - 12.4 ? PAPER : c[1]), undefined, 1, true)); px.speck(x + 4, y - 11.4, R.blue[1]); px.speck(x + 6, y - 11.4, R.red[1]);
    px.slab(x + 2.6, y + 3, 4.4, 1.4, 0.5, R.blue[0]);
  } else { block(px, x, base, w, 8, h, c, solid(c[0]), solid(c[1]), 1.6); panel(y + 1.6); drum(base - 7, [R.pinkCloth[0], PAPER]); }
  if (dryer) { block(px, x, y - 0.6, w, 7, h - 1, c, solid(c[0]), solid(c[1]), 1.6); panel(y - h + 2); drum(y - 7.4, [R.gold[1], R.blue[0]]); }
  const high = dryer ? y - h - 9 : kind === 'top' ? y - 15 : y - 9;
  if (coin) px.part(line(R.metal), (p) => { p.slab(x + w / 2 - 2.6, high - 6, 5.2, 6, 0.8, R.metal[1]); p.slab(x + w / 2 - 0.4, high - 4.6, 0.8, 2.4, 0.2, R.metal[4]); });
  if (meter) px.part(0x2f3640, (p) => { p.slab(x + w / 2 - 3.4, high - 8, 6.8, 7, 0.8, 0x4b5560); p.slab(x + w / 2 - 2.4, high - 7, 4.8, 3, 0.4, 0x8fe0a0); });
}
export function waterCooler(px: Px, x: number, base: number): void {
  const b: Five = [0xc3e8f6, 0x93cdea, 0x64abd4, 0x3f83b0, 0x2a5f86];
  shadow(px, x, base - 0.5, 6.6, 2, 0.4);
  px.part(line(b), (p) => p.slab(x - 4, base - 33, 8, 12, 2.4, (i, j) => (i < x - 2.4 ? lift(b[0], 0.4) : Math.abs(j - base + 27) < 0.5 ? b[2] : i > x + 2.4 ? b[2] : b[1]), undefined, 1, true));
  block(px, x - 5.4, base, 10.8, 4, 19, PLASTIC, undefined, (_, j) => (j > base - 13 && j < base - 8 ? 0x667479 : PLASTIC[1]), 1.4);
  px.slab(x - 2.8, base - 15.4, 1.8, 2, 0.5, R.red[1]); px.slab(x + 1, base - 15.4, 1.8, 2, 0.5, R.blue[1]);
}
export function purifier(px: Px, x: number, base: number): void {
  shadow(px, x, base - 0.5, 6, 2, 0.4);
  block(px, x - 4.6, base, 9.2, 4, 17, PLASTIC, solid(0x98a4a8), (i, j) => (j > base - 11 && Math.floor(j * 2) % 3 === 0 && Math.abs(i - x) < 3.4 ? PLASTIC[3] : PLASTIC[0]), 2);
  px.ellipse(x, base - 13.6, 1.4, 1, 0x7fd0c0);
}
export function floorLamp(px: Px, x: number, base: number): void {
  glow(px, x, base - 34, 19, 0.13);
  shadow(px, x, base - 0.5, 5.6, 1.8, 0.4);
  px.part(line(BRASS), (p) => { p.ellipse(x, base - 1.2, 4.4, 1.6, BRASS[2]); p.slab(x - 0.6, base - 32, 1.3, 31, 0.5, (i) => (i < x ? BRASS[0] : BRASS[2])); });
  px.part(line(BRASS), (p) => p.polyFine(roundCorners([[x - 4, base - 42], [x + 4, base - 42], [x + 6.6, base - 31], [x - 6.6, base - 31]], 1), (i, j) => (j > base - 32.4 ? 0xffd98a : i < x - 2.4 ? 0xfff8e0 : i > x + 3 ? 0xf6d79a : 0xffedbf)));
}
/** Kệ TV thấp kèm TV đặt trên. */
export function tvStand(px: Px, x: number, base: number, w: number, tv: number, wood: Five = R.woodPale as unknown as Five, speakers = false, trim = false): void {
  const h = 10, y = base - h, th = Math.round(tv * 0.56);
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.4, 2.4, 0.4);
  block(px, x, base, w, 7, h, wood, grain(wood, 8), (i, j) => { const u = (i - x) % (w / 3); return u < 0.8 || j < y + 1.6 ? wood[3] : j < y + 2.6 ? wood[0] : wood[1]; }, 1.2);
  if (trim) px.rect(x + 0.5, y + 0.4, w - 1, 0.8, BRASS[1]);
  px.part(0x3b444e, (p) => p.slab(x + w / 2 - 5, y - 4, 10, 1.8, 0.6, 0x59646f));
  television(px, x + (w - tv) / 2, y - 4 - th, tv, th);
  if (speakers) for (const sx of [x + 0.6, x + w - 4.6]) px.part(0x3b444e, (p) => { p.slab(sx, y - 14, 4, 12, 0.8, 0x59646f); p.ellipse(sx + 1.8, y - 5, 1.2, 1.2, 0x8d9aa3); p.ellipse(sx + 1.8, y - 10, 0.8, 0.8, 0x8d9aa3); });
}

// ───── Bếp ─────

export type KitchenItem = 'sink' | 'gas' | 'hob' | 'double' | 'cooker' | 'kettle' | 'microwave' | 'dishes' | 'veg' | 'coffee' | 'gap';
export interface KitchenOpts { front?: 'tile' | 'wood' | 'cream'; rack?: 'shelf' | 'cabinet'; hood?: boolean; dishwasher?: boolean; trim?: boolean }
/** Bệ bếp theo danh sách món xếp từ trái sang. `rack` là kệ hoặc tủ trên đứng sau bệ. */
export function kitchenSet(px: Px, x: number, base: number, w: number, items: readonly KitchenItem[], opts: KitchenOpts = {}): void {
  const { front = 'tile', rack, hood = false, dishwasher = false, trim = false } = opts, h = 14, d = 11, top = base - h, stone: Five = front === 'tile' ? [0xe9e2d6, 0xd6cdbf, 0xb9ad9f, 0x8f8378, 0x665b54] : [0xf6f1e6, 0xe6ddcd, 0xc9bda9, 0x9a8c7a, 0x6d6055];
  const door: Five = front === 'wood' ? (R.woodPale as unknown as Five) : CREAM;
  if (rack) {
    const back = top - d, high = back - 13;
    px.part(line(STEEL), (p) => { for (const lx of [x + 1, x + w - 2.6]) p.slab(lx, high, 1.6, 15, 0.4, STEEL[2]); });
    if (rack === 'shelf') px.part(line(STEEL), (p) => p.slab(x, high, w, 1.8, 0.6, (_, j) => (j < high + 0.8 ? STEEL[0] : STEEL[2]), undefined, 1, true));
    else { block(px, x, high + 7, w, 2, 9, door, undefined, (i) => { const u = (i - x) % (w / Math.round(w / 12)); return u < 0.8 ? door[3] : u < 1.8 ? door[0] : door[1]; }, 1); if (trim) px.rect(x + 0.5, high + 6, w - 1, 0.8, BRASS[1]); }
    const at = rack === 'shelf' ? high : high - 4;
    for (let i = 0; i < Math.floor(w / 9); i++) { const c = [R.red, R.gold, R.leafCool, R.blue, R.clay][i % 5]!; if (rack === 'shelf') px.part(line(c), (p) => p.slab(x + 3 + i * 8.4, at - 5, 4.4, 5, 1, (u) => (u < x + 4.4 + i * 8.4 ? c[0] : c[1]), undefined, 1, true)); }
  }
  shadow(px, x + w / 2, base - 0.6, w / 2 + 1.4, 2.6, 0.4);
  block(px, x, base, w, d, h, stone, solid(stone[0]), (i, j) => {
    if (j < top + 2.4) return stone[1];
    if (dishwasher && i > x + w - 15 && i < x + w - 2) return j < top + 4 ? STEEL[3] : j < top + 5 ? STEEL[0] : STEEL[1];
    if (front === 'tile') { const a = (i - x) % 5, b = (j - top) % 5; return a < 0.5 || b < 0.5 ? GLAZE[3] : hash2(Math.floor((i - x) / 5), Math.floor((j - top) / 5), 5) > 0.75 ? mixHex(R.leafCool[0], GLAZE[0], 0.45) : GLAZE[1]; }
    const u = (i - x) % (w / Math.max(2, Math.round(w / 12)));
    return j > base - 1.6 ? door[4] : u < 0.8 || j < top + 3 ? door[3] : u < 1.8 || j < top + 4 ? door[0] : u > 8.4 && u < 9.4 && j < top + 8 ? (trim ? BRASS[1] : STEEL[3]) : door[1];
  }, 1.4);
  let at = x + 2;
  for (const item of items) {
    if (item === 'gap') { at += 5; continue; }
    if (item === 'sink') {
      px.part(line(PLASTIC), (p) => p.slab(at, top - 8.6, 9, 6.4, 1.4, (i, j) => (i < at + 1 || j < top - 7.6 ? PLASTIC[3] : j > top - 3.4 ? PLASTIC[0] : PLASTIC[2]), undefined, 1, true));
      px.curve([[at + 4.5, top - 9], [at + 4.5, top - 13], [at + 6.4, top - 13.4], [at + 6.6, top - 11.4]], trim ? BRASS[1] : PLASTIC[3], 1); at += 11;
    } else if (item === 'gas' || item === 'hob' || item === 'double') {
      const n = item === 'double' ? 17 : 9.4;
      if (item === 'gas') { px.part(0x4b5560, (p) => p.slab(at, top - 7.8, n, 6.4, 1, (_, j) => (j > top - 2.6 ? 0x9aa7af : 0xc6d0d6), undefined, 1, true)); px.ellipse(at + 4.7, top - 4.6, 3.2, 1.6, 0x59646f); px.speck(at + 8, top - 2, R.red[1]); }
      else { px.part(0x2f3640, (p) => p.slab(at, top - 8, n, 6.6, 1, (i, j) => (i + j < at + top - 5 ? 0x6c7a85 : 0x4b5560), undefined, 1, true)); for (const k of item === 'double' ? [4.6, 12.6] : [4.7]) px.ring(at + k, top - 4.8, 3, 1.6, 0.5, 0xe2604c); }
      if (hood) px.part(line(STEEL), (p) => { p.slab(at + n / 2 - 2, top - 27, 4, 5, 0.4, STEEL[1]); p.polyFine([[at + 1.4, top - 22], [at + n - 1.4, top - 22], [at + n + 0.6, top - 18.6], [at - 0.6, top - 18.6]], (i) => (i < at + n * 0.4 ? STEEL[0] : STEEL[2])); });
      const pot = at + (item === 'double' ? 8.6 : 0.8);
      px.part(0x4b5560, (p) => { p.slab(pot, top - 10.4, 7.4, 5.8, 1.8, (i) => (i < pot + 1.6 ? 0xe4ebee : i > pot + 5.4 ? 0x93a1aa : 0xbcc8cf), undefined, 1, true); p.ellipse(pot + 3.7, top - 10.4, 3.7, 1.3, 0xdde6ea); p.slab(pot + 3, top - 12.6, 1.6, 1.4, 0.6, R.plastic[0]); });
      at += n + 2;
    } else if (item === 'cooker') {
      const rx = at + 4.4, ry = top - 2, red = R.red;
      px.part(line(red), (p) => p.slab(rx - 4.4, ry - 8, 8.8, 8, 2.4, (i, j) => (i < rx - 2.8 ? lift(red[0], 0.25) : i > rx + 2.4 || j > ry - 1.4 ? red[2] : red[1]), undefined, 1, true));
      px.part(0x7f8b96, (p) => { p.ellipse(rx, ry - 8.2, 4.2, 1.8, (i, j) => (j < ry - 8.6 || i < rx - 2 ? PAPER : 0xdfe7ec)); p.slab(rx - 1, ry - 10.8, 2, 1.4, 0.6, 0x5d6a78); }); px.slab(rx - 1.4, ry - 4.6, 2.8, 2, 0.6, 0xfdf3e2); at += 11;
    } else if (item === 'kettle') {
      px.part(line(STEEL), (p) => { p.polyFine(roundCorners([[at + 1, top - 9.6], [at + 5.4, top - 9.6], [at + 6.4, top - 2], [at, top - 2]], 1), (i) => (i < at + 1.8 ? STEEL[0] : i > at + 4.6 ? STEEL[3] : STEEL[1])); p.curve([[at + 5.6, top - 9], [at + 8.2, top - 7], [at + 6.6, top - 3.6]], 0x4b5560, 1); }); px.slab(at + 2.2, top - 11, 2, 1.4, 0.5, 0x4b5560); at += 9.6;
    } else if (item === 'microwave') {
      px.part(line(STEEL), (p) => p.slab(at, top - 9.4, 13, 8, 1, (i, j) => (j < top - 8.4 ? STEEL[0] : i > at + 9.4 ? STEEL[2] : Math.min(i - at, at + 9.4 - i, top - 1.4 - j) < 1 ? STEEL[1] : 0x4c5a66), undefined, 1, true)); px.speck(at + 11, top - 6, R.leaf[0]); px.speck(at + 11, top - 4, R.red[1]); at += 15;
    } else if (item === 'dishes') {
      for (let k = 0; k < 3; k++) px.part(line(PORCELAIN), (p) => p.ellipse(at + 2 + k * 2.6, top - 6, 1.4, 3.2, (i) => (i < at + 1.6 + k * 2.6 ? PORCELAIN[0] : PORCELAIN[2]))); px.part(line(R.leafCool), (p) => p.slab(at - 0.4, top - 4, 9.4, 2.4, 0.6, R.leafCool[1])); at += 11;
    } else if (item === 'veg') {
      px.part(line(R.leaf), (p) => { for (const [i, j] of [[1.6, 0], [4, -1], [6, 0]] as const) p.ellipse(at + i, top - 6.6 + j, 1.8, 1.8, j < 0 ? R.leaf[0] : R.leaf[1]); }); px.part(line(R.gold), (p) => p.polyFine(roundCorners([[at - 0.6, top - 6], [at + 8.2, top - 6], [at + 6.8, top - 1.8], [at + 0.8, top - 1.8]], 1), (i) => (i < at + 2 ? R.gold[0] : R.gold[1]))); at += 10.6;
    } else {
      px.part(line(R.red), (p) => { p.slab(at, top - 12, 7.6, 10, 1.2, (i, j) => (j < top - 9 || i < at + 1.4 ? R.red[0] : R.red[1]), undefined, 1, true); }); px.slab(at + 1.6, top - 7.6, 4.4, 4.4, 0.5, 0x4b3a34); px.part(0x71848f, (p) => p.slab(at + 2.4, top - 5.4, 2.8, 2.4, 0.6, PORCELAIN[0])); at += 9.6;
    }
  }
}
/** Tủ nhỏ pha cà phê. */
export function coffeeCorner(px: Px, x: number, base: number, wood: Five = WALNUT): void {
  kitchenSet(px, x, base, 24, ['coffee', 'kettle'], { front: 'wood', trim: true });
  px.part(line(wood), (p) => p.slab(x, base - 26.4, 24, 1.4, 0.4, wood[1]));
}

// ───── Cây, giỏ, đồ nhỏ ─────

/** Chậu cây có lá xoè. */
export function plant(px: Px, x: number, base: number, s: number, bloom?: Hex): void {
  shadow(px, x, base - 0.5, 6 * s, 2 * s, 0.4);
  px.part(line(R.clay), (p) => p.polyFine(roundCorners([[x - 5 * s, base - 8 * s], [x + 5 * s, base - 8 * s], [x + 3.6 * s, base], [x - 3.6 * s, base]], 1), (i, j) => (j < base - 6.4 * s ? R.clay[0] : i < x - 1.6 * s ? R.clay[1] : i > x + 2 * s ? R.clay[3] : R.clay[2])));
  clump(px, [[x, base - 13 * s, 7 * s, 5 * s], [x - 4 * s, base - 10 * s, 4 * s, 3.4 * s], [x + 4 * s, base - 10.4 * s, 4 * s, 3.4 * s]], R.leafCool, Math.round(x * 7 + base), bloom === undefined ? {} : { accent: [bloom], accentRate: 0.4 });
}
/** Cây lá dài trong chậu gốm trắng. */
export function tallPlant(px: Px, x: number, base: number, s = 1): void {
  shadow(px, x, base - 0.5, 6 * s, 2, 0.4);
  px.part(line(R.leafCool), (p) => { for (const [dx, h, k] of [[-8, 19, 1], [7.6, 21, 0], [-4.6, 27, 0], [4, 29, 1], [0, 32, 0]] as const) p.polyFine([[x - 1.2 * s, base - 9 * s], [x + (dx * 0.5 - 1.8) * s, base - h * 0.66 * s], [x + dx * s, base - h * s], [x + (dx * 0.5 + 2) * s, base - h * 0.6 * s], [x + 1.2 * s, base - 9 * s]], (i) => (k ? R.leafCool[2] : i < x + dx * 0.4 * s ? R.leafCool[0] : R.leafCool[1])); });
  px.part(line(CREAM), (p) => p.polyFine(roundCorners([[x - 5 * s, base - 9 * s], [x + 5 * s, base - 9 * s], [x + 3.6 * s, base], [x - 3.6 * s, base]], 1), (i, j) => (j < base - 7.6 * s ? PAPER : i < x - 2 * s ? CREAM[0] : i > x + 2 * s ? CREAM[2] : CREAM[1])));
}
/** Chậu cây rủ treo cao; `y` là chỗ móc. */
export function hangingPlant(px: Px, x: number, y: number, long = 12): void {
  px.line(x, y, x - 3, y + 5, 0x8c6f55, 0.5); px.line(x, y, x + 3, y + 5, 0x8c6f55, 0.5);
  px.part(line(R.leafCool), (p) => { for (const [i, k] of [[-4, 0.8], [-2, 1], [0.6, 0.7], [2.6, 1], [4.4, 0.75]] as const) p.curve([[x + i * 0.7, y + 5.6], [x + i * 1.2, y + 6 + long * 0.4], [x + i, y + 6 + long * k]], i % 1 ? R.leafCool[1] : R.leafCool[0], 1.3); });
  px.part(line(R.clay), (p) => p.polyFine([[x - 3.6, y + 4.6], [x + 3.6, y + 4.6], [x + 2.4, y + 8.6], [x - 2.4, y + 8.6]], (i) => (i < x - 1 ? R.clay[0] : R.clay[2])));
}
/** Giỏ mây đan có nắp đựng đồ bẩn. */
export function rattanBasket(px: Px, x: number, base: number, s = 1): void {
  const c: Five = [0xecc98c, 0xd8ab68, 0xbb8a4a, 0x8f6635, 0x684826], h = 13 * s, w = 6 * s;
  shadow(px, x, base - 0.4, w + 1, 2, 0.4);
  px.part(line(c), (p) => p.polyFine(roundCorners([[x - w, base - h], [x + w, base - h], [x + w * 0.86, base], [x - w * 0.86, base]], 1.4), (i, j) => { const k = (Math.floor((i - x + 40) / 1.5) + Math.floor((base - j) / 1.5)) % 2; return i > x + w * 0.6 ? (k ? c[2] : c[3]) : k ? (i < x - w * 0.4 ? c[0] : c[1]) : c[2]; }));
  px.part(line(c), (p) => p.ellipse(x, base - h, w, 2.4 * s, (i, j) => (j < base - h - 0.6 || i < x - 2 ? c[0] : c[1]))); px.slab(x - 1.4, base - h - 1.4, 2.8, 1, 0.4, c[3]);
}
export function trashBin(px: Px, x: number, base: number, c: Ramp = R.floorGrey): void {
  shadow(px, x, base - 0.4, 4.8, 1.7, 0.38);
  px.part(line(c), (p) => { p.polyFine(roundCorners([[x - 4, base - 9], [x + 4, base - 9], [x + 3.2, base], [x - 3.2, base]], 0.8), (i) => (i < x - 1.8 ? (c[0] as Hex) : i > x + 2 ? (c[3] as Hex) : (c[1] as Hex))); p.ellipse(x, base - 9.4, 4.4, 2, lift(c[0] as Hex, 0.4)); });
}
/** Thùng hàng bán online. */
export function parcels(px: Px, x: number, base: number): void {
  const c = R.woodPale as unknown as Five;
  shadow(px, x + 7, base - 0.5, 9, 2.2, 0.38);
  for (const [dx, dy, w, h] of [[0, 0, 13, 8], [1.6, -10.4, 9, 6]] as const) { block(px, x + dx, base + dy, w, 4, h, c, undefined, (i) => (Math.abs(i - x - dx - w / 2) < 1 ? 0xf6e7c4 : c[1]), 0.8); }
}
export function cup(px: Px, x: number, y: number): void { px.part(0x71848f, (p) => { p.slab(x, y, 3, 2.8, 0.9, PORCELAIN[1]); p.ellipse(x + 1, y, 1.1, 0.4, 0xb98a52); }); }

// ───── Nhà vệ sinh, chỗ giặt phơi ─────

export function waterHeater(px: Px, x: number, y: number): void {
  px.part(line(PLASTIC), (p) => p.slab(x, y, 11, 8, 2, (i, j) => (i < x + 1.2 || j < y + 1.2 ? PAPER : i > x + 9.4 || j > y + 6.6 ? PLASTIC[2] : PLASTIC[0]), undefined, 1, true));
  px.ellipse(x + 5.4, y + 4.4, 1.7, 1.5, PLASTIC[2]); px.speck(x + 9, y + 2.4, R.red[1]); px.rect(x + 3, y + 8, 0.7, 5, 0x8ea0ac); px.rect(x + 7, y + 8, 0.7, 5, 0x8ea0ac);
}
export function towelRail(px: Px, x: number, y: number, c: Ramp = R.flame): void {
  px.part(0x5d6f7c, (p) => p.slab(x, y, 9, 1.2, 0.5, 0xe4ecee));
  px.part(line(c), (p) => p.slab(x + 1.6, y + 0.8, 5.4, 9, 0.6, (i, j) => (j > y + 6.4 && j < y + 7.6 ? PAPER : i < x + 2.8 ? lift(c[0] as Hex, 0.3) : (c[0] as Hex)), undefined, 1, true));
}
/** Gương có viền đèn LED. */
export function ledMirror(px: Px, x: number, y: number, w: number, h: number): void {
  glow(px, x + w / 2, y + h / 2, w * 0.95, 0.12);
  px.part(line(BRASS), (p) => p.slab(x, y, w, h, 2.4, (i, j) => { const e = Math.min(i - x, x + w - i, j - y, y + h - j), v = i - x + (j - y); return e < 1 ? 0xfff0b8 : v > w * 0.7 && v < w * 0.7 + 3 ? PAPER : 0xb9dde8; }, undefined, 1, true));
}
/** Giàn phơi: thanh ngang trên ô thoáng. `tiers` 2 là giàn hai tầng thả xuống. */
export function dryingRack(px: Px, x: number, y: number, w: number, tiers: 1 | 2, clothes: boolean, seed = 0): void {
  const pole = (j: number) => px.part(line(STEEL), (p) => p.slab(x, j, w, 1.4, 0.7, (_, v) => (v < j + 0.7 ? PAPER : STEEL[2]), undefined, 1, true));
  for (const lx of [x + 4, x + w - 5]) px.rect(lx, y - 5, 0.7, tiers === 2 ? 20 : 6, STEEL[3]);
  const wear = [R.blue, R.gold, R.pinkCloth, R.leafCool, R.red, R.wallWhite];
  const hang = (j: number, k: number) => { for (let i = 0; i < Math.floor((w - 4) / 10); i++) { const c = wear[(i + k + seed) % wear.length]!, cx = x + 7 + i * 10; if ((i + k) % 2) { px.part(line(c), (p) => p.slab(cx - 3.4, j + 0.6, 6.8, 10, 0.6, (u, v) => (v > j + 7.4 && v < j + 8.4 ? PAPER : u < cx - 2 ? lift(c[0], 0.3) : u > cx + 2 ? c[2] : c[1]), undefined, 1, true)); } else tee(px, cx, j + 1.6, c, 0.62); } };
  pole(y); if (clothes) hang(y, 0);
  if (tiers === 2) { pole(y + 14); if (clothes) hang(y + 14, 1); }
}
/** Mái che bằng nhựa lấy sáng phía trên chỗ phơi; `glass` là mái kính khung thép. */
export function awning(px: Px, x: number, y: number, w: number, glass = false): void {
  px.part(line(STEEL), (p) => p.polyFine([[x + 2, y], [x + w - 2, y], [x + w + 1, y + 6], [x - 1, y + 6]], (i, j) => { const v = (((i - x) % 4) + 4) % 4; return j > y + 5 ? STEEL[2] : glass ? (v < 0.7 ? 0x4d717f : j < y + 1.4 ? PAPER : 0xcfeaf2) : v < 1 ? 0x9fd0c8 : v < 2 ? 0xd9f0ea : 0xbfe2da; }));
}
/** Kệ treo để bột giặt, nước xả. */
export function soapShelf(px: Px, x: number, y: number, w = 14): void {
  for (const [i, c] of [R.blue, R.pinkCloth, R.leafCool, R.gold].entries()) if (3 + i * 4.4 < w) px.part(line(c), (p) => { p.slab(x + 1 + i * 4.2, y - 6, 3.2, 6, 0.8, (u) => (u < x + 2 + i * 4.2 ? c[0] : c[1]), undefined, 1, true); p.slab(x + 1.8 + i * 4.2, y - 7.4, 1.6, 1.4, 0.4, c[3]); });
  px.part(line(PLASTIC), (p) => p.slab(x, y, w, 1.8, 0.6, (_, j) => (j < y + 0.7 ? PAPER : PLASTIC[2]), undefined, 1, true));
}
/** Vách kính ngăn chỗ tắm. */
export function showerGlass(px: Px, x: number, y: number, h: number, depth: number, trim = false): void {
  const m = trim ? BRASS : STEEL;
  px.tintPoly([[x, y], [x + 1.6, y], [x + 1.6, y + h + depth], [x, y + h + depth]], 0xd7eef4, 0.6);
  px.tintPoly([[x + 1.6, y + 4], [x + 6, y + 9], [x + 6, y + h + depth - 4], [x + 1.6, y + h + depth]], 0xe4f4f8, 0.3);
  px.rect(x - 0.5, y, 0.5, h + depth, m[3]); px.rect(x + 1.6, y, 0.5, h + depth, m[3]); px.rect(x - 0.5, y, 2.6, 1, m[1]);
}

