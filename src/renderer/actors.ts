import type { Building, GameState, Person, Room, VehicleKind, Look } from '../engine/types';
import { JOB } from '../data/people';
import { ROOM_KINDS, LAYOUTS } from '../data/floors';
import { usableRooms, people, parkingStat, laundryStat } from '../engine/economy';
import { stageOf } from '../engine/life';
import { WEEK_SECONDS, isTet } from '../engine/time';
import type { RoomSpots, Spot } from './cutaway/room';
import { GATE_W, GATE_X, GROUND_D, TRASH_X, WICKET_W, WICKET_X, LIFT_X, LIFT_W } from './cutaway/geometry';
import { LANE_FY, PARK_SLOTS } from './cutaway/ground';
import type { Pose } from './sprites/character';

/**
 * Lớp "đời sống": chỉ để nhìn, không ảnh hưởng kinh tế và không nằm trong file lưu.
 * Mỗi tuần hiển thị bằng một vòng ngày–đêm đại diện, bắt đầu lúc 5 giờ sáng.
 */
export const DAY_START = 5;
export const hourOf = (frac: number) => (DAY_START + frac * 24) % 24;
const HOUR = WEEK_SECONDS / 24;
const WALK = 92;

export interface Node {
  x: number;
  fy: number;
  level?: number;
  lift?: number;
  /** Dịch chuyển tức thì (qua chiếu nghỉ cầu thang). */
  tp?: boolean;
  wait?: number;
  tag?: 'lift' | 'take' | 'park' | 'mount' | 'dismount' | 'off' | 'drop' | 'gatewait' | 'deliver' | 'clean';
  to?: number;
  back?: boolean;
  bubble?: string;
}
export type Task = 'idle' | 'sleep' | 'desk' | 'relax' | 'eat' | 'cook' | 'wc' | 'laundry' | 'trash' | 'chat' | 'play' | 'crib' | 'away' | 'leaving' | 'returning' | 'moveout' | 'npc';
export interface Actor {
  id: string;
  p?: Person;
  npc?: { look: Look; gender: 'M' | 'F'; outfit?: 'shipper' | 'collector'; kind: 'shipper' | 'collector' | 'passer' };
  level: number;
  x: number;
  fy: number;
  lift: number;
  z?: number;
  dir: 1 | -1;
  back: boolean;
  moving: boolean;
  step: number;
  pose: Pose;
  task: Task;
  until: number;
  path: Node[];
  roomId?: string;
  hidden: boolean;
  ride: 'none' | 'push' | 'ride';
  vehicle: VehicleKind;
  vColor: number;
  carry?: 'basket' | 'trash' | 'box';
  bubble?: { k: string; until: number };
  coat: boolean;
  bed?: { x: number; y: number; z: number; w: number; short: boolean; floor: boolean };
  liftTo?: number;
  inLift?: boolean;
  slot?: number;
}

export interface RoomRef {
  room: Room;
  level: number;
  x: number;
  w: number;
  spots: RoomSpots;
}
export interface World {
  t: number;
  hour: number;
  gate: number;
  wicket: number;
  cabin: { level: number; target: number; hold: number };
  parcels: number;
  sparkle: number;
}

const hash = (s: string) => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
const rnd = Math.random;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const OFF_L = -640;
const OFF_R = 1270;

export class Crowd {
  actors = new Map<string, Actor>();
  w: World = { t: 0, hour: 8, gate: 0, wicket: 0, cabin: { level: 0, target: 0, hold: 0 }, parcels: 0, sparkle: 0 };
  private refs = new Map<string, RoomRef>();
  private bid = '';
  private nextShip = 14;
  private nextPass = 2;
  private lastWeek = -1;
  private slots = new Map<string, number>();
  private s!: GameState;
  private b!: Building;

