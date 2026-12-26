import type { AmenityId, Weather } from '../../engine/types';
import { INK, makeCanvas, mix, noise, Pen, R, sprite } from '../pixel';
import { pixelText } from '../text';
import * as F from './furniture';
import { car } from './vehicles';

export const LOT_W = 160;
export const LOT_H = 170;

/* ───────── Bầu trời & phố xá phía sau ───────── */

export type SkyMood = 'dawn' | 'day' | 'dusk' | 'night';
export const SKY: Record<SkyMood | 'rainy' | 'storm' | 'cold' | 'hot', string[]> = {
  dawn: ['#8FB4D6', '#B5C9DC', '#EBCFC0', '#F5DDB8'],
  day: ['#7DBBD9', '#9BCDE2', '#BADDE6', '#D5EAE6'],
  hot: ['#74B4DA', '#9CCBDD', '#D2DFC8', '#F3E3B0'],
  dusk: ['#5E6A9C', '#A07FA6', '#E09A86', '#F3C38A'],
  night: ['#1F2745', '#2A3357', '#363F66', '#46507A'],
  rainy: ['#7F93A3', '#93A5B1', '#A7B6BE', '#BAC6C9'],
  storm: ['#535F73', '#647184', '#788594', '#8C98A3'],
  cold: ['#A3B4C4', '#B6C3CE', '#C8D0D6', '#D8DBDA'],
};
export function skyKey(mood: SkyMood, w: Weather) {
  if (mood === 'night') return 'night';
  if (w === 'storm') return 'storm';
  if (w === 'rain' || w === 'drizzle' || w === 'cloudy') return 'rainy';
  if (w === 'cold') return 'cold';
  if (mood !== 'day') return mood;
  return w === 'hot' ? 'hot' : 'day';
}
/** Dãy nhà ống phía xa, đánh sáng cửa sổ ban đêm. */
export const skyline = (layer: 0 | 1, night: boolean, tint: string): HTMLCanvasElement =>
  sprite(`skyl${layer}${night}${tint}`, 640, layer ? 190 : 260, (p) => {
    const H = layer ? 190 : 260;
    const rnd = noise(layer ? 41 : 17);
    for (let x = 0; x < 640; ) {
      const w = layer ? 26 + Math.floor(rnd() * 26) : 30 + Math.floor(rnd() * 40);
      const h = layer ? 60 + Math.floor(rnd() * 100) : 70 + Math.floor(rnd() * 170);
      const c = layer ? ['#D9B98A', '#B9C7A6', '#D7A48E', '#A9BCC4', '#CDB6C4', '#E0CFA2'][Math.floor(rnd() * 6)] : '#9FB4C2';
      const col = mix(c, tint, night ? 0.72 : layer ? 0.3 : 0.58);
      const dk = mix(col, '#2B3350', 0.22);
      p.r(x, H - h, w, h, col).r(x + w - 3, H - h, 3, h, dk).r(x, H - h, w, 2, mix(col, '#F6EFE0', 0.25));
      if (layer) {
        if (rnd() < 0.5) p.r(x + 5, H - h - 8, 9, 8, mix('#B8C2CC', tint, 0.45)).r(x + 4, H - h - 9, 11, 1, dk);
        if (rnd() < 0.4) p.r(x + w - 9, H - h - 12, 1, 12, dk).r(x + w - 12, H - h - 11, 7, 1, dk).r(x + w - 11, H - h - 8, 5, 1, dk);
      }
      for (let y = H - h + 8; y < H - 8; y += layer ? 16 : 11) for (let i = x + 5; i < x + w - 7; i += layer ? 11 : 9) {
        const lit = night && rnd() < 0.42;
        p.r(i, y, layer ? 6 : 4, layer ? 8 : 5, lit ? '#F0C878' : dk);
        if (layer && !night && rnd() < 0.3) p.r(i - 1, y + 8, 8, 2, mix('#5E9A66', tint, 0.3));
      }
      x += w + (layer ? 1 : 0);
    }
  });
export const cloud = (v: number, dark: boolean): HTMLCanvasElement =>
  sprite(`cl${v}${dark}`, 76, 26, (p) => {
    const a = dark ? '#9AA7B2' : '#F2F1E8';
    const b = dark ? '#7E8C99' : '#D4E1E4';
    const rnd = noise(v + 60);
    p.r(6, 17, 64, 6, a);
    for (let i = 0; i < 6; i++) p.oval(14 + i * 10, 15 - Math.floor(rnd() * 5), 9, 5 + Math.floor(rnd() * 3), a);
    p.r(8, 21, 60, 3, b).r(14, 24, 44, 1, b);
  });
