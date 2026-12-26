import type { Look, Person } from '../../engine/types';
import { stageOf } from '../../engine/life';
import { makeCanvas, mix, R, type Ramp } from '../pixel';

/**
 * Nhân vật tall-chibi 48×64, cao 50–54px, dựng từ các layer độc lập theo thứ tự:
 * Bóng chân → Tóc sau → Cơ thể gốc → Trang phục → Khuôn mặt → Tóc mái.
 * Thêm trang phục mới: thêm một mục vào TOPS/BOTTOMS, các layer khác giữ nguyên.
 */
export const CW = 48;
export const CH = 64;
export const FOOT_Y = 61;
export type Pose = 'stand' | 'walk0' | 'walk1' | 'walk2' | 'walk3' | 'sit' | 'hold' | 'hold0' | 'hold1' | 'hold2' | 'hold3' | 'sleep';
export type Face = 'open' | 'closed' | 'happy' | 'sad';
export interface CharOpts {
  look: Look;
  gender: 'M' | 'F';
  age: number;
  job: string;
  pose: Pose;
  back?: boolean;
  face?: Face;
  outfit?: 'raincoat' | 'shipper' | 'collector' | 'pajama';
  shadow?: boolean;
  helmet?: boolean;
}

const SKINS: Ramp[] = [
  ['#FBDFC2', '#F3C9A2', '#DDA07A', '#7A4432'],
  ['#F6D3AE', '#EBBB8E', '#CE9168', '#70402C'],
  ['#EDC096', '#DDA576', '#BB7C54', '#63382A'],
  ['#DBA679', '#C58A5F', '#A0683F', '#553024'],
];
const HAIRS: Ramp[] = [
  ['#5B4A55', '#3A2E38', '#2A2029', '#1D151C'],
  ['#80553E', '#5C3A2B', '#42271F', '#2B1916'],
  ['#A87549', '#7E5233', '#5A3826', '#37211A'],
  ['#4E4A5E', '#322E3F', '#24202E', '#19161F'],
  ['#B98A55', '#96673B', '#6D4729', '#42291B'],
];
const GREY: Ramp = ['#DDD8D2', '#B9B2AE', '#918993', '#57505C'];
const TOPC = ['#2F2D38', '#C9524E', '#4C82B8', '#E8DCC2', '#5E9A66', '#E3A03F', '#8A69A8', '#D97F92', '#4B6377', '#7FB5B0', '#B86A3C', '#EDE8DF'];
const BOTC = ['#3F5578', '#2C2A35', '#8A7354', '#6E7B8C', '#C9B48E', '#7A4650'];
const EYE = '#2B2429';

type Cell = string | null;
class Layer {
  d: Cell[] = new Array(CW * CH).fill(null);
  constructor(public line: string, public inner: string = line) {}
  r(x: number, y: number, w: number, h: number, c: string) {
    for (let j = Math.max(0, y); j < Math.min(CH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(CW, x + w); i++) this.d[j * CW + i] = c;
    return this;
  }
  p(x: number, y: number, c: string) {
    return this.r(x, y, 1, 1, c);
  }
  /** Các dải [x0, x1] liên tiếp từ hàng y. */
  spans(y: number, rows: [number, number][], c: string) {
    rows.forEach(([a, b], i) => this.r(a, y + i, b - a + 1, 1, c));
    return this;
  }
  /** Tô lại chỉ những điểm đã có màu (bóng khối, họa tiết). */
  on(x: number, y: number, w: number, h: number, c: string) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < CW && j >= 0 && j < CH && this.d[j * CW + i]) this.d[j * CW + i] = c;
    return this;
  }
  has(x: number, y: number) {
    return x >= 0 && y >= 0 && x < CW && y < CH && this.d[y * CW + x] !== null;
  }
}
/** Chồng layer lên khung hình: viền ngoài đậm khi giáp nền trống, dịu hơn khi giáp layer khác. */
function flatten(layers: Layer[]): Cell[] {
  const out: Cell[] = new Array(CW * CH).fill(null);
  for (const l of layers) {
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const i = y * CW + x;
      if (l.d[i]) out[i] = l.d[i];
      else if (l.line && (l.has(x - 1, y) || l.has(x + 1, y) || l.has(x, y - 1) || l.has(x, y + 1))) out[i] = out[i] ? l.inner : l.line;
    }
  }
  return out;
}

