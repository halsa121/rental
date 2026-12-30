import { hairBehind, hairFront } from './hair';
import type { Appearance } from './looks';
import { EYE, GLINT, HAIR, SKIN, WHITE, flat, tone, tube, type Skin } from './materials';
import { DETAIL, Px, mixHex, smoothDouble, type Fill, type Hex, type Ramp } from './px';
import { sealGaps } from './seal';

/**
 * Người thuê trọ: đầu to, mắt hạt đậu, viền theo màu chất liệu, luôn nhìn chếch sang phải (quay trái thì lật hình).
 * Nét thân, mặt, tay chân lấy từ bộ vẽ nhân vật của repo halsa121/school để đúng mẫu chủ dự án chọn.
 */
export const CHAR_W = 44, CHAR_H = 70, MID_X = 21, FOOT_Y = 67;
const LEG = 12, TRUNK = 13;

export type TopKind = 'so-mi' | 'thun' | 'ba-lo' | 'do-bo' | 'hoodie';
export interface Outfit {
  top: TopKind;
  topColor: Ramp;
  /** Tay áo khác màu thân; không có thì lấy màu áo. */
  sleeveColor?: Ramp;
  longSleeve?: boolean;
  /** Áo bỏ trong quần, có thắt lưng. */
  tucked?: boolean;
  /** Màu hình in, viền áo hoặc hoa văn. */
  accent?: Hex;
  bottom: 'dai' | 'ngan' | 'vay';
  bottomColor: Ramp;
  shoes: Ramp | { slippers: Hex };
}
export interface Person extends Appearance {
  outfit: Outfit;
  /** Cao thêm (người lớn) hoặc thấp đi mấy điểm. */
  rise?: number;
  /** Người lớn tuổi: đầu hơi chúi về trước. */
  old?: boolean;
  glasses?: Hex;
}
export type Pose = 'idle' | 'walk' | 'sleep';
export const POSES: Record<Pose, { count: number; fps: number }> = { idle: { count: 8, fps: 3 }, walk: { count: 8, fps: 10 }, sleep: { count: 4, fps: 1 } };

function face(px: Px, skin: Skin, cx: number, cy: number, blink: boolean, lash: boolean, eyes: boolean): void {
  px.part(skin.line, (p) => {
    p.poly([[cx - 5, cy - 7], [cx + 4, cy - 7], [cx + 7, cy - 4], [cx + 7, cy + 3], [cx + 5, cy + 5], [cx + 3, cy + 6], [cx - 2, cy + 6], [cx - 5, cy + 4]],
      (x, y) => (x >= cx + 6 || y >= cy + 5 || (y >= cy + 4 && x >= cx + 4) ? skin.base : skin.light));
  });
  px.part(skin.line, (p) => { p.rect(cx - 8, cy - 1, 2, 4, skin.base); p.dot(cx - 7, cy + 1, skin.deep); });
  const l = cx - 3, r = cx + 3;
  px.rect(l - 1, cy + 2, 2, 1, skin.blush); px.rect(r + 2, cy + 2, 2, 1, skin.blush);
  if (!eyes) { /* fitPerson tự vẽ mắt ở lưới mịn. */ }
  else if (blink) for (const x of [l, r]) px.rect(x, cy + 1, 3, 1, EYE);
  else for (const [x, side] of [[l, -1], [r, 1]] as const) {
    px.rect(x + 1, cy - 1, 2, 3, EYE); px.dot(x + 1, cy - 1, GLINT);
    if (lash) px.dot(side < 0 ? x : x + 3, cy - 1, EYE);
  }
  px.rect(cx, cy + 4, 2, 1, mixHex(skin.mouth, skin.light, 0.3));
}

const sleeveOf = (o: Outfit): Ramp => o.sleeveColor ?? o.topColor;

