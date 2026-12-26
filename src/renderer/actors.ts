/** Cư dân đi lại, sinh hoạt: ngủ, nấu ăn, giặt phơi, đi làm, đổ rác, nhận hàng */
import { ROOM_GRADES, WASHERS_AT_LEVEL } from '../data/config';
import { allRooms } from '../engine/building';
import type { Branch, GameState, Person, Room } from '../engine/types';
import { laundryLayout, STAIR_W } from './cutaway/laundry';
import { FENCE_V, GATE_U, G_WIDTH, LANE_V, ROAD_V, TRASH_X, parkingSlot } from './cutaway/ground';
import { CELL, DEPTH } from './geom';
import { mapV, roomLayout, type Spot } from './cutaway/room';
import { ageBand, type Carry, type Look } from './sprites';
import { BX, roomX } from './world';

export type Bubble = 'queue' | 'bell' | 'worry' | 'zzz' | 'heart' | 'ok' | null;

type Step =
  | { t: 'walk'; x: number; v: number; lift?: number }
  | { t: 'floor'; to: number }
  | { t: 'wait'; s: number; pose?: 'stand' | 'sit' | 'sleep' | 'hidden'; face?: 'up' | 'down' | 'side'; bubble?: Bubble; lift?: number; washing?: number }
  | { t: 'set'; carry?: Carry; bike?: boolean; raincoat?: boolean; away?: boolean; run?: () => void }
  | { t: 'queue'; floor: number; washers: number };

export interface Actor {
  id: string;
  personId?: string;
  visitor?: 'shipper' | 'collector';
  look: Look;
  floor: number;
  x: number;
  v: number;
  lift: number;
  dir: 'down' | 'up' | 'side';
  flip: boolean;
  anim: number;
  pose: 'stand' | 'walk' | 'sit' | 'sleep' | 'hidden';
  carry: Carry;
  bike: boolean;
  bikeKind: number;
  away: boolean;
  bubble: Bubble;
  washing: number;
  queue: Step[];
  t: number;
  home?: Home;
  done?: boolean;
  lastWorkDay: number;
}

export interface Home {
  floorNo: number;
  room: Room;
  x: number;
  spots: Spot[];
  W: number;
}

const HALL_V = DEPTH + 36; // đường đi ở hành lang
const ROOM_V = 140; // sát cửa phía trong phòng
const OFF_X = BX + G_WIDTH + 70; // ngoài khung hình

const rnd = Math.random;
const choose = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];

export class Actors {
  list: Actor[] = [];
  private branchId = '';
  private floors = 0;
  /** giờ trong ngày hình ảnh, 0..24 */
  hour = 7.5;
  day = 1;

  get gateNeeded() {
    return this.list.some((a) => !a.away && a.floor === 0 && a.v > FENCE_V - 60 && a.v < FENCE_V + 28 && a.x > BX + GATE_U.from - 28 && a.x < BX + GATE_U.to + 28);
  }

  private homeOf(b: Branch, roomId: string, occupied: boolean): Home | undefined {
    for (let f = 0; f < b.floors.length; f++) {
      const floor = b.floors[f];
      const i = floor.rooms.findIndex((r) => r.id === roomId);
      if (i < 0) continue;
      const room = floor.rooms[i];
      const cells = floor.rooms.map((r) => ROOM_GRADES[r.grade].cells);
      const layout = roomLayout({ grade: room.grade, level: room.level, occupied, rainy: false, seed: i });
      return { floorNo: f + 1, room, x: roomX(b, f + 1, i, cells), spots: layout.spots, W: ROOM_GRADES[room.grade].cells * CELL };
    }
    return undefined;
  }

