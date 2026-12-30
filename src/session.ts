import { time } from './data';
import { execute, type Command, type CommandResult } from './sim/commands';
import type { GameState } from './sim/state';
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
  private elapsedMs = 0;
  private listeners = new Set<() => void>();

  constructor(state: GameState) {
    this.state = state;
    this.lastSpeed = time.speeds[0] as number;
  }

  /** Phần đã trôi của tuần hiện tại, từ 0 đến dưới 1. */
  get weekProgress(): number {
    return this.elapsedMs / (time.secondsPerWeek * 1000);
  }

  update(realMs: number): void {
    if (this.speed === 0) return;
    const weekMs = time.secondsPerWeek * 1000;
    this.elapsedMs += Math.min(realMs, MAX_FRAME_MS) * this.speed;
    let changed = false;
    while (this.elapsedMs >= weekMs) {
      this.elapsedMs -= weekMs;
      tick(this.state);
      changed = true;
    }
    if (changed) this.emit();
  }

  setSpeed(speed: Speed): void {
    if (speed !== 0 && !time.speeds.includes(speed)) throw new Error(`Không có tốc độ x${speed}`);
    this.speed = speed;
    if (speed !== 0) this.lastSpeed = speed;
    this.emit();
  }

  togglePause(): void {
    this.setSpeed(this.speed === 0 ? this.lastSpeed : 0);
  }

  run(command: Command): CommandResult {
    const result = execute(this.state, command);
    if (result.ok) this.emit();
    return result;
  }

  replaceState(state: GameState): void {
    this.state = state;
    this.elapsedMs = 0;
    this.speed = 0;
    this.emit();
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