export const tree = (season: number, v: number): HTMLCanvasElement =>
  sprite(`tree${season}${v}`, 66, 96, (p) => {
    const g = R(['#7FB069', '#5D9459', '#C98A3A', '#8A8F6A'][season]);
    p.r(30, 52, 7, 40, F.WOODD[1]).r(30, 52, 2, 40, F.WOODD[0]).r(35, 52, 2, 40, F.WOODD[2]).r(27, 90, 13, 3, F.WOODD[2]).line(33, 60, 20, 46, F.WOODD[1]).line(35, 58, 47, 44, F.WOODD[1]);
    const rnd = noise(v * 13 + 7);
    const blobs = Array.from({ length: 10 }, () => [14 + rnd() * 38, 14 + rnd() * 34, 10 + rnd() * 6, 7 + rnd() * 5]);
    for (const [x, y, a, b] of blobs) p.oval(x, y + 2, Math.round(a) + 1, Math.round(b) + 1, g[3]);
    for (const [x, y, a, b] of blobs) p.oval(x, y + 1, Math.round(a), Math.round(b), g[2]);
    for (const [x, y, a, b] of blobs) p.oval(x - 1, y - 1, Math.round(a) - 2, Math.round(b) - 2, g[1]);
    for (const [x, y] of blobs) p.oval(x - 3, y - 4, 4, 2, g[0]);
    if (season === 0) for (let i = 0; i < 16; i++) p.r(10 + rnd() * 46, 8 + rnd() * 40, 2, 2, '#F2A0B0');
  });
export const powerPole = (): HTMLCanvasElement =>
  sprite('pole', 40, 170, (p) => {
    p.r(17, 6, 6, 160, '#A9A196').r(17, 6, 2, 160, '#C9C0B2').r(22, 6, 1, 160, '#7B7268').r(4, 14, 32, 3, '#6E665F').r(8, 26, 24, 3, '#6E665F');
    for (const x of [6, 14, 25, 33]) p.r(x, 10, 2, 4, '#C9D6DA');
    p.slab(11, 40, 13, 16, F.STEEL).r(14, 44, 6, 1, INK).r(24, 60, 9, 14, '#5E6072').line(20, 34, 30, 46, INK).line(20, 34, 32, 52, INK).line(18, 34, 27, 60, INK);
    p.slab(10, 100, 16, 20, R('#EDE3C8')).r(12, 104, 12, 1, '#C93E36').r(12, 108, 10, 1, '#3B5278').r(12, 111, 11, 1, '#3B5278').r(12, 114, 8, 1, '#3B5278');
  });
export const banhMiCart = (): HTMLCanvasElement =>
  sprite('cart', 54, 60, (p) => {
    for (let i = 0; i < 9; i++) p.r(1 + i * 6, 2, 6, 8, i % 2 ? '#C93E36' : '#EDE8DF').r(1 + i * 6, 10, 6, 2, i % 2 ? '#8C2528' : '#C9C0B2');
    p.r(4, 12, 2, 18, F.STEEL[1]).r(48, 12, 2, 18, F.STEEL[1]);
    p.r(6, 18, 42, 12, '#A9CFDA').frame(5, 17, 44, 14, F.STEEL[3]);
    for (let i = 0; i < 5; i++) p.r(9 + i * 8, 23, 7, 4, '#D9A05B').r(9 + i * 8, 23, 7, 1, '#F0C98A');
    p.box(2, 30, 50, 4, 17, R('#E3A03F'));
    p.g.drawImage(pixelText('BÁNH MÌ', '#8C2528'), 9, 36);
    for (const x of [13, 41]) p.oval(x, 54, 4, 4, '#36394A').oval(x, 54, 2, 2, '#B9BEC8');
  });

/* ───────── Ô đất & tiện ích quanh khu trọ ───────── */

