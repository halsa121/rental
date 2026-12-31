import { hairBack, hairBehind, hairFront } from './hair';
import type { Appearance } from './looks';
import { EYE, GLINT, HAIR, SKIN, WHITE, cloth, flat, tone, tube, weave, type Skin } from './materials';
import { DETAIL, Px, finePx, mixHex, smoothDouble, type Fill, type Hex, type Ramp } from './px';
import { sealGaps } from './seal';
import { details, plaidFill, sockEdge, type CostumeId } from './trang-phuc';
import { INDOOR, wearBehind, wearOver, wornId, type Worn } from './phu-kien';

/**
 * Người thuê trọ: đầu to, mắt hạt đậu, viền theo màu chất liệu, luôn nhìn chếch sang phải (quay trái thì lật hình).
 * Nét thân, mặt, tay chân lấy từ bộ vẽ nhân vật của repo halsa121/school để đúng mẫu chủ dự án chọn.
 */
export const CHAR_W = 44, CHAR_H = 70, MID_X = 21, FOOT_Y = 67;
/** Từ hông tới đất, và từ cổ tới hông. Đầu chiếm chừng bốn phần mười chiều cao, theo bảng mẫu của chủ dự án. */
const LEG = 15, TRUNK = 16;

export type TopKind = 'so-mi' | 'thun' | 'ba-lo' | 'do-bo' | 'hoodie' | 'tron' | 'soc' | 'caro' | 'khoac' | 'gile' | 'ao-dai' | 'bo';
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
  /** Bộ đồ trong bảng mẫu, đi với `top: 'bo'`. Lấy qua `wear` ở trang-phuc.ts. */
  costume?: CostumeId;
  /** Áo rộng thêm mỗi bên. */
  loose?: number;
  /** Viền cổ tay hoặc gấu tay áo; sọc dọc ống quần. */
  cuff?: Hex;
  stripe?: Hex;
  /** Đồ len, đồ chần bông: mặt vải có hạt. */
  knit?: boolean;
  /** Áo dài: thân áo buông liền tới gần gót. */
  gown?: boolean;
  /** Hai màu kẻ của váy ca rô. */
  plaid?: readonly [Hex, Hex];
  /** Tất, và quần tất dày dưới chân váy. */
  socks?: Ramp;
  tights?: Ramp;
}
/**
 * Vóc người theo lứa tuổi: cả đầu lẫn mình đều nhỏ lại, nên trẻ em không còn mang cái đầu của người lớn.
 * So với người lớn, bé 2-3 tuổi cao chừng một nửa, 4-6 tuổi sáu phần, 7-12 tuổi bảy tám phần, 13-17 tuổi chín phần.
 */
export type Stature = 'be' | 'mau-giao' | 'tieu-hoc' | 'thieu-nien';
export interface Person extends Appearance {
  outfit: Outfit;
  /** Cao thêm (người lớn) hoặc thấp đi mấy điểm. */
  rise?: number;
  /** Người lớn tuổi: đầu hơi chúi về trước. */
  old?: boolean;
  glasses?: Hex;
  /** Trẻ em: chân, thân ngắn và vai hẹp hơn. */
  child?: boolean;
  /** Vóc người theo lứa tuổi, xem `FITS`; không ghi là người lớn. */
  size?: Stature;
  worn?: readonly Worn[];
  /** Em bé quấn khăn màu này, chưa biết đi. */
  baby?: Hex;
}
/**
 * `up` là bước lên nhìn từ sau lưng, `down` là bước xuống nhìn từ phía trước. `ride` và `bike` ngồi trên xe máy, xe đạp.
 * `hold` là đi mà hai tay bê đồ, món đồ là hình riêng. `work` đứng làm ở bếp hoặc máy giặt, `hang` phơi đồ, `desk` ngồi ghế: cả ba nhìn từ sau lưng.
 * `study` ngồi xếp bằng đọc sách, `talk` trò chuyện, `lie` nằm gối đắp chăn (dựng đứng, game tự xoay hoặc cắt ở mép chăn).
 */
export type Pose = 'idle' | 'walk' | 'sleep' | 'up' | 'down' | 'sit' | 'ride' | 'bike' | 'hold' | 'work' | 'hang' | 'desk' | 'study' | 'talk' | 'lie';
export const POSES: Record<Pose, { count: number; fps: number }> = {
  idle: { count: 8, fps: 3 }, walk: { count: 8, fps: 10 }, sleep: { count: 4, fps: 1 }, up: { count: 8, fps: 10 }, down: { count: 8, fps: 10 }, sit: { count: 4, fps: 2 },
  ride: { count: 4, fps: 12 }, bike: { count: 8, fps: 10 },
  hold: { count: 8, fps: 10 }, work: { count: 4, fps: 4 }, hang: { count: 4, fps: 2 }, desk: { count: 4, fps: 4 }, study: { count: 4, fps: 1 }, talk: { count: 4, fps: 3 }, lie: { count: 4, fps: 1 },
};
/** Các tư thế có trong dải hình của mỗi người, theo đúng thứ tự này. */
export const STRIP_POSES = ['idle', 'walk', 'up', 'down', 'sit', 'hold', 'work', 'hang', 'desk', 'study', 'talk', 'lie'] as const satisfies readonly Pose[];