  /** Đồng bộ với engine: người mới dọn vào đi bộ qua cổng, người rời đi xách đồ ra. */
  sync(s: GameState, b: Building, refs: Map<string, RoomRef>, hour: number) {
    this.s = s;
    this.b = b;
    this.refs = refs;
    const fresh = this.bid !== b.id;
    if (fresh) {
      this.actors.clear();
      this.bid = b.id;
      this.w.cabin = { level: 0, target: 0, hold: 0 };
      this.w.parcels = 0;
    }
    this.w.hour = hour;
    const alive = new Set<string>();
    let slot = 0;
    this.slots.clear();
    for (const { room } of usableRooms(b)) for (const p of people(s, room.tenants)) {
      alive.add(p.id);
      if (p.vehicle !== 'none') this.slots.set(p.id, slot++);
      let a = this.actors.get(p.id);
      const ref = refs.get(room.id);
      if (!ref) continue;
      if (!a) {
        a = this.make(p.id, p);
        a.roomId = room.id;
        this.actors.set(p.id, a);
        if (fresh || p.age < 3) this.place(a, hour);
        else {
          const i = room.tenants.indexOf(p.id);
          Object.assign(a, { level: 0, x: OFF_R - 500 + i * 26, fy: 150 + (i % 2) * 6, task: 'returning', carry: 'box' as const });
          this.go(a, [...this.enter(a, false), ...this.toRoom(ref, 0)], 'idle');
        }
      }
      a.p = p;
      a.vehicle = p.vehicle;
      a.slot = this.slots.get(p.id);
      if (a.roomId !== room.id) {
        const from = a.roomId;
        a.roomId = room.id;
        if (a.task === 'away' || !from) continue;
        a.carry = 'box';
        this.wake(a);
        this.go(a, this.toRoom(ref, a.level, a), 'idle');
      }
    }
    for (const [id, a] of this.actors) {
      if (a.npc || alive.has(id) || a.task === 'moveout') continue;
      if (a.p && !a.p.alive) this.actors.delete(id);
      else if (a.hidden || a.task === 'away') this.actors.delete(id);
      else {
        this.wake(a);
        a.carry = 'box';
        this.go(a, [...this.toGround(a), ...this.exit(a, false)], 'moveout');
      }
    }
    if (this.lastWeek !== s.week) {
      if (this.lastWeek >= 0 && s.week % 2 === 0) this.collector();
      this.lastWeek = s.week;
    }
  }
  reset() {
    this.bid = '';
  }

  private make(id: string, p?: Person): Actor {
    return { id, p, level: 0, x: 0, fy: 0, lift: 0, dir: 1, back: false, moving: false, step: rnd() * 4, pose: 'stand', task: 'idle', until: 0, path: [], hidden: false, ride: 'none', vehicle: p?.vehicle ?? 'none', vColor: hash(id) % 6, coat: false };
  }
  private wake(a: Actor) {
    a.bed = undefined;
    a.z = undefined;
    a.pose = 'stand';
    a.lift = 0;
    a.hidden = false;
    a.path = [];
  }
  wakeUp(a: Actor) {
    const r = this.ref(a);
    const inBed = !!a.bed;
    this.wake(a);
    if (inBed && r) (a.x = r.x + r.w / 2), (a.fy = 78);
    a.until = 0;
  }
  /** Diễn thử: dắt xe đi làm, hoặc về khuya 23:30. */
  demoCommute(kind: 'exit' | 'late') {
    const c = [...this.actors.values()].filter((a) => a.p && a.p.age >= 18 && a.roomId);
    const a = c.find((q) => q.p!.vehicle !== 'none' && (kind === 'late' || !q.hidden)) ?? c[0];
    const r = a && this.ref(a);
    if (!a || !r) return;
    const v = a.p!.vehicle !== 'none' && kind === 'exit';
    this.wake(a);
    a.ride = 'none';
    a.carry = undefined;
    a.level = 0;
    if (kind === 'exit') {
      a.x = 100;
      a.fy = LANE_FY;
      this.go(a, [...(v ? this.slotNode(a, 'take') : []), ...this.exit(a, v)], 'leaving');
    } else {
      a.x = 40;
      a.fy = GROUND_D + 20;
      this.go(a, [...this.enter(a, false), ...this.toRoom(r, 0)], 'returning');
    }
  }
  private away(p: Person, h: number): boolean {
    const j = JOB[p.job].hours;
    if (!j || p.age < 3) return false;
    if (isTet(this.s.week)) return hash(p.id) % 10 < 6;
    const off = ((hash(p.id) % 100) / 100 - 0.5) * 1.3;
    const [a, z] = [j[0] + off, j[1] + off];
    return a < z ? h >= a && h < z : h >= a || h < z;
  }
  private asleep(p: Person, h: number): boolean {
    if (p.job === 'worker-n') return h > 7 && h < 14;
    const st = stageOf(p.age);
    const bed = st === 'baby' || st === 'child' ? 20.5 : p.traits.includes('nightowl') ? 25 : 22 + (hash(p.id) % 15) / 10;
    const up = p.traits.includes('nightowl') ? 7.5 : 5.2 + (hash(p.id) % 8) / 10;
    const k = h < 12 ? h + 24 : h;
    return k >= bed && k < up + 24;
  }

  /* ───────── Đường đi ───────── */

