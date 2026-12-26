/**
 * Nhân vật tall-chibi 48x64, tách lớp: bóng chân, tóc sau, cơ thể, trang phục, mặt, tóc mái.
 * Viền sel-out 1px được thêm sau khi ghép lớp.
 */
import { cached, dot, ellipse, rect, type Ctx } from './pixel';

export type Dir = 'down' | 'up' | 'side';
export type Age = 'baby' | 'child' | 'teen' | 'adult' | 'elder';
export type Outfit = 'casual' | 'shipper' | 'collector' | 'raincoat';

export interface Look {
  seed: number;
  female: boolean;
  age: Age;
  outfit: Outfit;
}

export const ageBand = (age: number): Age =>
  age < 3 ? 'baby' : age < 12 ? 'child' : age < 18 ? 'teen' : age >= 60 ? 'elder' : 'adult';

const SKINS = [['#FBDCC0', '#EDBB9A', '#9C6552'], ['#F5CBA6', '#DEA580', '#8A5443'], ['#E7B08A', '#C98B69', '#7A4638']];
const HAIRS = [
  ['#5C4248', '#3F2D36', '#2D2029'], ['#7A4E3C', '#5A362E', '#3C2425'], ['#A8704A', '#7F4E36', '#55322A'],
  ['#4A4A66', '#33334C', '#232336'], ['#B5654F', '#8A4440', '#5A2C32'],
];
const GRAY = ['#D8D4CF', '#B3AEAC', '#868088'];
const SHIRTS = [
  ['#E0796A', '#C25450'], ['#7FA2BD', '#5B7C9B'], ['#F2CF6B', '#D9A640'], ['#8FBF6E', '#629453'],
  ['#F7F1E6', '#CBC4BA'], ['#A58BB0', '#7B6490'], ['#F4B9B4', '#D68A90'], ['#62A8A0', '#41807F'],
];
const PANTS = [['#56648A', '#3F4A6B'], ['#6E5A50', '#52423C'], ['#4F4F5C', '#3A3A45'], ['#8A8064', '#6B624C'], ['#6F86A8', '#506487']];

const h = (seed: number, salt: number) => {
  let t = Math.imul(seed ^ (salt * 0x9e3779b1), 0x85ebca6b);
  t ^= t >>> 13;
  t = Math.imul(t, 0xc2b2ae35);
  return (t ^ (t >>> 16)) >>> 0;
};

interface Body {
  skin: string[];
  hair: string[];
  shirt: string[];
  pants: string[];
  style: number;
  female: boolean;
  dress: boolean;
}

function bodyOf(l: Look): Body {
  const shirt =
    l.outfit === 'shipper' ? (h(l.seed, 9) % 2 ? ['#6FB95F', '#468C48'] : ['#F29A52', '#CC7034'])
    : l.outfit === 'collector' ? ['#F2A24E', '#C97A30']
    : SHIRTS[h(l.seed, 3) % SHIRTS.length];
  return {
    skin: SKINS[h(l.seed, 1) % SKINS.length],
    hair: l.age === 'elder' ? GRAY : HAIRS[h(l.seed, 2) % HAIRS.length],
    shirt,
    pants: PANTS[h(l.seed, 4) % PANTS.length],
    style: h(l.seed, 5) % 4,
    female: l.female,
    dress: l.female && l.outfit === 'casual' && h(l.seed, 6) % 3 === 0,
  };
}

const rows = (c: Ctx, y: number, spans: [number, number][], color: string) =>
  spans.forEach(([a, b], i) => rect(c, a, y + i, b - a, 1, color));

/** dịch đầu xuống cho trẻ em */
const headOffset = (age: Age) => (age === 'child' ? 10 : age === 'teen' ? 4 : age === 'elder' ? 2 : 0);

function backHair(c: Ctx, b: Body, dir: Dir, oy: number) {
  const [, m, d] = b.hair;
  if (b.female) {
    const len = b.style < 2 ? 25 : 14;
    const x0 = dir === 'side' ? 14 : 13;
    const x1 = dir === 'side' ? 28 : 35;
    rect(c, x0 + 1, 12 + oy, x1 - x0 - 2, len, d);
    rect(c, x0, 15 + oy, x1 - x0, len - 6, d);
    rect(c, x0 + 2, 14 + oy, 3, len - 4, m);
    if (b.style === 2) { rect(c, dir === 'side' ? 11 : 22, 4 + oy, 7, 5, m); rect(c, dir === 'side' ? 12 : 23, 3 + oy, 4, 1, m); }
  }
}