function face(px: Px, skin: Skin, cx: number, cy: number, blink: boolean, lash: boolean, eyes: boolean): void {
  px.part(skin.line, (p) => {
    p.poly([[cx - 5, cy - 7], [cx + 4, cy - 7], [cx + 7, cy - 4], [cx + 7, cy + 3], [cx + 5, cy + 5], [cx + 3, cy + 6], [cx - 2, cy + 6], [cx - 5, cy + 4]],
      (x, y) => (x >= cx + 6 || y >= cy + 5 || (y >= cy + 4 && x >= cx + 4) ? skin.base : skin.light));
  });
  px.part(skin.line, (p) => { p.rect(cx - 8, cy - 1, 2, 4, skin.base); p.dot(cx - 7, cy + 1, skin.deep); });
  const l = cx - 3, r = cx + 3;
  // Không có `eyes` thì fitPerson tự vẽ mắt và má hồng ở lưới mịn
  if (eyes) { px.rect(l - 1, cy + 2, 2, 1, skin.blush); px.rect(r + 2, cy + 2, 2, 1, skin.blush); }
  if (!eyes) { /* vẽ sau */ }
  else if (blink) for (const x of [l, r]) px.rect(x, cy + 1, 3, 1, EYE);
  else for (const [x, side] of [[l, -1], [r, 1]] as const) {
    px.rect(x + 1, cy - 1, 2, 3, EYE); px.dot(x + 1, cy - 1, GLINT);
    if (lash) px.dot(side < 0 ? x : x + 3, cy - 1, EYE);
  }
  px.rect(cx, cy + 4, 2, 1, mixHex(skin.mouth, skin.light, 0.3));
}

const sleeveOf = (o: Outfit): Ramp => o.sleeveColor ?? o.topColor;

function arm(px: Px, o: Outfit, skin: Skin, sx: number, sy: number, hx: number, hy: number, bend: number, far: boolean): void {
  const ex = (sx + hx) / 2 + bend, ey = (sy + hy) / 2 + 1, sleeve = sleeveOf(o), pale = sleeve === WHITE ? 0.9 : 0, { loose = 0, cuff } = o;
  const fill = o.knit ? weave(sleeve, sx, sy, 3, (x) => (far ? 2.4 : 3.6) - (x > (sx + hx) / 2 + 1 ? 0.8 : 0) + pale) : flat(sleeve, (x, y) => (far ? 3.4 : 4.4) + pale - (x > (sx + ex) / 2 + 1.4 ? 1 : 0) - (y > ey ? 0.4 : 0));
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
      tube(p, sx, sy, 4 + loose, ex, ey, 4 + loose, fill); tube(p, ex, ey, 4 + loose, wx, wy, 5, fill);
      if (cuff !== undefined) tube(p, wx - (wx - ex) * 0.12, wy - (wy - ey) * 0.12, 4, wx, wy, 4, cuff);
    } else {
      const wx = sx + (ex - sx) * 0.85, wy = sy + (ey - sy) * 0.85;
      tube(p, sx, sy, 4, wx, wy, 5 + loose, fill);
      tube(p, wx, wy, 5, wx, wy + 0.4, 5, o.top === 'do-bo' ? (o.accent as Hex) : cuff ?? tone(sleeve, sleeve === WHITE ? 3 : 2.4));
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
    return (far ? 2.8 : 3.6) + (u === 0 ? 1.2 : u <= -2 ? -0.7 : u >= 2 ? -1.3 : 0) - (k > 0.46 && k < 0.56 && u < 0 ? 0.9 : 0) - (k > 0.95 ? 1 : 0) + (c === WHITE ? 1.2 : 0);
  });
  if (o.bottom === 'dai') {
    px.part(c[0] as Hex, (p) => { tube(p, hipX, hipY, 5, kneeX, kneeY, 5, fill); tube(p, kneeX, kneeY, 5, footX - 0.4, footY - 4, 5.5, fill); });
    if (o.stripe !== undefined && !far) px.path([[hipX - 2, hipY + 2], [kneeX - 2, kneeY], [footX - 2.6, footY - 4]], o.stripe);
    return;
  }
  const { tights, socks } = o;
  if (tights) {
    const knit: Fill = (x) => tone(tights, (far ? 2.6 : 3.4) + (x > kneeX ? -0.8 : 0.4));
    px.part(tights[0] as Hex, (p) => { tube(p, hipX, hipY, 4, kneeX, kneeY, 4, knit); tube(p, kneeX, kneeY, 4, footX - 0.4, footY - 4, 3, knit); });
    return;
  }
  const flesh = (at: number): Fill => (u) => (u > at + 0.6 ? skin.shade : skin.base);
  px.part(skin.line, (p) => { tube(p, hipX, hipY, 4, kneeX, kneeY, 4, flesh(kneeX)); tube(p, kneeX, kneeY, 4, footX - 0.4, footY - 3, 3, flesh(footX)); });
  if (socks) {
    // Tất kéo tới giữa bắp chân, có một khoanh cổ tất
    const up = o.bottom === 'ngan' ? 0.4 : 0.6, x = kneeX + (footX - kneeX) * up, y = kneeY + (footY - 4 - kneeY) * up;
    px.part(sockEdge(socks, skin), (p) => tube(p, x, y, 3.2, footX - 0.4, footY - 3, 3.2, (_, v) => tone(socks, v < y + 1 ? (socks === WHITE ? 3.4 : 5) : socks === WHITE ? 5.4 : 3.6)));
  }
  if (o.bottom === 'ngan') px.part(c[0] as Hex, (p) => tube(p, hipX, hipY, 6, hipX + (kneeX - hipX) * 0.9, hipY + (kneeY - hipY) * 0.9, 7, fill));
}

