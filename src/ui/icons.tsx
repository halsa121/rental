import { useMemo } from 'react';
import { INK, makeCanvas, Pen, R } from '../renderer/pixel';

/** Bộ icon pixel 14×14 vẽ bằng code, dùng chung bảng màu với cảnh game. */
const Y = R('#E5B742');
const RD = R('#D2453C');
const BL = R('#4C82B8');
const GR = R('#5E9A66');
const WD = R('#B98555');
const ST = R('#9CA4B0');
const PP = R('#F0EADD');
const NV = '#23364D';
const D: Record<string, (p: Pen) => void> = {
  room: (p) => p.slab(1, 5, 12, 8, PP).r(4, 1, 6, 1, INK).r(2, 3, 10, 1, INK).r(3, 2, 8, 1, RD[1]).r(1, 4, 12, 1, RD[1]).r(0, 5, 14, 1, INK).r(6, 8, 3, 5, WD[1]).r(3, 8, 2, 2, BL[1]).r(10, 8, 2, 2, BL[1]),
  build: (p) => p.line(3, 12, 9, 6, WD[1]).line(4, 12, 10, 6, WD[2]).line(2, 12, 8, 6, WD[3]).r(6, 1, 6, 4, ST[1]).frame(5, 1, 8, 5, INK).r(6, 2, 6, 1, ST[0]).r(11, 5, 2, 2, INK),
  people: (p) => p.oval(5, 4, 3, 3, INK).oval(5, 4, 2, 2, '#F3C9A2').r(3, 2, 4, 1, WD[2]).slab(1, 8, 8, 5, BL).oval(10, 5, 2, 2, INK).r(9, 4, 2, 3, '#F3C9A2').r(9, 8, 4, 5, RD[1]).r(13, 8, 1, 5, INK).r(9, 13, 4, 1, INK),
  price: (p) => p.slab(1, 2, 12, 10, Y).r(3, 5, 3, 1, INK).r(3, 7, 5, 1, INK).r(3, 9, 4, 1, INK).oval(10, 6, 2, 2, RD[1]),
  coin: (p) => p.oval(7, 7, 6, 6, INK).oval(7, 7, 5, 5, Y[1]).oval(7, 6, 4, 3, Y[0]).r(6, 4, 2, 6, Y[3]).r(5, 6, 5, 1, Y[3]),
  chart: (p) => p.slab(0, 1, 14, 12, PP).r(3, 8, 2, 3, BL[1]).r(6, 6, 2, 5, GR[1]).r(9, 3, 2, 8, RD[1]).r(2, 11, 10, 1, INK),
  map: (p) => p.slab(0, 2, 14, 10, GR).r(4, 3, 1, 8, GR[2]).r(9, 3, 1, 8, GR[2]).line(2, 9, 6, 5, PP[1]).line(6, 5, 11, 8, PP[1]).oval(10, 4, 2, 2, RD[1]).p(10, 7, RD[1]),
  owner: (p) => p.oval(7, 5, 4, 4, INK).oval(7, 5, 3, 3, '#F3C9A2').r(4, 1, 7, 3, Y[1]).r(3, 3, 8, 1, Y[3]).slab(2, 9, 10, 5, GR).r(6, 9, 2, 4, PP[1]),
  star: (p) => p.map(1, 1, ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkkwyykkkk', 'kywwwwyyyyyk', '.kyywyyyyyk.', '..kyyyyyyk..', '..kyyyyyok..', '.kyyyooyyok.', '.kyookkooyk.', '.kkk....kkk.'], { k: INK, y: Y[1], w: Y[0], o: Y[2] }),
  log: (p) => p.slab(2, 1, 10, 12, PP).r(4, 4, 6, 1, INK).r(4, 6, 6, 1, INK).r(4, 8, 4, 1, INK).r(2, 1, 2, 12, RD[1]),
  gear: (p) => p.r(5, 0, 4, 14, INK).r(0, 5, 14, 4, INK).oval(7, 7, 5, 5, INK).oval(7, 7, 4, 4, ST[1]).r(6, 1, 2, 2, ST[1]).r(6, 11, 2, 2, ST[1]).r(1, 6, 2, 2, ST[1]).r(11, 6, 2, 2, ST[1]).oval(7, 7, 1, 1, INK),
  bug: (p) => p.oval(7, 8, 4, 5, INK).oval(7, 8, 3, 4, GR[1]).r(6, 4, 2, 9, GR[3]).line(1, 4, 4, 6, INK).line(12, 4, 9, 6, INK).r(0, 8, 3, 1, INK).r(11, 8, 3, 1, INK).line(2, 13, 4, 11, INK).line(11, 13, 9, 11, INK),
  up: (p) => p.r(6, 1, 2, 1, INK).r(5, 2, 4, 1, GR[1]).r(4, 3, 6, 1, GR[1]).r(3, 4, 8, 1, GR[1]).r(2, 5, 10, 1, GR[1]).r(5, 6, 4, 6, GR[1]).r(5, 12, 4, 1, INK).r(4, 7, 1, 5, INK).r(9, 7, 1, 5, INK).r(1, 6, 4, 1, INK).r(9, 6, 4, 1, INK).r(6, 2, 1, 9, GR[0]),
  heart: (p) => p.map(1, 2, ['.kk...kk..', 'krrk.krrkk', 'krwrkrrrrk', 'krrrrrrrrk', 'krrrrrrrrk', '.krrrrrrk.', '..krrrrk..', '...krrk...', '....kk....'], { k: INK, r: '#E0566A', w: '#F6C6CE' }),
  drop: (p) => p.r(6, 1, 2, 2, INK).r(5, 3, 4, 2, BL[1]).r(4, 5, 6, 2, BL[1]).oval(7, 8, 4, 4, INK).oval(7, 8, 3, 3, BL[1]).r(5, 7, 1, 3, BL[0]),
  bolt: (p) => p.map(2, 1, ['...kkkk.', '..kyyk..', '..kyyk..', '.kyyk...', '.kyykkk.', 'kyyyyyk.', 'kkkkyk..', '..kyyk..', '..kyk...', '.kyk....', '.kk.....'], { k: INK, y: Y[1] }),
  snow: (p) => p.r(6, 1, 2, 12, BL[0]).r(1, 6, 12, 2, BL[0]).line(3, 3, 10, 10, BL[1]).line(10, 3, 3, 10, BL[1]),
  lift: (p) => p.slab(1, 0, 12, 14, ST).r(3, 2, 3, 10, PP[1]).r(8, 2, 3, 10, PP[1]).p(4, 5, INK).r(3, 6, 3, 1, INK).p(9, 8, INK).r(8, 7, 3, 1, INK),
  lock: (p) => p.r(4, 1, 6, 1, INK).r(3, 2, 2, 5, INK).r(9, 2, 2, 5, INK).slab(2, 6, 10, 8, Y).r(6, 8, 2, 4, INK),
  fire: (p) => p.oval(7, 9, 5, 4, INK).r(5, 2, 4, 5, INK).oval(7, 9, 4, 3, RD[1]).r(6, 3, 2, 5, RD[1]).oval(7, 10, 2, 2, Y[1]),
  note: (p) => p.r(5, 2, 7, 2, INK).r(5, 2, 1, 9, INK).r(11, 2, 1, 8, INK).oval(4, 11, 2, 2, INK).oval(10, 10, 2, 2, INK),
  paw: (p) => p.oval(7, 9, 4, 3, WD[2]).oval(3, 5, 1, 2, WD[2]).oval(11, 5, 1, 2, WD[2]).oval(6, 3, 1, 2, WD[2]).oval(9, 3, 1, 2, WD[2]),
  leaf: (p) => p.oval(8, 5, 5, 4, INK).oval(8, 5, 4, 3, GR[1]).line(1, 13, 10, 4, GR[3]),
  shirt: (p) => p.map(1, 2, ['kkkk..kkkk', 'kbbbkkbbbk', 'kbbbbbbbbk', 'kkkbbbbkkk', '..kbbbbk..', '..kbbbbk..', '..kbbbbk..', '..kbbbbk..', '..kkkkkk..'], { k: INK, b: BL[1] }),
  shield: (p) => p.slab(2, 1, 10, 7, BL).r(3, 8, 8, 2, BL[1]).r(4, 10, 6, 1, BL[1]).r(5, 11, 4, 1, BL[2]).r(6, 12, 2, 1, INK).r(2, 8, 1, 2, INK).r(11, 8, 1, 2, INK).r(6, 3, 2, 6, PP[1]).r(4, 5, 6, 2, PP[1]),
  shop: (p) => p.slab(1, 6, 12, 7, PP).r(0, 2, 14, 4, RD[1]).r(3, 2, 3, 4, PP[1]).r(8, 2, 3, 4, PP[1]).frame(0, 1, 14, 6, INK).r(3, 8, 3, 5, WD[1]).r(8, 8, 4, 3, BL[1]),
  trash: (p) => p.r(5, 0, 4, 2, INK).slab(1, 2, 12, 3, GR).r(2, 5, 10, 8, GR[1]).frame(2, 4, 10, 10, INK).r(5, 6, 1, 6, GR[2]).r(8, 6, 1, 6, GR[2]),
  bike: (p) => p.oval(3, 10, 3, 3, INK).oval(3, 10, 1, 1, ST[0]).oval(11, 10, 3, 3, INK).oval(11, 10, 1, 1, ST[0]).r(3, 6, 7, 3, RD[1]).r(3, 5, 4, 1, INK).r(9, 3, 2, 5, RD[1]).r(8, 2, 3, 1, INK),
  gate: (p) => p.slab(0, 2, 3, 12, WD).slab(11, 2, 3, 12, WD).r(3, 4, 8, 1, NV).r(3, 12, 8, 1, NV).r(4, 4, 1, 9, NV).r(6, 4, 2, 9, NV).r(9, 4, 1, 9, NV),
  horn: (p) => p.r(2, 5, 4, 4, PP[1]).frame(1, 4, 5, 6, INK).r(6, 4, 2, 6, RD[1]).r(8, 3, 2, 8, RD[1]).r(10, 1, 2, 12, INK).r(3, 10, 2, 3, INK),
  warn: (p) => p.r(6, 1, 2, 2, INK).r(5, 3, 4, 2, Y[1]).r(4, 5, 6, 3, Y[1]).r(3, 8, 8, 2, Y[1]).r(2, 10, 10, 2, Y[1]).r(1, 12, 12, 1, INK).r(6, 5, 2, 4, INK).r(6, 10, 2, 1, INK),
  check: (p) => p.line(2, 7, 5, 10, GR[2]).line(2, 6, 5, 9, GR[1]).line(5, 10, 12, 3, GR[2]).line(5, 9, 12, 2, GR[1]),
  close: (p) => { for (const d of [0, 1]) p.line(3 + d, 3, 10, 10 - d, PP[1]).line(3, 3 + d, 10 - d, 10, PP[1]).line(10 - d, 3, 3, 10 - d, PP[1]).line(10, 3 + d, 3 + d, 10, PP[1]); },
  back: (p) => { for (let i = 0; i < 5; i++) p.r(3 + i, 7 - i, 1, 1 + i * 2, PP[1]); p.r(8, 5, 4, 5, PP[1]); },
  pause: (p) => p.r(3, 3, 3, 8, PP[1]).r(8, 3, 3, 8, PP[1]),
  plus: (p) => p.r(6, 3, 2, 8, PP[1]).r(3, 6, 8, 2, PP[1]),
  minus: (p) => p.r(3, 6, 8, 2, PP[1]),
  sunny: (p) => p.oval(7, 7, 3, 3, Y[1]).r(6, 0, 2, 2, Y[1]).r(6, 12, 2, 2, Y[1]).r(0, 6, 2, 2, Y[1]).r(12, 6, 2, 2, Y[1]).r(2, 2, 2, 2, Y[1]).r(10, 2, 2, 2, Y[1]).r(2, 10, 2, 2, Y[1]).r(10, 10, 2, 2, Y[1]),
  hot: (p) => p.oval(7, 7, 4, 4, RD[1]).oval(7, 7, 3, 3, Y[1]).r(6, 0, 2, 2, RD[1]).r(6, 12, 2, 2, RD[1]).r(0, 6, 2, 2, RD[1]).r(12, 6, 2, 2, RD[1]),
  cloudy: (p) => p.oval(5, 6, 4, 3, ST[0]).oval(9, 7, 4, 3, PP[1]).r(2, 8, 10, 3, PP[1]),
  rain: (p) => p.oval(5, 4, 4, 3, ST[1]).oval(9, 5, 4, 3, ST[0]).r(3, 9, 1, 3, BL[1]).r(7, 10, 1, 3, BL[1]).r(11, 9, 1, 3, BL[1]),
  drizzle: (p) => p.oval(5, 4, 4, 3, ST[0]).oval(9, 5, 4, 3, PP[1]).r(4, 10, 1, 2, BL[0]).r(8, 11, 1, 2, BL[0]).r(11, 9, 1, 2, BL[0]),
  storm: (p) => p.oval(5, 4, 4, 3, ST[2]).oval(9, 5, 4, 3, ST[1]).map(5, 7, ['.yy', 'yy.', 'yyy', '.y.', 'y..'], { y: Y[1] }).r(3, 9, 1, 3, BL[1]).r(11, 9, 1, 3, BL[1]),
  cold: (p) => p.r(6, 1, 2, 12, BL[0]).r(1, 6, 12, 2, BL[0]).line(3, 3, 10, 10, BL[1]).line(10, 3, 3, 10, BL[1]),
  door: (p) => p.slab(3, 0, 8, 14, WD).r(5, 2, 4, 4, WD[2]).p(9, 8, Y[1]),
  hand: (p) => p.slab(1, 1, 9, 12, PP).r(3, 4, 5, 1, INK).r(3, 6, 5, 1, INK).line(6, 11, 12, 5, BL[1]).line(7, 11, 13, 5, BL[2]),
  face: (p) => p.oval(7, 7, 6, 6, INK).oval(7, 7, 5, 5, Y[1]).r(4, 5, 2, 2, INK).r(8, 5, 2, 2, INK).r(5, 9, 4, 1, INK).p(4, 8, INK).p(9, 8, INK),
  tree: (p) => p.slab(0, 1, 6, 4, RD).slab(8, 1, 6, 4, BL).slab(4, 9, 6, 4, GR).r(3, 5, 1, 2, INK).r(10, 5, 1, 2, INK).r(3, 6, 8, 1, INK).r(7, 6, 1, 3, INK),
};
export type IconName = keyof typeof D;
const urls = new Map<string, string>();
function url(name: string) {
  let u = urls.get(name);
  if (!u) {
    const [c, g] = makeCanvas(14, 14);
    (D[name] ?? D.warn)(new Pen(g));
    urls.set(name, (u = c.toDataURL()));
  }
  return u;
}
export function Icon({ name, size = 28, className = '' }: { name: string; size?: number; className?: string }) {
  const src = useMemo(() => url(name), [name]);
  return <img src={src} width={size} height={size} alt="" draggable={false} className={`pix inline-block shrink-0 ${className}`} />;
}
