/**
 * Bộ sinh số ngẫu nhiên có seed (mulberry32). Mỗi mảng của game có một luồng riêng,
 * nên thêm một lần gieo ở sự kiện không làm lệch ứng viên. Trạng thái nằm trong file save.
 */
export const RNG_STREAMS = ['applicants', 'events', 'lifecycle', 'misc'] as const;
export type RngStream = (typeof RNG_STREAMS)[number];
export type RngState = Record<RngStream, number>;

export function createRng(seed: number): RngState {
  const root = { misc: seed >>> 0 };
  const draw = () => Math.floor(step(root, 'misc') * 0x1_0000_0000);
  return { applicants: draw(), events: draw(), lifecycle: draw(), misc: draw() };
}

function step<K extends string>(state: Record<K, number>, stream: K): number {
  state[stream] = (state[stream] + 0x6d2b79f5) >>> 0;
  let t: number = state[stream];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
}

/** Số thực trong [0, 1). */
export function random(state: RngState, stream: RngStream): number {
  return step(state, stream);
}

/** Số nguyên trong [min, max], kể cả hai đầu. */
export function randomInt(state: RngState, stream: RngStream, min: number, max: number): number {
  return min + Math.floor(random(state, stream) * (max - min + 1));
}

export function chance(state: RngState, stream: RngStream, probability: number): boolean {
  return random(state, stream) < probability;
}

export function pick<T>(state: RngState, stream: RngStream, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick: danh sách rỗng');
  return items[randomInt(state, stream, 0, items.length - 1)] as T;
}