function skirt(px: Px, c: Ramp, plaid: Outfit['plaid'], hx: number, hipY: number, swing: number, drop: number): void {
  const sw = swing * 1.6, wide = 7.2 + Math.abs(swing) * 1.4, hem = hipY + drop;
  const pleat = flat(c, (x, y) => { const u = ((Math.round(x - hx) % 4) + 4) % 4; return (u === 0 ? 1.4 : u === 1 ? 4.5 : u === 2 ? 3.9 : 3) - (y < hipY - 1 ? 0.6 : 0); });
  px.part(c[0] as Hex, (p) => p.poly([[hx - 4.6, hipY - 3], [hx + 5.6, hipY - 3], [hx + 6.6, hipY], [hx + wide + sw, hem - 1], [hx + wide - 1 + sw, hem], [hx - wide + 1 + sw, hem], [hx - wide + 0.4 + sw, hem - 1], [hx - 5.6, hipY]], plaid ? plaidFill(c, plaid, hx, hipY) : pleat));
}

/** Hoa văn dệt vào vải: kẻ ngang, ca rô. */
function printed(px: Px, o: Outfit, hx: number, neckY: number, low: number, x0: number, x1: number): void {
  const c = o.topColor, accent = o.accent ?? tone(c, 6);
  if (o.top === 'soc') for (let y = neckY + 3; y < low; y += 3) px.rect(x0 + 1, y, x1 - x0 - 1, 1, accent);
  if (o.top !== 'caro') return;
  for (let y = neckY + 3; y < low; y += 4) px.rect(x0 + 1, y, x1 - x0 - 1, 1, mixHex(accent, c[4] as Hex, 0.35));
  for (const d of [-3, 1, 5]) if (hx + d < x1) px.rect(hx + d, neckY + 2, 1, low - neckY - 2, mixHex(accent, c[4] as Hex, 0.35));
  for (let y = neckY + 3; y < low; y += 4) for (const d of [-3, 1, 5]) if (hx + d < x1) px.dot(hx + d, y, accent);
}

/** Tà áo dài: xẻ hai bên, buông tới dưới gối và đưa theo bước chân. */
function flaps(px: Px, c: Ramp, hx: number, hipY: number, swing: number): void {
  const fill = flat(c, (x) => (x > hx + 3 ? 3 : x < hx - 3 ? 3.4 : 4.6) + (c === WHITE ? 0.9 : 0));
  px.part(c[0] as Hex, (p) => p.poly([[hx - 5, hipY - 2], [hx + 6, hipY - 2], [hx + 6 + swing * 1.4, hipY + 8], [hx - 5 + swing * 1.4, hipY + 8]], fill));
}

function torso(px: Px, o: Outfit, skin: Skin, hx: number, neckY: number, hipY: number, back: boolean, slim: number, girl: boolean, tail: number | null): void {
  const c = o.topColor, { loose = 0 } = o, x0 = hx - 5 + slim - loose, x1 = hx + 6 - slim + loose, white = c === WHITE ? 0.9 : 0, waist = Math.round(hipY - neckY);
  const cloth = o.knit ? weave(c, hx, neckY, 5, (x, y) => 3.4 + white - (x - hx) * 0.16 - Math.max(0, y - neckY - 8) * 0.12) : flat(c, (x, y) => {
    const u = Math.round(hx - x), v = Math.round(y - neckY);
    const crease = (u === -2 && v >= waist - 5 && v <= waist - 3) || (u === -1 && v === waist - 2) || (u === 4 && v >= waist - 3 && v <= waist - 1);
    return 4 + white * 1.3 - (u <= -5 ? 1.4 : u === -4 ? 0.7 : u >= 6 ? 0.8 : 0) + (u >= 2 && u <= 4 && v < 8 ? 0.7 : 0) - (crease ? 1 : 0);
  });
  const low = o.tucked ? hipY : hipY + 2;
  if (o.gown && tail !== null) {
    // Chít eo; từ eo xuống xẻ tà nên thấy ống quần lụa hai bên, vạt trước có một nếp sáng
    const hem = FOOT_Y - 6;
    px.part(c[0] as Hex, (p) => p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1 - 0.4, neckY + 3], [x1 - 1.8, hipY - 4], [x1 - 0.6, hipY], [x1 - 2 + tail, hem], [x1 - 3 + tail, hem + 1], [x0 + 3 + tail, hem + 1], [x0 + 2 + tail, hem], [x0 + 0.6, hipY], [x0 + 1.8, hipY - 4], [x0 + 0.4, neckY + 3]], cloth));
    if (!back) px.path([[hx + 1, hipY], [hx + 1 + tail * 0.5, hipY + 4], [hx + 1 + tail, hem - 1]], tone(c, c === WHITE ? 6 : 5.2));
  } else px.part(c[0] as Hex, (p) => p.poly([[x0 + 1, neckY], [x1 - 1, neckY], [x1, neckY + 2], [x1 - (o.tucked ? 0.4 : 0), low - 1], [x1 - 1, low], [x0 + 1, low], [x0 + (o.tucked ? 0.4 : 0), low - 1], [x0, neckY + 2]], cloth));

  if (o.top === 'bo') {
    details(px, { o, skin, girl, hx, neckY, hipY, x0, x1, back });
    if (o.tucked && o.bottom !== 'vay') { px.rect(hx - 5, hipY, 11, 1, 0x2a211f); if (!back) px.rect(hx, hipY, 2, 1, 0xd8c48c); }
    return;
  }
  printed(px, o, hx, neckY, low, x0, x1);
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
  const stripes = () => { for (const y of [neckY + 6, neckY + 10]) if (y < low) px.rect(x0 + 1, y, x1 - x0 - 1, 1, 0xf6f0c4); };
  if (back) {
    // Sau lưng không có cổ, khuy hay hình in, chỉ thấy đường chân cổ.
    px.rect(hx - 1, neckY, 4, 1, o.top === 'ba-lo' ? skin.shade : under);
    if (o.top === 'gile') stripes();
    if (o.top === 'hoodie') px.poly([[hx - 4, neckY], [hx + 5, neckY], [hx + 3, neckY + 4], [hx - 2, neckY + 4]], tone(c, 2));
    if (o.top === 'do-bo') for (const [x, y] of [[-3, 6], [4, 5], [0, 10]] as const) for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) px.dot(hx + x + dx, neckY + y + dy, accent);
    if (o.tucked) px.rect(hx - 5, hipY, 11, 1, 0x2a211f);
    return;
  }
  switch (o.top) {
    case 'tron': case 'soc': round(tone(c, 6)); break;
    case 'caro': placket(); collar(tone(c, 6)); break;
    case 'khoac':
      // Áo khoác mở, lộ áo thun bên trong.
      px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 3, low - 1], [hx, low - 1]], accent); round(mixHex(accent, 0xffffff, 0.3));
      px.rect(hx - 1, neckY + 2, 1, low - neckY - 2, under); px.rect(hx + 4, neckY + 2, 1, low - neckY - 2, under);
      break;
    case 'gile': px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 4]], tone(sleeveOf(o), 5)); px.rect(hx + 1, neckY + 4, 1, low - neckY - 4, under); stripes(); break;
    case 'ao-dai': px.part(under, (p) => p.rect(hx - 1, neckY - 1, 4, 2, tone(c, 5))); px.path([[hx + 1, neckY + 2], [hx + 4, neckY + 4], [hx + 5, neckY + 7]], under); break;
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