function arm(px: Px, o: Outfit, skin: Skin, sx: number, sy: number, hx: number, hy: number, bend: number, far: boolean): void {
  const ex = (sx + hx) / 2 + bend, ey = (sy + hy) / 2 + 1, sleeve = sleeveOf(o), pale = sleeve === WHITE ? 0.9 : 0;
  const fill = flat(sleeve, (x, y) => (far ? 3.4 : 4.4) + pale - (x > (sx + ex) / 2 + 1.4 ? 1 : 0) - (y > ey ? 0.4 : 0));
  px.part(skin.line, (p) => {
    if (!o.longSleeve) {
      const bare: Fill = (x) => (x > hx ? skin.shade : skin.base);
      if (o.top === 'ba-lo') tube(p, sx, sy, 3, ex, ey, 2.6, bare);
      tube(p, ex, ey - 1, 2, hx, hy, 2, bare);
    }
    p.rect(hx - 1, hy - 1, 3, 3, (x, y) => (y > hy ? skin.shade : x > hx ? skin.base : skin.light));
  });
  if (o.top === 'ba-lo') return;
  px.part(sleeve[0] as Hex, (p) => {
    if (o.longSleeve) {
      const reach = Math.hypot(hx - ex, hy - ey) || 1, back = Math.min(hy < ey + 2 ? 3.4 : 1.8, reach * 0.8);
      const wx = hx - ((hx - ex) / reach) * back, wy = hy - ((hy - ey) / reach) * back;
      tube(p, sx, sy, 4, ex, ey, 4, fill); tube(p, ex, ey, 4, wx, wy, 5, fill);
    } else {
      const wx = sx + (ex - sx) * 0.85, wy = sy + (ey - sy) * 0.85;
      tube(p, sx, sy, 4, wx, wy, 5, fill);
      tube(p, wx, wy, 5, wx, wy + 0.4, 5, o.top === 'do-bo' ? (o.accent as Hex) : tone(sleeve, sleeve === WHITE ? 3 : 2.4));
    }
  });
}

function shoe(px: Px, o: Outfit, skin: Skin, x: number, y: number): void {
  const w = 7;
  if ('slippers' in o.shoes) {
    const strap = o.shoes.slippers;
    px.part(skin.line, (p) => { p.rect(x + 1, y - 2, w - 2, 2, skin.base); p.rect(x, y, w, 1, mixHex(strap, 0x2a2140, 0.35)); });
    px.rect(x + 2, y - 2, 3, 2, strap);
    return;
  }
  const { shoes } = o as { shoes: Ramp };
  px.part(shoes[0] as Hex, (p) => {
    p.rect(x, y - 2, w, 2, (u, v) => tone(shoes, (v < y - 1 ? 3.4 : 2.4) + (u > x + 2 && u < x + w - 1 ? 1.6 : 0)));
    p.rect(x, y, w, 1, tone(shoes, 1));
  });
}

function leg(px: Px, o: Outfit, skin: Skin, hipX: number, hipY: number, footX: number, footY: number, far: boolean): void {
  const kneeX = (hipX + footX) / 2 + (FOOT_Y - footY) * 0.5, kneeY = (hipY + footY) / 2, c = o.bottomColor;
  shoe(px, o, skin, footX - 3, footY);
  const fill = flat(c, (x, y) => {
    const k = (y - hipY) / Math.max(1, footY - 4 - hipY), mid = k < 0.5 ? hipX + (kneeX - hipX) * k * 2 : kneeX + (footX - 0.4 - kneeX) * (k - 0.5) * 2, u = Math.round(x - mid);
    return (far ? 2.8 : 3.6) + (u === 0 ? 1.2 : u <= -2 ? -0.7 : u >= 2 ? -1.3 : 0) - (k > 0.46 && k < 0.56 && u < 0 ? 0.9 : 0) - (k > 0.95 ? 1 : 0);
  });
  if (o.bottom === 'dai') {
    px.part(c[0] as Hex, (p) => { tube(p, hipX, hipY, 5, kneeX, kneeY, 5, fill); tube(p, kneeX, kneeY, 5, footX - 0.4, footY - 4, 5.5, fill); });
    return;
  }
  const flesh = (at: number): Fill => (u) => (u > at + 0.6 ? skin.shade : skin.base);
  px.part(skin.line, (p) => { tube(p, hipX, hipY, 4, kneeX, kneeY, 4, flesh(kneeX)); tube(p, kneeX, kneeY, 4, footX - 0.4, footY - 3, 3, flesh(footX)); });
  if (o.bottom === 'ngan') px.part(c[0] as Hex, (p) => tube(p, hipX, hipY, 6, hipX + (kneeX - hipX) * 0.9, hipY + (kneeY - hipY) * 0.9, 7, fill));
}