function legs(c: Ctx, b: Body, dir: Dir, f: number, age: Age) {
  const top = age === 'child' ? 49 : age === 'teen' ? 45 : 43;
  const [pl, pd] = b.pants;
  const shoe = '#4A3A3C';
  const skinLeg = b.dress;
  const col = skinLeg ? b.skin[0] : pl;
  const shade = skinLeg ? b.skin[1] : pd;
  const leg = (x: number, lift: number) => {
    const hgt = 60 - top - lift;
    rect(c, x, top, 5, hgt - 3, col);
    rect(c, x + 3, top, 2, hgt - 3, shade);
    rect(c, x, top + hgt - 3, 5, 3, shoe);
    dot(c, x + 1, top + hgt - 3, '#7A6160');
  };
  if (dir === 'side') {
    const stride = f === 1 ? 4 : f === 3 ? -4 : 0;
    leg(21 - stride, stride ? 1 : 0);
    leg(22 + stride, 0);
    if (stride) rect(c, stride > 0 ? 22 + stride + 5 : 22 + stride - 1, 58, 1, 2, shoe);
  } else {
    leg(18, f === 1 ? 2 : 0);
    leg(25, f === 3 ? 2 : 0);
    rect(c, 23, top, 2, 3, pd);
  }
}

function torso(c: Ctx, b: Body, dir: Dir, f: number, age: Age, outfit: Outfit, bob: number) {
  const top = (age === 'child' ? 37 : age === 'teen' ? 31 : age === 'elder' ? 30 : 28) + bob;
  const waist = (age === 'child' ? 50 : age === 'teen' ? 46 : 44) + bob;
  const [sl, sd] = b.shirt;
  const skin = b.skin[0];
  const swing = f === 1 ? 1 : f === 3 ? -1 : 0;
  // cổ
  rect(c, 22, top - 3, 4, 4, b.skin[1]);
  const x0 = dir === 'side' ? 20 : 18;
  const x1 = dir === 'side' ? 29 : 30;
  rect(c, x0 + 1, top, x1 - x0 - 2, 1, sl);
  rect(c, x0, top + 1, x1 - x0, waist - top - 1, sl);
  rect(c, x1 - 3, top + 1, 3, waist - top - 1, sd);
  rect(c, x0, waist - 2, x1 - x0, 1, sd);
  if (b.dress) {
    for (let i = 0; i < 7; i++) rect(c, x0 - (i >> 1), waist - 1 + i, x1 - x0 + (i >> 1) * 2, 1, i > 4 ? sd : sl);
  }
  if (dir === 'down' && !b.dress) { rect(c, 23, top, 2, 2, skin); dot(c, 24, top + 5, sd); dot(c, 24, top + 8, sd); }
  const arm = (x: number, dy: number) => {
    rect(c, x, top + 1 + dy, 3, 6, sl);
    rect(c, x + 2, top + 1 + dy, 1, 6, sd);
    rect(c, x, top + 7 + dy, 3, 7, skin);
    rect(c, x + 2, top + 7 + dy, 1, 7, b.skin[1]);
  };
  if (dir === 'side') arm(23 + swing * 3, 0);
  else { arm(x0 - 3, swing); arm(x1, -swing); }
  if (outfit === 'shipper') {
    rect(c, x0 + 1, top + 4, x1 - x0 - 2, 2, '#F7F1E6');
    if (dir === 'up') rect(c, 16, top + 2, 16, 14, '#8C4E40');
  }
  if (outfit === 'collector') rect(c, x0, top + 6, x1 - x0, 2, '#F2E0BC');
}

const HEAD: [number, number][] = [
  [20, 28], [18, 30], [17, 31], [16, 32], [15, 33], [15, 33], [15, 33], [15, 33], [15, 33], [15, 33],
  [15, 33], [15, 33], [15, 33], [15, 33], [16, 32], [16, 32], [17, 31], [19, 29], [21, 27],
];

function head(c: Ctx, b: Body, oy: number) {
  rows(c, 8 + oy, HEAD, b.skin[0]);
  rect(c, 21, 25 + oy, 6, 1, b.skin[1]);
  rect(c, 31, 14 + oy, 2, 8, b.skin[1]);
}

function face(c: Ctx, b: Body, dir: Dir, oy: number, blink: boolean) {
  if (dir === 'up') return;
  const eye = '#3A2A33';
  const blush = '#F0918A';
  const eyeAt = (x: number) => {
    if (blink) rect(c, x, 20 + oy, 3, 1, eye);
    else {
      rect(c, x, 17 + oy, 3, 1, b.skin[2]);
      rect(c, x, 18 + oy, 2, 4, eye);
      dot(c, x, 18 + oy, '#F7F1E6');
    }
    rect(c, x, 15 + oy, 3, 1, b.hair[1]);
  };
  if (dir === 'down') {
    eyeAt(18);
    eyeAt(27);
    rect(c, 17, 22 + oy, 3, 1, blush);
    rect(c, 29, 22 + oy, 3, 1, blush);
    rect(c, 23, 23 + oy, 2, 1, '#A9565A');
  } else {
    eyeAt(27);
    rect(c, 26, 22 + oy, 3, 1, blush);
    rect(c, 31, 23 + oy, 1, 1, '#A9565A');
    dot(c, 33, 20 + oy, b.skin[0]);
  }
}