export const emptyLot = (): HTMLCanvasElement =>
  sprite('lot', LOT_W, LOT_H, (p) => {
    const rnd = noise(33);
    const g = R('#8DA868');
    p.r(4, 96, LOT_W - 8, 72, g[1]);
    for (let i = 0; i < 90; i++) p.r(6 + rnd() * (LOT_W - 16), 98 + rnd() * 66, 1 + rnd() * 3, 1, rnd() < 0.5 ? g[2] : g[0]);
    p.oval(60, 136, 26, 9, '#B59B74').oval(56, 134, 16, 5, '#C9B08A').oval(118, 122, 12, 4, '#B59B74');
    for (let x = 6; x < LOT_W - 4; x += 14) p.r(x, 88, 3, 16, F.WOOD[1]).r(x, 88, 1, 16, F.WOOD[0]);
    p.r(6, 92, LOT_W - 12, 2, F.WOOD[2]).r(6, 98, LOT_W - 12, 2, F.WOOD[2]);
    p.r(78, 118, 3, 30, F.WOOD[2]).slab(52, 100, 56, 24, R('#EDE3C8'));
    const t = pixelText('ĐẤT TRỐNG', '#3B5278');
    p.g.drawImage(t, 80 - Math.round(t.width / 2), 104);
  });