/** Đồ mặc sát thân, nằm dưới tóc và tay. */
const coated = (w: Worn): boolean => ['ao_chong_nang', 'no_co', 'ca_vat', 'the_deo', 'huy_hieu', 'bang_ten'].includes(wornId(w));
const BACK: readonly Pose[] = ['up', 'work', 'hang', 'desk'];
const asleepOrBlink = (pose: Pose, frame: number): boolean => pose === 'sleep' || pose === 'lie' || (pose === 'study' && frame === 3) || (pose === 'idle' && frame === POSES.idle.count - 1);
const legOf = (a: Person): number => (a.child ? 9 : LEG) + (a.rise ?? 0);
const trunkOf = (a: Person): number => (a.child ? 11 : TRUNK);
/** Hông cách bàn chân bao nhiêu khi ngồi: ghế thấp, yên xe máy, yên xe đạp. */
/** Ghế của trẻ em thấp hơn để chân chạm đất. */
const seatOf = (a: Person, pose: Pose): number | undefined => (a.child && (pose === 'sit' || pose === 'desk') ? 10 : SEAT[pose]);
/** Nằm thì cằm cách bàn chân 20,8 đơn vị cảnh, khớp với `CHIN` ở phong.ts. */
const CHIN_UP = 20.8;
const SEAT: Partial<Record<Pose, number>> = { sit: 14, ride: 14, bike: 24, desk: 14, study: 5 };
/** Tâm khuôn mặt trong khung hình. Nằm ngủ thì ai cũng có cằm ở cùng một chỗ, để mép chăn khớp với giường. */
function headAt(a: Person, pose: Pose, frame: number): readonly [number, number] {
  const t = (frame / POSES[pose].count) * Math.PI * 2, stepping = pose === 'walk' || pose === 'hold' || pose === 'up' || pose === 'down';
  const bob = stepping ? Math.round(Math.abs(Math.cos(t))) - 1 : pose === 'ride' ? frame % 2 : pose === 'bike' ? 0 : frame % 4 >= 2 ? 1 : 0;
  const body = pose === 'lie' ? CHIN_UP / fitOf(a) - 1 : (seatOf(a, pose) ?? legOf(a)) + trunkOf(a);
  return [MID_X + (a.old || pose === 'bike' || pose === 'study' ? 1 : 0), FOOT_Y - body + bob - 7];
}

/** Đùi đưa ra trước rồi cẳng chân thả xuống: ngồi ghế hoặc ngồi xe máy. */
function bentLeg(px: Px, o: Outfit, skin: Skin, hx: number, hipY: number, ahead: number, far: boolean): void {
  const c = o.bottomColor, knee = hx + 7 + ahead, long = o.bottom === 'dai', cover = flat(c, (_, y) => (far ? 2.6 : 4.4) - (y > hipY + 3 ? 0.9 : 0)), flesh: Fill = (x) => (far || x > knee ? skin.shade : skin.base);
  shoe(px, o, skin, knee - 2, FOOT_Y);
  px.part(long ? (c[0] as Hex) : skin.line, (p) => tube(p, knee, hipY + 1, long ? 5 : 4, knee, FOOT_Y - 4, long ? 5.5 : 3.2, long ? cover : flesh));
  px.part(c[0] as Hex, (p) => tube(p, hx - 3, hipY + 1, 5, knee, hipY + 1, 5, cover));
}