function frontHair(c: Ctx, b: Body, dir: Dir, oy: number) {
  const [l, m, d] = b.hair;
  const cap: [number, number][] = [[20, 28], [17, 31], [15, 33], [14, 34], [14, 34], [14, 34]];
  rows(c, 5 + oy, cap, m);
  if (dir === 'up') {
    rows(c, 11 + oy, [[14, 34], [14, 34], [14, 34], [14, 34], [14, 34], [14, 34], [14, 34], [14, 34], [15, 33], [15, 33], [16, 32], [18, 30]], m);
    rect(c, 18, 9 + oy, 4, 10, l);
    rect(c, 29, 12 + oy, 3, 9, d);
    if (b.female && b.style === 3) rect(c, 21, 22 + oy, 6, 12, d);
    return;
  }
  if (dir === 'side') {
    rect(c, 14, 11 + oy, 9, 11, m);
    rect(c, 15, 22 + oy, 6, 2, d);
    rect(c, 22, 11 + oy, 12, 3, m);
    rect(c, 31, 14 + oy, 2, 2, m);
    rect(c, 22, 14 + oy, 2, 7, m);
    rect(c, 18, 7 + oy, 6, 2, l);
    return;
  }
  // chính diện
  if (b.style === 0) {
    rows(c, 11 + oy, [[14, 34], [14, 26], [14, 21], [14, 18]], m);
    rect(c, 29, 12 + oy, 5, 2, m);
  } else if (b.style === 1) {
    rows(c, 11 + oy, [[14, 34], [14, 34], [14, 34]], m);
    for (const x of [18, 23, 28]) dot(c, x, 14 + oy, m);
    rect(c, 16, 13 + oy, 16, 1, d);
  } else if (b.style === 2) {
    rows(c, 11 + oy, [[14, 34], [22, 34], [26, 34], [29, 34]], m);
    rect(c, 14, 12 + oy, 3, 4, m);
  } else {
    rows(c, 11 + oy, [[14, 34], [14, 23], [14, 19], [14, 17]], m);
    rows(c, 12 + oy, [[25, 34], [29, 34], [31, 34]], m);
  }
  const side = b.female ? 16 : 7;
  rect(c, 14, 14 + oy, 2, side, m);
  rect(c, 32, 14 + oy, 2, side, d);
  rect(c, 19, 7 + oy, 7, 1, l);
  rect(c, 17, 8 + oy, 5, 2, l);
  // lọn tóc tơ
  dot(c, 13, 17 + oy, m);
  dot(c, 34, 13 + oy, m);
  dot(c, 24, 4 + oy, m);
  dot(c, 25, 3 + oy, m);
}

function outline(c: Ctx, w: number, hgt: number, skinOutline: string, skin: string) {
  const img = c.getImageData(0, 0, w, hgt);
  const src = new Uint8ClampedArray(img.data);
  const parse = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const [sr, sg, sb] = parse(skin);
  const so = parse(skinOutline);
  const ink = parse('#3B2B2E');
  for (let y = 0; y < hgt; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= hgt) continue;
        const j = (ny * w + nx) * 4;
        if (!src[j + 3]) continue;
        const col = src[j] === sr && src[j + 1] === sg && src[j + 2] === sb ? so : ink;
        img.data.set([col[0], col[1], col[2], 255], i);
        break;
      }
    }
  c.putImageData(img, 0, 0);
}

function raincoat(c: Ctx, dir: Dir, age: Age) {
  const top = age === 'child' ? 36 : 27;
  const col = '#8CC4D0', dk = '#5F9AAE';
  for (let i = 0; i < 22 && top + i < 56; i++) {
    const hw = 8 + (i >> 2);
    rect(c, 24 - hw, top + i, hw * 2, 1, i % 9 === 8 ? dk : col);
    rect(c, 24 + hw - 3, top + i, 3, 1, dk);
  }
  const oy = headOffset(age);
  rows(c, 4 + oy, [[19, 29], [16, 32], [14, 34], [13, 35], [13, 35], [13, 35]], col);
  rect(c, 12, 10 + oy, 4, 15, col);
  rect(c, dir === 'side' ? 12 : 32, 10 + oy, 4, 15, dk);
  if (dir === 'up') rect(c, 13, 10 + oy, 22, 16, col);
}