interface Body {
  headY: number;
  torsoY: number;
  hipY: number;
  legs: number;
  /** nửa bề rộng vai */
  sh: number;
}
function proportions(age: number, gender: 'M' | 'F'): Body {
  const st = stageOf(age);
  const legs = st === 'child' ? 5 + Math.floor((age - 3) / 3) : st === 'teen' ? 11 + Math.floor((age - 13) / 3) : st === 'elder' ? 13 : gender === 'M' ? 15 : 14;
  const torso = st === 'child' ? 8 + Math.floor((age - 3) / 4) : st === 'teen' ? 13 : 15;
  const hipY = FOOT_Y - 3 - legs;
  const torsoY = hipY - torso;
  return { headY: torsoY - 20, torsoY, hipY, legs, sh: st === 'child' ? 6 : gender === 'M' && st !== 'teen' ? 8 : 7 };
}

interface Outfit {
  top: Ramp;
  bottom: Ramp;
  topKind: 'hoodie' | 'tee' | 'shirt' | 'stripe' | 'jacket' | 'dress' | 'polo' | 'scarf' | 'pajama' | 'coat';
  botKind: 'pants' | 'skirt' | 'shorts';
  shoe: Ramp;
  hat?: 'helmet' | 'cap' | 'hood' | 'non';
}
function outfitOf(o: CharOpts): Outfit {
  const { look, gender, job, age } = o;
  const base: Outfit = {
    top: R(TOPC[look.topColor % TOPC.length]),
    bottom: R(BOTC[look.bottomColor % BOTC.length]),
    topKind: (['hoodie', 'tee', 'shirt', 'stripe', 'jacket', gender === 'F' ? 'dress' : 'polo'] as const)[look.top % 6],
    botKind: gender === 'F' ? (['skirt', 'pants', 'shorts'] as const)[look.bottom % 3] : look.bottom === 2 ? 'shorts' : 'pants',
    shoe: R(look.acc % 2 ? '#EDE8DF' : '#54464C'),
  };
  if (o.outfit === 'raincoat') return { ...base, top: R('#E3B23F'), topKind: 'coat', hat: 'hood' };
  if (o.outfit === 'shipper') return { ...base, top: R('#4F9D5A'), topKind: 'jacket', bottom: R('#2C2A35'), botKind: 'pants', hat: 'helmet' };
  if (o.outfit === 'collector') return { ...base, top: R('#E07B39'), topKind: 'polo', bottom: R('#3F5578'), botKind: 'pants', hat: 'non' };
  if (o.outfit === 'pajama') return { ...base, topKind: 'pajama', bottom: base.top, botKind: 'pants', shoe: R('#C98A8A') };
  if (job === 'pupil') return { ...base, top: R('#EDE8DF'), topKind: 'scarf', bottom: R('#34466B'), botKind: gender === 'F' ? 'skirt' : age < 11 ? 'shorts' : 'pants' };
  if (job.startsWith('worker')) return { ...base, top: R('#4C82B8'), topKind: 'polo', bottom: R('#34405C'), botKind: 'pants' };
  if (job === 'nurse') return { ...base, top: R('#DCEBEA'), topKind: 'polo', bottom: R('#A9C6C8'), botKind: 'pants' };
  if (job === 'cook') return { ...base, top: R('#EDE8DF'), topKind: 'shirt', bottom: R('#2C2A35'), botKind: 'pants' };
  if (job === 'shipper') return { ...base, top: R('#4F9D5A'), topKind: 'jacket', botKind: 'pants' };
  if (['office', 'accountant', 'teacher', 'hotel'].includes(job)) return { ...base, topKind: look.top % 2 ? 'shirt' : 'jacket', botKind: gender === 'F' && look.bottom !== 1 ? 'skirt' : 'pants', bottom: R(look.bottomColor % 2 ? '#2C2A35' : '#34405C') };
  if (job === 'retired') return { ...base, topKind: 'pajama', botKind: 'pants', bottom: gender === 'F' ? R(TOPC[look.topColor % TOPC.length]) : R('#5B5560') };
  return base;
}

