import type { GameState } from './types';

/** Mulberry32 có trạng thái nằm trong GameState nên lưu/tải lại vẫn cho cùng một diễn biến. */
export function rand(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const chance = (s: { rng: number }, p: number) => rand(s) < p;
export const between = (s: { rng: number }, a: number, b: number) => a + rand(s) * (b - a);
export const int = (s: { rng: number }, a: number, b: number) => Math.floor(between(s, a, b + 1));
export const pick = <T,>(s: { rng: number }, arr: readonly T[]): T => arr[Math.floor(rand(s) * arr.length)];
export function weighted<T>(s: { rng: number }, items: readonly T[], w: (t: T) => number): T {
  const ws = items.map((i) => Math.max(0, w(i)));
  let r = rand(s) * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) if ((r -= ws[i]) <= 0) return items[i];
  return items[items.length - 1];
}
export function poisson(s: { rng: number }, mean: number): number {
  const L = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand(s);
  } while (p > L && k < 30);
  return k - 1;
}
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const uid = (s: GameState, prefix: string) => prefix + (++s.uid).toString(36);