/** Khung nhân vật 48x64. Chân ở (24, 60). */
export function characterFrame(l: Look, dir: Dir, f: number, blink = false): HTMLCanvasElement {
  const key = `ch|${l.seed}|${l.female}|${l.age}|${l.outfit}|${dir}|${f}|${blink}`;
  return cached(key, 48, 64, (c) => {
    const b = bodyOf(l);
    if (l.age === 'baby') {
      // em bé quấn khăn
      rect(c, 18, 49, 12, 11, b.shirt[0]);
      rect(c, 26, 49, 4, 11, b.shirt[1]);
      rows(c, 39, [[21, 27], [19, 29], [18, 30], [18, 30], [18, 30], [18, 30], [18, 30], [19, 29], [20, 28], [22, 26]], b.skin[0]);
      rect(c, 21, 38, 6, 2, b.hair[1]);
      dot(c, 24, 37, b.hair[1]);
      rect(c, 21, 44, 2, 2, '#3A2A33');
      rect(c, 26, 44, 2, 2, '#3A2A33');
      rect(c, 19, 46, 2, 1, '#F0918A');
      rect(c, 27, 46, 2, 1, '#F0918A');
      outline(c, 48, 64, b.skin[2], b.skin[0]);
      return;
    }
    const oy = headOffset(l.age);
    const bob = f === 1 || f === 3 ? -1 : 0;
    backHair(c, b, dir, oy + bob);
    legs(c, b, dir, f, l.age);
    torso(c, b, dir, f, l.age, l.outfit, bob);
    head(c, b, oy + bob);
    face(c, b, dir, oy + bob, blink);
    frontHair(c, b, dir, oy + bob);
    if (l.outfit === 'shipper') { rect(c, 15, 4 + oy, 18, 6, b.shirt[0]); rect(c, 14, 10 + oy, 20, 2, b.shirt[1]); }
    if (l.outfit === 'collector') { rect(c, 16, 4 + oy, 16, 5, '#E0AE46'); rect(c, 12, 9 + oy, 24, 2, '#B3812F'); }
    if (l.outfit === 'raincoat') raincoat(c, dir, l.age);
    outline(c, 48, 64, b.skin[2], b.skin[0]);
  });
}

export type Carry = 'basket' | 'bag' | 'box' | 'none';

export interface Pose {
  dir: Dir;
  frame: number;
  flip?: boolean;
  sit?: boolean;
  carry?: Carry;
  blink?: boolean;
}

/** Vẽ nhân vật với chân đặt tại (x, y) */
export function drawCharacter(c: Ctx, look: Look, x: number, y: number, pose: Pose) {
  x = Math.round(x);
  y = Math.round(y);
  ellipse(c, x, y, look.age === 'child' || look.age === 'baby' ? 7 : 10, 2, 'rgba(70,48,52,0.28)');
  const img = characterFrame(look, pose.dir, pose.frame, pose.blink);
  c.save();
  c.translate(x, y);
  if (pose.flip) c.scale(-1, 1);
  if (pose.sit) {
    // ngồi: giữ thân trên, hạ thấp và thu chân
    c.drawImage(img, 0, 0, 48, 47, -24, -52, 48, 47);
    c.drawImage(img, 0, 54, 48, 10, -24, -6, 48, 10);
  } else c.drawImage(img, -24, -60);
  c.restore();
  if (pose.carry === 'basket') {
    const bx = x - 8 + (pose.dir === 'side' ? (pose.flip ? -6 : 6) : 0);
    if (pose.dir !== 'up') {
      rect(c, bx, y - 30, 16, 10, '#6E4B36');
      rect(c, bx + 1, y - 29, 14, 8, '#C9955F');
      for (let i = 3; i < 14; i += 3) rect(c, bx + i, y - 28, 1, 7, '#A06E44');
      rect(c, bx + 2, y - 33, 6, 4, '#7FA2BD');
      rect(c, bx + 7, y - 32, 6, 3, '#E0796A');
    }
  } else if (pose.carry === 'bag') {
    rect(c, x + 8, y - 20, 7, 7, '#3E4652');
    rect(c, x + 10, y - 22, 3, 2, '#3E4652');
    dot(c, x + 9, y - 19, '#8C96A6');
  } else if (pose.carry === 'box') {
    rect(c, x - 8, y - 32, 16, 12, '#6E4B36');
    rect(c, x - 7, y - 31, 14, 10, '#D4A470');
    rect(c, x - 1, y - 31, 3, 10, '#EBC48C');
  }
}

/** Đầu nằm gối ngủ, chăn đắp */
export function drawSleeper(c: Ctx, look: Look, x: number, y: number) {
  const img = characterFrame(look, 'down', 0, true);
  c.drawImage(img, 10, 2, 28, 28, Math.round(x) - 14, Math.round(y) - 20, 28, 28);
  rect(c, x - 11, y + 4, 22, 12, '#6E4B36');
  rect(c, x - 10, y + 5, 20, 10, '#DE9297');
  rect(c, x - 10, y + 5, 20, 2, '#F4B9B4');
}
