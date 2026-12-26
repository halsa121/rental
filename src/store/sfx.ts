/** Âm thanh 8-bit tổng hợp bằng WebAudio, không cần file. */
let ac: AudioContext | undefined;
let on = true;
export const setSound = (v: boolean) => (on = v);
const SONGS = {
  tap: [[660, 0.04]],
  ok: [[523, 0.06], [659, 0.06], [784, 0.1]],
  coin: [[988, 0.05], [1319, 0.14]],
  no: [[220, 0.09], [165, 0.14]],
  event: [[587, 0.08], [440, 0.08], [587, 0.14]],
  joy: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.22]],
} as const;
export type Sfx = keyof typeof SONGS;
export function play(k: Sfx) {
  if (!on || typeof AudioContext === 'undefined') return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') void ac.resume();
    let t = ac.currentTime + 0.01;
    for (const [f, d] of SONGS[k]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.035, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d);
      t += d * 0.85;
    }
  } catch {
    /* trình duyệt chặn âm thanh thì bỏ qua */
  }
}