  /** Đồng bộ danh sách nhân vật với cư dân trong chi nhánh đang xem */
  sync(s: GameState, b: Branch) {
    if (b.id !== this.branchId || b.floors.length !== this.floors) {
      this.list = [];
      this.branchId = b.id;
      this.floors = b.floors.length;
    }
    const want = new Map<string, { p: Person; roomId: string }>();
    for (const { room } of allRooms(b)) for (const id of room.tenantIds) {
      const p = s.people[id];
      if (p?.alive) want.set(id, { p, roomId: room.id });
    }
    this.list = this.list.filter((a) => (a.visitor ? !a.done : want.has(a.personId!)));
    for (const [id, { p, roomId }] of want) {
      let a = this.list.find((x) => x.personId === id);
      const home = this.homeOf(b, roomId, true)!;
      const look: Look = { seed: p.seed, female: p.gender === 'f', age: ageBand(p.age), outfit: p.job === 'Shipper' ? 'shipper' : 'casual' };
      if (!a) {
        const spot = choose(home.spots.filter((x) => x.kind !== 'wc' && x.kind !== 'bed')) ?? home.spots[0];
        a = {
          id, personId: id, look, floor: home.floorNo, x: home.x + spot.u, v: spot.v, lift: 0,
          dir: 'down', flip: false, anim: rnd() * 4, pose: 'stand', carry: 'none', bike: false,
          bikeKind: p.seed % 24, away: false, bubble: null, washing: -1, queue: [], t: rnd() * 2, home, lastWorkDay: 0,
        };
        this.list.push(a);
      } else {
        const moved = a.home?.room.id !== roomId;
        a.home = home;
        a.look = { ...look, outfit: a.look.outfit === 'raincoat' ? 'raincoat' : look.outfit };
        if (moved) {
          a.queue = [];
          a.floor = home.floorNo;
          a.x = home.x + home.W * 0.45;
          a.v = 140;
          a.away = false;
          a.lift = 0;
        }
      }
    }
  }

  // ------------- đường đi -------------
  private leaveRoom(a: Actor): Step[] {
    const h = a.home!;
    const door = h.x + h.W * 0.45;
    const inRoom = a.floor === h.floorNo && a.x >= h.x && a.x < h.x + h.W && a.v < DEPTH;
    return inRoom ? [{ t: 'walk', x: door, v: ROOM_V }, { t: 'walk', x: door, v: HALL_V }] : [];
  }
  private enterRoom(a: Actor, u: number, v: number, lift = 0): Step[] {
    const h = a.home!;
    const door = h.x + h.W * 0.45;
    return [
      { t: 'walk', x: door, v: HALL_V },
      { t: 'walk', x: door, v: ROOM_V - 4 },
      { t: 'walk', x: h.x + u, v: Math.min(ROOM_V, v + (lift ? 16 : 0)) },
      ...(lift ? [{ t: 'walk', x: h.x + u, v, lift } as Step] : []),
    ];
  }
  private toFloor(to: number): Step[] {
    return [{ t: 'walk', x: BX + STAIR_W / 2, v: HALL_V }, { t: 'floor', to }, { t: 'walk', x: BX + STAIR_W + 28, v: HALL_V }];
  }
  private goSpot(a: Actor, kind: Spot['kind']): Spot | undefined {
    const spots = a.home!.spots.filter((s) => s.kind === kind);
    return spots.length ? choose(spots) : undefined;
  }
  /** Đi tới một điểm trong phòng, tự về phòng nếu đang ở ngoài */
  private inRoom(a: Actor, s: Spot): Step[] {
    const h = a.home!;
    const here = a.floor === h.floorNo && a.x >= h.x && a.x < h.x + h.W && a.v < DEPTH;
    const down: Step[] = a.lift ? [{ t: 'walk', x: a.x, v: Math.min(ROOM_V, a.v + 16), lift: 0 }] : [];
    if (here) return [...down, { t: 'walk', x: h.x + s.u, v: Math.min(ROOM_V, s.v) }, ...(s.lift ? [{ t: 'walk', x: h.x + s.u, v: s.v, lift: s.lift } as Step] : [])];
    return [...down, ...(a.floor !== h.floorNo ? this.toFloor(h.floorNo) : []), ...this.enterRoom(a, s.u, s.v, s.lift ?? 0)];
  }