/** Màu vải của tấm áo đang phơi và của chăn. */
const QUILT = cloth(0xe7a3ae), LINEN = cloth(0x8fc0dc), BOOK = cloth(0xc8574c);

/** Gối và chăn cho tư thế nằm: chăn che từ cằm trở xuống. */
function bedding(px: Px, hx: number, chin: number, over: boolean): void {
  if (!over) { px.part(LINEN[1] as Hex, (p) => p.poly([[hx - 11, chin - 14], [hx + 12, chin - 14], [hx + 13, chin - 12], [hx + 13, chin + 2], [hx - 12, chin + 2], [hx - 12, chin - 12]], (x, y) => tone(LINEN, x < hx - 9 || y < chin - 12 ? 6 : x > hx + 10 ? 3 : 5))); return; }
  px.part(QUILT[0] as Hex, (p) => p.poly([[hx - 11, chin], [hx + 12, chin], [hx + 13, chin + 2], [hx + 13, FOOT_Y], [hx + 12, FOOT_Y + 1], [hx - 11, FOOT_Y + 1], [hx - 12, FOOT_Y], [hx - 12, chin + 2]], (x, y) => {
    if (y < chin + 3) return 0xf6ecd8;
    const u = x - hx, dot = (((Math.round(u) + (Math.floor((y - chin) / 5) % 2) * 3) % 7) + 7) % 7 === 0 && Math.round(y - chin) % 5 === 0;
    return dot ? 0xfff4ee : tone(QUILT, u < -8 ? 3 : u < -2 ? 5 : u > 8 ? 2 : u > 4 ? 3 : 4);
  }));
}

/** Mi mắt và tròng mắt nâu. */
const LASH = 0x130c10, IRIS = 0x3c2624;

/** Áo ướt căng giữa hai tay, ở phía bên kia người. */
function wetShirt(px: Px, x: number, top: number): void {
  px.part(LINEN[0] as Hex, (p) => p.poly([[x - 5, top], [x + 6, top], [x + 11, top + 3], [x + 9, top + 7], [x + 6, top + 6], [x + 6, top + 15], [x - 5, top + 15], [x - 5, top + 6], [x - 8, top + 7], [x - 10, top + 3]], (i, j) => tone(LINEN, i < x - 2 ? 6 : i > x + 4 ? 3 : j > top + 12 ? 4 : 5)));
}

/** Ngồi xếp bằng: hai đầu gối xoè ngang, bàn chân thu vào trong. */
function crossLegged(px: Px, o: Outfit, skin: Skin, hx: number): void {
  const c = o.bottomColor, long = o.bottom === 'dai', y = FOOT_Y - 2;
  const fill = flat(c, (_, j) => (j > y ? 2.6 : 4.4)), flesh: Fill = (_, j) => (j > y ? skin.shade : skin.base);
  const edge = long ? (c[0] as Hex) : skin.line, skinned = long ? fill : flesh;
  px.part(edge, (p) => { tube(p, hx - 2, y - 3, 5, hx - 9, y - 1, 5, skinned); tube(p, hx + 3, y - 3, 5, hx + 10, y - 1, 5, skinned); });
  // Cẳng chân bắt chéo, bàn chân thò ra hai bên
  for (const side of [1, -1]) {
    px.part(edge, (p) => tube(p, hx + 0.5 + side * 9, y, 4, hx + 0.5 - side * 3, y + 1, 4, skinned));
    px.part(skin.line, (p) => p.rect(hx + 0.5 - side * 5 - 1.5, y, 4, 3, (_, j) => (j > y + 1 ? skin.shade : skin.base)));
  }
  if (!long) px.part(c[0] as Hex, (p) => p.poly([[hx - 6, y - 5], [hx + 7, y - 5], [hx + 8, y - 1], [hx - 7, y - 1]], fill));
}
function openBook(px: Px, x: number, y: number, turning: boolean): void {
  px.part(BOOK[0] as Hex, (p) => { p.poly([[x - 7, y - 4], [x, y - 2], [x, y + 3], [x - 7, y + 1]], tone(BOOK, 5)); p.poly([[x + 1, y - 2], [x + 8, y - 4], [x + 8, y + 1], [x + 1, y + 3]], tone(BOOK, 3)); });
  px.path([[x - 6, y - 4], [x, y - 3], [x + 7, y - 4]], 0xfaf3e2);
  if (turning) px.path([[x + 1, y - 3], [x + 3, y - 7]], 0xfaf3e2);
}

/** Hông và gấu quần nhìn từ sau lưng khi ngồi ghế. */
function seatedBack(px: Px, o: Outfit, skin: Skin, hx: number, hipY: number): void {
  for (const x of [hx - 6, hx + 1]) shoe(px, o, skin, x, FOOT_Y);
  const c = o.bottomColor;
  px.part(o.bottom === 'dai' ? (c[0] as Hex) : skin.line, (p) => { for (const x of [hx - 3, hx + 4]) tube(p, x, hipY + 3, 4, x, FOOT_Y - 4, 4, o.bottom === 'dai' ? flat(c, () => 2.6) : skin.shade); });
  px.part(c[0] as Hex, (p) => p.poly([[hx - 6, hipY - 1], [hx + 7, hipY - 1], [hx + 8, hipY + 4], [hx + 6, hipY + 6], [hx - 5, hipY + 6], [hx - 7, hipY + 4]], flat(c, (x, y) => 4 - (x > hx + 4 ? 1 : 0) - (y > hipY + 4 ? 1.4 : 0))));
}