  private ref(a: Actor) {
    return a.roomId ? this.refs.get(a.roomId) : undefined;
  }
  private spot(r: RoomRef, s: Spot): Node {
    return { x: r.x + s.x, fy: s.fy };
  }
  private inRoom(a: Actor, r: RoomRef) {
    return a.level === r.level && a.fy < 96 && a.x >= r.x && a.x <= r.x + r.w;
  }
  private toHall(a: Actor): Node[] {
    const r = this.ref(a);
    if (a.level > 0 && r && this.inRoom(a, r)) return [{ x: a.x, fy: Math.max(a.fy, 78) }, { x: r.x + r.spots.door.x, fy: 86 }, { x: r.x + r.spots.door.x, fy: 110 }];
    return a.level > 0 ? [{ x: Math.max(a.x, 60), fy: 110 }] : [];
  }
  private climb(from: number, to: number): Node[] {
    if (from === to) return [];
    if (this.b.elevator && [...this.actors.values()].filter((q) => q.liftTo !== undefined).length < 4 && (Math.abs(from - to) > 1 || rnd() < 0.6)) return [...(from === 0 ? [{ x: 60, fy: 104 }] : []), { x: 6, fy: 112 }, { x: 6, fy: 112, tag: 'lift', to }, { x: 14, fy: 112, level: to }];
    const out: Node[] = [];
    if (from === 0) out.push({ x: 60, fy: 100 });
    if (from < to) for (let k = from; k < to; k++) out.push({ x: 18, fy: 102 }, { x: 18, fy: 78 }, { x: 16, fy: 2, lift: 54, back: true }, { level: k + 1, x: 39, fy: 48, lift: 0, tp: true }, { x: 39, fy: 90 });
    else for (let k = from; k > to; k--) out.push({ x: 39, fy: 104 }, { x: 39, fy: 90 }, { x: 39, fy: 48, back: true }, { level: k - 1, x: 16, fy: 2, lift: 54, tp: true }, { x: 18, fy: 78, lift: 0 }, { x: 18, fy: 102 });
    return out;
  }
  private toGround(a: Actor): Node[] {
    if (a.level === 0) return [{ x: a.x, fy: LANE_FY }];
    return [...this.toHall(a), ...this.climb(a.level, 0), { x: 62, fy: 90 }, { x: 74, fy: LANE_FY }];
  }
  private toRoom(r: RoomRef, from: number, a?: Actor): Node[] {
    const door = r.x + r.spots.door.x;
    const start: Node[] = a && from > 0 ? this.toHall(a) : from === 0 ? [{ x: 74, fy: LANE_FY }, { x: 62, fy: 90 }] : [];
    return [...start, ...this.climb(from, r.level), { x: door, fy: 110 }, { x: door, fy: 84 }];
  }
  /** Từ làn xe ra khỏi khu trọ. */
  private exit(a: Actor, ride: boolean): Node[] {
    const dir = hash(a.id + this.s.week) % 2;
    const end = dir ? OFF_R : OFF_L;
    const gx = GATE_X + GATE_W / 2;
    if (ride) return [{ x: gx, fy: LANE_FY }, { x: gx, fy: GROUND_D + 26 }, { x: gx + (dir ? 14 : -14), fy: dir ? 212 : 184, tag: 'mount' }, { x: end, fy: dir ? 214 : 184, tag: 'off' }];
    const wx = this.b.gate >= 4 ? WICKET_X + WICKET_W / 2 : gx;
    return [{ x: wx, fy: LANE_FY }, { x: wx, fy: GROUND_D + 20 }, { x: end, fy: GROUND_D + 16 + (hash(a.id) % 12), tag: 'off' }];
  }
  private enter(a: Actor, ride: boolean): Node[] {
    const gx = GATE_X + GATE_W / 2;
    const h = this.w.hour;
    const late = (h >= 23 || h < 5) && this.b.gate < 6;
    const hold: Node[] = late ? [{ x: ride ? gx : gx, fy: GROUND_D + 24, wait: 3.2, tag: 'gatewait', bubble: 'sad' }] : [];
    if (ride) return [{ x: gx, fy: 184, tag: 'dismount' }, { x: gx, fy: GROUND_D + 24 }, ...hold, { x: gx, fy: LANE_FY }, ...this.slotNode(a, 'park')];
    const wx = this.b.gate >= 4 && !late ? WICKET_X + WICKET_W / 2 : gx;
    return [{ x: wx, fy: GROUND_D + 22 }, ...hold, { x: wx, fy: LANE_FY }];
  }
  private slotNode(a: Actor, tag: 'take' | 'park'): Node[] {
    const cap = parkingStat(this.s, this.b).cap;
    const i = a.slot ?? 0;
    const p = slotPos(i, cap);
    const near = p.fy < 60 ? 56 : p.fy > 100 ? 92 : p.fy;
    return [{ x: p.x + 7, fy: LANE_FY }, { x: p.x + 7, fy: near, tag, wait: 0.35 }, { x: p.x + 7, fy: LANE_FY }];
  }
  private go(a: Actor, path: Node[], then: Task) {
    a.path = path;
    a.task = then;
    a.until = 0;
  }