  private gatePause(a: Actor, gateLevel: number): Step[] {
    const late = this.hour >= 23 || this.hour < 5;
    const x = BX + (gateLevel >= 4 ? GATE_U.to - 22 : (GATE_U.from + GATE_U.to) / 2);
    if (!late) return [];
    return gateLevel >= 6
      ? [{ t: 'walk', x, v: FENCE_V + 32 }, { t: 'wait', s: 0.8, bubble: 'ok', face: 'up' }]
      : [{ t: 'walk', x, v: FENCE_V + 32 }, { t: 'wait', s: 1.2, bubble: 'bell', face: 'up' }, { t: 'wait', s: 4, bubble: 'worry', face: 'down' }];
  }

  // ------------- hoạt cảnh -------------
  goOut(a: Actor, rainy: boolean) {
    const slot = parkingSlot(this.slotIndex(a));
    const gx = BX + (GATE_U.from + GATE_U.to) / 2 - 20;
    a.queue = [
      ...this.leaveRoom(a),
      ...this.toFloor(0),
      { t: 'walk', x: BX + slot.u, v: LANE_V },
      { t: 'walk', x: BX + slot.u, v: slot.v },
      { t: 'wait', s: 0.5, face: 'up' },
      { t: 'set', bike: true, raincoat: rainy },
      { t: 'walk', x: BX + slot.u, v: LANE_V },
      { t: 'walk', x: gx, v: LANE_V },
      { t: 'walk', x: gx, v: FENCE_V + 32 },
      { t: 'walk', x: gx, v: ROAD_V },
      { t: 'walk', x: OFF_X, v: ROAD_V },
      { t: 'set', away: true, raincoat: false },
    ];
  }

  comeHome(a: Actor, gateLevel: number, rainy: boolean) {
    const slot = parkingSlot(this.slotIndex(a));
    const gx = BX + (GATE_U.from + GATE_U.to) / 2 - 20;
    a.floor = 0;
    a.x = OFF_X;
    a.v = ROAD_V;
    a.away = false;
    a.bike = true;
    if (rainy) a.look = { ...a.look, outfit: 'raincoat' };
    a.queue = [
      { t: 'walk', x: gx, v: ROAD_V },
      ...this.gatePause(a, gateLevel),
      { t: 'walk', x: gx, v: FENCE_V + 32 },
      { t: 'walk', x: gx, v: LANE_V },
      { t: 'walk', x: BX + slot.u, v: LANE_V },
      { t: 'walk', x: BX + slot.u, v: slot.v },
      { t: 'set', bike: false, raincoat: false },
      { t: 'walk', x: BX + slot.u, v: LANE_V },
      ...this.toFloor(a.home!.floorNo),
      ...this.enterRoom(a, a.home!.W * 0.45, 120),
    ];
  }

  laundry(a: Actor, b: Branch) {
    const h = a.home!;
    const g = ROOM_GRADES[h.room.grade];
    if (g.hasPrivateLaundry) {
      const s = this.goSpot(a, 'laundry')!;
      a.queue = [
        ...this.inRoom(a, s),
        { t: 'wait', s: 4, face: 'up' },
        { t: 'walk', x: h.x + s.u - 12, v: s.v + 8 },
        { t: 'wait', s: 3, face: 'up', bubble: 'ok' },
      ];
      return;
    }
    const floor = b.floors[h.floorNo - 1];
    const level = floor.laundryLevel;
    const washers = Math.max(2, WASHERS_AT_LEVEL[level - 1]);
    const spots = laundryLayout(level, true, false, 0, h.floorNo).spots;
    const rack = spots[2];
    a.queue = [
      { t: 'set', carry: 'basket' },
      ...this.leaveRoom(a),
      { t: 'walk', x: BX + 184, v: DEPTH + 26 },
      { t: 'queue', floor: h.floorNo, washers },
      { t: 'walk', x: BX + 100 + rnd() * 60, v: mapV(36) },
      { t: 'wait', s: level >= 3 ? 5 : 9, face: 'up', washing: h.floorNo },
      { t: 'walk', x: BX + rack.u, v: rack.v },
      { t: 'wait', s: 3, face: 'up' },
      { t: 'set', carry: 'none' },
      { t: 'walk', x: BX + 184, v: DEPTH + 26 },
      ...this.enterRoom(a, h.W * 0.45, 120),
    ];
  }

