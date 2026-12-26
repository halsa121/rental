/**
 * Nhân vật chibi đầu to 56x80, chân ở (28, 76). Tách lớp: tóc sau, chân, thân, đầu, mặt, tóc mái.
 * Viền nâu 1px được thêm sau khi ghép lớp.
 */
import { cached, dot, ellipse, line, poly, rect, rrect, type Ctx } from './pixel';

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

export const SKINS = [['#FFE4CA', '#F2C3A0', '#A9684E'], ['#FBD5B2', '#E8AE88', '#9A5A44'], ['#EDBC96', '#D09470', '#83493A']];
export const HAIRS = [
  ['#7D5550', '#513438', '#362229'], ['#A06A4A', '#744534', '#4C2C28'], ['#D09560', '#A66A42', '#754530'],
  ['#66678A', '#44445F', '#2D2C42'], ['#D0785C', '#A65046', '#733034'],
];
export const GRAY = ['#ECE8E2', '#C6C0BC', '#96909A'];
export const SHIRTS = [
  ['#E0796A', '#C25450'], ['#7FA2BD', '#5B7C9B'], ['#F2CF6B', '#D9A640'], ['#8FBF6E', '#629453'],
  ['#FAF5EA', '#D5CCBE'], ['#A58BB0', '#7B6490'], ['#F4B9B4', '#D68A90'], ['#62A8A0', '#41807F'],
];
const PANTS = [['#56648A', '#3F4A6B'], ['#6E5A50', '#52423C'], ['#4F4F5C', '#3A3A45'], ['#8A8064', '#6B624C'], ['#6F86A8', '#506487']];

export const h = (seed: number, salt: number) => {
  let t = Math.imul(seed ^ (salt * 0x9e3779b1), 0x85ebca6b);
  t ^= t >>> 13;
  t = Math.imul(t, 0xc2b2ae35);
  return (t ^ (t >>> 16)) >>> 0;
};

export interface Body {
  skin: string[];
  hair: string[];
  shirt: string[];
  pants: string[];
  style: number;
  female: boolean;
  dress: boolean;
}

