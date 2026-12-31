import type { Note } from './score';

// Mọi âm thanh đều tổng hợp bằng Web Audio, không dùng file thu sẵn. Hàm nào cũng nhận ngữ cảnh và đầu ra, nên dựng ngoài trình phát được để kiểm tra.

type Ctx = BaseAudioContext;

/** Độ to đi lên nhanh rồi tắt dần. */
function envelope(ctx: Ctx, out: AudioNode, at: number, peak: number, attack: number, length: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + length);
  gain.connect(out);
  return gain;
}

interface Tone { from: number; to?: number; length: number; peak: number; type?: OscillatorType; attack?: number }
/** Một tiếng có cao độ, trượt từ `from` tới `to`. */
export function tone(ctx: Ctx, out: AudioNode, at: number, { from, to = from, length, peak, type = 'triangle', attack = 0.005 }: Tone): void {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(envelope(ctx, out, at, peak, attack, length));
  osc.start(at);
  osc.stop(at + attack + length + 0.02);
}

const noises = new WeakMap<Ctx, AudioBuffer>();
/** Hai giây tiếng ồn trắng, dùng chung. */
export function noise(ctx: Ctx): AudioBuffer {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}

interface Hiss { length: number; peak: number; filter: BiquadFilterType; frequency: number; to?: number; q?: number; attack?: number }
/** Một tiếng ồn đã lọc: tiếng gõ, tiếng giấy, tiếng sấm. */
export function hiss(ctx: Ctx, out: AudioNode, at: number, { length, peak, filter, frequency, to = frequency, q = 1, attack = 0.003 }: Hiss): void {
  const source = ctx.createBufferSource(), shape = ctx.createBiquadFilter();
  source.buffer = noise(ctx);
  source.loop = true;
  shape.type = filter;
  shape.Q.value = q;
  shape.frequency.setValueAtTime(frequency, at);
  if (to !== frequency) shape.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(shape).connect(envelope(ctx, out, at, peak, attack, length));
  source.start(at, Math.random());
  source.stop(at + attack + length + 0.02);
}

// ---- Nhạc -------------------------------------------------------------------

/** Tiếng gảy như đàn tranh: vang rồi tắt, đầu nốt nhấn nhẹ từ dưới lên. */
export function playNote(ctx: Ctx, out: AudioNode, at: number, { frequency, voice, length }: Note, beat: number): void {
  const hold = length * beat;
  if (voice === 'bass') return tone(ctx, out, at, { from: frequency, length: Math.min(2.4, hold), peak: 0.3, type: 'sine', attack: 0.03 });
  if (voice === 'pluck') return tone(ctx, out, at, { from: frequency, length: 0.7, peak: 0.075, attack: 0.008 });
  const osc = ctx.createOscillator(), bright = ctx.createOscillator(), shimmer = ctx.createGain(), wave = ctx.createOscillator(), depth = ctx.createGain();
  const ring = Math.min(2.6, 0.7 + hold), gain = envelope(ctx, out, at, 0.2, 0.006, ring);
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(frequency * 0.975, at);
  osc.frequency.exponentialRampToValueAtTime(frequency, at + 0.05);
  bright.frequency.setValueAtTime(frequency * 3, at);
  shimmer.gain.setValueAtTime(0.22, at);
  shimmer.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
  // Nốt ngân dài thì rung nhẹ ở đuôi
  wave.frequency.value = 5.2;
  depth.gain.setValueAtTime(0, at);
  if (hold > 0.8) depth.gain.linearRampToValueAtTime(frequency * 0.007, at + 0.9);
  wave.connect(depth).connect(osc.frequency);
  osc.connect(gain);
  bright.connect(shimmer).connect(gain);
  for (const node of [osc, bright, wave]) { node.start(at); node.stop(at + ring + 0.03); }
}

/** Tiếng vọng nhẹ cho nhạc. */
export function echo(ctx: Ctx, out: AudioNode): GainNode {
  const input = ctx.createGain(), delay = ctx.createDelay(1), feedback = ctx.createGain(), wet = ctx.createGain(), soft = ctx.createBiquadFilter();
  delay.delayTime.value = 0.33;
  feedback.gain.value = 0.3;
  wet.gain.value = 0.28;
  soft.type = 'lowpass';
  soft.frequency.value = 2200;
  input.connect(out);
  input.connect(delay).connect(soft).connect(wet).connect(out);
  soft.connect(feedback).connect(delay);
  return input;
}

// ---- Hiệu ứng ---------------------------------------------------------------

type Effect = (ctx: Ctx, out: AudioNode, at: number) => void;
const bells = (notes: readonly number[], gap: number, peak: number, length = 0.35, type: OscillatorType = 'triangle'): Effect =>
  (ctx, out, at) => notes.forEach((from, i) => tone(ctx, out, at + i * gap, { from, length: i === notes.length - 1 ? length * 1.8 : length, peak, type }));