  takeTrash(a: Actor, trashLevel: number) {
    const x = BX + TRASH_X + 60 + rnd() * 80;
    a.queue = [
      { t: 'set', carry: 'bag' },
      ...this.leaveRoom(a),
      ...this.toFloor(0),
      { t: 'walk', x: BX + 220, v: LANE_V },
      { t: 'walk', x: BX + TRASH_X - 30, v: 180 },
      { t: 'walk', x, v: trashLevel >= 2 ? 118 : 160 },
      { t: 'wait', s: 1.4, face: 'up' },
      { t: 'set', carry: 'none' },
      { t: 'walk', x: BX + TRASH_X - 30, v: 180 },
      { t: 'walk', x: BX + 220, v: LANE_V },
      ...this.toFloor(a.home!.floorNo),
      ...this.enterRoom(a, a.home!.W * 0.45, 120),
    ];
  }

  shipper(b: Branch) {
    const gx = BX + GATE_U.to - 24;
    const v: Actor = this.visitor('shipper', OFF_X, ROAD_V);
    const resident = choose(this.list.filter((a) => !a.visitor && !a.away && a.look.age === 'adult'));
    const shelf = b.ground.gate >= 7;
    v.bike = true;
    v.queue = [
      { t: 'walk', x: BX + GATE_U.to + 140, v: ROAD_V },
      { t: 'set', bike: false, carry: 'box' },
      { t: 'walk', x: shelf ? BX + GATE_U.to + 124 : gx, v: FENCE_V + 32 },
      { t: 'wait', s: 1.4, bubble: 'bell', face: 'up' },
      ...(shelf ? [] : [{ t: 'wait', s: resident ? 9 : 4, bubble: 'queue', face: 'up' } as Step]),
      { t: 'set', carry: 'none' },
      { t: 'wait', s: 0.8, bubble: 'ok' },
      { t: 'walk', x: BX + GATE_U.to + 140, v: ROAD_V },
      { t: 'set', bike: true },
      { t: 'walk', x: OFF_X, v: ROAD_V },
      { t: 'set', run: () => (v.done = true) },
    ];
    this.list.push(v);
    if (resident && !shelf) {
      resident.queue = [
        ...this.leaveRoom(resident),
        ...this.toFloor(0),
        { t: 'walk', x: gx - 12, v: 210 },
        { t: 'walk', x: gx - 12, v: FENCE_V - 16 },
        { t: 'wait', s: 1.5 },
        { t: 'set', carry: 'box' },
        ...this.toFloor(resident.home!.floorNo),
        ...this.enterRoom(resident, resident.home!.W * 0.45, 120),
        { t: 'set', carry: 'none' },
      ];
    }
  }

  collectTrash(clear: () => void) {
    if (this.list.some((a) => a.visitor === 'collector')) return;
    const v = this.visitor('collector', OFF_X, ROAD_V);
    v.queue = [
      { t: 'walk', x: BX + TRASH_X + 128, v: ROAD_V },
      { t: 'walk', x: BX + TRASH_X + 128, v: 156 },
      { t: 'wait', s: 2.5, face: 'up' },
      { t: 'set', carry: 'bag', run: clear },
      { t: 'wait', s: 1, bubble: 'ok' },
      { t: 'walk', x: BX + TRASH_X + 128, v: ROAD_V },
      { t: 'walk', x: OFF_X, v: ROAD_V },
      { t: 'set', run: () => (v.done = true) },
    ];
    this.list.push(v);
  }