  /* ───────── Quyết định hành vi ───────── */

  private place(a: Actor, h: number) {
    const p = a.p!;
    const r = this.ref(a);
    if (!r) return;
    this.wake(a);
    a.level = r.level;
    a.x = r.x + r.w / 2;
    a.fy = 80;
    a.ride = 'none';
    a.carry = undefined;
    if (this.away(p, h)) {
      a.task = 'away';
      a.hidden = true;
      return;
    }
    if (this.asleep(p, h) || p.age < 3) this.sleep(a, r);
    else {
      this.act(a, r);
      const last = a.path.at(-1);
      if (last && last.level === undefined && a.path.length <= 3) {
        a.x = last.x;
        a.fy = last.fy;
        a.path = [last];
      }
    }
  }
  private sleep(a: Actor, r: RoomRef) {
    const p = a.p!;
    const mates = r.room.tenants;
    const couples = mates.filter((id) => (this.s.people[id]?.age ?? 0) >= 18);
    const beds = r.spots.beds;
    a.path = [];
    a.moving = false;
    a.lift = 0;
    if (p.age < 3) {
      a.task = 'crib';
      a.x = r.x + r.spots.crib.x;
      a.fy = r.spots.crib.fy;
      a.level = r.level;
      a.z = r.spots.crib.z;
      a.pose = 'stand';
      a.until = this.w.t + 999;
      return;
    }
    a.task = 'sleep';
    a.pose = 'sleep';
    a.level = r.level;
    const i = couples.indexOf(p.id);
    if (i >= 0 && i < beds.length) {
      const b = beds[i];
      a.bed = { x: r.x + b.x, y: b.fy, z: b.z!, w: b.w, short: b.short, floor: false };
    } else {
      const k = Math.max(0, i >= 0 ? i - beds.length : mates.filter((id) => !couples.includes(id) && (this.s.people[id]?.age ?? 0) >= 3).indexOf(p.id) + Math.max(0, couples.length - beds.length));
      const base = r.spots.play;
      a.bed = { x: r.x + base.x + 4 + k * 24, y: 34, z: 58 + 92, w: 22, short: true, floor: true };
    }
    a.x = a.bed.x;
    a.fy = 70;
  }
  private act(a: Actor, r: RoomRef) {
    const p = a.p!;
    const h = this.w.hour;
    const sp = r.spots;
    const st = stageOf(p.age);
    const kind = ROOM_KINDS[r.room.kind];
    const opts: [Task, number][] = [['idle', 1.4], ['relax', 2.2], ['wc', 0.6]];
    if (st === 'child') opts.push(['play', 5], ['desk', h > 17 ? 1.5 : 0.4]);
    else opts.push(['desk', ['freelance', 'student'].includes(JOB[p.job].group) ? 5 : 1.2], ['chat', p.traits.includes('friendly') ? 1.8 : 0.7]);
    if (p.age >= 15) {
      opts.push(['cook', (h > 16.5 && h < 20) || (h > 10 && h < 12.5) ? 2.6 : 0.15], ['laundry', h > 7 && h < 21 ? 0.55 : 0], ['trash', h > 16 || h < 9 ? 0.42 : 0.1]);
    }
    opts.push(['eat', h > 17.5 && h < 21 ? 2.6 : 0.3]);
    let x = rnd() * opts.reduce((n, o) => n + o[1], 0);
    let t: Task = 'idle';
    for (const o of opts) if ((x -= o[1]) <= 0) {
      t = o[0];
      break;
    }
    const lane = (n: Node): Node[] => (this.inRoom(a, r) ? [{ x: a.x, fy: Math.max(74, Math.min(84, a.fy)) }, { x: n.x, fy: 78 }, n] : [...this.toRoom(r, a.level, a), { x: n.x, fy: 78 }, n]);
    const idx = Math.max(0, r.room.tenants.indexOf(p.id));
    if (t === 'relax') this.go(a, lane(this.spot(r, sp.relax[idx % sp.relax.length])), t);
    else if (t === 'desk' && idx === 0) this.go(a, lane(this.spot(r, sp.desk)), t);
    else if (t === 'cook') this.go(a, lane(this.spot(r, sp.cook)), t);
    else if (t === 'eat') this.go(a, lane(this.spot(r, sp.eat[idx % sp.eat.length])), t);
    else if (t === 'wc') this.go(a, lane(this.spot(r, sp.wc)), t);
    else if (t === 'play') this.go(a, lane({ x: r.x + sp.play.x + rnd() * 16 - 8, fy: sp.play.fy }), t);
    else if (t === 'laundry') {
      if (kind.hasPrivateLaundry && sp.laundry) this.go(a, lane(this.spot(r, sp.laundry)), 'laundry');
      else this.sharedLaundry(a, r);
    } else if (t === 'trash') {
      a.carry = 'trash';
      this.go(a, [...this.toGround(a), { x: TRASH_X + 24, fy: LANE_FY }, { x: TRASH_X + 44, fy: 54, tag: 'drop', wait: 0.9, back: true }, { x: TRASH_X + 24, fy: LANE_FY }, ...this.toRoom(r, 0)], 'trash');
    } else if (t === 'chat') {
      const hx = 110 + rnd() * 540;
      const love = p.partnerId && this.actors.get(p.partnerId)?.level === r.level && p.relation === 'dating';
      this.go(a, [...this.toHall(a), { x: hx, fy: 106 + rnd() * 14, wait: 2.5 + rnd() * 3, bubble: love ? 'heart' : pick(['happy', 'note', 'food']) }, ...this.toRoom(r, r.level, undefined)], 'chat');
    } else this.go(a, lane({ x: r.x + 24 + rnd() * (r.w - 48), fy: 72 + rnd() * 16 }), 'idle');
  }
  sharedLaundry(a: Actor, r: RoomRef) {
    const f = this.b.floors[r.level - 1];
    if (!LAYOUTS[f.layout].sharedLaundry) return;
    const crowded = laundryStat(this.s, this.b, f).fill > 1;
    a.carry = 'basket';
    this.go(a, [...this.toHall(a), { x: 70, fy: 108 }, ...(crowded ? [{ x: 76, fy: 100, wait: 2.6, bubble: 'wait' }] : []), { x: 68, fy: 52, wait: 2.2, back: true, bubble: 'shirt' }, { x: 62, fy: 84, wait: 1.6, back: true }, { x: 72, fy: 108 }, ...this.toRoom(r, r.level)], 'laundry');
  }
  privateLaundry(a: Actor, r: RoomRef) {
    if (!r.spots.laundry) return;
    a.carry = 'basket';
    this.go(a, [{ x: a.x, fy: 78 }, { x: r.x + r.spots.laundry.x, fy: 78 }, { ...this.spot(r, r.spots.laundry), wait: 3, back: true, bubble: 'shirt' }], 'laundry');
  }

