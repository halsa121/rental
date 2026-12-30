/** Ánh sáng theo giờ. Một ngày trên màn hình là một tháng trong game, chỉ để ngắm. */
export interface Daylight {
  /** Màu nhân lên toàn cảnh. */
  tint: number;
  skyTop: number;
  skyBottom: number;
  /** Đèn đường: 0 tắt, 1 sáng hẳn. */
  lamp: number;
}

const DAY: Daylight = { tint: 0xffffff, skyTop: 0x6fa8d0, skyBottom: 0xd3e8e6, lamp: 0 };
const DUSK: Daylight = { tint: 0xffc9a6, skyTop: 0x8f86b8, skyBottom: 0xffc58e, lamp: 0.4 };
const NIGHT: Daylight = { tint: 0x7c84c0, skyTop: 0x232a5a, skyBottom: 0x6a6ea6, lamp: 1 };
const DAWN: Daylight = { tint: 0xffdcc8, skyTop: 0x86a6cf, skyBottom: 0xffdcb4, lamp: 0.2 };

const KEYS: [number, Daylight][] = [
  [0, DAY],
  [0.52, DAY],
  [0.64, DUSK],
  [0.74, NIGHT],
  [0.9, NIGHT],
  [0.96, DAWN],
  [1, DAY],
];

export function mix(a: number, b: number, t: number): number {
  const channel = (shift: number) => {
    const x = (a >> shift) & 0xff;
    const y = (b >> shift) & 0xff;
    return Math.round(x + (y - x) * t) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** `t` từ 0 (đầu tháng, buổi sáng) đến 1. */
export function daylightAt(t: number): Daylight {
  const end = KEYS.findIndex(([at]) => at >= t);
  if (end <= 0) return end === 0 ? KEYS[0]![1] : DAY;
  const [t0, a] = KEYS[end - 1]!;
  const [t1, b] = KEYS[end]!;
  const k = (t - t0) / (t1 - t0);
  return {
    tint: mix(a.tint, b.tint, k),
    skyTop: mix(a.skyTop, b.skyTop, k),
    skyBottom: mix(a.skyBottom, b.skyBottom, k),
    lamp: a.lamp + (b.lamp - a.lamp) * k,
  };
}