export const EFFECTS = {
  /** Bấm nút. */
  click: (ctx, out, at) => tone(ctx, out, at, { from: 900, to: 620, length: 0.045, peak: 0.12, type: 'square' }),
  /** Tháng có lãi. */
  coin: bells([1046.5, 1568], 0.07, 0.16, 0.22),
  /** Ký được khách: tiếng giấy rồi hai nốt vui. */
  sign: (ctx, out, at) => { hiss(ctx, out, at, { length: 0.16, peak: 0.16, filter: 'bandpass', frequency: 3200, to: 5200 }); bells([698.5, 880, 1046.5], 0.09, 0.15)(ctx, out, at + 0.14); },
  /** Khách từ chối. */
  refuse: bells([440, 349.2], 0.13, 0.16, 0.25),
  /** Có khách gõ cửa. */
  knock: (ctx, out, at) => { for (const t of [0, 0.16, 0.38]) { hiss(ctx, out, at + t, { length: 0.05, peak: 0.4, filter: 'bandpass', frequency: 700, q: 2 }); tone(ctx, out, at + t, { from: 210, to: 130, length: 0.09, peak: 0.4, type: 'sine' }); } },
  /** Xây phòng, xây tầng, mở quán: ba nhát búa. */
  build: (ctx, out, at) => { for (const t of [0, 0.17, 0.34]) { hiss(ctx, out, at + t, { length: 0.07, peak: 0.34, filter: 'highpass', frequency: 1800 }); tone(ctx, out, at + t, { from: 330, to: 90, length: 0.12, peak: 0.36, type: 'triangle' }); } bells([523.3, 784], 0.09, 0.13)(ctx, out, at + 0.56); },
  /** Nâng cấp. */
  upgrade: bells([523.3, 587.3, 698.5, 880], 0.065, 0.15, 0.24),
  /** Cần quyết định. */
  alert: bells([784, 587.3, 784], 0.15, 0.18, 0.3),
  /** Chuyện buồn, hết tiền. */
  bad: bells([293.7, 261.6, 196], 0.17, 0.2, 0.4),
  /** Tin vui trong xóm. */
  good: bells([880, 1046.5], 0.1, 0.12, 0.3),
  /** Đạt mục tiêu. */
  goal: (ctx, out, at) => { bells([523.3, 698.5, 880, 1046.5, 1396.9], 0.11, 0.17, 0.4)(ctx, out, at); for (const from of [349.2, 440, 523.3]) tone(ctx, out, at + 0.44, { from, length: 1.3, peak: 0.08, attack: 0.02 }); },
  /** Không làm được. */
  error: bells([233.1, 220], 0.08, 0.14, 0.14, 'square'),
} satisfies Record<string, Effect>;
export type EffectName = keyof typeof EFFECTS;

// ---- Tiếng xung quanh ---------------------------------------------------------

/** Tiếng ồn chạy mãi, ví dụ mưa rơi và tiếng phố xa. Trả về núm chỉnh độ to. */
export function hum(ctx: Ctx, out: AudioNode, filters: readonly (readonly [BiquadFilterType, number])[]): GainNode {
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = noise(ctx);
  source.loop = true;
  let node: AudioNode = source;
  for (const [type, frequency] of filters) { const shape = ctx.createBiquadFilter(); shape.type = type; shape.frequency.value = frequency; node.connect(shape); node = shape; }
  gain.gain.value = 0;
  node.connect(gain).connect(out);
  source.start();
  return gain;
}

export const thunder: Effect = (ctx, out, at) => {
  hiss(ctx, out, at, { length: 0.5, peak: 1, filter: 'lowpass', frequency: 900, to: 160, attack: 0.02 });
  hiss(ctx, out, at + 0.25, { length: 2.8, peak: 2.4, filter: 'lowpass', frequency: 190, to: 60, attack: 0.3 });
};

const between = (low: number, high: number): number => low + Math.random() * (high - low);
/** Chim sẻ ríu rít vài tiếng. */
const bird: Effect = (ctx, out, at) => {
  const pitch = between(2600, 3800);
  for (let i = 0, t = at; i < between(2, 5); i++, t += between(0.09, 0.2)) tone(ctx, out, t, { from: pitch * between(0.95, 1.2), to: pitch * between(0.8, 1.35), length: 0.07, peak: 0.05, type: 'sine', attack: 0.012 });
};
/** Xe máy chạy ngang, to dần rồi xa dần. */
const motorbike: Effect = (ctx, out, at) => {
  const osc = ctx.createOscillator(), soft = ctx.createBiquadFilter(), gain = ctx.createGain(), length = between(2.6, 4), base = between(68, 95);
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(base * 1.08, at);
  osc.frequency.linearRampToValueAtTime(base * 0.86, at + length);
  soft.type = 'lowpass';
  soft.frequency.value = 420;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.09, at + length * 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(soft).connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
};
/** Dế kêu một tràng. */
const cricket: Effect = (ctx, out, at) => {
  const pitch = between(3900, 4500);
  for (let i = 0; i < Math.round(between(6, 14)); i++) tone(ctx, out, at + i * 0.075, { from: pitch, length: 0.035, peak: 0.03, type: 'sine', attack: 0.012 });
};
/** Tắc kè gọi đêm. */
const gecko: Effect = (ctx, out, at) => {
  for (let i = 0; i < Math.round(between(3, 5)); i++) {
    tone(ctx, out, at + i * 0.62, { from: 520, to: 760, length: 0.08, peak: 0.06, type: 'square' });
    tone(ctx, out, at + i * 0.62 + 0.17, { from: 420, to: 330, length: 0.17, peak: 0.07, type: 'square' });
  }
};
/** Tiếng lẻ hay gặp, và số giây giữa hai lần. */
export const DAY_SOUNDS: readonly (readonly [Effect, number])[] = [[bird, 4], [motorbike, 11]];
export const NIGHT_SOUNDS: readonly (readonly [Effect, number])[] = [[cricket, 1.6], [gecko, 28], [motorbike, 30]];
export const RAIN_SOUNDS: readonly (readonly [Effect, number])[] = [[motorbike, 22]];