function skirt(px: Px, c: Ramp, hx: number, hipY: number, swing: number): void {
  const sw = swing * 1.6, wide = 7.2 + Math.abs(swing) * 1.4, hem = hipY + 6;
  const pleat = flat(c, (x, y) => { const u = ((Math.round(x - hx) % 4) + 4) % 4; return (u === 0 ? 1.4 : u === 1 ? 4.5 : u === 2 ? 3.9 : 3) - (y < hipY - 1 ? 0.6 : 0); });
  px.part(c[0] as Hex, (p) => p.poly([[hx - 4.6, hipY - 3], [hx + 5.6, hipY - 3], [hx + 6.6, hipY], [hx + wide + sw, hem - 1], [hx + wide - 1 + sw, hem], [hx - wide + 1 + sw, hem], [hx - wide + 0.4 + sw, hem - 1], [hx - 5.6, hipY]], pleat));
}

function torso(px: Px, o: Outfit, skin: Skin, hx: number, neckY: number, hipY: number): void {
  const c = o.topColor, x0 = hx - 5, x1 = hx + 6, white = c === WHITE ? 0.9 : 0, waist = Math.round(hipY - neckY);
  const cloth = flat(c, (x, y) => {
    const u = Math.round(hx - x), v = Math.round(y - neckY);
    const crease = (u === -2 && v >= waist - 5 && v <= waist - 3) || (u === -1 && v === waist - 2) || (u === 4 && v >= waist - 3 && v <= waist - 1);
    return 4 + white * 1.3 - (u <= -5 ? 1.4 : u === -4 ? 0.7 : u >= 6 ? 0.8 : 0) + (u >= 2 && u <= 4 && v < 8 ? 0.7 : 0) - (crease ? 1 : 0);
  }) as (x: number, y: number) => Hex;
  const low = o.tucked ? hipY : hipY + 2;
  px.part(c[0] as Hex, (p) => p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1, neckY + 2], [x1 - (o.tucked ? 0.4 : 0), low - 1], [x1 - 1, low], [x0 + 1, low], [x0 + (o.tucked ? 0.4 : 0), low - 1], [x0, neckY + 2]], cloth));

  const under = tone(c, c === WHITE ? 2 : 1.6), accent = o.accent ?? tone(c, 6);
  const collar = (color: Hex) => {
    px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], skin.shade);
    for (const [d, from] of [[-1, 3], [0, 2], [1, 1], [2, 0]] as const) {
      const w = d === -1 || d === 2 ? 2 : 3, e = d === 2 ? 1 : 0;
      px.rect(hx - from - e, neckY + d, w, 1, color); px.rect(hx + 3 + from - (e || w - 1), neckY + d, w, 1, color);
      if (d >= 0) { px.dot(hx - from - 1 - e, neckY + d, under); px.dot(hx + 4 + from, neckY + d, under); }
    }
    px.dot(hx - 1, neckY + 3, under); px.dot(hx + 3, neckY + 3, under);
  };
  const placket = () => { px.rect(hx + 1, neckY + 4, 1, hipY - neckY - 4, tone(c, c === WHITE ? 4 : 3)); for (let y = neckY + 5; y < hipY; y += 3) px.dot(hx + 1, y, tone(c, 1.4)); };
  const round = (color: Hex) => { px.rect(hx - 1, neckY, 5, 1, skin.shade); px.path([[hx - 2, neckY + 1], [hx + 1, neckY + 2], [hx + 4, neckY + 1]], color); };
  switch (o.top) {
    case 'so-mi': placket(); collar(tone(c, 6)); break;
    case 'thun':
      round(tone(c, 6));
      px.rect(hx - 2, neckY + 5, 7, 2, accent); px.rect(hx - 1, neckY + 8, 5, 1, mixHex(accent, c[4] as Hex, 0.4));
      break;
    case 'ba-lo':
      // Áo ba lỗ: cổ khoét sâu, hở vai.
      px.poly([[hx - 2, neckY], [hx + 4, neckY], [hx + 3, neckY + 3], [hx - 1, neckY + 3]], skin.base); px.rect(hx - 1, neckY + 3, 5, 1, skin.shade);
      px.rect(x0, neckY, 2, 3, skin.base); px.rect(x1 - 1, neckY, 1, 3, skin.shade);
      break;
    case 'do-bo':
      // Đồ bộ hoa: mỗi bông bốn cánh nhỏ và một nhụy vàng.
      placket(); collar(accent);
      for (const [x, y] of [[-3, 6], [4, 5], [-1, 10], [4, 11]] as const) { for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) px.dot(hx + x + dx, neckY + y + dy, accent); px.dot(hx + x, neckY + y, 0xf3cf7a); }
      break;
    case 'hoodie':
      px.poly([[hx - 4, neckY - 1], [hx + 6, neckY - 1], [hx + 5, neckY + 2], [hx + 1, neckY + 4], [hx - 3, neckY + 2]], tone(c, 6)); px.poly([[hx - 1, neckY - 1], [hx + 3, neckY - 1], [hx + 1, neckY + 1.6]], skin.shade);
      px.rect(hx, neckY + 4, 1, 3, 0xf4f1ea); px.rect(hx + 3, neckY + 4, 1, 2, 0xf4f1ea);
      px.path([[hx - 3, hipY - 1], [hx - 2, hipY - 4], [hx + 4, hipY - 4], [hx + 5, hipY - 1]], tone(c, 2));
      break;
  }
  if (o.tucked) { px.rect(hx - 5, hipY, 11, 1, 0x2a211f); px.rect(hx, hipY, 2, 1, 0xd8c48c); }
}