const signText = (p: Pen, text: string, cx: number, y: number, bg: string, fg = '#F6EFE0') => {
  const t = pixelText(text, fg);
  p.slab(cx - t.width / 2 - 5, y, t.width + 10, 15, R(bg));
  p.g.drawImage(t, Math.round(cx - t.width / 2), y + 1);
};
const awning = (p: Pen, x: number, y: number, w: number, c: string) => {
  for (let i = 0; i < w; i += 8) {
    const k = (i / 8) % 2 ? '#EDE8DF' : c;
    p.r(x + i, y, Math.min(8, w - i), 9, k).r(x + i, y + 9, Math.min(8, w - i), 3, mix(k, '#3B2A4A', 0.22)).r(x + i + 1, y + 12, Math.min(6, w - i - 1), 2, mix(k, '#3B2A4A', 0.22));
  }
  p.r(x, y, w, 1, INK);
};
const shop = (p: Pen, wall: string, y: number, h: number) => {
  const m = R(wall);
  p.box(6, y - 12, LOT_W - 12, 12, h, R(mix(wall, '#F6EFE0', 0.3)), m);
  p.r(6, 164, LOT_W - 12, 4, '#8E857B');
};
export const amenityArt = (id: AmenityId, level: number, night: boolean): HTMLCanvasElement =>
  sprite(`am${id}${level}${night}`, LOT_W, LOT_H, (p) => {
    const g = night ? '#F6DFA0' : '#BFDCE0';
    const two = level >= 2;
    const three = level >= 3;
    const rnd = noise(level + 4);
    if (id === 'minimart') {
      shop(p, '#E6E0D4', three ? 36 : 62, three ? 130 : 104);
      if (three) for (const x of [18, 58, 98]) p.slab(x, 48, 30, 20, F.STEEL, g);
      p.r(7, 76, LOT_W - 14, 6, '#4F9D5A').r(7, 82, LOT_W - 14, 3, '#E07B39').r(7, 85, LOT_W - 14, 2, '#C93E36');
      signText(p, 'SIÊU THỊ MINI', 80, 66, '#4F9D5A');
      p.slab(14, 96, 58, 64, F.STEEL, g).slab(76, 96, 32, 70, F.STEEL, g).slab(112, 96, 36, 64, F.STEEL, g).r(91, 97, 1, 68, F.STEEL[3]);
      for (const y of [112, 128, 144]) {
        p.r(18, y, 50, 2, F.STEEL[2]).r(116, y, 28, 2, F.STEEL[2]);
        for (let x = 19; x < 66; x += 5) p.r(x, y - 7, 4, 7, F.ACCENTS[Math.floor(rnd() * 6)]);
        for (let x = 117; x < 142; x += 5) p.r(x, y - 7, 4, 7, F.ACCENTS[Math.floor(rnd() * 6)]);
      }
      if (two) p.box(118, 146, 26, 5, 16, R('#C93E36')).r(122, 154, 18, 4, '#EDE8DF');
    } else if (id === 'parkinglot') {
      p.r(4, 96, LOT_W - 8, 72, '#7E8290').r(4, 96, LOT_W - 8, 1, INK);
      for (let x = 14; x < LOT_W; x += 44) p.r(x, 100, 2, 60, '#E0D6C6');
      p.box(6, 62, LOT_W - 12, 14, 4, R(two ? '#4C82B8' : '#6E8FA0'));
      for (let x = 12; x < LOT_W - 10; x += 8) p.r(x, 63, 1, 13, '#8DB4D6');
      p.g.drawImage(car(level), 34, 112);
      if (two) p.g.drawImage(car(level + 1), 62, 84);
      for (const x of [10, 146]) p.r(x, 80, 4, 86, F.STEEL[1]).r(x + 3, 80, 1, 86, F.STEEL[3]);
      signText(p, 'GỬI XE 24/7', 80, 48, '#3B5278');
      if (three) p.slab(124, 128, 24, 38, R('#E3A03F')).r(128, 134, 16, 12, g).r(20, 152, 90, 3, '#EDE8DF').r(30, 152, 10, 3, '#C93E36').r(60, 152, 10, 3, '#C93E36').r(90, 152, 10, 3, '#C93E36');
    } else if (id === 'laundromat') {
      shop(p, '#A9CFDA', three ? 40 : 66, three ? 126 : 100);
      if (three) for (const x of [16, 62, 108]) p.slab(x, 48, 34, 18, F.STEEL, g);
      signText(p, 'GIẶT LÀ THƠM', 80, 70, '#4C82B8');
      p.slab(14, 92, 88, 72, F.STEEL, g).slab(106, 92, 40, 74, F.WHITE, g);
      const n = two ? 2 : 1;
      for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) p.g.drawImage(F.washer('front', false, i, true), 18 + i * 20, 134 - j * 26);
      p.r(110, 98, 32, 2, F.STEEL[2]);
      for (let i = 0; i < 4; i++) p.r(112 + i * 8, 100, 6, 18, F.ACCENTS[i]);
      p.box(110, 140, 32, 5, 20, F.WOOD);
      awning(p, 8, 86, 144, '#4C82B8');
    } else if (id === 'cafe') {
      shop(p, '#C98F62', three ? 34 : 60, three ? 132 : 106);
      if (three) {
        for (const x of [18, 60, 102]) p.slab(x, 44, 32, 20, F.WOODD, g);
        for (let x = 10; x < 150; x += 10) p.r(x, 66, 6, 3, '#5D9459').p(x + 2, 65, '#7FB069');
      }
      signText(p, 'QUÁN CƠM – CÀ PHÊ', 80, 70, '#8A3B2E');
      awning(p, 8, 86, 144, '#C9524E');
      p.slab(14, 102, 60, 40, F.WOODD, g).slab(80, 102, 28, 64, F.WOODD, '#8A5A3C').r(84, 108, 20, 22, g).slab(114, 102, 34, 40, F.WOODD, g);
      p.r(18, 128, 52, 2, F.WOOD[1]).r(24, 118, 6, 10, '#EDE8DF').r(36, 116, 8, 12, '#4A4854').r(52, 120, 5, 8, '#C9524E');
      const t = F.coffeeTable(24, false);
      p.g.drawImage(t, 20, 150);
      p.g.drawImage(F.chair('stool', 0), 6, 138);
      p.g.drawImage(F.chair('stool', 1), 44, 138);
      if (two) p.g.drawImage(t, 116, 150), p.g.drawImage(F.chair('stool', 2), 106, 138), p.g.drawImage(F.chair('stool', 3), 140, 138);
      for (let x = 14; x < 150; x += 12) p.r(x, 100 + (x % 24 ? 1 : 0), 3, 3, night ? '#FFF1BF' : '#E3A03F');
    } else if (id === 'gym') {
      shop(p, '#4A4E63', three ? 28 : 54, three ? 138 : 112);
      signText(p, three ? 'PHÒNG GYM 24H' : 'PHÒNG GYM', 80, three ? 34 : 60, '#C93E36');
      p.slab(12, 82, 136, 42, F.STEEL, g).slab(12, 128, 84, 36, F.STEEL, g).slab(102, 128, 40, 38, F.STEEL, g);
      if (three) p.slab(12, 54, 136, 24, F.STEEL, g);
      for (let x = 46; x < 146; x += 34) p.r(x, 83, 1, 40, F.STEEL[3]);
      for (const x of [22, 56, 90]) p.r(x, 116, 22, 4, F.DARK[1]).line(x + 18, 116, x + 21, 98, F.DARK[1]).r(x + 16, 98, 7, 2, '#E84A43').oval(x + 8, 96, 3, 3, '#DDA07A').r(x + 5, 100, 7, 9, F.ACCENTS[x % 6]).line(x + 7, 109, x + 3, 115, INK).line(x + 9, 109, x + 13, 115, INK);
      p.r(20, 156, 60, 2, F.DARK[1]);
      for (const x of [20, 40, 60]) p.r(x, 150, 4, 8, F.DARK[2]).r(x + 12, 150, 4, 8, F.DARK[2]).r(x + 4, 153, 8, 2, F.STEEL[1]);
      if (two) p.r(7, 126, 146, 2, '#E3A03F');
    } else {
      const gr = R('#8DB56B');
      p.r(4, 92, LOT_W - 8, 76, gr[1]);
      for (let i = 0; i < 70; i++) p.r(6 + rnd() * (LOT_W - 14), 94 + rnd() * 70, 2, 1, rnd() < 0.5 ? gr[0] : gr[2]);
      p.oval(112, 148, 34, 12, '#D9BE8A').oval(112, 147, 31, 10, '#EAD5A6');
      // Cầu trượt
      p.r(24, 90, 3, 56, '#C93E36').r(48, 90, 3, 56, '#C93E36').box(20, 82, 34, 5, 5, R('#E3A03F'));
      for (let y = 100; y < 144; y += 8) p.r(26, y, 23, 2, F.STEEL[1]);
      for (let i = 0; i < 40; i++) p.r(54 + i, 88 + Math.floor(i * 1.4), 3, 7, '#4C82B8').p(54 + i, 88 + Math.floor(i * 1.4), '#8DB4D6');
      // Xích đu
      p.line(100, 134, 108, 84, '#5E9A66').line(101, 134, 109, 84, '#5E9A66').line(148, 134, 140, 84, '#5E9A66').line(149, 134, 141, 84, '#5E9A66').r(106, 83, 38, 3, '#5E9A66');
      for (const x of [114, 130]) p.r(x, 86, 1, 34, F.STEEL[2]).r(x + 7, 86, 1, 34, F.STEEL[2]).r(x - 1, 120, 10, 3, '#C9524E');
      if (two) p.box(62, 146, 30, 6, 4, F.WOOD).r(64, 156, 3, 8, INK).r(87, 156, 3, 8, INK);
      if (three) p.g.drawImage(tree(1, 3), 2, 40), p.oval(20, 152, 12, 5, '#4C82B8').oval(20, 151, 9, 3, '#A9CFDA');
      signText(p, 'SÂN CHƠI', 80, 62, '#5E9A66');
      p.r(78, 76, 3, 8, F.STEEL[2]);
    }
    if (night && id !== 'playground') p.dither(8, 160, LOT_W - 16, 4, '#F6DFA0', 3);
  });