  private think(a: Actor) {
    const p = a.p;
    if (!p) return;
    const r = this.ref(a);
    if (!r) return;
    const h = this.w.hour;
    const gone = this.away(p, h);
    const hasV = p.vehicle !== 'none';
    if (a.task === 'away') {
      if (gone) return;
      a.hidden = false;
      a.level = 0;
      const side = hash(p.id + this.s.week) % 2;
      a.x = side ? OFF_R : OFF_L;
      a.ride = hasV ? 'ride' : 'none';
      a.fy = hasV ? (side ? 184 : 212) : GROUND_D + 18;
      this.go(a, [...this.enter(a, hasV), ...this.toRoom(r, 0)], 'returning');
      return;
    }
    if (a.task === 'crib') {
      if (this.w.t > a.until && !this.asleep(p, h) && p.age >= 1) {
        this.wake(a);
        a.x = r.x + r.spots.play.x;
        a.fy = r.spots.play.fy;
        this.go(a, [{ x: r.x + r.spots.play.x + rnd() * 24 - 12, fy: 80 + rnd() * 8 }], 'play');
        a.until = this.w.t + 5;
      } else if (a.until > this.w.t + 60) a.until = this.w.t + 4 + rnd() * 8;
      return;
    }
    if (gone) {
      this.wake(a);
      this.go(a, [...this.toGround(a), ...(hasV ? this.slotNode(a, 'take') : []), ...this.exit(a, hasV)], 'leaving');
      return;
    }
    if (this.asleep(p, h)) {
      if (a.task === 'sleep') {
        if (rnd() < 0.004) a.bubble = { k: 'zzz', until: this.w.t + 2 };
        return;
      }
      if (this.inRoom(a, r)) this.sleep(a, r);
      else this.go(a, this.toRoom(r, a.level, a), 'idle');
      return;
    }
    if (a.task === 'sleep') this.wake(a);
    if (p.age < 3) return this.sleep(a, r);
    if (this.w.t < a.until) return;
    a.pose = 'stand';
    a.z = undefined;
    a.back = false;
    this.act(a, r);
  }
  private settle(a: Actor) {
    const r = this.ref(a);
    const sp = r?.spots;
    a.moving = false;
    a.lift = 0;
    const dur: Partial<Record<Task, number>> = { desk: 8, relax: 7, eat: 5, cook: 5, wc: 3.4, play: 3.5, laundry: 3.4, idle: 1.6 };
    a.until = this.w.t + (dur[a.task] ?? 1) * (0.7 + rnd() * 0.6) * (HOUR / 1.67);
    a.carry = undefined;
    if (!r || !sp || !a.p) return;
    const set = (s: Spot) => {
      a.back = !!s.back;
      a.pose = s.sit ? 'sit' : 'stand';
      a.z = s.z;
    };
    const idx = Math.max(0, r.room.tenants.indexOf(a.p.id));
    if (a.task === 'desk') set(sp.desk);
    if (a.task === 'relax') set(sp.relax[idx % sp.relax.length]);
    if (a.task === 'eat') set(sp.eat[idx % sp.eat.length]);
    if (a.task === 'cook') {
      set(sp.cook);
      a.pose = 'hold';
      a.bubble = { k: 'food', until: this.w.t + 2.5 };
    }
    if (a.task === 'laundry' && sp.laundry && this.inRoom(a, r)) set(sp.laundry);
    if (a.task === 'play') a.bubble = { k: 'happy', until: this.w.t + 1.6 };
    if (a.task === 'returning') a.task = 'idle';
    if (a.p.mood < 30 && rnd() < 0.3) a.bubble = { k: 'sad', until: this.w.t + 2.5 };
    else if (a.p.pregnant !== undefined && rnd() < 0.15) a.bubble = { k: 'baby', until: this.w.t + 2.5 };
  }