  private visitor(kind: 'shipper' | 'collector', x: number, v: number): Actor {
    return {
      id: `${kind}-${Math.floor(rnd() * 1e9)}`, visitor: kind,
      look: { seed: Math.floor(rnd() * 1e9), female: false, age: 'adult', outfit: kind },
      floor: 0, x, v, lift: 0, dir: 'side', flip: true, anim: 0, pose: 'stand', carry: 'none',
      bike: false, bikeKind: kind === 'shipper' ? 4 : 1, away: false, bubble: null, washing: -1, queue: [], t: 0, lastWorkDay: 0,
    };
  }

  residentAdults() {
    return this.list.filter((a) => !a.visitor && (a.look.age === 'adult' || a.look.age === 'elder'));
  }
  private slotIndex(a: Actor) {
    return Math.max(0, this.list.filter((x) => !x.visitor && x.look.age !== 'child' && x.look.age !== 'baby').indexOf(a));
  }

  private decide(a: Actor, s: GameState, b: Branch, rainy: boolean) {
    const p = s.people[a.personId!];
    if (!p || !a.home) return;
    const hr = this.hour;
    const age = a.look.age;
    const owl = p.traits.includes('Đi làm ca đêm') || p.traits.includes('Hay thức khuya');
    const commuter = (age === 'adult' || age === 'teen') && p.job !== 'Bán hàng online' && p.job !== 'Viết nội dung tự do';

    if (a.away) {
      const back = owl ? hr > 23 || hr < 1.5 : hr > 17 + (p.seed % 30) / 10;
      // về rải rác, không dồn cả xóm vào cổng cùng một lúc
      if (back && rnd() < 0.45) this.comeHome(a, b.ground.gate, rainy);
      return;
    }
    if (age === 'baby') {
      const bed = this.goSpot(a, 'bed');
      if (bed) a.queue = [...this.inRoom(a, bed), { t: 'wait', s: 6, pose: 'sleep', lift: bed.lift }];
      return;
    }
    const bedTime = owl ? hr > 1.5 && hr < 8 : hr > 22 || hr < 6;
    if (bedTime) {
      const bed = this.goSpot(a, 'bed');
      if (bed) a.queue = [...this.inRoom(a, bed), { t: 'wait', s: 4, pose: 'sleep', lift: bed.lift, bubble: 'zzz' }];
      return;
    }
    const leaveAt = owl ? 11 + (p.seed % 20) / 10 : 6.4 + (p.seed % 26) / 10;
    if (commuter && a.lastWorkDay !== this.day && hr >= leaveAt && hr < leaveAt + 2.5) {
      a.lastWorkDay = this.day;
      this.goOut(a, rainy);
      return;
    }
    const r = rnd();
    if (age !== 'child' && r < 0.1) return this.laundry(a, b);
    if (age !== 'child' && r < 0.17) return this.takeTrash(a, b.ground.trash);
    const kind = choose<Spot['kind']>(age === 'child' ? ['idle', 'door', 'sofa', 'idle'] : ['kitchen', 'desk', 'sofa', 'wc', 'idle', 'desk']);
    const spot = this.goSpot(a, kind) ?? this.goSpot(a, 'idle') ?? this.goSpot(a, 'desk');
    if (!spot) return;
    const u = spot.kind === 'idle' || spot.kind === 'door' ? Math.max(32, Math.min(a.home.W - 32, spot.u + (rnd() - 0.5) * 60)) : spot.u;
    const v = spot.kind === 'door' ? ROOM_V : spot.v;
    a.queue = [
      ...this.inRoom(a, { ...spot, u, v }),
      {
        t: 'wait', s: 3 + rnd() * 5,
        pose: kind === 'desk' || kind === 'sofa' ? 'sit' : 'stand',
        face: kind === 'desk' || kind === 'sofa' || kind === 'kitchen' ? 'up' : 'down',
      },
    ];
  }