export function drawCharacter(o: CharOpts): HTMLCanvasElement {
  const b = proportions(o.age, o.gender);
  const st = stageOf(o.age);
  const sk = SKINS[o.look.skin % 4];
  const hr = st === 'elder' ? (o.age > 68 ? GREY : ([mix(HAIRS[o.look.hairColor % 5][0], GREY[0], 0.6), mix(HAIRS[o.look.hairColor % 5][1], GREY[1], 0.55), HAIRS[o.look.hairColor % 5][2], HAIRS[o.look.hairColor % 5][3]] as Ramp)) : HAIRS[o.look.hairColor % 5];
  const out = outfitOf(o);
  const back = !!o.back;
  const pose = o.pose;
  const walk = /[0-3]$/.test(pose) ? Number(pose.at(-1)) : -1;
  const hold = pose.startsWith('hold');
  const sit = pose === 'sit';
  const bob = walk === 1 || walk === 3 ? -1 : 0;
  const drop = sit ? Math.max(3, b.legs - 7) : 0;
  const ty = b.torsoY + bob + drop;
  const hy = b.headY + bob + drop;
  const hip = b.hipY + bob + drop;
  const X = 24;
  const layers: Layer[] = [];

  /* Bóng chân */
  if (o.shadow !== false) {
    const s = new Layer('');
    const w = st === 'child' ? 9 : 12;
    s.spans(FOOT_Y - 3, [[X - w + 4, X + w - 3], [X - w + 1, X + w], [X - w, X + w + 1], [X - w + 1, X + w], [X - w + 4, X + w - 3]], '#958B84');
    layers.push(s);
  }

  /* Tóc sau */
  const female = o.gender === 'F';
  const style = o.look.hair % 6;
  const long = female && st !== 'elder' && (style === 0 || style === 1 || (style === 5 && st !== 'child'));
  const hb = new Layer(hr[3], hr[3]);
  if (long && !back) {
    const end = style === 0 ? ty + 12 : ty + 8;
    for (let y = hy + 8; y < end; y++) {
      const wv = style === 0 ? Math.round(Math.sin((y - hy) * 0.75) * 0.8) : 0;
      const sp = y > hy + 17 ? Math.min(3, Math.floor((y - hy - 15) / 4)) : 0;
      hb.r(13 - sp + wv, y, 6 + sp, 1, hr[2]);
      hb.r(30, y, 5 + Math.max(0, sp - 1) + wv, 1, hr[2]);
      if ((y + 1) % 3 === 0) hb.p(14 - sp + wv, y, hr[1]).p(34 + wv, y, hr[1]);
      hb.p(16 - sp + wv, y, hr[1]);
    }
    if (style === 0) hb.p(11, end - 5, hr[1]).p(37, end - 6, hr[1]).p(12, end - 1, hr[2]);
  }
  if (female && style === 3 && !back) {
    // Đuôi ngựa buộc lệch phía sau.
    hb.spans(hy + 4, [[10, 14], [9, 13], [8, 13], [8, 13], [8, 12], [8, 13], [9, 13], [9, 13], [9, 12], [10, 13], [10, 12], [11, 12]], hr[1]);
    hb.on(8, hy + 9, 2, 6, hr[2]).on(11, hy + 5, 1, 7, hr[0]);
  }
  layers.push(hb);

  /* Cơ thể gốc: chân, cổ, tay */
  const legL = X - 6;
  const legR = X + 1;
  const lw = st === 'child' ? 4 : 5;
  const legLayer = new Layer(sk[3], sk[2]);
  const pantsLayer = new Layer(out.bottom[3], out.bottom[2]);
  const shoes = new Layer(out.shoe[3], out.shoe[2]);
  const step = [[2, 0, -2, 1], [0, 0, 0, 2], [-2, 1, 2, 0], [0, 2, 0, 0]][walk] ?? [0, 0, 0, 0];
  const legsDef: [number, number, number][] = [[legL + (st === 'child' ? 1 : 0), step[0], step[1]], [legR, step[2], step[3]]];
  const pants = out.botKind;
  for (const [lx, dx, lift] of legsDef) {
    const top = sit ? hip + 4 : hip;
    const bottom = FOOT_Y - 3 - lift;
    const h = Math.max(2, bottom - top);
    const half = Math.floor(h / 2);
    for (let i = 0; i < h; i++) {
      const sx = lx + Math.round((dx * i) / h);
      const w = i > half ? lw - 1 : lw;
      const covered = pants === 'pants' || (pants === 'shorts' && i < h * 0.42);
      const L = covered ? pantsLayer : legLayer;
      const m = covered ? out.bottom : sk;
      L.r(sx, top + i, covered && pants === 'pants' ? lw : w, 1, m[1]);
      L.p(sx + (covered && pants === 'pants' ? lw : w) - 1, top + i, m[2]);
      if (covered) L.p(sx, top + i, i % 5 === 3 ? m[1] : m[0]);
      else if (i === half) L.p(sx + 2, top + i, sk[2]);
    }
    const fx = lx + dx - (back ? 1 : 0);
    shoes.r(fx, bottom, lw, 2, out.shoe[1]).r(fx, bottom + 1, lw + (back ? 0 : 2), 2, out.shoe[1]).r(fx, bottom, lw - 1, 1, out.shoe[0]).r(fx, bottom + 2, lw + (back ? 0 : 2), 1, out.shoe[2]);
  }
  if (sit) pantsLayer.r(legL - 1, hip - 1, 15, 6, pants === 'pants' || pants === 'skirt' ? out.bottom[1] : sk[1]).on(legL - 1, hip + 4, 15, 1, out.bottom[2]);
  layers.push(shoes, legLayer, pantsLayer);

  const neck = new Layer(sk[3], sk[2]);
  neck.r(X - 3, hy + 18, 6, 4, sk[2]);
  layers.push(neck);

  /* Trang phục: thân áo */
  const t = out.top;
  const torso = new Layer(t[3], t[2]);
  const L0 = X - b.sh;
  const W = b.sh * 2;
  const TH = hip - ty;
  torso.r(L0 + 2, ty, W - 4, 1, t[1]).r(L0 + 1, ty + 1, W - 2, 1, t[1]).r(L0, ty + 2, W, TH - 2, t[1]);
  torso.r(L0 + 1, ty + 1, 2, TH - 4, t[0]).r(L0 + W - 3, ty + 2, 3, TH - 2, t[2]);
  torso.p(L0 + W - 5, ty + TH - 5, t[2]).p(L0 + W - 4, ty + TH - 7, t[2]).p(L0 + 3, ty + TH - 4, t[2]).p(L0 + 4, ty + TH - 3, t[2]);
  const k = out.topKind;
  if (k === 'dress' || (pants === 'skirt' && !sit)) {
    const m = k === 'dress' ? t : out.bottom;
    const sl = new Layer(m[3], m[2]);
    const len = k === 'dress' ? Math.min(9, b.legs - 3) : Math.min(7, b.legs - 3);
    for (let i = 0; i < len; i++) {
      const e = Math.floor(i / 3);
      sl.r(L0 + 1 - e, hip - 1 + i, W - 2 + e * 2, 1, m[1]).p(L0 + 1 - e, hip - 1 + i, m[0]).r(L0 + W - 3 + e, hip - 1 + i, 2, 1, m[2]);
      if (i > 1) sl.p(X - 3, hip - 1 + i, m[2]).p(X + 3, hip - 1 + i, m[2]);
    }
    layers.push(sl);
  }
  if (k === 'coat') {
    for (let i = 0; i < b.legs - 4; i++) torso.r(L0 - Math.floor(i / 4), hip + i, W + Math.floor(i / 4) * 2, 1, i % 6 === 5 ? t[2] : t[1]);
    torso.on(L0 + 1, hip, 2, b.legs, t[0]);
  }
  if (!back) {
    const c = X + 1;
    if (k === 'hoodie') {
      torso.r(c - 4, ty - 1, 8, 2, t[2]).p(c - 2, ty + 1, t[0]).p(c + 1, ty + 1, t[0]).on(c, ty + 2, 1, TH - 2, t[0]);
      torso.on(L0 + 3, ty + TH - 5, W - 7, 1, t[2]).on(c - 2, ty + 3, 1, 3, '#CFC8C2').on(c + 2, ty + 3, 1, 3, '#CFC8C2');
    } else if (k === 'shirt') {
      torso.r(c - 3, ty, 2, 2, t[0]).r(c + 1, ty, 2, 2, t[0]).on(c, ty + 2, 1, TH - 2, t[2]);
      for (let y = ty + 4; y < hip - 1; y += 4) torso.on(c, y, 1, 1, t[3]);
    } else if (k === 'stripe') for (let y = ty + 3; y < hip - 1; y += 3) torso.on(L0, y, W, 1, mix(t[1], '#F2EDE4', 0.65));
    else if (k === 'jacket') {
      torso.on(c - 2, ty, 4, TH, '#EDE8DF').on(c + 1, ty + 2, 1, TH, '#D3CBC4').on(c - 3, ty + 1, 1, TH, t[3]).on(c + 2, ty + 1, 1, TH, t[3]);
    } else if (k === 'polo') torso.r(c - 3, ty, 6, 1, t[0]).on(c, ty + 1, 1, 4, t[3]).on(c + 3, ty + 5, 3, 1, '#F2EDE4');
    else if (k === 'scarf') torso.r(c - 4, ty, 8, 2, '#C93E36').r(c - 1, ty + 2, 2, 4, '#C93E36').p(c - 2, ty + 5, '#8C2528').p(c + 1, ty + 6, '#8C2528');
    else if (k === 'pajama') for (let y = ty + 2; y < hip; y += 3) for (let x = L0 + 2 + (y % 2); x < L0 + W; x += 4) torso.on(x, y, 1, 1, mix(t[1], '#F6EFE0', 0.6));
    else if (k === 'dress') torso.on(L0, hip - 3, W, 1, t[2]).r(c - 3, ty, 5, 1, sk[1]);
    else if (k === 'tee') torso.r(c - 3, ty, 5, 1, sk[2]).on(c - 2, ty + 5, 4, 3, mix(t[1], '#F2EDE4', 0.55));
    else if (k === 'coat') torso.on(c, ty + 1, 1, TH + b.legs, t[2]);
  } else {
    torso.on(X, ty + 3, 1, TH - 5, t[2]);
    if (k === 'hoodie' || k === 'coat') torso.r(X - 5, ty - 1, 10, 4, t[2]).on(X - 4, ty, 8, 1, t[1]);
  }
  layers.push(torso);

  /* Tay */
  const armLen = Math.max(7, TH - 2);
  const swing = walk === 0 ? 1 : walk === 2 ? -1 : 0;
  const shortSleeve = ['tee', 'polo', 'dress', 'scarf', 'stripe'].includes(k);
  const arm = (x: number, dx: number, far: boolean) => {
    const a = new Layer(shortSleeve ? sk[3] : t[3], far ? t[3] : t[2]);
    if (hold) {
      const w = X - x;
      for (let i = 0; i < 6; i++) a.r(x + Math.round((w * i) / 14), ty + 2 + i, 4, 1, shortSleeve && i > 2 ? sk[1] : far ? t[2] : t[1]);
      a.r(x + Math.round((w * 6) / 14), ty + 8, 4, 2, sk[1]);
    } else {
      for (let i = 0; i < armLen; i++) {
        const sx = x + Math.round((dx * i) / armLen);
        const skin = shortSleeve && i > 4;
        if (i === 0) {
          a.r(sx + 1, ty + 1, 3 - (far ? 1 : 0), 1, far ? t[2] : t[0]);
          continue;
        }
        a.r(sx + (skin ? 1 : 0), ty + 1 + i, skin ? 3 : 4, 1, skin ? sk[1] : far ? t[2] : t[1]);
        if (!far && !skin) a.p(sx, ty + 1 + i, t[0]);
        a.p(sx + 3, ty + 1 + i, skin ? sk[2] : far ? t[3] : t[2]);
      }
      a.r(x + dx + 1, ty + 1 + armLen, 3, 2, sk[1]).p(x + dx + 3, ty + 1 + armLen, sk[2]);
      if (o.look.acc === 3 && !far) a.r(x + dx + 1, ty + armLen, 3, 1, '#C93E36');
    }
    return a;
  };
  layers.push(arm(X + b.sh - 2, swing * 2, true), arm(X - b.sh - 2, -swing * 2, false));

  /* Đầu & khuôn mặt */
  const head = new Layer(sk[3], sk[2]);
  head.spans(hy + 5, [[18, 30], [17, 31], [16, 31], [16, 32], [16, 32], [16, 32], [16, 32], [16, 32], [16, 32], [17, 31], [17, 31], [18, 30], [20, 28]], sk[1]);
  if (!back) {
    head.on(17, hy + 16, 14, 1, sk[1]).on(16, hy + 9, 1, 5, sk[2]).on(20, hy + 17, 9, 1, sk[2]);
    const face = o.face ?? 'open';
    const ey = hy + 10;
    const [e1, e2] = [20, 28];
    if (face === 'closed' || pose === 'sleep') head.r(e1 - 1, ey + 3, 4, 1, sk[3]).r(e2 - 1, ey + 3, 3, 1, sk[3]);
    else if (face === 'happy') for (const e of [e1, e2]) head.p(e - 1, ey + 2, EYE).r(e, ey + 1, 2, 1, EYE).p(e + 2, ey + 2, EYE);
    else {
      head.r(e1 - 1, ey, 3, 1, hr[3]).r(e1, ey + 1, 2, 3, EYE).p(e1, ey + 3, '#5A4448').p(e1, ey + 1, '#EFE4DA');
      head.r(e2, ey, 3, 1, hr[3]).r(e2, ey + 1, 2, 3, EYE).p(e2, ey + 3, '#5A4448').p(e2, ey + 1, '#EFE4DA');
    }
    const by = ey - 2 + (face === 'sad' ? 1 : 0);
    head.r(e1 - 1, by, 3, 1, hr[2]).r(e2, by, 3, 1, hr[2]);
    if (face === 'sad') head.p(e1 + 1, by - 1, hr[2]).p(e2, by - 1, hr[2]).p(e1 + 1, by, sk[1]).p(e2, by, sk[1]);
    const blush = mix(sk[1], '#E8736A', 0.42);
    head.r(18, ey + 5, 3, 1, blush).r(29, ey + 5, 3, 1, blush).p(19, ey + 6, blush);
    if (face === 'happy') head.r(24, ey + 5, 3, 1, sk[3]).r(24, ey + 6, 2, 1, '#C2604F');
    else head.r(24, ey + 6 + (face === 'sad' ? 0 : 0), 2, 1, sk[2] === sk[1] ? sk[3] : mix(sk[2], sk[3], 0.45));
    if (o.look.acc === 5 || (st === 'elder' && o.look.acc % 2 === 0)) {
      const gl = '#57505C';
      for (const e of [e1 - 1, e2 - 1]) head.r(e, ey + 4, 4, 1, gl).p(e - 1, ey + 2, gl).p(e - 1, ey + 3, gl).p(e + 4, ey + 2, gl).p(e + 4, ey + 3, gl);
      head.r(e1 + 4, ey + 1, 3, 1, gl);
    }
    if (st === 'elder') head.p(18, ey + 3, sk[2]).p(31, ey + 3, sk[2]).p(22, ey + 6, sk[2]).p(28, ey + 6, sk[2]);
  }
  layers.push(head);

  /* Tóc mái */
  const hf = new Layer(hr[3], back ? hr[3] : mix(sk[3], hr[3], 0.5));
  const cap: [number, number][] = [[20, 28], [18, 30], [16, 32], [15, 33], [14, 33], [14, 34], [14, 34]];
  hf.spans(hy, cap, hr[1]);
  if (back) {
    const len = long ? ty + 9 : female ? hy + 18 : hy + 15;
    for (let y = hy + 7; y < len; y++) {
      const e = y > hy + 14 && !long ? 1 : 0;
      hf.r(14 + e, y, 21 - e * 2, 1, hr[1]);
    }
    hf.on(14, hy + 8, 3, len - hy, hr[2]).on(31, hy + 6, 4, len - hy, hr[2]).on(20, hy + 9, 1, len - hy - 12, hr[2]).on(26, hy + 7, 1, len - hy - 10, hr[2]).on(23, hy + 11, 1, len - hy - 13, hr[2]);
    if (female && style === 3) hf.r(22, hy + 7, 5, 14, hr[0]).on(24, hy + 9, 2, 12, hr[1]).r(22, hy + 6, 5, 1, '#C93E36');
  } else if (female) {
    if (style === 1 || style === 4 || (st === 'child' && style !== 3)) {
      // Mái ngang.
      hf.r(14, hy + 7, 20, 3, hr[1]).r(14, hy + 10, 3, style === 4 || st === 'child' ? 9 : 7, hr[1]).r(32, hy + 10, 3, style === 4 || st === 'child' ? 9 : 7, hr[1]);
      for (const x of [18, 22, 26, 30]) hf.on(x, hy + 7, 1, 3, hr[2]);
      hf.d[(hy + 9) * CW + 20] = null;
      hf.d[(hy + 9) * CW + 28] = null;
      if (style === 4 || st === 'child') hf.r(13, hy + 12, 3, 7, hr[1]).r(33, hy + 12, 3, 7, hr[2]).on(13, hy + 17, 3, 2, hr[2]);
    } else {
      // Rẽ ngôi giữa, hai bên ôm mặt như ảnh mẫu.
      hf.spans(hy + 7, [[14, 23], [14, 21], [14, 20], [14, 19], [14, 18], [14, 17], [14, 17], [14, 16], [14, 16], [14, 16]], hr[1]);
      hf.spans(hy + 7, [[28, 34], [30, 34], [31, 34], [32, 34], [32, 34], [33, 34], [33, 34], [33, 34], [33, 34], [33, 34]], hr[1]);
      hf.on(17, hy + 8, 1, 4, hr[2]).on(20, hy + 6, 1, 3, hr[2]).on(32, hy + 8, 1, 4, hr[2]);
      if (style === 2 || st === 'elder') hf.r(20, hy - 3, 8, 3, hr[1]).r(21, hy - 4, 6, 1, hr[1]).on(21, hy - 3, 3, 1, hr[0]).on(20, hy - 1, 8, 1, hr[2]);
    }
    if (st === 'child' && style % 2 === 1) hf.r(10, hy + 6, 4, 6, hr[1]).r(35, hy + 6, 4, 6, hr[1]).r(13, hy + 6, 1, 2, '#D97F92').r(35, hy + 6, 1, 2, '#D97F92');
  } else {
    const bald = st === 'elder' && style % 3 === 0;
    if (bald) {
      hf.d.fill(null);
      hf.r(14, hy + 8, 3, 6, hr[1]).r(32, hy + 8, 3, 6, hr[1]);
      head.spans(hy + 1, [[20, 28], [18, 30], [17, 31], [16, 32]], sk[1]).on(20, hy + 2, 4, 1, sk[0]);
    } else if (style === 0 || style === 5) {
      // Rẽ ngôi kiểu Hàn.
      hf.spans(hy + 7, [[14, 23], [14, 21], [14, 19], [14, 17], [14, 16], [14, 15]], hr[1]);
      hf.spans(hy + 7, [[26, 34], [28, 34], [30, 34], [32, 34], [33, 34], [33, 34]], hr[1]);
      hf.on(19, hy + 6, 1, 3, hr[2]).on(30, hy + 6, 1, 3, hr[2]);
    } else if (style === 1) {
      // Vuốt lệch.
      hf.spans(hy + 7, [[14, 30], [14, 27], [14, 22], [14, 17], [14, 16], [14, 15]], hr[1]).r(33, hy + 7, 2, 5, hr[2]);
      hf.on(17, hy + 7, 1, 3, hr[2]).on(22, hy + 6, 1, 3, hr[2]).on(27, hy + 5, 1, 3, hr[2]);
    } else if (style === 2) {
      // Đầu đinh dựng.
      for (const [x, h] of [[16, 2], [19, 3], [22, 2], [25, 3], [28, 2], [31, 1]]) hf.r(x, hy - h, 2, h, hr[1]);
      hf.r(14, hy + 7, 2, 4, hr[2]).r(33, hy + 7, 2, 4, hr[2]).on(16, hy + 5, 17, 1, hr[2]);
    } else if (style === 3) {
      // Xoăn.
      for (const [x, y] of [[14, 6], [17, 7], [21, 7], [25, 7], [29, 7], [32, 6]]) hf.r(x, hy + y, 3, 3, hr[1]).on(x + 1, hy + y, 1, 1, hr[0]).on(x + 2, hy + y + 2, 1, 1, hr[2]);
      hf.r(13, hy + 4, 2, 6, hr[1]).r(34, hy + 4, 2, 6, hr[2]);
    } else {
      // Mái ngố.
      hf.r(14, hy + 7, 21, 3, hr[1]).r(14, hy + 10, 2, 3, hr[1]).r(33, hy + 10, 2, 3, hr[1]);
      for (const x of [17, 21, 25, 29]) hf.on(x, hy + 7, 1, 3, hr[2]);
    }
  }
  if (hf.has(22, hy + 3)) {
    // Mảng sáng cel-shading + vài chấm dithering.
    hf.on(18, hy + 2, 6, 1, hr[0]).on(17, hy + 3, 4, 1, hr[0]).on(16, hy + 4, 2, 1, hr[0]).on(25, hy + 3, 3, 1, hr[0]).on(22, hy + 4, 1, 1, hr[0]).on(20, hy + 5, 1, 1, hr[0]);
    hf.on(31, hy + 3, 3, 6, hr[2]).on(29, hy + 1, 2, 2, hr[2]).on(30, hy + 5, 1, 1, hr[2]);
  }
  layers.push(hf);

  if (o.helmet) out.hat = 'helmet';
  if (out.hat) {
    const m = out.hat === 'helmet' ? R(o.outfit === 'shipper' ? '#4F9D5A' : TOPC[(o.look.topColor + 3) % 12]) : out.hat === 'hood' ? out.top : R('#D9BE7C');
    const h = new Layer(m[3], m[3]);
    if (out.hat === 'non') {
      for (let i = 0; i < 9; i++) h.r(23 - i * 2, hy - 3 + i, 3 + i * 4, 1, i % 3 === 2 ? m[2] : m[1]);
      h.on(14, hy - 3, 8, 9, m[0]);
    } else {
      h.spans(hy - 2, [[20, 28], [17, 31], [15, 33], [14, 34], [13, 35], [13, 35], [13, 35], [13, 35]], m[1]).on(17, hy - 1, 6, 2, m[0]).on(31, hy, 5, 6, m[2]);
      if (out.hat === 'helmet') h.r(13, hy + 5, 25, 2, m[2]).on(22, hy - 2, 4, 7, '#F2EDE4');
      else h.r(13, hy + 6, 3, 13, m[1]).r(33, hy + 6, 3, 13, m[2]);
    }
    layers.push(h);
  }

  const cells = flatten(layers);
  const [cv, g] = makeCanvas(CW, CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const c = cells[y * CW + x];
    if (c) (g.fillStyle = c), g.fillRect(x, y, 1, 1);
  }
  return cv;
}