  /* ───────── Khách vãng lai ───────── */

  private npc(id: string, kind: NonNullable<Actor['npc']>['kind'], outfit?: 'shipper' | 'collector') {
    const a = this.make(id);
    const h = Math.floor(rnd() * 1e6);
    a.npc = { kind, outfit, gender: h % 2 ? 'M' : 'F', look: { skin: h % 4, hair: h % 6, hairColor: h % 5, top: h % 6, topColor: h % 12, bottom: h % 3, bottomColor: h % 6, acc: h % 8 } };
    a.task = 'npc';
    this.actors.set(id, a);
    return a;
  }
  shipper() {
    if (this.actors.has('ship')) return;
    const a = this.npc('ship', 'shipper', 'shipper');
    const shelf = this.b.gate >= 7;
    Object.assign(a, { x: OFF_L, fy: 212, ride: 'ride', vehicle: 'motorbike', vColor: 4, carry: 'box' });
    const gx = WICKET_X - 24;
    a.path = [{ x: gx, fy: 190, tag: 'dismount' }, { x: gx + 20, fy: GROUND_D + 20, wait: shelf ? 0.5 : 4.5, bubble: 'box', tag: shelf ? undefined : 'deliver' }];
    if (shelf) {
      const wx = WICKET_X + WICKET_W / 2;
      a.path.push({ x: wx, fy: GROUND_D + 16 }, { x: wx, fy: LANE_FY }, { x: 90, fy: LANE_FY }, { x: 70, fy: 54, tag: 'drop', wait: 0.8, back: true }, { x: 90, fy: LANE_FY }, { x: wx, fy: LANE_FY }, { x: wx, fy: GROUND_D + 20 });
    } else this.fetchParcel();
    a.path.push({ x: gx, fy: 200, tag: 'mount' }, { x: OFF_R, fy: 212, tag: 'off' });
  }
  /** Cổng cấp 1–6: khách phải chạy xuống nhận hàng tận tay. */
  private fetchParcel() {
    const c = [...this.actors.values()].filter((a) => a.p && a.p.age >= 15 && ['idle', 'relax', 'desk', 'chat'].includes(a.task) && a.level > 0);
    const a = c.length ? pick(c) : undefined;
    const r = a && this.ref(a);
    if (!a || !r) return;
    this.wake(a);
    const wx = this.b.gate >= 4 ? WICKET_X + WICKET_W / 2 : GATE_X + GATE_W / 2;
    this.go(a, [...this.toGround(a), { x: wx, fy: LANE_FY }, { x: wx, fy: 112, wait: 0.8, bubble: 'happy' }, { x: wx, fy: LANE_FY }, ...this.toRoom(r, 0)], 'chat');
    a.until = 0;
  }
  collector() {
    if (this.actors.has('garb')) return;
    const a = this.npc('garb', 'collector', 'collector');
    Object.assign(a, { x: 1000, fy: 150, carry: undefined });
    a.path = [{ x: TRASH_X + 50, fy: GROUND_D + 18 }, { x: TRASH_X + 48, fy: 60, tag: 'clean', wait: 1.6, back: true }, { x: TRASH_X + 50, fy: GROUND_D + 18 }, { x: OFF_R, fy: 150, tag: 'off' }];
  }
  private ambient() {
    const w = this.w;
    if (this.nextShip < w.t) {
      this.nextShip = w.t + 26 + rnd() * 30;
      if (w.hour > 7.5 && w.hour < 20 && this.actors.size > 0) this.shipper();
    }
    if (this.nextPass < w.t) {
      const busy = w.hour > 6 && w.hour < 22;
      this.nextPass = w.t + (busy ? 1.2 : 5) + rnd() * 3;
      if ([...this.actors.values()].filter((a) => a.npc?.kind === 'passer').length > 7) return;
      const a = this.npc('n' + Math.floor(rnd() * 1e9), 'passer');
      const right = rnd() < 0.5;
      const ride = rnd() < 0.68;
      a.vehicle = pick(['motorbike', 'scooter', 'bicycle', 'motorbike'] as VehicleKind[]);
      a.vColor = Math.floor(rnd() * 6);
      a.ride = ride ? 'ride' : 'none';
      a.x = right ? OFF_L : OFF_R;
      a.fy = ride ? (right ? 208 + rnd() * 10 : 180 + rnd() * 8) : GROUND_D + 10 + rnd() * 16;
      a.path = [{ x: right ? OFF_R : OFF_L, fy: a.fy, tag: 'off' }];
    }
  }