/* ───────── Thang máy & mái ───────── */

export const liftCell = (H: number, ground: boolean): HTMLCanvasElement =>
  sprite(`lift${H}${ground}`, 46, H, (p) => {
    p.r(0, 0, 44, H, '#7E97A6').r(4, 0, 36, H, '#93ADB9');
    for (let y = 0; y < H; y += 24) p.line(6, y + 20, 18, y + 4, '#B9CFD6').line(24, y + 22, 36, y + 6, '#A9C2CB');
    p.r(0, 0, 3, H, '#475061').r(41, 0, 3, H, '#475061').r(20, 0, 1, H, '#5D707D').r(23, 0, 1, H, '#5D707D').r(0, 0, 44, 3, '#2C3240').r(0, H - 3, 44, 3, '#2C3240');
  });
export const liftCabin = (door: number): HTMLCanvasElement =>
  sprite(`cabin${door}`, 34, 66, (p) => {
    p.slab(0, 0, 34, 66, R('#D8CBB4'), '#EADFC8').r(2, 2, 30, 3, '#FFF1BF').r(2, 54, 30, 10, '#A08C7C').r(4, 30, 26, 2, F.WOOD[1]);
    void door;
  });
export const roofArt = (w: number, lvl: number): HTMLCanvasElement =>
  sprite(`roof${w}${lvl}`, w, 62, (p) => {
    p.r(0, 48, w, 14, '#CFC4AF').r(0, 46, w, 3, '#F1E8D6').r(0, 45, w, 1, INK).r(0, 58, w, 4, '#A9998A');
    for (let x = 12; x < w; x += 24) p.r(x, 50, 2, 8, '#B9AA96');
    // Bồn nước inox
    for (const [x, n] of [[150, 1], [200, 1], [w - 130, lvl > 3 ? 1 : 0]] as const) if (n) {
      p.r(x + 2, 34, 3, 12, F.STEEL[3]).r(x + 32, 34, 3, 12, F.STEEL[3]).r(x, 33, 38, 2, F.STEEL[3]);
      p.slab(x, 10, 38, 24, F.STEEL).r(x + 3, 13, 30, 3, '#DCE1E6').r(x + 3, 24, 30, 2, F.STEEL[2]).r(x + 12, 11, 1, 22, F.STEEL[2]).r(x + 25, 11, 1, 22, F.STEEL[2]).r(x + 15, 7, 8, 4, F.STEEL[1]);
    }
    p.r(330, 8, 2, 38, INK).r(320, 12, 22, 1, INK).r(323, 17, 16, 1, INK).r(326, 22, 10, 1, INK);
    for (const x of [390, 490]) p.r(x, 20, 2, 26, F.STEEL[2]);
    p.r(390, 21, 101, 1, F.STEEL[3]);
    for (let i = 0; i < 9; i++) p.r(395 + i * 11, 22, 8, 12 + (i % 3) * 3, F.ACCENTS[i % 6]).r(395 + i * 11, 22, 8, 1, '#F0EADD');
    for (let i = 0; i < 4; i++) p.g.drawImage(F.plant('small', i), 20 + i * 24, 27);
    if (lvl >= 4) for (let i = 0; i < 3; i++) p.slab(w - 260 + i * 34, 30, 32, 16, R('#34507A')).r(w - 258 + i * 34, 37, 28, 1, '#8DB4D6').r(w - 244 + i * 34, 31, 1, 14, '#8DB4D6');
  });
