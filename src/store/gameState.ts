import { useSyncExternalStore } from 'react';
import { FLOOR_ORDER } from '../data/config';
import { locationById } from '../data/locations';
import { makeBranch, makeFloor, type BuildResult } from '../engine/building';
import { log } from '../engine/log';
import { advanceWeek } from '../engine/sim';
import { makePerson, makeChild } from '../engine/tenants';
import { SECONDS_PER_WEEK } from '../engine/time';
import type { GameState } from '../engine/types';

const KEY = 'xom-tro-save-v1';

export function newGame(locationId: string): GameState {
  const s: GameState = {
    version: 1,
    money: 150_000_000,
    week: 0,
    nextId: 1,
    seed: (Math.random() * 2 ** 31) | 0,
    branches: [],
    active: 0,
    people: {},
    log: [],
    events: [],
    reports: [],
  };
  const b = makeBranch(s, locationId);
  s.branches.push(b);
  // một phòng đã có khách để người chơi thấy ngay sinh hoạt
  const l = locationById(locationId);
  const group = Object.keys(l.groups)[0] as keyof typeof l.groups;
  const first = makePerson(s, group);
  s.people[first.id] = first;
  const room = b.floors[0].rooms[0];
  room.tenantIds = [first.id];
  room.contract = { startWeek: 0, months: 12, deposit: room.rent };
  log(s, `Khai trương ${b.name}. ${first.name} là khách đầu tiên ở ${room.code}. Phòng ${b.floors[0].rooms[1].code} còn trống, hãy đăng tin tìm khách.`, 'good');
  return s;
}

/** Tòa nhà mẫu 5 tầng đủ 5 kiểu sàn, dùng cho Menu Debug */
export function fillDemoTower(s: GameState) {
  const b = s.branches[s.active];
  const l = locationById(b.locationId);
  s.events = s.events.filter((e) => e.branchId !== b.id);
  b.applicants = [];
  b.ads = [];
  b.floors = FLOOR_ORDER.map((t, i) => makeFloor(s, t, i + 1, l.baseRent));
  b.floors.forEach((floor, fi) => {
    floor.rooms.forEach((room, ri) => {
      if (fi === 0 && ri === 5) return;
      const p = makePerson(s, ri % 2 ? 'office' : 'student');
      s.people[p.id] = p;
      room.tenantIds = [p.id];
      if (room.grade === 'medium' || room.grade === 'mediumLarge' || room.grade === 'large') {
        const q = makePerson(s, 'family', { gender: p.gender === 'm' ? 'f' : 'm' });
        p.partnerId = q.id;
        q.partnerId = p.id;
        p.married = q.married = true;
        s.people[q.id] = q;
        room.tenantIds.push(q.id);
        if (room.grade !== 'medium') {
          const c = makeChild(s, p, q, 3 + ri * 3);
          s.people[c.id] = c;
          room.tenantIds.push(c.id);
        }
      }
      room.contract = { startWeek: s.week, months: 12, deposit: 0 };
    });
  });
}

function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    return s.version === 1 && s.branches?.length ? s : null;
  } catch {
    return null;
  }
}

type HotApi = { snapshot?: (f: () => unknown) => void; data?: { game?: GameState }; ready?: (f: (d: { game?: GameState }) => void) => void };
const hot = () => (window as unknown as { claude?: { hot?: HotApi } }).claude?.hot;

export interface Ui {
  speed: number;
  toast: { text: string; id: number; tone: 'bad' | 'good' } | null;
}

class Store {
  game: GameState | null = null;
  ui: Ui = { speed: 1, toast: null };
  private listeners = new Set<() => void>();
  private rev = 0;
  private acc = 0;
  private lastSave = 0;

  init() {
    this.game = load();
    const h = hot();
    h?.snapshot?.(() => ({ game: this.game }));
    h?.ready?.((d) => {
      if (d.game) {
        this.game = d.game;
        this.emit();
      }
    });
    window.addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => document.hidden && this.save());
  }

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => this.listeners.delete(f);
  };
  getRev = () => this.rev;

  emit() {
    this.rev++;
    this.listeners.forEach((f) => f());
  }

  save() {
    try {
      if (this.game) localStorage.setItem(KEY, JSON.stringify(this.game));
    } catch {
      /* trình duyệt chặn lưu trữ: vẫn chơi được, chỉ không lưu */
    }
  }

  start(locationId: string) {
    this.game = newGame(locationId);
    this.ui.speed = 1;
    this.save();
    this.emit();
  }

  reset() {
    this.game = null;
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* bỏ qua */
    }
    this.emit();
  }

  toast(text: string, tone: 'bad' | 'good' = 'bad') {
    const id = (this.ui.toast?.id ?? 0) + 1;
    this.ui.toast = { text, id, tone };
    this.emit();
    setTimeout(() => {
      if (this.ui.toast?.id === id) {
        this.ui.toast = null;
        this.emit();
      }
    }, 3500);
  }

  /** Chạy một hành động lên trạng thái game, báo lỗi nếu thất bại */
  act(fn: (s: GameState) => BuildResult | { ok: boolean; reason?: string } | void, success?: string): boolean {
    if (!this.game) return false;
    const res = fn(this.game);
    if (res && !res.ok) {
      this.toast(res.reason ?? 'Không thực hiện được.');
      return false;
    }
    this.save();
    if (success) this.toast(success, 'good');
    else this.emit();
    return true;
  }

  setSpeed(speed: number) {
    this.ui.speed = speed;
    this.emit();
  }

  tick(dt: number, blocked: boolean) {
    const s = this.game;
    if (!s || blocked || !this.ui.speed || s.events.length) return;
    this.acc += dt * this.ui.speed;
    if (this.acc < SECONDS_PER_WEEK) return;
    this.acc = 0;
    advanceWeek(s);
    if (performance.now() - this.lastSave > 3000) {
      this.lastSave = performance.now();
      this.save();
    }
    this.emit();
  }

  weekProgress() {
    return this.acc / SECONDS_PER_WEEK;
  }
}

export const store = new Store();

export function useGame() {
  useSyncExternalStore(store.subscribe, store.getRev);
  return { game: store.game, ui: store.ui };
}
