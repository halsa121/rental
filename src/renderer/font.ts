/** Phông chữ pixel 3x5 có dấu tiếng Việt, dùng cho biển hiệu trên canvas */
import type { Ctx } from './pixel';

const G: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', '0': '010101101101010', '1': '010110010010111',
  '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110',
  '6': '011100110101010', '7': '111001010010010', '8': '010101010101010', '9': '010101011001110',
  '/': '001001010100100', '-': '000000111000000', '.': '000000000000010', ':': '000010000010000',
  '!': '010010010000010', ' ': '000000000000000',
};

function split(ch: string): { base: string; marks: number[] } {
  if (ch === 'Đ') return { base: 'D', marks: [-1] };
  const [base, ...marks] = ch.normalize('NFD');
  return { base, marks: marks.map((m) => m.codePointAt(0)!) };
}

export const textWidth = (text: string) => [...text.toUpperCase().normalize('NFC')].length * 4 - 1;

export function text(ctx: Ctx, str: string, px: number, py: number, color: string, scale = 1) {
  // vẽ ở tỉ lệ 1 rồi phóng theo scale để giữ nét vuông
  ctx.save();
  ctx.translate(Math.round(px), Math.round(py));
  ctx.scale(scale, scale);
  glyphs(ctx, str, color);
  ctx.restore();
}

function glyphs(c: Ctx, str: string, color: string) {
  c.fillStyle = color;
  let cx = 0;
  const y = 0;
  for (const ch of str.toUpperCase().normalize('NFC')) {
    const { base, marks } = split(ch);
    const g = G[base] ?? G[' '];
    for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(cx + (i % 3), y + Math.floor(i / 3), 1, 1);
    let above = y - 2;
    for (const m of marks) {
      if (m === -1) c.fillRect(cx - 1, y + 2, 2, 1);
      else if (m === 0x323) c.fillRect(cx + 1, y + 6, 1, 1);
      else if (m === 0x31b) c.fillRect(cx + 3, y - 1, 1, 1);
      else {
        if (m === 0x302) { c.fillRect(cx + 1, above, 1, 1); c.fillRect(cx, above + 1, 1, 1); c.fillRect(cx + 2, above + 1, 1, 1); }
        else if (m === 0x306) { c.fillRect(cx, above, 1, 1); c.fillRect(cx + 2, above, 1, 1); c.fillRect(cx + 1, above + 1, 1, 1); }
        else if (m === 0x301) { c.fillRect(cx + 2, above, 1, 1); c.fillRect(cx + 1, above + 1, 1, 1); }
        else if (m === 0x300) { c.fillRect(cx, above, 1, 1); c.fillRect(cx + 1, above + 1, 1, 1); }
        else c.fillRect(cx + 1, above + 1, 2, 1);
        above -= 2;
      }
    }
    cx += 4;
  }
}