export function lampHalo(r: number, c = '#FFF1BF'): HTMLCanvasElement {
  return sprite(`halo${r}${c}`, r * 2 + 2, r * 2 + 2, (p) => {
    p.g.globalAlpha = 0.1;
    p.oval(r, r, r, r, c);
    p.oval(r, r, Math.round(r * 0.66), Math.round(r * 0.66), c);
    p.oval(r, r, Math.round(r * 0.36), Math.round(r * 0.36), c);
  });
}
/* Bong bóng suy nghĩ */
const ICONS: Record<string, [string[], Record<string, string>]> = {
  heart: [['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#E0566A' }],
  zzz: [['bbbb...', '..b....', '.b..bbb', 'bbbb.b.', '....bbb'], { b: '#4C82B8' }],
  sad: [['.......', '.k...k.', '.......', '..kkk..', '.k...k.'], { k: INK }],
  happy: [['.......', '.k...k.', '.......', '.k...k.', '..kkk..'], { k: INK }],
  wait: [['.......', '.......', 'k..k..k', '.......', '.......'], { k: INK }],
  note: [['...kkk.', '...k.k.', '...k...', '.kkk...', '.kkk...'], { k: '#8A69A8' }],
  food: [['.w.w...', '..w.w..', 'rrrrrrr', '.rrrrr.', '..rrr..'], { w: '#9CA4B0', r: '#C9524E' }],
  shirt: [['bb.b.bb', 'bbbbbbb', '..bbb..', '..bbb..', '..bbb..'], { b: '#4C82B8' }],
  box: [['ooooooo', 'ooowooo', 'ooowooo', 'ooooooo', 'ooooooo'], { o: '#C79A5C', w: '#F0E2BE' }],
  key: [['.yy....', 'y..yyyy', 'y..y.y.', '.yy....'], { y: '#D4A74C' }],
  baby: [['..sss..', '.sssss.', '.sksks.', '.sssss.', '..rrr..'], { s: '#F3C9A2', k: INK, r: '#D9566E' }],
};
export type BubbleKind = keyof typeof ICONS;
export const bubble = (k: string): HTMLCanvasElement =>
  sprite('bub' + k, 15, 15, (p) => {
    const [rows, pal] = ICONS[k] ?? ICONS.wait;
    p.slab(0, 0, 15, 12, R('#F0EADD'), '#F6F1E4').r(5, 11, 4, 1, '#F6F1E4').p(5, 12, INK).p(8, 12, INK).r(6, 12, 2, 1, '#F6F1E4').r(6, 13, 2, 1, INK);
    p.map(4, 3, rows, pal);
  });
void makeCanvas;
