import type { GameState } from './types';

/** RNG có seed, lưu cùng trạng thái game */
export function rand(s: GameState): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randInt = (s: GameState, a: number, b: number) => a + Math.floor(rand(s) * (b - a + 1));
export const chance = (s: GameState, p: number) => rand(s) < p;
export const pick = <T>(s: GameState, arr: readonly T[]): T => arr[Math.floor(rand(s) * arr.length)];
export const newId = (s: GameState, prefix: string) => `${prefix}${s.nextId++}`;