export function paintPerson(a: Person, pose: Pose, frame: number, eyes = true): Px {
  const px = new Px(CHAR_W, CHAR_H), o = a.outfit, skin = SKIN[a.skin], hair = HAIR[a.hairColor];
  const seed = a.hairStyle.length * 7 + a.fringe.length * 2 + a.skin.length * 3 + a.hairColor.length;
  const back = BACK.includes(pose), stepping = pose === 'up' || pose === 'down', moving = pose === 'walk' || pose === 'hold', { count } = POSES[pose], t = (frame / count) * Math.PI * 2;
  const swing = moving ? Math.sin(t) : 0, trail = moving ? Math.sin(t - (Math.PI * 2) / count) : 0;
  // Đứng yên: hai nhịp thở trong một vòng, chớp mắt ở frame cuối.
  const [headX, headY] = headAt(a, pose, frame), hx = MID_X, hipY = FOOT_Y - (seatOf(a, pose) ?? legOf(a)), neckY = headY + 7, reach = trunkOf(a), slim = a.child ? 1 : 0;
  const sway = Math.round(-trail * 1.4 + (!moving && !stepping && frame % 4 === 1 ? -1 : 0)), shoulder = neckY + 2;
  const lift = (phase: number) => (moving ? Math.max(0, Math.cos(phase)) * 3 : stepping ? Math.max(0, Math.sin(phase)) * 4 : 0);
  /** Lên xuống bậc thì bàn tay nhấc theo chân. */
  const raise = (phase: number) => (stepping ? lift(phase) * 0.6 : 0);
  // Ở nhà thì bỏ mũ nón, ba lô, khẩu trang
  const at = { headX, headY, hx, neckY, hipY, back }, home = ['work', 'desk', 'study', 'lie'].includes(pose), worn = home ? (a.worn ?? []).filter((w) => INDOOR.has(wornId(w))) : (a.worn ?? []);
  if (pose === 'hang') wetShirt(px, hx, frame < 2 ? headY - 22 : headY - 25);
  if (pose === 'lie') bedding(px, hx, neckY, false);

  if (!back) { hairBehind(px, a, hair, headX, headY, sway, seed); for (const id of worn) wearBehind(px, id, at); }
  // Tay phía xa.
  if (pose === 'ride' || pose === 'bike') arm(px, o, skin, hx + 5, shoulder, hx + 12, neckY + 8, 0, true);
  else if (pose === 'sit') arm(px, o, skin, hx + 5, shoulder, hx + 8, neckY + reach - 3, 2, true);
  else if (pose === 'work' || pose === 'desk') {
    // Tay để phía trước nên từ sau chỉ thấy khuỷu; tay phải đảo chảo hoặc gõ phím
    const move = pose === 'work' ? Math.round(Math.cos(t) * 2) : 0, up = Math.round(Math.sin(t));
    arm(px, o, skin, hx - 5 + slim, shoulder, hx - 7, neckY + 6 - (pose === 'desk' ? up : 0), -3, true);
    arm(px, o, skin, hx + 6 - slim, shoulder, hx + (pose === 'work' ? 11 : 8) + move, neckY + 5 + up, 3, false);
  } else if (pose === 'hang' || pose === 'lie') { /* hang vẽ tay sau cùng, lie giấu tay trong chăn. */ }
  else if (pose === 'hold') arm(px, o, skin, hx + 5, shoulder, hx + 13, neckY + 9, 0, true);
  else if (pose === 'study') arm(px, o, skin, hx + 5, shoulder, hx + 9, hipY - 4, 2, true);
  else if (pose === 'talk') arm(px, o, skin, hx + 6 - slim, shoulder, hx + 12 + (frame % 2), neckY + [7, 3, 5, 2][frame]!, 1, true);
  else arm(px, o, skin, hx + 6 - slim, shoulder, hx + 8 - slim - swing * 4, neckY + reach - raise(t), 1, true);
  // Chân.
  if (pose === 'sit' || pose === 'ride') { if (pose === 'sit') bentLeg(px, o, skin, hx, hipY, 3, true); bentLeg(px, o, skin, hx, hipY, 0, false); }
  else if (pose === 'desk') seatedBack(px, o, skin, hx, hipY);
  else if (pose === 'study') crossLegged(px, o, skin, hx);
  else if (pose === 'lie') { /* Chân trong chăn. */ }
  else if (pose === 'bike') for (const [phase, far] of [[Math.PI, true], [0, false]] as const) leg(px, o, skin, hx - (far ? 2 : 3), hipY, hx + 2 + Math.cos(t + phase) * 4, FOOT_Y - 6 + Math.sin(t + phase) * 4, far);
  else {
    leg(px, o, skin, hx - 2 + slim, hipY, hx - 3 + slim - swing * 5, FOOT_Y - lift(t + Math.PI), false);
    leg(px, o, skin, hx + 3 - slim, hipY, hx + 4 - slim + swing * 5, FOOT_Y - lift(t), !stepping);
  }
  px.part(skin.line, (p) => p.rect(headX - 1, headY + 5, 4, 4, (x, y) => (y < headY + 7 ? skin.deep : x > headX + 1 ? skin.shade : skin.base)));
  const seated = SEAT[pose] !== undefined || pose === 'lie';
  const drop = a.child ? 6 : 8;
  if (o.bottom === 'vay' && !o.tucked && !seated) skirt(px, o.bottomColor, o.plaid, hx, hipY, swing, drop);
  if (o.top === 'ao-dai' && !seated) flaps(px, o.topColor, hx, hipY, moving ? -trail : 0);
  torso(px, o, skin, hx, neckY, hipY, back, slim, a.gender === 'nu', seated ? null : moving ? trail * 2.2 : 0);
  if (o.bottom === 'vay' && o.tucked && !seated) skirt(px, o.bottomColor, o.plaid, hx, hipY, swing, drop);
  for (const id of worn) if (coated(id)) wearOver(px, id, at);
  if (back) hairBack(px, a, hair, skin, headX, headY, sway, seed);
  else {
    face(px, skin, headX, headY, asleepOrBlink(pose, frame), a.gender === 'nu', eyes);
    if (pose === 'talk' && frame % 2) px.rect(headX, headY + 3, 2, 2, skin.mouth);
    hairFront(px, a, hair, skin, headX, headY, sway, seed);
  }
  // Tay phía gần.
  if (pose === 'ride' || pose === 'bike') arm(px, o, skin, hx - 5, shoulder, hx + 10, neckY + 9, -1, false);
  else if (pose === 'sit') arm(px, o, skin, hx - 5, shoulder, hx + 3, neckY + reach - 2, -2, false);
  else if (pose === 'hold') arm(px, o, skin, hx - 5, shoulder, hx + 9, neckY + 10, -1, false);
  else if (pose === 'study') { openBook(px, hx + 3, hipY - 4, frame === 2); arm(px, o, skin, hx - 5, shoulder, hx - 3, hipY - 3, -3, false); }
  else if (pose === 'hang') for (const side of [-1, 1]) arm(px, o, skin, hx + 0.5 + side * (5.5 - slim), shoulder, hx + 0.5 + side * 9, headY - (frame < 2 ? 14 : 17), side * 3, side > 0);
  else if (pose === 'work' || pose === 'desk') { /* Đã vẽ phía trước thân. */ }
  else if (pose === 'lie') bedding(px, hx, neckY, true);
  else arm(px, o, skin, hx - 6 + slim, shoulder, hx - 8 + slim + swing * 4, neckY + reach - raise(t + Math.PI), -1, false);
  if (eyes && a.glasses !== undefined && pose !== 'sleep' && pose !== 'lie' && !back) glasses(px, headX, headY, a.glasses);
  // Quạt chỉ phe phẩy lúc đứng yên, trò chuyện; áo khoác đã vẽ trước tay và tóc
  if (pose !== 'sleep') for (const id of worn) if (!coated(id) && (wornId(id) !== 'quat_nhua' || pose === 'idle')) wearOver(px, id, at);
  sealGaps(px);
  sunlitRim(px);
  return px;
}