export function bodyOf(l: Look): Body {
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

/** vị trí theo tuổi: tâm đầu, đỉnh thân, eo */
const PROP: Record<Age, { head: number; top: number; waist: number }> = {
  baby: { head: 52, top: 62, waist: 72 },
  child: { head: 36, top: 52, waist: 66 },
  teen: { head: 30, top: 46, waist: 62 },
  adult: { head: 25, top: 41, waist: 60 },
  elder: { head: 28, top: 43, waist: 61 },
};

function backHair(c: Ctx, b: Body, dir: Dir, cy: number) {
  const [l, m, d] = b.hair;
  const cx = dir === 'side' ? 25 : 28;
  if (b.female) {
    const long = b.style < 2;
    const w = dir === 'side' ? 30 : 38;
    rrect(c, cx - w / 2, cy - 8, w, long ? 36 : 26, d, 12);
    rrect(c, cx - w / 2 + 3, cy - 4, w - 6, long ? 28 : 18, m, 9);
    if (long) for (const x of [cx - w / 2 + 2, cx - 6, cx + 8]) rect(c, x, cy + 24, 4, 6, d);
    if (b.style === 2) { ellipse(c, cx + (dir === 'side' ? -13 : 13), cy - 13, 8, 8, d); ellipse(c, cx + (dir === 'side' ? -13 : 13), cy - 14, 6, 6, m); rect(c, cx + (dir === 'side' ? -15 : 11), cy - 18, 4, 2, l); }
  } else ellipse(c, cx, cy + 1, dir === 'side' ? 17 : 19, 16, d);
}

function legs(c: Ctx, b: Body, dir: Dir, f: number, age: Age) {
  const top = PROP[age].waist - 1;
  const [pl, pd] = b.pants;
  const shoe = '#5A3A34';
  const col = b.dress ? b.skin[0] : pl;
  const shade = b.dress ? b.skin[1] : pd;
  const leg = (x: number, lift: number) => {
    const hgt = 76 - top - lift;
    rect(c, x, top, 7, hgt - 4, col);
    rect(c, x + 5, top, 2, hgt - 4, shade);
    rrect(c, x - 1, top + hgt - 5, 9, 5, shoe, 2);
    rect(c, x + 1, top + hgt - 4, 4, 1, '#9C6E60');
  };
  if (dir === 'side') {
    const stride = f === 1 ? 5 : f === 3 ? -5 : 0;
    leg(23 - stride, stride ? 2 : 0);
    leg(26 + stride, 0);
  } else {
    leg(20, f === 1 ? 3 : 0);
    leg(29, f === 3 ? 3 : 0);
    rect(c, 27, top, 2, 3, pd);
  }
}

function torso(c: Ctx, b: Body, dir: Dir, f: number, age: Age, outfit: Outfit, bob: number) {
  const top = PROP[age].top + bob;
  const waist = PROP[age].waist + bob;
  const [sl, sd] = b.shirt;
  const skin = b.skin[0];
  const swing = f === 1 ? 2 : f === 3 ? -2 : 0;
  const x0 = dir === 'side' ? 22 : 19;
  const x1 = dir === 'side' ? 34 : 37;
  const w = x1 - x0;
  rect(c, 25, top - 4, 6, 5, b.skin[1]);
  rrect(c, x0, top, w, waist - top, sl, 4);
  rect(c, x1 - 4, top + 3, 4, waist - top - 4, sd);
  rect(c, x0 + 1, waist - 3, w - 2, 2, sd);
  if (b.dress) for (let i = 0; i < 10; i++) {
    rect(c, x0 - (i >> 1), waist - 2 + i, w + (i >> 1) * 2, 1, i > 7 ? sd : sl);
    if (i > 1 && i < 8) dot(c, x0 + 4, waist - 2 + i, sd);
  }
  if (dir === 'down') {
    // cổ áo và hàng khuy
    poly(c, [[24, top], [28, top + 6], [32, top]], skin);
    line(c, 23, top, 27, top + 6, '#FFF8EA');
    line(c, 33, top, 29, top + 6, '#FFF8EA');
    for (let y = top + 9; y < waist - 3; y += 4) dot(c, 28, y, sd);
    if (!b.female && b.style % 2) { rect(c, x0 + 1, top + 2, 5, waist - top - 4, '#FAF5EA'); rect(c, x1 - 6, top + 2, 5, waist - top - 4, '#D5CCBE'); }
  }
  if (dir === 'up') rect(c, 24, top, 8, 2, sd);
  const arm = (x: number, dy: number, far: boolean) => {
    rrect(c, x, top + 1 + dy, 6, 11, far ? sd : sl, 2);
    rect(c, x + 4, top + 3 + dy, 2, 9, sd);
    rect(c, x + 1, top + 12 + dy, 4, 5, skin);
    rrect(c, x, top + 15 + dy, 6, 5, skin, 2);
    rect(c, x + 3, top + 18 + dy, 3, 2, b.skin[1]);
  };
  if (dir === 'side') arm(25 + swing * 3, 0, false);
  else { arm(x0 - 5, swing, false); arm(x1 - 1, -swing, true); }
  if (outfit === 'shipper') {
    rect(c, x0 + 1, top + 7, w - 2, 3, '#FAF5EA');
    if (dir === 'up') { rrect(c, 16, top + 1, 24, 20, '#7A4038', 4); rrect(c, 18, top + 3, 20, 16, '#A25A4C', 3); }
  }
  if (outfit === 'collector') rect(c, x0, top + 9, w, 3, '#FBEFD0');
}

function head(c: Ctx, b: Body, dir: Dir, cy: number) {
  const cx = dir === 'side' ? 29 : 28;
  rrect(c, cx - 16, cy - 15, 32, 32, b.skin[0], 14);
  rect(c, cx - 9, cy + 14, 18, 2, b.skin[1]);
  if (dir === 'down') {
    rrect(c, cx - 18, cy - 1, 5, 9, b.skin[0], 2);
    rrect(c, cx + 13, cy - 1, 5, 9, b.skin[1], 2);
  }
  if (dir === 'side') {
    rect(c, cx + 16, cy + 4, 2, 4, b.skin[0]);
    rrect(c, cx - 5, cy, 6, 9, b.skin[1], 2);
  }
}

function face(c: Ctx, b: Body, dir: Dir, cy: number, blink: boolean) {
  if (dir === 'up') return;
  const lash = '#3B2430';
  const iris = ['#6B3F33', '#4B5E86', '#4F6B4A'][b.style % 3];
  const eye = (x: number, w: number) => {
    if (blink) {
      rect(c, x, cy + 5, w, 1, lash);
      rect(c, x + 1, cy + 6, w - 2, 1, lash);
    } else {
      rect(c, x, cy + 1, w, 2, lash);
      rrect(c, x, cy + 2, w, 8, lash, 2);
      rect(c, x + 1, cy + 5, w - 2, 4, iris);
      rect(c, x + 1, cy + 3, 2, 2, '#FFFBF2');
      rect(c, x + w - 2, cy + 7, 1, 1, '#FFFBF2');
    }
    rect(c, x, cy - 3, w, 1, b.hair[2]);
  };
  const blush = 'rgba(240,130,120,0.55)';
  if (dir === 'down') {
    eye(18, 6);
    eye(32, 6);
    rect(c, 16, cy + 10, 5, 2, blush);
    rect(c, 35, cy + 10, 5, 2, blush);
    rect(c, 27, cy + 8, 2, 1, b.skin[1]);
    rect(c, 26, cy + 12, 4, 1, '#A9565A');
    if (b.female) { dot(c, 17, cy + 2, lash); dot(c, 38, cy + 2, lash); }
  } else {
    eye(36, 5);
    rect(c, 32, cy + 10, 5, 2, blush);
    rect(c, 42, cy + 12, 3, 1, '#A9565A');
  }
}

function frontHair(c: Ctx, b: Body, dir: Dir, cy: number) {
  const [l, m, d] = b.hair;
  const cx = dir === 'side' ? 29 : 28;
  // đỉnh đầu
  const cap: [number, number][] = [
    [cx - 8, cx + 8], [cx - 12, cx + 12], [cx - 14, cx + 14], [cx - 16, cx + 16], [cx - 17, cx + 17], [cx - 17, cx + 17],
    [cx - 18, cx + 18], [cx - 18, cx + 18], [cx - 18, cx + 18], [cx - 18, cx + 18], [cx - 18, cx + 18], [cx - 18, cx + 18],
  ];
  cap.forEach(([a, e], i) => rect(c, a, cy - 20 + i, e - a, 1, m));
  // lọn tóc tơ
  poly(c, [[cx - 4, cy - 19], [cx + 2, cy - 24], [cx + 3, cy - 19]], m);
  poly(c, [[cx - 14, cy - 16], [cx - 20, cy - 17], [cx - 16, cy - 10]], m);
  if (!b.female) poly(c, [[cx + 12, cy - 18], [cx + 20, cy - 16], [cx + 17, cy - 9]], d);
  const bang = (x: number, y: number, w: number, len: number, lean: number, color: string) =>
    poly(c, [[x, y], [x + w, y], [x + w / 2 + lean, y + len]], color);
  if (dir === 'up') {
    rrect(c, cx - 18, cy - 9, 36, 24, m, 12);
    for (let i = 0; i < 5; i++) bang(cx - 17 + i * 7, cy + 9, 8, 9, i - 2, i % 2 ? m : d);
    line(c, cx - 8, cy - 15, cx - 12, cy + 6, l);
    line(c, cx - 7, cy - 15, cx - 11, cy + 6, l);
    line(c, cx + 5, cy - 16, cx + 9, cy + 2, d);
    rect(c, cx - 9, cy - 16, 12, 2, l);
    return;
  }
  if (dir === 'side') {
    rrect(c, cx - 18, cy - 10, 20, b.female ? 28 : 22, m, 8);
    for (let i = 0; i < 3; i++) bang(cx - 17 + i * 6, cy + 8, 7, b.female ? 14 : 10, -2, i % 2 ? d : m);
    for (let i = 0; i < 4; i++) bang(cx - 4 + i * 6, cy - 10, 9, i === 3 ? 12 : 9, 2, m);
    line(c, cx - 4, cy - 15, cx + 8, cy - 9, l);
    line(c, cx - 3, cy - 16, cx + 9, cy - 10, l);
    line(c, cx - 10, cy - 10, cx - 13, cy + 6, l);
    return;
  }
  // chính diện: mái chia lọn theo kiểu
  const styles: [number, number, number][][] = [
    [[-18, 12, 4], [-11, 13, 3], [-4, 10, 4], [3, 8, -3], [9, 12, -3]],
    [[-17, 9, 1], [-10, 10, -1], [-3, 10, 1], [4, 10, -1], [10, 9, 0]],
    [[-18, 14, -1], [-10, 8, 6], [-1, 7, 7], [8, 10, 3], [12, 13, -1]],
    [[-18, 13, 0], [-12, 9, -4], [1, 9, 4], [7, 12, 2], [11, 14, 0]],
  ];
  styles[b.style].forEach(([x, len, lean], i) => bang(cx + x, cy - 10, 8, len, lean, i % 2 ? d : m));
  // tóc hai bên
  const side = b.female ? 24 : 13;
  rrect(c, cx - 19, cy - 10, 6, side, m, 3);
  rrect(c, cx + 13, cy - 10, 6, side, d, 3);
  bang(cx - 19, cy - 12 + side, 6, 7, 1, m);
  bang(cx + 13, cy - 12 + side, 6, 7, -1, d);
  // ánh sáng trên tóc
  for (const [x0, y0, x1, y1] of [[-12, -13, -6, -17], [-5, -17, 4, -17], [5, -16, 10, -13]]) {
    line(c, cx + x0, cy + y0, cx + x1, cy + y1, l);
    line(c, cx + x0, cy + y0 + 1, cx + x1, cy + y1 + 1, l);
  }
  line(c, cx - 11, cy - 11, cx - 13, cy - 4, l);
}

export function outline(c: Ctx, w: number, hgt: number, skinOutline: string, skin: string) {
  const img = c.getImageData(0, 0, w, hgt);
  const src = new Uint8ClampedArray(img.data);
  const parse = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const [sr, sg, sb] = parse(skin);
  const so = parse(skinOutline);
  const ink = parse('#4A2C2C');
  for (let y = 0; y < hgt; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= hgt) continue;
        const j = (ny * w + nx) * 4;
        if (src[j + 3] < 200) continue;
        const col = src[j] === sr && src[j + 1] === sg && src[j + 2] === sb ? so : ink;
        img.data.set([col[0], col[1], col[2], 255], i);
        break;
      }
    }
  c.putImageData(img, 0, 0);
}

