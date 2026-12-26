import { useSyncExternalStore } from 'react';
import type { Applicant, Building, GameState, PendingEvent } from '../engine/types';
import { active, advanceWeek, bailout, checkMission, levelUp, newGame, SAVE_VERSION, type Result } from '../engine/game';
import { fmtShort, usableRooms } from '../engine/economy';
import { EVENT, eventCtx, resolveEvent } from '../engine/events';
import { DAY_START } from '../renderer/actors';
import type { Scene, Target } from '../renderer/scene';
import { formatDate, WEEK_SECONDS } from '../engine/time';
import { play, setSound } from './sfx';

export type WindowId = 'build' | 'tenants' | 'prices' | 'finance' | 'map' | 'owner' | 'log' | 'settings' | 'debug';
export interface Settings {
  sound: boolean;
  popups: boolean;
  report: boolean;
}
export interface SlotInfo {
  slot: number;
  name: string;
  landlord: string;
  date: string;
  cash: number;
  tenants: number;
  buildings: number;
}
interface Ui {
  screen: 'title' | 'new' | 'play';
  window?: WindowId;
  target?: Target;
  contract?: { applicant: Applicant; roomId?: string };
  viewContract?: string;
  family?: string;
  event?: PendingEvent;
  outcome?: { title: string; text: string; icon: string };
  report?: boolean;
  lot?: number;
}
const KEY = 'khutro.v1.';
const SLOTS = [1, 2, 3];
const read = <T,>(k: string): T | undefined => {
  try {
    const v = localStorage.getItem(KEY + k);
    return v ? (JSON.parse(v) as T) : undefined;
  } catch {
    return undefined;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(KEY + k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};
const valid = (s: GameState | undefined): s is GameState => !!s && s.version === SAVE_VERSION && Array.isArray(s.buildings) && s.buildings.length > 0 && !!s.people && !!active(s);

class Store {
  game?: GameState;
  slot = 1;
  speed = 1;
  frac = 0.08;
  ui: Ui = { screen: 'title' };
  settings: Settings = { sound: true, popups: true, report: true, ...read<Settings>('settings') };
  toasts: { id: number; text: string; bad: boolean }[] = [];
  scene?: Scene;
  level = 1;
  saveFailed = false;
  private rev = 0;
  private subs = new Set<() => void>();
  private tid = 0;
  private saveTimer = 0;
  private resume = 1;

  constructor() {
    setSound(this.settings.sound);
  }
  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => this.subs.delete(f);
  };
  snapshot = () => this.rev;
  emit() {
    this.rev++;
    this.subs.forEach((f) => f());
  }
  get b(): Building {
    return active(this.game!);
  }

  /* ───────── Lưu & tải ───────── */

  slots(): (SlotInfo | undefined)[] {
    return SLOTS.map((i) => {
      const s = read<GameState>('slot' + i);
      if (!valid(s)) return undefined;
      return { slot: i, name: active(s).name, landlord: s.landlord.name, date: formatDate(s.week), cash: s.cash, tenants: s.buildings.reduce((n, b) => n + b.floors.reduce((m, f) => m + f.rooms.reduce((k, r) => k + r.tenants.length, 0), 0), 0), buildings: s.buildings.length };
    });
  }
  save() {
    if (!this.game || this.ui.screen !== 'play') return;
    clearTimeout(this.saveTimer);
    this.saveTimer = 0;
    this.saveFailed = !write('slot' + this.slot, this.game);
  }
  private saveSoon() {
    if (!this.saveTimer) this.saveTimer = window.setTimeout(() => this.save(), 1200);
  }
  load(slot: number) {
    const s = read<GameState>('slot' + slot);
    if (!valid(s)) return;
    this.start(s, slot);
  }
  wipe(slot: number) {
    try {
      localStorage.removeItem(KEY + 'slot' + slot);
    } catch {
      /* bộ nhớ bị chặn */
    }
    this.emit();
  }
  start(s: GameState, slot: number) {
    this.game = s;
    this.slot = slot;
    this.speed = 1;
    this.frac = 0.08;
    this.ui = { screen: 'play' };
    if (this.scene) this.scene.over = {};
    this.sync();
    this.scene?.home();
    this.save();
    this.nextEvent();
    this.emit();
  }
  create(o: Parameters<typeof newGame>[0]) {
    this.start(newGame(o), this.slot);
  }
  quit() {
    this.save();
    this.game = undefined;
    this.ui = { screen: 'title' };
    this.toasts = [];
    this.emit();
  }
  setSettings(p: Partial<Settings>) {
    Object.assign(this.settings, p);
    setSound(this.settings.sound);
    write('settings', this.settings);
    this.emit();
  }

  /* ───────── Giao diện ───────── */

  open(p: Partial<Ui>) {
    this.ui = { ...this.ui, ...p };
    if ('target' in p && this.scene) this.scene.selected = p.target;
    this.emit();
  }
  toggle(w: WindowId) {
    play('tap');
    this.open({ window: this.ui.window === w ? undefined : w, target: undefined, lot: undefined });
  }
  pick(t: Target | undefined) {
    if (t) play('tap');
    if (t?.type === 'applicants') return this.open({ window: 'tenants', target: undefined });
    this.open({ target: t, window: undefined });
  }
  /** Mở hồ sơ rồi đưa camera tới phòng của người đó. */
  goPerson(id: string) {
    const p = this.game?.people[id];
    if (!p) return;
    if (p.alive && p.buildingId && p.buildingId !== this.game!.activeBuilding) this.switchTo(p.buildingId);
    this.open({ target: { type: 'person', id }, window: undefined, family: undefined });
    if (p.roomId) this.scene?.focusRoom(p.roomId);
  }
  goRoom(id: string) {
    this.open({ target: { type: 'room', id }, window: undefined });
    this.scene?.focusRoom(id);
  }
  toast(text: string, bad = false) {
    const id = ++this.tid;
    this.toasts = [...this.toasts.slice(-2), { id, text, bad }];
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.emit();
    }, 3200);
    this.emit();
  }
  setSpeed(v: number) {
    if (v > 0) this.resume = v;
    this.speed = v;
    this.emit();
  }
  togglePause() {
    this.setSpeed(this.speed ? 0 : this.resume);
  }
  switchTo(id: string) {
    this.game!.activeBuilding = id;
    this.sync();
    this.open({ target: undefined, lot: undefined });
    this.saveSoon();
  }

  /* ───────── Hành động ───────── */

  /** Chạy một hành động của engine, báo kết quả bằng toast + âm thanh. */
  act(f: (s: GameState, b: Building) => Result | void, quiet = false): boolean {
    const s = this.game!;
    const before = s.cash;
    const r = f(s, this.b);
    checkMission(s);
    levelUp(s);
    this.sync();
    if (r && !r.ok) {
      play('no');
      this.toast(r.msg, true);
      return false;
    }
    if (!quiet) play(s.cash > before ? 'coin' : 'ok');
    if (r?.msg && !quiet) this.toast(r.msg);
    this.saveSoon();
    this.emit();
    return true;
  }
  sync() {
    if (this.game) this.scene?.setState(this.game, this.b);
  }
  resolve(choice: number) {
    const e = this.ui.event;
    const s = this.game!;
    if (!e) return;
    const def = EVENT[e.defId];
    const text = resolveEvent(s, e, choice);
    play('ok');
    this.sync();
    this.saveSoon();
    this.open({ event: undefined, outcome: { title: def.title, text, icon: def.icon } });
  }
  /** Mở sự kiện đang chờ kế tiếp của chi nhánh bất kỳ. */
  nextEvent(force = false) {
    const s = this.game;
    if (!s || this.ui.event || (!force && !this.settings.popups)) return;
    const e = s.events.find((x) => eventCtx(s, x));
    if (!e) return;
    if (!force) play('event');
    this.open({ event: e });
  }
  get blocked() {
    const u = this.ui;
    return !!(u.event || u.outcome || u.contract || u.report || u.viewContract || u.family || (u.window && u.window !== 'debug') || u.lot !== undefined);
  }

  /* ───────── Vòng lặp ───────── */

  tick(dt: number) {
    const s = this.game;
    if (!s || this.ui.screen !== 'play' || this.blocked || !this.speed) return 0;
    const g = dt * this.speed;
    this.frac += g / WEEK_SECONDS;
    if (this.frac >= 1) {
      this.frac -= 1;
      this.week(s);
    }
    return g;
  }
  private week(s: GameState) {
    const lv = s.landlord.level;
    const { monthClosed } = advanceWeek(s);
    this.sync();
    if (monthClosed) {
      for (const { room } of usableRooms(this.b)) if (room.lastBill?.week === s.week - 1) this.scene?.float({ room: room.id }, '+' + fmtShort(room.lastBill.total));
      play('coin');
      const help = bailout(s);
      if (help) this.toast(`Ngân hàng cho vay cứu trợ ${fmtShort(help)}.`, true);
      this.save();
      if (this.settings.report && this.speed <= 4) this.open({ report: true });
    } else this.saveSoon();
    if (s.landlord.level > lv) {
      play('joy');
      this.toast(`Lên cấp chủ trọ ${s.landlord.level}! Nhận 1 điểm kỹ năng.`);
    }
    this.nextEvent();
    this.emit();
  }
  /** Debug: tua ngay một tuần. */
  skip(weeks: number) {
    for (let i = 0; i < weeks; i++) advanceWeek(this.game!);
    this.sync();
    this.saveSoon();
    this.emit();
  }
}
export const store = new Store();
export const DAWN = DAY_START;
export function useGame() {
  useSyncExternalStore(store.subscribe, store.snapshot);
  return store;
}
