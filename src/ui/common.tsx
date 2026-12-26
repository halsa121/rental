import { useEffect, useRef, type ReactNode } from 'react';
import type { Person } from '../engine/types';
import { ageBand, characterFrame } from '../renderer/sprites';

export const money = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (a >= 1e9) return `${sign}${(a / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  if (a >= 1e6) return `${sign}${(a / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tr`;
  return `${sign}${Math.round(a / 1e3).toLocaleString('vi-VN')}k`;
};
export const dong = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export function Avatar({ person, scale = 1 }: { person: Person; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const age = ageBand(person.age);
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.clearRect(0, 0, 32, 36);
    const img = characterFrame({ seed: person.seed, female: person.gender === 'f', age, outfit: 'casual' }, 'down', 0);
    const oy = age === 'baby' ? 30 : age === 'child' ? 12 : age === 'teen' ? 6 : 2;
    c.drawImage(img, 8, oy, 32, 36, 0, 0, 32, 36);
  }, [person.seed, person.gender, age]);
  return (
    <canvas ref={ref} width={32} height={36} aria-hidden="true" className="shrink-0 border-2 border-ink bg-[#d3dfdb]" style={{ width: 32 * scale + 4, height: 36 * scale + 4, opacity: person.alive ? 1 : 0.45 }} />
  );
}

export function Bar({ value, tone }: { value: number; tone?: string }) {
  const color = tone ?? (value >= 65 ? 'var(--color-moss)' : value >= 40 ? 'var(--color-mustard)' : 'var(--color-brick)');
  return (
    <div className="h-2.5 w-full border border-ink bg-paper">
      <div className="h-full" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

export function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => before?.focus?.();
  }, []);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[rgb(36_38_82/0.6)] p-3" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`panel max-h-full w-full overflow-y-auto p-4 ${wide ? 'max-w-3xl' : 'max-w-md'}`} onKeyDown={(e) => e.key === 'Escape' && onClose?.()}>
        <div className="row mb-3 items-center">
          <h2 className="h">{title}</h2>
          {onClose && (
            <button className="btn" onClick={onClose}>
              Đóng
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="row">
      <span className="text-muted">{label}</span>
      <span className="num text-right font-medium" style={{ color: tone }}>{value}</span>
    </div>
  );
}
