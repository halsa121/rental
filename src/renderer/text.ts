import { makeCanvas } from './pixel';

const cache = new Map<string, HTMLCanvasElement>();
/** Chữ pixel tiếng Việt: vẽ font Tiny5 rồi ép ngưỡng alpha để không có răng cưa mờ. */
export function pixelText(text: string, color: string, size = 8): HTMLCanvasElement {
  const key = `${text}|${color}|${size}`;
  let c = cache.get(key);
  if (c) return c;
  const [m, mg] = makeCanvas(4, 4);
  mg.font = `${size}px Tiny5`;
  const w = Math.ceil(mg.measureText(text).width) + 2;
  void m;
  const [cv, g] = makeCanvas(w, size + 6);
  g.font = `${size}px Tiny5`;
  g.textBaseline = 'alphabetic';
  g.fillStyle = color;
  g.fillText(text, 1, size + 2);
  const im = g.getImageData(0, 0, cv.width, cv.height);
  const [r, gg, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < im.data.length; i += 4) {
    const on = im.data[i + 3] > 105;
    im.data[i] = r;
    im.data[i + 1] = gg;
    im.data[i + 2] = b;
    im.data[i + 3] = on ? 255 : 0;
  }
  g.putImageData(im, 0, 0);
  if (cache.size > 300) cache.clear();
  cache.set(key, cv);
  return cv;
}
export const clearTextCache = () => cache.clear();

const GLYPH: Record<string, string> = { P: '110101110100100', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
/** Số 3×5 cho biển phòng và số ô đỗ xe. */
export function tinyNumber(g: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  g.fillStyle = color;
  [...text].forEach((ch, i) => {
    const s = GLYPH[ch];
    if (s) for (let k = 0; k < 15; k++) if (s[k] === '1') g.fillRect(x + i * 4 + (k % 3), y + Math.floor(k / 3), 1, 1);
  });
}