/** Cạnh đón nắng từ trên trái thì viền nhạt đi một bậc. */
function sunlitRim(px: Px): void {
  const { data, pw, ph } = px, from = data.slice(), at = (x: number, y: number) => (x < 0 || y < 0 || x >= pw || y >= ph ? 0 : (from[y * pw + x] as number));
  const sum = (v: number) => (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255);
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const v = at(x, y);
    if (!(v >>> 24) || (at(x - 1, y) >>> 24 && at(x, y - 1) >>> 24) || !(at(x + 1, y) >>> 24) || !(at(x, y + 1) >>> 24)) continue;
    const inner = [at(x + 1, y + 1), at(x + 1, y), at(x, y + 1)].reduce((best, c) => (c >>> 24 && sum(c) > sum(best) ? c : best), v);
    if (sum(inner) - sum(v) < 40) continue;
    const m = (s: number) => Math.round(((v >> s) & 255) * 0.66 + ((inner >> s) & 255) * 0.34);
    data[y * pw + x] = ((255 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
  }
}

function glasses(px: Px, x: number, y: number, frame: Hex): void {
  for (const g of [x - 4, x + 2]) { px.rect(g + 1, y - 2, 3, 1, frame); px.rect(g + 1, y + 2, 3, 1, frame); px.rect(g, y - 1, 1, 3, frame); px.rect(g + 4, y - 1, 1, 3, frame); }
  px.dot(x + 1, y - 1, frame); px.dot(x - 5, y - 1, frame);
}

const asleepOrBlink = (pose: Pose, frame: number): boolean => pose === 'sleep' || (pose === 'idle' && frame === POSES.idle.count - 1);
/** Tâm khuôn mặt trong khung hình. */
function headAt(a: Person, pose: Pose, frame: number): readonly [number, number] {
  const t = (frame / POSES[pose].count) * Math.PI * 2, bob = pose === 'walk' ? Math.round(Math.abs(Math.cos(t))) - 1 : frame % 4 >= 2 ? 1 : 0;
  return [MID_X + (a.old ? 1 : 0), FOOT_Y - LEG - (a.rise ?? 0) - TRUNK + bob - 7];
}

export function paintPerson(a: Person, pose: Pose, frame: number, eyes = true): Px {
  const px = new Px(CHAR_W, CHAR_H), o = a.outfit, skin = SKIN[a.skin], hair = HAIR[a.hairColor];
  const seed = a.hairStyle.length * 7 + a.fringe.length * 2 + a.skin.length * 3 + a.hairColor.length;
  const moving = pose === 'walk', { count } = POSES[pose], t = (frame / count) * Math.PI * 2;
  const swing = moving ? Math.sin(t) : 0, trail = moving ? Math.sin(t - (Math.PI * 2) / count) : 0;
  // Đứng yên: hai nhịp thở trong một vòng, chớp mắt ở frame cuối.
  const [headX, headY] = headAt(a, pose, frame), hx = MID_X, hipY = FOOT_Y - LEG - (a.rise ?? 0), neckY = headY + 7;
  const sway = Math.round(-trail * 1.4 + (!moving && frame % 4 === 1 ? -1 : 0)), shoulder = neckY + 2;
  const lift = (phase: number) => (moving ? Math.max(0, Math.cos(phase)) * 3 : 0);

  hairBehind(px, a, hair, headX, headY, sway, seed);
  arm(px, o, skin, hx + 6, shoulder, hx + 8 - swing * 4, neckY + 13, 1, true);
  leg(px, o, skin, hx - 2, hipY, hx - 3 - swing * 5, FOOT_Y - lift(t + Math.PI), false);
  leg(px, o, skin, hx + 3, hipY, hx + 4 + swing * 5, FOOT_Y - lift(t), true);
  px.part(skin.line, (p) => p.rect(headX - 1, headY + 5, 4, 4, (x, y) => (y < headY + 7 ? skin.deep : x > headX + 1 ? skin.shade : skin.base)));
  if (o.bottom === 'vay' && !o.tucked) skirt(px, o.bottomColor, hx, hipY, swing);
  torso(px, o, skin, hx, neckY, hipY);
  if (o.bottom === 'vay' && o.tucked) skirt(px, o.bottomColor, hx, hipY, swing);
  face(px, skin, headX, headY, asleepOrBlink(pose, frame), a.gender === 'nu', eyes);
  hairFront(px, a, hair, skin, headX, headY, sway, seed);
  arm(px, o, skin, hx - 6, shoulder, hx - 8 + swing * 4, neckY + 13, -1, false);
  if (a.glasses !== undefined && pose !== 'sleep') glasses(px, headX, headY, a.glasses);
  sealGaps(px);
  sunlitRim(px);
  return px;
}

/** Người thu còn 80% để nằm vừa giường. Hình ra ở lưới mịn như phòng. */
export const FIT = 0.8;
/** Hình đã sẵn sàng đặt vào phòng; `footX`, `footY` là điểm giữa hai bàn chân, tính theo đơn vị cảnh. */
export interface Figure { image: Px; footX: number; footY: number; scale: number }
export const fullSize = (image: Px): Figure => ({ image, footX: MID_X + 0.5, footY: FOOT_Y + 1, scale: 1 });

/** Thu hình còn 80%: phóng có vuốt bậc thang tới 8 điểm mỗi đơn vị rồi lấy màu chiếm đa số ở mỗi ô 5 × 5, nên không sinh màu mới. */
export function shrink(src: Px): Px {
  let big = src;
  while (big.k < 8) big = smoothDouble(big);
  const step = 5, out = new Px(Math.ceil(src.w * FIT), Math.ceil(src.h * FIT), DETAIL);
  for (let y = 0; y < out.ph; y++) for (let x = 0; x < out.pw; x++) {
    const votes = new Map<number, number>();
    for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) {
      const X = x * step + i, Y = y * step + j, v = X < big.pw && Y < big.ph ? (big.data[Y * big.pw + X] as number) : 0;
      votes.set(v, (votes.get(v) ?? 0) + 1);
    }
    let best = 0, most = 0;
    for (const [v, n] of votes) if (n > most) { best = v; most = n; }
    // Bóng đổ nửa trong suốt vẫn giữ độ trong.
    if (best >>> 24) out.veil(x / DETAIL, y / DETAIL, ((best & 255) << 16) | (best & 0xff00) | ((best >>> 16) & 255), (best >>> 24) / 255);
  }
  return out;
}

