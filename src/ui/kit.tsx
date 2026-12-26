import { useEffect, useRef, type ReactNode } from 'react';
import type { Person } from '../engine/types';
import { Scene } from '../renderer/scene';
import { fmt, fmtShort } from '../engine/economy';
import { Icon } from './icons';

export const Money = ({ v, short, sign }: { v: number; short?: boolean; sign?: boolean }) => (
  <span className={`num whitespace-nowrap ${v < 0 ? 'text-red' : sign ? 'text-grn' : ''}`}>{sign && v > 0 ? '+' : ''}{short ? fmtShort(v) : fmt(v).replace('-', '−')}</span>
);
export function Bar({ value, max = 100, color, label }: { value: number; max?: number; color?: string; label?: string }) {
  const k = Math.max(0, Math.min(1, value / max));
  return (
    <div className="bar" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}>
      <i style={{ width: `${k * 100}%`, background: color ?? (k > 0.6 ? '#5e9a66' : k > 0.32 ? '#e5b742' : '#d2453c') }} />
    </div>
  );
}
export const Row = ({ label, children, strong }: { label: ReactNode; children: ReactNode; strong?: boolean }) => (
  <div className={`flex items-baseline justify-between gap-3 py-[3px] ${strong ? 'font-bold' : ''}`}>
    <span className={strong ? '' : 'text-mute'}>{label}</span>
    <span className="text-right">{children}</span>
  </div>
);
export const Sec = ({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) => (
  <section className="mb-4">
    <div className="mb-1 flex items-center justify-between gap-2">
      <h3 className="px text-[20px] leading-none text-navy">{title}</h3>
      {right}
    </div>
    {children}
  </section>
);
export function Canvas({ src, scale = 2, className = '', label }: { src: HTMLCanvasElement; scale?: number; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d')!.drawImage(src, 0, 0);
  }, [src]);
  return <canvas ref={ref} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`pix shrink-0 ${className}`} style={{ width: src.width * scale, height: src.height * scale }} />;
}
/** Chân dung: h px nguồn tính từ đỉnh đầu. */
export const Face = ({ p, scale = 2, h = 34, className = '' }: { p: Person; scale?: number; h?: number; className?: string }) => (
  <Canvas src={Scene.portrait(p, h)} scale={scale} className={className} />
);
export function useEsc(f: () => void) {
  const r = useRef(f);
  r.current = f;
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      r.current();
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
}
/** Hộp thoại giữa màn hình, giữ focus bên trong. */
export function Modal({ title, icon, onClose, children, foot, wide, z = 40 }: { title: string; icon?: string; onClose?: () => void; children: ReactNode; foot?: ReactNode; wide?: boolean; z?: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEsc(() => onClose?.());
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => prev?.focus?.();
  }, []);
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !box.current) return;
    const f = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,[tabindex="0"]')];
    if (!f.length) return;
    const [a, z2] = [f[0], f[f.length - 1]];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === box.current)) (e.preventDefault(), z2.focus());
    else if (!e.shiftKey && document.activeElement === z2) (e.preventDefault(), a.focus());
  };
  return (
    <div className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center p-2 sm:p-4" style={{ zIndex: z, background: 'rgba(28,38,58,.52)' }} onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onKeyDown={trap} className={`panel pop flex max-h-[calc(100%-6px)] w-[calc(100%-6px)] flex-col outline-none ${wide ? 'max-w-[900px]' : 'max-w-[540px]'}`}>
        <header className="head flex shrink-0 items-center gap-2 px-3 py-[7px]">
          {icon && <Icon name={icon} />}
          <h2 className="px min-w-0 flex-1 truncate text-[24px] leading-[28px]">{title}</h2>
          {onClose && <button className="btn sm nav !min-h-[34px] !px-1" onClick={onClose} aria-label="Đóng"><Icon name="close" size={28} /></button>}
        </header>
        <div className="scroll min-h-0 flex-1 p-3">{children}</div>
        {foot && <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 bg-sand px-3 py-2">{foot}</footer>}
      </div>
    </div>
  );
}
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, ReactNode][] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-1" role="tablist">
      {items.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id} className={`btn sm ${value === id ? 'blu on' : ''}`} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  );
}
export const Level = ({ n }: { n: number }) => (
  <span className="flex gap-[2px]" aria-label={`Cấp ${n} trên 10`}>
    {Array.from({ length: 10 }, (_, i) => <i key={i} className="block h-[12px] w-[8px]" style={{ background: i < n ? (n >= 10 ? '#d4a74c' : '#d9691d') : '#e0d0a8', boxShadow: 'inset 0 -3px 0 rgba(56,45,43,.22)' }} />)}
  </span>
);
/** Ô chỉnh giá: nút ± và thanh trượt. */
export function PriceInput({ label, value, min, max, step, onChange, hint }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; hint?: ReactNode }) {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(v / step) * step)));
  return (
    <div className="py-1">
      <div className="flex items-baseline justify-between gap-2"><span>{label}</span><b className="num">{fmt(value)}</b></div>
      <div className="flex items-center gap-1">
        <button className="btn sm nav !px-1" aria-label={`Giảm ${label}`} onClick={() => set(value - step)}><Icon name="minus" size={24} /></button>
        <input type="range" aria-label={label} min={min} max={max} step={step} value={Math.max(min, Math.min(max, value))} onChange={(e) => set(Number(e.target.value))} />
        <button className="btn sm nav !px-1" aria-label={`Tăng ${label}`} onClick={() => set(value + step)}><Icon name="plus" size={24} /></button>
      </div>
      {hint && <div className="text-[17px] text-mute">{hint}</div>}
    </div>
  );
}
export const Pay = ({ cost, cash, children, onClick, cls = 'go', disabled }: { cost: number; cash: number; children: ReactNode; onClick: () => void; cls?: string; disabled?: boolean }) => (
  <button className={`btn ${cls}`} disabled={disabled || cash < cost} onClick={onClick} title={cash < cost ? `Còn thiếu ${fmtShort(cost - cash)}` : undefined}>
    {children} <span className="num whitespace-nowrap">· {fmtShort(cost)}</span>
  </button>
);