/** Cỡ của xe, gánh hàng và khung hình. */
export const FIT = 0.8;
/** Người lớn thu nhỏ để nằm vừa giường, đi lọt cửa; các lứa nhỏ hơn thu thêm. Hình ra ở lưới mịn như phòng. */
const GROWN = 0.76, FITS: Record<Stature, number> = { be: 0.48, 'mau-giao': 0.57, 'tieu-hoc': 0.66, 'thieu-nien': 0.72 };
const fitOf = (a: Person): number => (a.size ? FITS[a.size] : GROWN);
/** Hình đã sẵn sàng đặt vào phòng; `footX`, `footY` là điểm giữa hai bàn chân, tính theo đơn vị cảnh. */
export interface Figure { image: Px; footX: number; footY: number; scale: number }
export const fullSize = (image: Px): Figure => ({ image, footX: MID_X + 0.5, footY: FOOT_Y + 1, scale: 1 });

/** Thu hình: phóng có vuốt bậc thang rồi lấy màu chiếm đa số ở mỗi ô, nên không sinh màu mới. Khung luôn cỡ người lớn, bàn chân ở nguyên một chỗ. */
export function shrink(src: Px, fit = FIT): Px {
  let big = src;
  while (big.k < 8) big = smoothDouble(big);
  const step = big.k / (fit * DETAIL), n = Math.floor(step), out = new Px(Math.ceil(src.w * FIT), Math.ceil(src.h * FIT), DETAIL), [left, top] = inset(fit);
  for (let y = 0; y + top < out.ph; y++) for (let x = 0; x + left < out.pw; x++) {
    const votes = new Map<number, number>(), X0 = Math.round(x * step), Y0 = Math.round(y * step);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const X = X0 + i, Y = Y0 + j, v = X < big.pw && Y < big.ph ? (big.data[Y * big.pw + X] as number) : 0;
      votes.set(v, (votes.get(v) ?? 0) + 1);
    }
    let best = 0, most = 0;
    for (const [v, count] of votes) if (count > most) { best = v; most = count; }
    // Bóng đổ nửa trong suốt vẫn giữ độ trong.
    if (best >>> 24) out.veil((x + left) / DETAIL, (y + top) / DETAIL, ((best & 255) << 16) | (best & 0xff00) | ((best >>> 16) & 255), (best >>> 24) / 255);
  }
  return out;
}
/** Người nhỏ đặt lệch vào khung bấy nhiêu điểm ảnh để bàn chân trùng chỗ với người lớn. */
const inset = (fit: number): readonly [number, number] => [Math.round((MID_X + 0.5) * (FIT - fit) * DETAIL), Math.round((FOOT_Y + 1) * (FIT - fit) * DETAIL)];