export function fitPerson(a: Person, pose: Pose, frame: number): Figure {
  const out = shrink(paintPerson(a, pose, frame, false));
  // Mắt vẽ lại ở lưới mịn cho hai bên bằng nhau; chỗ tóc mái che thì bỏ qua.
  const [cx, cy] = headAt(a, pose, frame), skin = SKIN[a.skin], bare = [skin.light, skin.base, skin.shade, skin.blush], z = FIT * DETAIL, top = Math.round((cy - 1) * z), shut = asleepOrBlink(pose, frame);
  const mark = (x: number, y: number, c: Hex) => { const v = out.data[y * out.pw + x] ?? 0; if (v >>> 24 && bare.includes(((v & 255) << 16) | (v & 0xff00) | ((v >>> 16) & 255))) out.speck(x / DETAIL, y / DETAIL, c); };
  for (const [left, side] of [[Math.round((cx - 2) * z), -1], [Math.round((cx + 4) * z), 1]] as const) {
    if (shut) { for (let i = -1; i < 4; i++) mark(left + i, top + (i < 0 || i > 2 ? 2 : 3), EYE); continue; }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) mark(left + i, top + j, i === 0 && j < 2 ? GLINT : EYE);
    if (a.gender === 'nu') mark(side < 0 ? left - 1 : left + 3, top, EYE);
  }
  if (a.glasses !== undefined && pose !== 'sleep') for (const left of [Math.round((cx - 2) * z) - 2, Math.round((cx + 4) * z) - 2]) out.slab(left / DETAIL, (top - 1) / DETAIL, 3.5, 3.5, 1, null, a.glasses, 0.5);
  return { image: out, footX: (MID_X + 0.5) * FIT, footY: (FOOT_Y + 1) * FIT, scale: FIT };
}