  /* ───────── Cập nhật mỗi khung hình ───────── */

  update(dt: number, hour: number, raining: boolean) {
    const w = this.w;
    w.t += dt;
    w.hour = hour;
    w.sparkle = Math.max(0, w.sparkle - dt);
    if (!this.s || dt <= 0) return;
    this.ambient();
    let gate = false;
    let wick = false;
    for (const a of [...this.actors.values()]) {
      if (a.bubble && a.bubble.until < w.t) a.bubble = undefined;
      a.coat = raining && a.level === 0 && a.fy > 60 && a.npc?.kind !== 'collector';
      if (a.path.length) this.walk(a, dt);
      else if (!a.npc) this.think(a);
      if (a.level === 0 && !a.hidden && a.fy > 84 && a.fy < GROUND_D + 34) {
        if (Math.abs(a.x - GATE_X - GATE_W / 2) < 46) gate = true;
        if (Math.abs(a.x - WICKET_X - WICKET_W / 2) < 18 && a.path[0]?.tag !== 'gatewait') wick = true;
      }
      if (a.path[0]?.tag === 'gatewait') gate = false;
    }
    w.gate = Math.max(0, Math.min(1, w.gate + (gate ? dt : -dt) * 2.6));
    w.wicket = Math.max(0, Math.min(1, w.wicket + (wick ? dt : -dt) * 4));
    this.moveCabin(dt);
  }
  private walk(a: Actor, dt: number) {
    let left = dt;
    let guard = 0;
    a.pose = 'stand';
    a.z = undefined;
    while (left > 0 && a.path.length && guard++ < 24) {
      const n = a.path[0];
      if (n.tp) {
        a.level = n.level!;
        a.x = n.x;
        a.fy = n.fy;
        a.lift = n.lift ?? 0;
        a.path.shift();
        continue;
      }
      if (n.level !== undefined && n.level !== a.level) a.level = n.level;
      if (n.tag === 'lift') {
        a.moving = false;
        if (a.liftTo === undefined) a.liftTo = n.to;
        return;
      }
      const dx = n.x - a.x;
      const dy = n.fy - a.fy;
      const d = Math.hypot(dx, dy);
      const v = WALK * (a.ride === 'ride' ? 2.3 : a.ride === 'push' ? 0.85 : 1) * (a.p && a.p.age >= 65 ? 0.72 : 1);
      if (d > 0.5) {
        const m = Math.min(d, v * left);
        const tl = n.lift ?? 0;
        if (a.lift !== tl) a.lift += ((tl - a.lift) * m) / d;
        a.x += (dx / d) * m;
        a.fy += (dy / d) * m;
        left -= m / v;
        a.moving = true;
        a.step += (m / 92) * 7;
        if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1;
        a.back = dy < -1 && Math.abs(dy) > Math.abs(dx) * 1.2;
        if (m < d) return;
      }
      a.x = n.x;
      a.fy = n.fy;
      a.lift = n.lift ?? 0;
      if (n.wait && n.wait > 0) {
        if (n.bubble) {
          a.bubble = { k: n.bubble, until: this.w.t + n.wait };
          n.bubble = undefined;
        }
        if (n.back) a.back = true;
        else a.back = false;
        a.moving = false;
        const use = Math.min(left, n.wait);
        n.wait -= use;
        left -= use;
        if (n.wait > 0) return;
      }
      this.arrive(a, n);
      if (!this.actors.has(a.id)) return;
      a.path.shift();
    }
    if (!a.path.length) this.settle(a);
  }
  private arrive(a: Actor, n: Node) {
    if (n.tag === 'take') a.ride = 'push';
    else if (n.tag === 'park') a.ride = 'none';
    else if (n.tag === 'mount') a.ride = 'ride';
    else if (n.tag === 'dismount') a.ride = a.npc ? 'none' : 'push';
    else if (n.tag === 'drop') {
      if (a.carry === 'box' && a.npc) this.w.parcels = Math.min(3, this.w.parcels + 1);
      a.carry = undefined;
    } else if (n.tag === 'deliver') a.carry = undefined;
    else if (n.tag === 'clean') this.w.sparkle = 2.4;
    else if (n.tag === 'off') {
      if (a.npc || a.task === 'moveout') this.actors.delete(a.id);
      else {
        a.task = 'away';
        a.hidden = true;
        a.ride = 'none';
        a.path = [n];
      }
    }
  }
  private moveCabin(dt: number) {
    const c = this.w.cabin;
    if (!this.b.elevator) {
      for (const a of this.actors.values()) if (a.liftTo !== undefined) this.leaveCabin(a, a.liftTo);
      return;
    }
    const all = [...this.actors.values()].filter((a) => a.liftTo !== undefined);
    const inside = all.filter((a) => a.inLift);
    const cx = LIFT_X + LIFT_W / 2;
    if (c.hold > 0) {
      c.hold -= dt;
      return;
    }
    const next = inside[0]?.liftTo ?? all.find((a) => !a.inLift)?.level;
    if (next === undefined) return;
    c.target = next;
    const d = c.target - c.level;
    if (Math.abs(d) > 0.01) {
      const m = Math.sign(d) * Math.min(Math.abs(d), dt * 1.9);
      c.level += m;
      for (const a of inside) {
        a.level = Math.max(0, Math.round(c.level));
        a.lift = 0;
      }
      return;
    }
    c.level = c.target;
    for (const a of inside) if (a.liftTo === c.level) this.leaveCabin(a, c.level);
    let n = [...this.actors.values()].filter((a) => a.inLift).length;
    for (const a of all) if (!a.inLift && a.liftTo !== undefined && a.level === c.level && n < 4) {
      a.inLift = true;
      a.x = cx - 6 + n * 5;
      a.fy = 112;
      a.dir = 1;
      a.back = false;
      n++;
    }
    c.hold = 0.3;
  }
  private leaveCabin(a: Actor, level: number) {
    a.inLift = false;
    a.liftTo = undefined;
    a.level = level;
    a.x = 4;
    a.fy = 112;
    a.path.shift();
  }
  /** Xe đang đỗ (chủ xe có nhà hoặc đang đi bộ trong khu trọ). */
  parked(): { slot: number; kind: VehicleKind; color: number }[] {
    const out: { slot: number; kind: VehicleKind; color: number }[] = [];
    for (const a of this.actors.values()) if (a.p && a.slot !== undefined && a.vehicle !== 'none' && a.task !== 'away' && a.ride === 'none' && !(a.task === 'returning' && a.path.some((n) => n.tag === 'park')) && !(a.task === 'moveout')) out.push({ slot: a.slot, kind: a.vehicle, color: a.vColor });
    return out;
  }
  awake(roomId: string) {
    for (const a of this.actors.values()) if (a.roomId === roomId && !a.hidden && a.level === this.refs.get(roomId)?.level && a.task !== 'sleep' && a.task !== 'crib' && a.task !== 'away') return true;
    return false;
  }
}
/** Vượt sức chứa thì xe dựng tràn ra lối dắt xe. */
export function slotPos(i: number, cap: number): { x: number; fy: number } {
  const n = Math.min(cap, PARK_SLOTS.length);
  // Rải đều hai dãy để nhà xe ít xe vẫn cân đối.
  if (i < n) return PARK_SLOTS[spread(i, PARK_SLOTS.length)];
  const k = i - n;
  return { x: 124 + ((k * 23) % 420), fy: 78 + (k % 3) * 5 };
}
const spreadCache: number[] = [];
function spread(i: number, len: number) {
  if (!spreadCache.length) {
    const used = new Set<number>();
    let k = 0;
    while (spreadCache.length < len) {
      while (used.has(k)) k = (k + 1) % len;
      used.add(k);
      spreadCache.push(k);
      k = (k + 11) % len;
    }
  }
  return spreadCache[i];
}
