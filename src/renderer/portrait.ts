/** Chân dung bán thân 96x96 vẽ pixel: tóc nhiều sắc độ, mắt có ánh sáng, cổ áo nhiều lớp */
import { cached, dot, ellipse, line, poly, rect, rrect, type Ctx } from './pixel';
import { bodyOf, h, outline, type Look } from './sprites';

export type Mood = 'happy' | 'normal' | 'sad';
export const moodOf = (happiness: number): Mood => (happiness >= 65 ? 'happy' : happiness >= 40 ? 'normal' : 'sad');

export const PORTRAIT = 96;

export function portraitFrame(look: Look, mood: Mood, blink: boolean): HTMLCanvasElement {
  const key = `pt|${look.seed}|${look.female}|${look.age}|${look.outfit}|${mood}|${blink}`;
  return cached(key, PORTRAIT, PORTRAIT, (c) => draw(c, look, mood, blink));
}

const lock = (c: Ctx, x: number, y: number, w: number, len: number, lean: number, color: string, shine?: string) => {
  poly(c, [[x, y], [x + w, y], [x + w * 0.7 + lean, y + len * 0.7], [x + w / 2 + lean * 1.6, y + len]], color);
  if (shine) line(c, x + w * 0.35, y + 2, x + w * 0.4 + lean, y + len * 0.6, shine);
};

