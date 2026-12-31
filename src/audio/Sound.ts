import type { SoundSettings } from '../storage';
import { songLength, songNotes } from './score';
import { DAY_SOUNDS, echo, EFFECTS, hum, NIGHT_SOUNDS, playNote, RAIN_SOUNDS, thunder, type EffectName } from './synth';

export interface SoundScene {
  night: boolean;
  /** 0 là tạnh, 3 là bão. */
  rain: number;
}

/** Một móc đơn dài mấy giây. */
const BEAT = { day: 0.36, night: 0.44 };
/** Hết bài thì nghỉ chừng này giây cho đỡ nhàm. */
const PAUSE = 25;
const LOOK_AHEAD = 0.6, TICK_MS = 200, FADE = 1.2;
const RAIN_LOUDNESS = [0, 0.05, 0.11, 0.17];
/** Cùng một tiếng thì không dồn dập hơn mức này. */
const REPEAT_MS = 90;

/** Nhạc, tiếng xung quanh và hiệu ứng. Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm lần đầu. */
export class Sound {
  private ctx: AudioContext | null = null;
  private buses: Record<keyof Omit<SoundSettings, 'muted'>, GainNode> | null = null;
  private rain: GainNode | null = null;
  private street: GainNode | null = null;
  private scene: SoundScene = { night: false, rain: 0 };
  /** Nốt kế tiếp trong bài, và lúc bài bắt đầu tính theo đồng hồ âm thanh. */
  private next = 0;
  private origin = 0;
  private beat = BEAT.day;
  private played = new Map<EffectName, number>();
  private lastTick = 0;

  constructor(private settings: SoundSettings) {
    const unlock = () => {
      for (const type of ['pointerdown', 'keydown'] as const) window.removeEventListener(type, unlock, true);
      this.start();
    };
    for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, unlock, true);
    document.addEventListener('visibilitychange', () => this.sleep());
  }

  configure(settings: SoundSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.buses) return;
    for (const [name, bus] of Object.entries(this.buses)) bus.gain.setTargetAtTime(this.loudness(name as keyof typeof this.buses), this.ctx.currentTime, 0.05);
    this.sleep();
  }

  setScene(scene: SoundScene): void {
    this.scene = scene;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.rain?.gain.setTargetAtTime(RAIN_LOUDNESS[scene.rain] ?? 0, now, FADE);
    this.street?.gain.setTargetAtTime(scene.night ? 0.012 : 0.03, now, FADE);
  }

  play(name: EffectName): void {
    if (!this.ctx || !this.buses || this.settings.muted || !this.settings.effects || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (this.played.get(name) ?? -Infinity) < REPEAT_MS) return;
    this.played.set(name, now);
    EFFECTS[name](this.ctx, this.buses.effects, this.ctx.currentTime + 0.01);
  }

  thunder(): void {
    if (this.ctx && this.buses && this.ctx.state === 'running') thunder(this.ctx, this.buses.ambience, this.ctx.currentTime + 0.4 + Math.random());
  }

  /** Tai nghe to nhỏ theo cấp số nhân, nên bình phương mức kéo thì thanh trượt đều tay hơn. */
  private loudness(name: 'music' | 'ambience' | 'effects'): number {
    return this.settings.muted ? 0 : (this.settings[name] / 100) ** 2;
  }

  private start(): void {
    if (typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext(), limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.connect(ctx.destination);
    const bus = (name: 'music' | 'ambience' | 'effects') => { const gain = ctx.createGain(); gain.gain.value = this.loudness(name); gain.connect(limiter); return gain; };
    this.buses = { music: bus('music'), ambience: bus('ambience'), effects: bus('effects') };
    this.rain = hum(ctx, this.buses.ambience, [['highpass', 700], ['lowpass', 5200]]);
    this.street = hum(ctx, this.buses.ambience, [['lowpass', 260]]);
    this.ctx = ctx;
    this.origin = ctx.currentTime + 1.5;
    this.setScene(this.scene);
    this.sleep();
    const band = echo(ctx, this.buses.music);
    setInterval(() => this.tick(ctx, band), TICK_MS);
  }

  /** Tắt tiếng hoặc chuyển sang thẻ khác thì cho nghỉ hẳn, đỡ tốn máy. */
  private sleep(): void {
    if (!this.ctx) return;
    if (document.hidden || this.settings.muted) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  private tick(ctx: AudioContext, band: AudioNode): void {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime, { night, rain } = this.scene;
    // Nhạc: xếp trước các nốt sắp tới
    for (;;) {
      const note = songNotes[this.next];
      if (!note) {
        // Bài mới thì đổi nhịp theo ngày hay đêm
        if (now < this.origin + songLength * this.beat + PAUSE) break;
        this.origin = now + 0.2;
        this.beat = night ? BEAT.night : BEAT.day;
        this.next = 0;
        continue;
      }
      const at = this.origin + note.at * this.beat;
      if (at > now + LOOK_AHEAD) break;
      if (at >= now && this.settings.music) playNote(ctx, band, at, note, this.beat);
      this.next++;
    }
    // Tiếng lẻ xung quanh: trung bình bao lâu một lần
    const passed = this.lastTick ? Math.min(1, now - this.lastTick) : 0;
    this.lastTick = now;
    if (!this.settings.ambience) return;
    for (const [play, every] of rain ? RAIN_SOUNDS : night ? NIGHT_SOUNDS : DAY_SOUNDS) if (Math.random() < passed / every) play(ctx, this.buses!.ambience, now + 0.05);
  }
}