/** Em bé quấn khăn, dài chừng một phần ba người lớn. Vẽ thẳng ở lưới mịn vì mặt chỉ rộng vài điểm ảnh. Tư thế nào cũng nằm gọn trong khăn. */
function paintBaby(a: Person, color: Hex, pose: Pose, frame: number): Px {
  const px = finePx(Math.ceil(CHAR_W * FIT), Math.ceil(CHAR_H * FIT)), skin = SKIN[a.skin], c = cloth(color), x = (MID_X + 0.5) * FIT, foot = (FOOT_Y + 1) * FIT;
  const shut = asleepOrBlink(pose, frame), y = foot - 11 + (pose !== 'lie' && frame % 4 >= 2 ? 0.5 : 0), dot = (i: number, j: number, hue: Hex) => px.speck(x + i / DETAIL, y + j / DETAIL, hue);
  // Khăn bọc thân, thuôn dần xuống chân, mép khăn vắt chéo
  px.part(c[0] as Hex, (p) => p.polyFine([[x - 3, y + 1.5], [x + 3, y + 1.5], [x + 4, y + 4], [x + 3.4, foot - 2], [x + 1.6, foot], [x - 1.6, foot], [x - 3.4, foot - 2], [x - 4, y + 4]], (i, j) => tone(c, i < x - 2 ? 5 : i > x + 2 ? 2.6 : (j - y) % 3 < 0.5 ? 5 : 4)));
  px.path([[x - 3, y + 4], [x, y + 6], [x + 3, y + 7]], tone(c, 2));
  px.part(c[0] as Hex, (p) => p.ellipse(x, y, 3.9, 3.7, (i, j) => tone(c, i < x - 2 || j < y - 2.4 ? 6 : i > x + 2.4 ? 3 : 5)));
  px.part(mixHex(skin.line, skin.shade, 0.5), (p) => p.ellipse(x, y + 0.3, 2.5, 2.4, (i, j) => (i > x + 1.5 || j > y + 2 ? skin.base : skin.light)));
  for (const i of [-1, 0, 1]) dot(i, -4, tone(HAIR[a.hairColor], 3));
  for (const i of [-3, 2]) if (shut) { dot(i, 1, EYE); dot(i + 1, 1, EYE); } else { dot(i + (i < 0 ? 1 : 0), 0, EYE); dot(i + (i < 0 ? 1 : 0), 1, EYE); }
  dot(-4, 2, skin.blush); dot(3, 2, skin.blush); dot(-1, 3, skin.mouth); dot(0, 3, skin.mouth);
  return px;
}

export function fitPerson(a: Person, pose: Pose, frame: number): Figure {
  const at = { footX: (MID_X + 0.5) * FIT, footY: (FOOT_Y + 1) * FIT, scale: FIT };
  if (a.baby !== undefined) return { image: paintBaby(a, a.baby, pose, frame), ...at };
  const fit = fitOf(a), out = shrink(paintPerson(a, pose, frame, false), fit);
  if (BACK.includes(pose)) return { image: out, ...at };
  // Mắt vẽ lại ở lưới mịn cho hai bên bằng nhau; chỗ tóc mái che thì bỏ qua.
  const [cx, cy] = headAt(a, pose, frame), [dx, dy] = inset(fit), skin = SKIN[a.skin], bare = [skin.light, skin.base, skin.shade, skin.blush], z = fit * DETAIL, top = dy + Math.round((cy - 1) * z), shut = asleepOrBlink(pose, frame);
  // Mắt theo bảng mẫu: mi trên đậm chạy hết bề ngang, tròng trắng ở phía ngoài, đốm sáng ở góc dưới, má hồng ngay bên dưới
  const wide = fit < 0.6 ? 3 : 4, tall = wide + 1, eyes = [[dx + Math.round((cx - 3) * z), -1], [dx + Math.round((cx + 3) * z), 1]] as const;
  const mark = (x: number, y: number, c: Hex) => { const v = out.data[y * out.pw + x] ?? 0; if (v >>> 24 && bare.includes(((v & 255) << 16) | (v & 0xff00) | ((v >>> 16) & 255))) out.speck(x / DETAIL, y / DETAIL, c); };
  for (const [left, side] of eyes) for (let i = 0; i < wide; i++) {
    const x = left + i, out = side < 0 ? i : wide - 1 - i, near = side < 0 ? i === wide - 1 : i === wide - 2;
    mark(x, top + tall, skin.blush);
    if (shut) { mark(x, top + tall - 2, LASH); continue; }
    mark(x, top, LASH);
    for (let j = 1; j < tall; j++) mark(x, top + j, out === 0 ? GLINT : j === tall - 1 ? (near ? 0x7a6f72 : IRIS) : EYE);
    if (a.gender === 'nu' && out === 0) mark(side < 0 ? x - 1 : x + 1, top, LASH);
  }
  if (a.glasses !== undefined && pose !== 'sleep' && pose !== 'lie') for (const [left] of eyes) out.slab((left - 1) / DETAIL, (top - 1) / DETAIL, (wide + 2) / DETAIL, (tall + 2) / DETAIL, 0.5, null, a.glasses, 0.5);
  return { image: out, ...at };
}