/** Em bé dưới 3 tuổi: quấn tã nằm nôi hoặc bò lon ton. */
function drawBaby(look: Look, gender: 'M' | 'F'): HTMLCanvasElement {
  const [cv, g] = makeCanvas(CW, CH);
  const sk = SKINS[look.skin % 4];
  const hr = HAIRS[look.hairColor % 5];
  const m = R(gender === 'F' ? '#EFB3BC' : '#A9CBE0');
  const body = new Layer(m[3], m[2]);
  body.spans(50, [[18, 29], [17, 30], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [17, 30], [17, 30], [18, 22]], m[1]).on(17, 51, 3, 5, m[0]).r(25, 59, 5, 1, m[1]).on(28, 52, 3, 6, m[2]);
  const head = new Layer(sk[3], sk[2]);
  head.spans(35, [[19, 28], [17, 30], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [17, 30], [17, 30], [19, 28]], sk[1]);
  head.r(20, 42, 2, 2, EYE).r(27, 42, 2, 2, EYE).r(23, 45, 2, 1, sk[3]).r(18, 45, 2, 1, mix(sk[1], '#E8736A', 0.45)).r(29, 45, 2, 1, mix(sk[1], '#E8736A', 0.45));
  const hair = new Layer(hr[3], sk[2]);
  hair.spans(34, [[21, 26], [19, 28], [18, 29]], hr[1]).r(23, 32, 2, 2, hr[1]).on(20, 35, 4, 1, hr[0]);
  if (gender === 'F') hair.r(26, 33, 3, 2, '#D9566E');
  const sh = new Layer('');
  sh.spans(59, [[16, 32], [14, 34], [17, 31]], '#8E8580');
  const cells = flatten([sh, body, head, hair]);
  for (let i = 0; i < cells.length; i++) if (cells[i]) (g.fillStyle = cells[i]!), g.fillRect(i % CW, Math.floor(i / CW), 1, 1);
  return cv;
}

const cache = new Map<string, HTMLCanvasElement>();
export function characterSprite(o: CharOpts): HTMLCanvasElement {
  const st = stageOf(o.age);
  const ageKey = st === 'child' ? 'c' + Math.floor((o.age - 3) / 2) : st === 'teen' ? 't' + Math.floor((o.age - 13) / 2) : st === 'elder' ? (o.age > 68 ? 'e2' : 'e1') : st;
  const l = o.look;
  const key = [l.skin, l.hair, l.hairColor, l.top, l.topColor, l.bottom, l.bottomColor, l.acc, o.gender, ageKey, o.job, o.pose, o.back ? 1 : 0, o.face ?? 'open', o.outfit ?? '', o.shadow === false ? 0 : 1, o.helmet ? 1 : 0].join('.');
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 1600) cache.clear();
    cache.set(key, (c = st === 'baby' ? drawBaby(o.look, o.gender) : drawCharacter(o)));
  }
  return c;
}
export const personSprite = (p: Person, pose: Pose = 'stand', extra: Partial<CharOpts> = {}) =>
  characterSprite({ look: p.look, gender: p.gender, age: p.age, job: p.job, pose, face: p.mood >= 78 ? 'happy' : p.mood < 32 ? 'sad' : 'open', ...extra });
