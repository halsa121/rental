import { time } from './data';
import { execute, type Command, type CommandResult } from './sim/commands';
import type { GameState, News, Property } from './sim/state';
import { tick } from './sim/tick';

export type Speed = number;

/** Không cho một khung hình bị khựng chạy bù quá lâu. */
const MAX_FRAME_MS = 250;

/**
 * Nối thời gian thật với mô phỏng: giữ trạng thái, tốc độ và phần tuần đang chạy dở.
 * Không biết gì về Phaser hay DOM nên test được.
 */
export class Session {
  state: GameState;
  /** 0 là tạm dừng. */
  speed: Speed = 0;
  private lastSpeed: Speed;
  private stoppedByNews = false;
  private elapsedMs = 0;
  /** Đã chạy liền bao lâu (giờ thật) từ lần tự dừng trước. */
  private runMs = Infinity;
  private listeners = new Set<() => void>();
  private commandListeners = new Set<(command: Command, result: CommandResult) => void>();
  private newsListeners = new Set<(news: News[]) => void>();
  /** Dừng khi có khách tới hỏi phòng trống. Tin về tiền và sự kiện thì luôn dừng. */
  pauseForVisitors = true;

  /** Khu trọ đang xem. Chỉ là chỗ người chơi nhìn vào, không thuộc ván nên không lưu. */
  private viewedId: number | null = null;

  constructor(state: GameState) {
    this.state = state;
    this.lastSpeed = time.speeds[0] as number;
  }

  /** Khu trọ đang xem. Mọi bảng và cảnh vật đều nói về khu này. */
  get property(): Property {
    return this.state.properties.find(({ id }) => id === this.viewedId) ?? this.state.properties[0]!;
  }

  /** Chuyển sang xem khu trọ khác. */
  view(propertyId: number): void {
    if (propertyId === this.property.id || !this.state.properties.some(({ id }) => id === propertyId)) return;
    this.viewedId = propertyId;
    this.emit();
  }

  /** Phần đã trôi của tuần hiện tại, từ 0 đến dưới 1. */
  get weekProgress(): number {
    return this.elapsedMs / (time.secondsPerWeek * 1000);
  }

  update(realMs: number): void {
    if (this.speed === 0) return;
    const weekMs = time.secondsPerWeek * 1000;
    this.elapsedMs += Math.min(realMs, MAX_FRAME_MS) * this.speed;
    this.runMs += Math.min(realMs, MAX_FRAME_MS);
    let changed = false;
    const fresh: News[] = [];
    while (this.elapsedMs >= weekMs) {
      this.elapsedMs -= weekMs;
      const before = this.state.news.at(-1);
      // Tua càng nhanh thì khoảng nghỉ giữa hai sự kiện càng nhiều tuần, để người chơi vẫn có chừng ấy giây được yên
      tick(this.state, Math.ceil((time.eventRestSeconds * this.speed) / time.secondsPerWeek));
      changed = true;
      const news = this.state.news.slice(before ? this.state.news.indexOf(before) + 1 : 0);
      fresh.push(...news);
      if (news.some((item) => item.stop === 'money' || item.stop === 'event' || (item.stop === 'visitors' && this.pauseForVisitors && this.runMs >= time.visitorRestSeconds * 1000))) {
        this.speed = 0;
        this.stoppedByNews = true;
        this.runMs = 0;
        break;
      }
    }
    if (changed) this.emit();
    if (fresh.length) for (const listener of this.newsListeners) listener(fresh);
  }

  setSpeed(speed: Speed): void {
    if (speed !== 0 && !time.speeds.includes(speed)) throw new Error(`Không có tốc độ x${speed}`);
    this.stoppedByNews = false;
    if (this.state.finance.status === 'bankrupt') speed = 0;
    if (speed !== 0 && this.state.pending.length > 0) {
      // Chưa quyết định xong thì chưa chạy, nhưng nhớ tốc độ để chạy sau
      this.lastSpeed = speed;
      this.stoppedByNews = true;
      speed = 0;
    }
    this.speed = speed;
    if (speed !== 0) this.lastSpeed = speed;
    this.emit();
  }

  /** Tốc độ nên chạy lại sau khi đóng bảng: đang chạy, hoặc vừa bị tin tức dừng lại. */
  get resumeSpeed(): Speed {
    return this.stoppedByNews ? this.lastSpeed : this.speed;
  }

  togglePause(): void {
    this.setSpeed(this.speed === 0 ? this.lastSpeed : 0);
  }

  run(command: Command): CommandResult {
    const result = execute(this.state, command);
    if (result.ok) this.emit();
    for (const listener of this.commandListeners) listener(command, result);
    return result;
  }

  replaceState(state: GameState): void {
    this.state = state;
    this.viewedId = null;
    this.elapsedMs = 0;
    this.runMs = Infinity;
    this.speed = 0;
    this.stoppedByNews = false;
    this.emit();
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Tin mới của các tuần vừa chạy qua. */
  onNews(listener: (news: News[]) => void): () => void {
    this.newsListeners.add(listener);
    return () => this.newsListeners.delete(listener);
  }

  /** Mỗi lệnh người chơi vừa chạy, kể cả lệnh không làm được. */
  onCommand(listener: (command: Command, result: CommandResult) => void): () => void {
    this.commandListeners.add(listener);
    return () => this.commandListeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
