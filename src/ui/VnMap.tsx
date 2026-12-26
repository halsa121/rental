import { PROVINCES } from '../data/locations';
import { INK, makeCanvas, mix, noise, Pen } from '../renderer/pixel';
import { pixelText } from '../renderer/text';
import { Canvas } from './kit';

/** Đường biên giản lược [kinh độ, vĩ độ]. */
const LAND: [number, number][] = [
  [102.15, 22.4], [102.5, 22.75], [103.0, 22.45], [103.5, 22.6], [103.95, 22.5], [104.4, 22.75], [104.8, 22.95], [105.35, 23.35], [105.9, 23.0], [106.7, 22.85], [106.55, 22.35], [106.7, 21.95], [107.35, 21.6], [108.05, 21.55],
  [107.6, 21.2], [107.1, 20.95], [106.75, 20.7], [106.55, 20.25], [105.95, 19.9], [105.8, 19.3], [105.65, 18.9], [105.9, 18.4], [106.45, 17.9], [106.5, 17.65], [107.1, 17.0], [107.75, 16.55], [108.2, 16.15], [108.5, 15.75], [108.9, 15.3],
  [109.05, 14.7], [109.25, 13.8], [109.3, 13.0], [109.45, 12.85], [109.2, 12.3], [109.2, 11.9], [108.95, 11.35], [108.2, 10.95], [107.55, 10.45], [107.05, 10.35], [106.75, 10.4], [106.7, 9.95], [106.5, 9.55], [105.9, 9.3], [105.3, 8.8],
  [104.75, 8.6], [104.85, 9.2], [104.9, 9.9], [104.55, 10.4], [105.05, 10.9], [105.8, 10.95], [106.15, 11.05], [105.85, 11.6], [106.4, 11.7], [106.95, 12.05], [107.55, 12.35], [107.6, 13.4], [107.35, 14.1], [107.55, 14.7], [107.5, 15.3],
  [107.2, 15.9], [106.65, 16.5], [106.55, 16.95], [105.7, 17.65], [105.2, 18.35], [104.0, 18.9], [103.9, 19.3], [104.6, 19.6], [104.1, 20.0], [104.6, 20.65], [103.8, 20.75], [103.1, 20.9], [102.95, 21.7], [102.7, 21.7],
];
const S = 14;
const L0 = 101.4;
const T0 = 23.8;
export const MW = Math.round((115.6 - L0) * S);
export const MH = Math.round((T0 - 7.9) * S);
const px = (lon: number) => (lon - L0) * S;
const py = (lat: number) => (T0 - lat) * S;
const inside = (x: number, y: number) => {
  let c = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [xi, yi] = LAND[i];
    const [xj, yj] = LAND[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
let art: HTMLCanvasElement | undefined;
function draw() {
  if (art) return art;
  const [c, g] = makeCanvas(MW, MH);
  const p = new Pen(g);
  p.r(0, 0, MW, MH, '#8FC4DB');
  const r = noise(4);
  for (let i = 0; i < 90; i++) p.r(r() * MW, r() * MH, 4 + r() * 5, 1, '#A9D4E4');
  const on = (x: number, y: number) => inside(L0 + (x + 0.5) / S, T0 - (y + 0.5) / S);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (on(x, y)) {
      const lat = T0 - y / S;
      const hill = Math.sin(x * 0.9) + Math.sin(y * 0.7 + x * 0.4) > 0.9 && !on(x + 9, y) === false;
      const base = lat > 20 ? '#8DB56E' : lat > 12 ? '#A6C078' : '#8FC07A';
      p.p(x, y, !on(x + 1, y) || !on(x, y + 1) ? mix(base, '#3B2A4A', 0.35) : !on(x - 1, y) || !on(x, y - 1) ? mix(base, '#FFF0C8', 0.4) : hill ? mix(base, '#4F6B4A', 0.25) : base);
    } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) p.p(x, y, INK);
    else if (on(x - 3, y) || on(x, y - 3)) p.p(x, y, '#74AFCB');
  }
  // Phú Quốc, Côn Đảo, quần đảo Hoàng Sa và Trường Sa
  p.oval(px(104.0), py(10.25), 2, 3, INK).oval(px(104.0), py(10.25), 1, 2, '#8FC07A').r(px(106.6), py(8.7), 2, 2, INK);
  for (const [a, b] of [[111.6, 16.55], [112.0, 16.9], [112.35, 16.65], [111.8, 16.1], [112.7, 16.35], [111.9, 9.2], [112.6, 9.9], [113.2, 8.9], [113.9, 10.2], [114.3, 9.5], [114.4, 10.8], [112.9, 8.4], [113.6, 11.1], [111.95, 8.65]]) p.r(px(a) - 1, py(b), 4, 3, INK).r(px(a), py(b), 2, 1, '#E9D7A0').r(px(a), py(b) + 1, 2, 1, '#8FC07A');
  const t = (s: string, lon: number, lat: number) => g.drawImage(pixelText(s, '#23507A'), Math.round(px(lon)), Math.round(py(lat)));
  t('QĐ. Hoàng Sa', 110.9, 17.95);
  t('QĐ. Trường Sa', 111.1, 12.4);
  t('Biển Đông', 111, 14.6);
  return (art = c);
}
/** Bản đồ pixel với ghim tỉnh/thành bấm được. */
export function VnMap({ value, owned, onPick, scale = 2 }: { value?: string; owned: Set<string>; onPick: (id: string) => void; scale?: number }) {
  const LEFT = new Set(['hn', 'hcm', 'ct', 'hue']);
  return (
    <div className="relative mx-auto shrink-0" style={{ width: MW * scale, height: MH * scale, boxShadow: '0 0 0 3px #23364d' }}>
      <Canvas src={draw()} scale={scale} className="block" label="Bản đồ Việt Nam" />
      {PROVINCES.map((p) => {
        const on = value === p.id;
        const l = LEFT.has(p.id);
        return (
          <button key={p.id} className={`absolute flex -translate-y-1/2 cursor-pointer items-center gap-1 ${l ? '-translate-x-[calc(100%-9px)] flex-row-reverse' : '-translate-x-[9px]'}`} style={{ left: px(p.lon) * scale, top: (py(p.lat) + ({ bn: -5, hp: 4, bd: -5 }[p.id] ?? 0)) * scale, zIndex: on ? 3 : 2 }} aria-pressed={on} onClick={() => onPick(p.id)}>
            <i className={`block h-[18px] w-[18px] ${on ? 'nudge' : ''}`} style={{ background: owned.has(p.id) ? '#f3c14b' : '#d2453c', boxShadow: 'inset 0 0 0 3px #382d2b, inset 0 6px 0 rgba(255,240,200,.45)' }} />
            <span className={`whitespace-nowrap px-[5px] text-[17px] leading-[20px] ${on ? 'bg-navy font-bold text-cream' : 'bg-cream text-ink'}`}>{p.name}</span>
          </button>
        );
      })}
    </div>
  );
}