function raincoat(c: Ctx, dir: Dir, age: Age) {
  const top = PROP[age].top - 2;
  const col = '#9DCFD8', dk = '#6AA5B8';
  for (let i = 0; i < 28 && top + i < 70; i++) {
    const hw = 11 + (i >> 2);
    rect(c, 28 - hw, top + i, hw * 2, 1, i % 11 === 10 ? dk : col);
    rect(c, 28 + hw - 4, top + i, 4, 1, dk);
  }
  const cy = PROP[age].head;
  rrect(c, 8, cy - 22, 40, 14, col, 12);
  rrect(c, 7, cy - 12, 7, 28, col, 3);
  rrect(c, 42, cy - 12, 7, 28, dk, 3);
  if (dir === 'up') rrect(c, 8, cy - 14, 40, 30, col, 10);
}

/** Khung nhân vật 56x80. Chân ở (28, 76). */
export function characterFrame(l: Look, dir: Dir, f: number, blink = false): HTMLCanvasElement {
  const key = `ch|${l.seed}|${l.female}|${l.age}|${l.outfit}|${dir}|${f}|${blink}`;
  return cached(key, 56, 80, (c) => {
    const b = bodyOf(l);
    if (l.age === 'baby') {
      // em bé quấn khăn
      rrect(c, 19, 60, 18, 16, b.shirt[0], 7);
      rect(c, 31, 63, 5, 11, b.shirt[1]);
      line(c, 21, 63, 33, 74, b.shirt[1]);
      rrect(c, 16, 39, 24, 23, b.skin[0], 11);
      rrect(c, 22, 37, 12, 6, b.hair[1], 3);
      rect(c, 28, 34, 2, 4, b.hair[1]);
      for (const x of [21, 31]) { rrect(c, x, 49, 4, 5, '#3B2430', 1); dot(c, x + 1, 50, '#FFFBF2'); }
      rect(c, 18, 55, 4, 2, 'rgba(240,130,120,0.6)');
      rect(c, 34, 55, 4, 2, 'rgba(240,130,120,0.6)');
      rect(c, 27, 56, 3, 2, '#A9565A');
      outline(c, 56, 80, b.skin[2], b.skin[0]);
      return;
    }
    const bob = f === 1 || f === 3 ? -2 : 0;
    const cy = PROP[l.age].head + bob;
    backHair(c, b, dir, cy);
    legs(c, b, dir, f, l.age);
    torso(c, b, dir, f, l.age, l.outfit, bob);
    head(c, b, dir, cy);
    face(c, b, dir, cy, blink);
    frontHair(c, b, dir, cy);
    if (l.outfit === 'shipper') { rrect(c, 10, cy - 22, 36, 16, b.shirt[0], 10); rect(c, 9, cy - 9, dir === 'side' ? 44 : 38, 4, b.shirt[1]); rect(c, 18, cy - 18, 12, 3, '#FFF8EA'); }
    if (l.outfit === 'collector') { rrect(c, 12, cy - 22, 32, 14, '#EDBB55', 8); rect(c, 5, cy - 11, 46, 4, '#C68F37'); }
    if (l.outfit === 'raincoat') raincoat(c, dir, l.age);
    if (l.age === 'elder' && dir === 'down') {
      for (const x of [16, 30]) { rect(c, x, cy + 1, 10, 1, '#6B5A62'); rect(c, x, cy + 10, 10, 1, '#6B5A62'); rect(c, x, cy + 1, 1, 10, '#6B5A62'); rect(c, x + 9, cy + 1, 1, 10, '#6B5A62'); }
      rect(c, 26, cy + 4, 4, 1, '#6B5A62');
    }
    outline(c, 56, 80, b.skin[2], b.skin[0]);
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
  ellipse(c, x, y, look.age === 'child' || look.age === 'baby' ? 11 : 15, 4, 'rgba(90,52,30,0.28)');
  const img = characterFrame(look, pose.dir, pose.frame, pose.blink);
  c.save();
  c.translate(x, y);
  if (pose.flip) c.scale(-1, 1);
  if (pose.sit && look.age !== 'baby') {
    // ngồi: giữ thân trên, hạ thấp và thu chân
    const cut = PROP[look.age].waist + 2;
    c.drawImage(img, 0, 0, 56, cut, -28, -cut - 7, 56, cut);
    c.drawImage(img, 0, 69, 56, 11, -28, -8, 56, 11);
  } else c.drawImage(img, -28, -76);
  c.restore();
  if (pose.carry === 'basket') {
    const bx = x - 13 + (pose.dir === 'side' ? (pose.flip ? -10 : 10) : 0);
    if (pose.dir !== 'up') {
      rrect(c, bx + 3, y - 36, 10, 9, '#8FB4C9', 4);
      rrect(c, bx + 12, y - 34, 10, 7, '#D2685B', 3);
      rrect(c, bx, y - 30, 26, 16, '#6E4B39', 5);
      rrect(c, bx + 1, y - 29, 24, 14, '#DEB274', 4);
      for (let i = 5; i < 23; i += 5) rect(c, bx + i, y - 27, 2, 11, '#BC8D55');
      rect(c, bx + 1, y - 28, 24, 3, '#F1D09A');
    }
  } else if (pose.carry === 'bag') {
    ellipse(c, x + 17, y - 17, 10, 10, '#4A2C2C');
    ellipse(c, x + 17, y - 17, 8, 8, '#566270');
    rect(c, x + 15, y - 30, 5, 5, '#566270');
    rect(c, x + 12, y - 21, 3, 3, '#98A8B4');
  } else if (pose.carry === 'box') {
    rrect(c, x - 14, y - 38, 28, 22, '#6E4B39', 3);
    rrect(c, x - 13, y - 37, 26, 20, '#DEB274', 2);
    rect(c, x - 13, y - 37, 26, 5, '#F1D09A');
    rect(c, x - 2, y - 37, 5, 20, '#F7E2B2');
  }
}

/** Đầu nằm gối ngủ, chăn đắp */
export function drawSleeper(c: Ctx, look: Look, x: number, y: number) {
  const img = characterFrame(look, 'down', 0, true);
  const sy = PROP[look.age].head - 24;
  c.drawImage(img, 6, Math.max(0, sy), 44, 42, Math.round(x) - 22, Math.round(y) - 30, 44, 42);
  x = Math.round(x); y = Math.round(y);
  rrect(c, x - 22, y + 9, 44, 24, '#6E4B39', 8);
  rrect(c, x - 21, y + 10, 42, 22, '#E9A6A4', 7);
  rect(c, x - 18, y + 11, 36, 5, '#F9CBC2');
}
