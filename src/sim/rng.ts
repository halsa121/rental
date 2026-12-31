/**
 * Bộ sinh số ngẫu nhiên có seed (mulberry32). Mỗi mảng của game có một luồng riêng,
 * nên thêm một lần gieo ở sự kiện không làm lệch ứng viên. Trạng thái nằm trong file save.
 */
export const RNG_STREAMS = ['applicants', 'events', 'lifecycle', 'misc', 'tenants', 'weather'] as const;
export type RngStream = (typeof RNG_STREAMS)[number];
export type RngState = Record<RngStream, number>;

export function createRng(seed: number): RngState {
  const root = { misc: seed >>> 0 };
  const draw = () => Math.floor(step(root, 'misc') * 0x1_0000_0000);
  return { applicants: draw(), events: draw(), lifecycle: draw(), misc: draw(), tenants: draw(), weather: draw() };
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

/** Chọn theo trọng số. null khi mọi trọng số bằng 0. */
export function pickWeighted<T>(state: RngState, stream: RngStream, items: readonly (readonly [T, number])[]): T | null {
  const total = items.reduce((sum, [, weight]) => sum + weight, 0);
  let left = random(state, stream) * total;
  if (total <= 0) return null;
  for (const [item, weight] of items) {
    left -= weight;
    if (left < 0) return item;
  }
  return items.findLast(([, weight]) => weight > 0)![0];
}

/** Số lần xảy ra khi trung bình là `mean` (phân phối Poisson). */
export function poisson(state: RngState, stream: RngStream, mean: number): number {
  const limit = Math.exp(-mean);
  let count = 0;
  for (let p = random(state, stream); p > limit; p *= random(state, stream)) count++;
  return count;
}