  update(dt: number, s: GameState, b: Branch, rainy: boolean) {
    this.hour += dt * (24 / 100);
    if (this.hour >= 24) {
      this.hour -= 24;
      this.day++;
    }
    const speed = 96 * dt;
    for (const a of this.list) {
      a.anim += dt * 7;
      a.t -= dt;
      if (!a.queue.length) {
        a.pose = a.away ? 'hidden' : 'stand';
        a.bubble = null;
        a.washing = -1;
        if (!a.visitor && a.t <= 0) {
          a.t = 1 + rnd() * 2;
          this.decide(a, s, b, rainy);
        }
        continue;
      }
      const step = a.queue[0];
      if (step.t === 'walk') {
        a.bubble = null;
        a.washing = -1;
        const lift = step.lift ?? (a.floor > 0 && step.v > DEPTH - 20 ? 0 : a.lift);
        const dx = step.x - a.x;
        const dv = step.v - a.v;
        const dl = lift - a.lift;
        const dist = Math.hypot(dx, dv, dl);
        const move = speed * (a.bike ? 1.3 : 1) * (a.look.age === 'elder' ? 0.7 : 1);
        a.pose = 'walk';
        if (Math.abs(dx) > Math.abs(dv) * 1.2) {
          a.dir = 'side';
          a.flip = dx < 0;
        } else if (Math.abs(dv) > 0.5) a.dir = dv < 0 ? 'up' : 'down';
        if (dist <= move) {
          a.x = step.x;
          a.v = step.v;
          a.lift = lift;
          a.queue.shift();
        } else {
          a.x += (dx / dist) * move;
          a.v += (dv / dist) * move;
          a.lift += (dl / dist) * move;
        }
      } else if (step.t === 'floor') {
        // đi trong cầu thang (hoặc thang máy)
        const dur = Math.abs(step.to - a.floor) * (b.elevator ? 0.35 : 1);
        if (a.pose !== 'hidden') {
          a.pose = 'hidden';
          a.t = dur;
        } else if (a.t <= 0) {
          a.floor = step.to;
          a.pose = 'stand';
          a.lift = 0;
          a.queue.shift();
        }
      } else if (step.t === 'queue') {
        const busy = this.list.filter((x) => x !== a && x.washing === step.floor).length;
        if (busy >= step.washers) {
          a.pose = 'stand';
          a.dir = 'side';
          a.flip = true;
          a.bubble = 'queue';
        } else {
          a.washing = step.floor;
          a.queue.shift();
        }
      } else if (step.t === 'wait') {
        if (a.pose === 'walk' || a.t < -0.5 || (step as { started?: boolean }).started !== true) {
          (step as { started?: boolean }).started = true;
          a.t = step.s;
        }
        a.pose = step.pose ?? 'stand';
        a.dir = step.face ?? 'down';
        a.flip = false;
        a.bubble = step.bubble ?? null;
        if (step.lift !== undefined) a.lift = step.lift;
        if (step.washing !== undefined) a.washing = step.washing;
        if (a.t <= 0) {
          a.queue.shift();
          a.t = 0;
          if (!step.washing) a.washing = -1;
          a.bubble = null;
        }
      } else {
        if (step.carry !== undefined) a.carry = step.carry;
        if (step.bike !== undefined) a.bike = step.bike;
        if (step.raincoat !== undefined) a.look = { ...a.look, outfit: step.raincoat ? 'raincoat' : a.visitor ?? 'casual' };
        if (step.away !== undefined) {
          a.away = step.away;
          if (step.away) a.pose = 'hidden';
        }
        step.run?.();
        a.queue.shift();
      }
    }
    this.list = this.list.filter((a) => !a.done);
  }
}