function draw(c: Ctx, look: Look, mood: Mood, blink: boolean) {
  const b = bodyOf(look);
  const [hl, hm, hd] = b.hair;
  const [skin, shade, edge] = b.skin;
  const [sl, sd] = b.shirt;
  const small = look.age === 'child' || look.age === 'baby';
  const cy = small ? 46 : 42; // tâm mặt
  const long = b.female && b.style < 2 && !small;

  // tóc sau
  if (b.female) {
    rrect(c, 17, cy - 26, 62, long ? 70 : 50, hd, 26);
    rrect(c, 21, cy - 20, 54, long ? 58 : 38, hm, 20);
    if (long) for (let i = 0; i < 5; i++) lock(c, 19 + i * 12, cy + 30, 12, 20, i - 2, i % 2 ? hm : hd);
    if (b.style === 2) { ellipse(c, 72, cy - 22, 12, 12, hd); ellipse(c, 71, cy - 23, 9, 9, hm); line(c, 66, cy - 29, 76, cy - 27, hl); }
  } else ellipse(c, 48, cy - 2, 30, 28, hd);

  // vai và áo
  poly(c, [[14, 96], [18, 78], [30, 70], [66, 70], [78, 78], [82, 96]], sl);
  poly(c, [[62, 70], [78, 78], [82, 96], [66, 96]], sd);
  // cổ
  rect(c, 40, cy + 18, 16, 14, shade);
  rect(c, 40, cy + 24, 11, 8, skin);
  // cổ áo trong và ve áo
  poly(c, [[36, 70], [48, 88], [60, 70]], '#FAF5EA');
  poly(c, [[42, 70], [48, 80], [54, 70]], skin);
  poly(c, [[34, 68], [42, 68], [47, 90], [32, 80]], sl);
  poly(c, [[62, 68], [54, 68], [49, 90], [64, 80]], sd);
  line(c, 34, 69, 47, 89, '#FFF8EA');
  line(c, 62, 69, 49, 89, '#FFF8EA');
  for (const y of [89, 94]) rect(c, 47, y, 3, 2, sd);
  if (look.outfit === 'shipper') rect(c, 18, 86, 62, 5, '#FAF5EA');

  // mặt
  const fw = small ? 25 : 23;
  rrect(c, 48 - fw, cy - 24, fw * 2, 40, skin, 16);
  poly(c, [[48 - fw, cy + 6], [48 + fw, cy + 6], [48 + 9, cy + 23], [48 - 9, cy + 23]], skin);
  poly(c, [[48 + fw - 5, cy - 6], [48 + fw, cy - 6], [48 + fw, cy + 7], [48 + 9, cy + 23], [48 + 5, cy + 23], [48 + fw - 5, cy + 7]], shade);
  // tai
  rrect(c, 48 - fw - 4, cy - 1, 7, 13, skin, 3);
  rrect(c, 48 + fw - 3, cy - 1, 7, 13, shade, 3);
  if (b.female && !small && h(look.seed, 11) % 2) { ellipse(c, 48 - fw - 1, cy + 14, 2, 2, '#E0B250'); ellipse(c, 48 + fw + 1, cy + 14, 2, 2, '#E0B250'); }

  // mắt
  const lash = '#3B2430';
  const iris = ['#7A4634', '#4E6394', '#56744E'][b.style % 3];
  const irisL = ['#C08560', '#8FA8D6', '#92B480'][b.style % 3];
  for (const [ex, dir] of [[29, -1], [56, 1]]) {
    const w = 11;
    const ey = cy - 2;
    if (blink) {
      line(c, ex, ey + 6, ex + 4, ey + 8, lash);
      line(c, ex + 4, ey + 8, ex + w, ey + 6, lash);
      line(c, ex, ey + 7, ex + 4, ey + 9, lash);
    } else {
      rrect(c, ex, ey, w, 13, '#FFF8EE', 4);
      rrect(c, ex + 2, ey + 1, 8, 12, iris, 3);
      rect(c, ex + 3, ey + 8, 6, 4, irisL);
      rrect(c, ex + 4, ey + 3, 4, 6, lash, 1);
      rect(c, ex + 3, ey + 2, 3, 3, '#FFFDF7');
      rect(c, ex + 8, ey + 9, 2, 2, '#FFFDF7');
      rect(c, ex - 1, ey - 1, w + 2, 3, lash);
      dot(c, dir < 0 ? ex - 2 : ex + w + 1, ey, lash);
      if (b.female) { dot(c, dir < 0 ? ex - 3 : ex + w + 2, ey - 1, lash); }
      rect(c, ex + 2, ey + 13, 7, 1, shade);
    }
    // lông mày theo tâm trạng
    const inner = mood === 'sad' ? -3 : mood === 'happy' ? 0 : 0;
    const bx = ex, by = ey - 8;
    line(c, bx, by + (dir < 0 ? 0 : inner), bx + w, by + (dir < 0 ? inner : 0), hd);
    line(c, bx, by + 1 + (dir < 0 ? 0 : inner), bx + w, by + 1 + (dir < 0 ? inner : 0), hd);
  }
  // má, mũi, miệng
  for (const x of [28, 60]) { rect(c, x, cy + 13, 8, 3, 'rgba(240,120,110,0.45)'); for (let i = 0; i < 3; i++) dot(c, x + 1 + i * 3, cy + 14, 'rgba(210,90,90,0.6)'); }
  rect(c, 48, cy + 9, 2, 4, shade);
  const my = cy + 17;
  if (mood === 'happy') {
    poly(c, [[42, my - 1], [54, my - 1], [50, my + 5], [46, my + 5]], '#9C3F46');
    rect(c, 45, my + 3, 6, 2, '#E58A86');
  } else if (mood === 'sad') {
    line(c, 43, my + 3, 46, my, '#A9565A');
    rect(c, 46, my, 4, 1, '#A9565A');
    line(c, 50, my, 53, my + 3, '#A9565A');
  } else rect(c, 44, my + 1, 8, 2, '#A9565A');
  if (look.age === 'elder') {
    line(c, 30, cy + 16, 34, cy + 20, shade);
    line(c, 66, cy + 16, 62, cy + 20, shade);
    rect(c, 34, cy - 17, 12, 1, shade);
    rect(c, 50, cy - 17, 12, 1, shade);
    for (const x of [26, 53]) { for (const y of [cy - 4, cy + 13]) rect(c, x, y, 17, 2, '#6B5A62'); for (const xx of [x, x + 16]) rect(c, xx, cy - 4, 2, 19, '#6B5A62'); }
    rect(c, 43, cy + 2, 10, 2, '#6B5A62');
  }
  if (!b.female && look.age === 'adult' && h(look.seed, 12) % 4 === 0) for (let i = 0; i < 22; i++) dot(c, 38 + ((i * 7) % 20), cy + 20 + (i % 3), edge);

  // tóc mái
  ellipse(c, 48, cy - 20, fw + 5, 15, hm);
  rrect(c, 48 - fw - 5, cy - 22, (fw + 5) * 2, 10, hm, 5);
  lock(c, 40, cy - 34, 7, -10, -3, hm);
  lock(c, 50, cy - 33, 6, -8, 3, hd);
  const styles: [number, number, number, number][][] = [
    [[-28, 14, 30, 3], [-18, 16, 22, 4], [-6, 13, 17, 5], [5, 12, 15, -5], [15, 14, 24, -3]],
    [[-28, 13, 24, -1], [-17, 13, 19, -1], [-6, 13, 20, 0], [5, 13, 18, 1], [16, 13, 23, 1]],
    [[-28, 15, 34, -2], [-17, 17, 15, 9], [-3, 14, 13, 10], [8, 13, 17, 6], [17, 12, 29, 1]],
    [[-28, 14, 32, -1], [-18, 13, 20, -7], [-1, 12, 17, 6], [9, 13, 23, 4], [18, 11, 33, 0]],
  ];
  styles[b.style].forEach(([x, w, len, lean], i) => lock(c, 48 + x, cy - 24, w, len, lean, i % 2 ? hd : hm, hl));
  // tóc mai
  const side = b.female ? (long ? 46 : 34) : 26;
  lock(c, 48 - fw - 7, cy - 18, 10, side, 1, hm, hl);
  lock(c, 48 + fw - 3, cy - 18, 10, side, -1, hd);
  // vệt sáng đỉnh đầu
  for (const [x0, y0, x1, y1] of [[-18, -26, -9, -31], [-7, -32, 6, -32], [9, -31, 17, -27]]) {
    line(c, 48 + x0, cy + y0, 48 + x1, cy + y1, hl);
    line(c, 48 + x0, cy + y0 + 1, 48 + x1, cy + y1 + 1, hl);
  }
  if (look.outfit === 'shipper') { rrect(c, 20, cy - 36, 56, 18, sl, 12); rect(c, 18, cy - 20, 60, 5, sd); }

  outline(c, PORTRAIT, PORTRAIT, edge, skin);
}
