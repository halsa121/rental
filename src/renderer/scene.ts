/** Ghép cả tòa nhà, sắp theo chiều sâu, ngày đêm và thời tiết */
import { FLOOR_TYPES, ROOM_GRADES, TRASH_CAPACITY } from '../data/config';
import { locationById } from '../data/locations';
import { parkingCapacity } from '../engine/building';
import { vehicleCount } from '../engine/economy';
import { dateOf, isRainy } from '../engine/time';
import type { Branch, Floor, GameState, Room } from '../engine/types';
import { Actors, type Actor, type Bubble } from './actors';
import {
  AMENITY_W, AMENITY_X, FENCE_V, GATE_U, TRASH_X, amenityStrip, drawGate, groundBg, overflowSlot, parkedBike, parkingSlot, sideBike, trashItems,
} from './cutaway/ground';
import { laundryLayout, loungeLayout, stairs, type ColumnLayout } from './cutaway/laundry';
import { divider, emptySlot, frontWall, paintFloor, roomLayout, roomMap, type Item, type RoomLayout } from './cutaway/room';
import { text, textWidth } from './font';
import { CELL, COLUMN_W, DEPTH, FW, G_DEPTH, G_HEIGHT, G_WIDTH, HALL, SIDEWALK, SLAB, WALL, unwarp, warp } from './geom';
import { INK, LAMP, P, SKY } from './palette';
import { block, cached, ellipse, hline, line, makeCanvas, panel, poly, rect, rrect, stroke, type Ctx } from './pixel';
import { drawCharacter, drawSleeper } from './sprites';
import { AMENITY_H, BX, SHAFT_X, WORLD_W, floorTop, floorY, screenX, worldHeight } from './world';

export interface Selection {
  type: 'room' | 'person' | 'laundry' | 'gate' | 'parking' | 'trash' | 'elevator' | 'amenity';
  id?: string;
  floorNo?: number;
}

export interface DebugView {
  rain?: boolean | null;
  hour?: number | null;
  parkingFill?: number | null; // 0..1.2
  trashFill?: number | null; // 0..1
}

interface Drawable {
  v: number;
  draw: () => void;
}

const FRONT_TOP = DEPTH + WALL - FW - 34; // mép trên lớp tường trước (kể cả biển)
const FRONT_H = FW + 34 + 32;

const spriteCanvas = (item: Item) => cached(`spr|${item.sprite.key}`, item.sprite.w, item.sprite.h, item.sprite.draw);

/** Vẽ đồ nội thất: x0 là mép trái phòng (chưa áp phối cảnh, tính từ mép tòa nhà) */
function drawItem(c: Ctx, item: Item, x0: number, gy: number) {
  const mid = x0 + item.u + item.sprite.w / 2;
  const x = BX + warp(mid, item.v) - item.sprite.w / 2;
  c.drawImage(spriteCanvas(item), Math.round(x), Math.round(gy + item.v - item.sprite.h - (item.lift ?? 0)));
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function bubble(c: Ctx, x: number, y: number, kind: Exclude<Bubble, null>, t: number) {
  x = Math.round(x); y = Math.round(y);
  if (kind === 'zzz') {
    const o = Math.floor(t * 2) % 3;
    text(c, 'Z', x + 14 + o * 2, y + 12 - o * 5, '#4A5A84', 3);
    text(c, 'Z', x + 28 + o * 2, y - o * 5, '#4A5A84', 2);
    return;
  }
  rrect(c, x - 16, y - 6, 34, 28, INK, 10);
  rrect(c, x - 15, y - 5, 32, 26, '#FFF8EA', 9);
  poly(c, [[x - 4, y + 21], [x + 6, y + 21], [x + 1, y + 27]], '#FFF8EA');
  if (kind === 'queue') for (let i = 0; i < 3; i++) rrect(c, x - 9 + i * 8, y + 6 + (Math.floor(t * 3) % 3 === i ? -3 : 0), 5, 5, P.steel.d, 2);
  else if (kind === 'bell') { rrect(c, x - 6, y + 1, 13, 12, P.mustard.m, 6); rect(c, x - 9, y + 11, 19, 3, P.mustard.d); rect(c, x - 1, y + 15, 4, 3, P.mustard.o); }
  else if (kind === 'worry') { rrect(c, x - 2, y, 6, 12, P.red.m, 2); rrect(c, x - 2, y + 14, 6, 5, P.red.m, 2); }
  else if (kind === 'heart') { ellipse(c, x - 4, y + 5, 5, 5, P.red.m); ellipse(c, x + 6, y + 5, 5, 5, P.red.m); poly(c, [[x - 9, y + 6], [x + 11, y + 6], [x + 1, y + 17]], P.red.m); }
  else { stroke(c, x - 8, y + 7, x - 2, y + 13, P.green.d, 4); stroke(c, x - 2, y + 13, x + 9, y + 2, P.green.d, 4); }
}

interface FloorCache {
  key: string;
  back: HTMLCanvasElement;
  frontKey: string;
  front: HTMLCanvasElement;
}

export class Scene {
  readonly actors = new Actors();
  private world!: HTMLCanvasElement;
  private w!: Ctx;
  private gateOpen = 0;
  private time = 0;
  private autoShipper = 14;
  private picked: string | undefined;
  private floors = new Map<number, FloorCache>();
  private ground: { key: string; canvas: HTMLCanvasElement } | null = null;
  debug: DebugView = {};

  private ensure(h: number) {
    if (!this.world || this.world.height !== h) [this.world, this.w] = makeCanvas(WORLD_W, h);
  }

  rainy(s: GameState, b: Branch) {
    return this.debug.rain ?? isRainy(s.week, locationById(b.locationId).climate);
  }

  update(dt: number, s: GameState, speed: number) {
    const b = s.branches[s.active];
    this.actors.sync(s, b);
    const k = Math.min(speed, 4);
    this.time += dt;
    if (this.debug.hour != null) this.actors.hour = this.debug.hour;
    if (k > 0) {
      const step = Math.min(dt, 0.05) * k;
      this.actors.update(step, s, b, this.rainy(s, b));
      this.autoShipper -= step;
      if (this.autoShipper <= 0) {
        this.autoShipper = 35 + Math.random() * 40;
        if (this.actors.hour > 8 && this.actors.hour < 20 && !this.actors.list.some((a) => a.visitor)) this.actors.shipper(b);
      }
      if (b.ground.trashFill > TRASH_CAPACITY[b.ground.trash - 1] * 0.7 && this.actors.hour > 5 && this.actors.hour < 7) this.actors.collectTrash(() => (b.ground.trashFill = 0));
    }
    const target = this.actors.gateNeeded ? 1 : 0;
    this.gateOpen += Math.sign(target - this.gateOpen) * Math.min(Math.abs(target - this.gateOpen), dt * 2);
  }

  private night() {
    const h = this.actors.hour;
    if (h >= 19.5 || h < 5) return 1;
    if (h >= 17.5) return (h - 17.5) / 2;
    if (h < 7) return (7 - h) / 2;
    return 0;
  }

  private skyBands(s: GameState, b: Branch) {
    const n = this.night();
    return this.rainy(s, b) ? SKY.rain : n > 0.75 ? SKY.night : n > 0.15 ? SKY.dusk : SKY.day;
  }

  /** Màu trời ở mép trên, mép dưới: tô phần màn hình nằm ngoài tòa nhà */
  backdrop(s: GameState): [string, string] {
    const bands = this.skyBands(s, s.branches[s.active]);
    return [bands[0], bands[bands.length - 1]];
  }

  private sky(s: GameState, b: Branch, height: number) {
    const c = this.w;
    const n = this.night();
    const bands = this.skyBands(s, b);
    const bh = Math.ceil(height / 4);
    bands.forEach((col, i) => {
      rect(c, 0, i * bh, WORLD_W, bh, col);
      if (i) for (let x = 0; x < WORLD_W; x += 8) { rect(c, x, i * bh - 4, 4, 2, col); rect(c, x + 4, i * bh - 10, 2, 2, col); }
    });
    if (n > 0.75) for (let i = 0; i < 70; i++) rect(c, (i * 271) % WORLD_W, (i * 141) % Math.max(160, height / 3), i % 5 ? 2 : 4, i % 5 ? 2 : 4, i % 5 ? '#C9CCE0' : LAMP);
    // mây
    if (n < 0.75) for (let i = 0; i < 5; i++) {
      const x = ((i * 431 + this.time * (6 + i * 2)) % (WORLD_W + 240)) - 120;
      const y = 30 + ((i * 47) % 70) + i * 270;
      ellipse(c, x, y, 46, 15, 'rgba(255,249,235,0.7)');
      ellipse(c, x + 30, y + 8, 56, 13, 'rgba(255,249,235,0.7)');
    }
    // phố xa
    const base = height - AMENITY_H - 160;
    const season = dateOf(s.week).season;
    for (let x = 0; x < WORLD_W; x += 92) {
      const hh = 80 + ((x * 31) % 190);
      rect(c, x, base - hh, 80, hh + 80, n > 0.5 ? '#3A4064' : '#C6CBBE');
      for (let y = base - hh + 12; y < base; y += 26) for (let i = 12; i < 68; i += 24) rect(c, x + i, y, 10, 12, n > 0.5 && (x + y + i) % 3 === 0 ? '#F0D08A' : n > 0.5 ? '#2F3456' : '#DCE0D2');
    }
    // tán cây đổi màu theo mùa
    const leaf = season === 'Thu' ? ['#D08C45', '#EBBB55'] : season === 'Đông' ? ['#8A9878', '#A5B293'] : season === 'Hạ' ? ['#55904D', '#7FB25E'] : ['#7DB25A', '#ACD077'];
    const gy = height - AMENITY_H - G_HEIGHT + WALL + 90;
    for (const x of [28, WORLD_W - 30]) {
      rect(c, x - 6, gy - 60, 12, 190, P.woodDark.m);
      ellipse(c, x, gy - 92, 50, 44, leaf[0]);
      ellipse(c, x - 12, gy - 108, 30, 26, leaf[1]);
      for (let i = 0; i < 12; i++) rect(c, x - 36 + ((i * 29) % 70), gy - 118 + ((i * 23) % 60), 5, 3, leaf[1]);
    }
    if (season === 'Thu' || season === 'Xuân') for (let i = 0; i < 18; i++) {
      const fall = (this.time * 26 + i * 97) % 270;
      rect(c, (i % 2 ? 10 : WORLD_W - 80) + ((i * 37) % 70) + Math.sin(this.time + i) * 8, gy - 70 + fall, 4, 4, season === 'Thu' ? leaf[i % 2] : '#F4B9B4');
    }
  }

  private shaft(b: Branch) {
    if (!b.elevator) return;
    const c = this.w;
    const n = b.floors.length;
    const y0 = floorTop(n, n);
    const y1 = floorY(0, n) + 200;
    rect(c, SHAFT_X, y0 - 28, 78, y1 - y0 + 28, INK);
    rect(c, SHAFT_X + 2, y0 - 26, 74, y1 - y0 + 24, P.steel.m);
    rect(c, SHAFT_X + 10, y0 - 16, 58, y1 - y0 + 4, '#C4E2E4');
    for (let y = y0; y < y1; y += 52) rect(c, SHAFT_X + 10, y, 58, 4, P.steel.d);
    rect(c, SHAFT_X + 37, y0 - 16, 4, y1 - y0 + 4, P.steel.m);
    const travel = y1 - y0 - 116;
    const t = (Math.sin(this.time * 0.35) + 1) / 2;
    const cy = y0 + 8 + Math.round(travel * ease(t));
    panel(c, SHAFT_X + 12, cy, 54, 88, P.metal, 6);
    rect(c, SHAFT_X + 20, cy + 14, 38, 66, P.mustard.l);
    rect(c, SHAFT_X + 37, cy + 14, 3, 66, P.mustard.o);
  }

  private actorDrawable(a: Actor, gy: number): Drawable {
    const c = this.w;
    return {
      v: a.lift ? a.v + 4 : a.v,
      draw: () => {
        const x = screenX(a.x, a.v, a.floor);
        const y = gy + a.v - a.lift;
        if (a.pose === 'sleep') {
          drawSleeper(c, a.look, x, y - 26);
          if (a.bubble === 'zzz') bubble(c, x, y - 90, 'zzz', this.time);
          return;
        }
        const walking = a.pose === 'walk';
        if (a.bike) sideBike(c, x + (a.flip ? -26 : 26), y + 2, a.bikeKind, a.flip);
        drawCharacter(c, a.look, x, y, {
          dir: a.dir,
          frame: walking ? Math.floor(a.anim) % 4 : 0,
          flip: a.dir === 'side' && a.flip,
          sit: a.pose === 'sit',
          carry: a.carry,
          blink: !walking && (Math.floor(this.time * 10) + a.look.seed) % 37 === 0,
        });
        if (a.bubble) bubble(c, x, y - 108 + (a.look.age === 'child' ? 14 : 0), a.bubble, this.time);
        if (a.personId && a.personId === this.picked) {
          const my = y - 100 - Math.abs(Math.sin(this.time * 4)) * 8 - (a.bubble ? 30 : 0);
          poly(c, [[x - 13, my - 14], [x + 13, my - 14], [x, my + 3]], INK);
          poly(c, [[x - 9, my - 12], [x + 9, my - 12], [x, my - 1]], '#F6CE66');
        }
      },
    };
  }

  private sorted(list: Drawable[]) {
    list.sort((a, b) => a.v - b.v).forEach((d) => d.draw());
  }

  private floorRooms(floor: Floor) {
    let X = COLUMN_W;
    return floor.rooms.map((room, i) => {
      const W = ROOM_GRADES[room.grade].cells * CELL;
      const X0 = X;
      X += W;
      return { room, i, X0, W };
    });
  }

  private column(floor: Floor, floorNo: number, rainy: boolean): { col: ColumnLayout; key: string } {
    if (FLOOR_TYPES[floor.type].column !== 'laundry') return { col: loungeLayout(), key: 'lounge' };
    const occupiedSmall = floor.rooms.some((r) => !ROOM_GRADES[r.grade].hasPrivateLaundry && r.tenantIds.length);
    const spin = Math.floor(this.time * 6) % 4;
    return { col: laundryLayout(floor.laundryLevel, occupiedSmall, rainy, spin, floorNo), key: `laundry|${floor.laundryLevel}|${rainy}` };
  }

  private roomStatus(b: Branch, room: Room) {
    if (!room.built || room.tenantIds.length) return undefined;
    return b.ads.some((a) => a.roomId === room.id) ? 'ĐANG ĐĂNG TIN' : b.applicants.some((a) => a.roomId === room.id) ? 'CÓ KHÁCH HỎI' : 'PHÒNG TRỐNG';
  }

  private upperFloor(b: Branch, floorNo: number, rainy: boolean, sel: Selection | null, lamps: [number, number, number][]) {
    const c = this.w;
    const n = b.floors.length;
    const floor = b.floors[floorNo - 1];
    const top = floorTop(floorNo, n);
    const gy = floorY(floorNo, n);
    const { col, key: colKey } = this.column(floor, floorNo, rainy);
    const rooms = this.floorRooms(floor);
    const layouts = new Map<string, RoomLayout>();
    for (const { room, i } of rooms)
      if (room.built) layouts.set(room.id, roomLayout({ grade: room.grade, level: room.level, occupied: room.tenantIds.length > 0, rainy, seed: i }));

    // tường sau, sàn, vách ngăn: vẽ một lần rồi nhớ lại
    const backKey = `${b.id}|${colKey}|${rainy}|${rooms.map(({ room }) => `${room.grade}${room.built ? room.level : 'x'}${room.tenantIds.length ? 1 : 0}`).join()}`;
    let cache = this.floors.get(floorNo);
    if (!cache) {
      cache = { key: '', back: makeCanvas(G_WIDTH, WALL + DEPTH)[0], frontKey: '', front: makeCanvas(G_WIDTH, FRONT_H)[0] };
      this.floors.set(floorNo, cache);
    }
    if (cache.key !== backKey) {
      cache.key = backKey;
      const g = cache.back.getContext('2d')!;
      g.clearRect(0, 0, G_WIDTH, WALL + DEPTH);
      stairs(g);
      col.bg(g);
      for (const { room, X0, W } of rooms) {
        const m = roomMap(X0, X0 + W);
        if (room.built) layouts.get(room.id)!.bg(g, m);
        else emptySlot(g, m);
      }
      divider(g, 0, P.peach);
      divider(g, COLUMN_W, P.cream);
      for (const { room, X0, W } of rooms) divider(g, X0 + W, layouts.get(room.id)?.wall ?? P.block);
    }
    c.drawImage(cache.back, BX, top);

    const drawables: Drawable[] = [];
    for (const { room, X0 } of rooms) {
      const layout = layouts.get(room.id);
      if (!layout) continue;
      for (const item of layout.items) drawables.push({ v: item.sort ?? item.v, draw: () => drawItem(c, item, X0, gy) });
      if (room.tenantIds.length) layout.lamps.forEach((l) => lamps.push([BX + warp(X0 + l.u, l.y - WALL), top + l.y, l.r]));
    }
    for (const item of col.items) drawables.push({ v: item.sort ?? item.v, draw: () => drawItem(c, item, 0, gy) });
    col.lamps.forEach((l) => lamps.push([BX + warp(l.u, l.y - WALL), top + l.y, l.r]));

    // tường trước
    const lit = this.night() > 0.5;
    const frontKey = b.id + rooms.map(({ room }) => `${room.built}${room.code}${room.level}${room.tenantIds.length ? 1 : 0}${this.roomStatus(b, room) ?? ''}`).join() + lit;
    if (cache.frontKey !== frontKey) {
      cache.frontKey = frontKey;
      const g = cache.front.getContext('2d')!;
      g.clearRect(0, 0, G_WIDTH, FRONT_H);
      g.save();
      g.translate(0, -FRONT_TOP);
      for (const { room, X0, W } of rooms) {
        if (!room.built) continue;
        frontWall(g, X0 + 6, X0 + W - 6, {
          code: room.code, level: room.level, occupied: room.tenantIds.length > 0,
          label: this.roomStatus(b, room), lit: lit && room.tenantIds.length > 0,
        });
      }
      // cột kem ở đầu mỗi vách ngăn
      for (const X of [...rooms.map((r) => r.X0), G_WIDTH - 6]) {
        const x = Math.min(G_WIDTH - 14, Math.max(0, X - 7));
        rect(g, x, DEPTH + WALL - FW - 12, 14, FW + 12, INK);
        rect(g, x + 1, DEPTH + WALL - FW - 11, 12, FW + 10, '#F7E2B2');
        rect(g, x + 10, DEPTH + WALL - FW - 11, 3, FW + 10, '#E6C385');
        panel(g, x - 2, DEPTH + WALL - FW - 16, 18, 8, P.cream, 2);
      }
      g.restore();
    }
    const front = cache.front;
    drawables.push({ v: DEPTH - 2, draw: () => c.drawImage(front, BX, top + FRONT_TOP) });

    // hành lang
    c.drawImage(cached('hall', G_WIDTH, HALL + SLAB, (g) => {
      paintFloor(g, 0, G_WIDTH, 0, HALL, 'walk', 0, 1e-6);
      rect(g, 0, HALL, G_WIDTH, SLAB, '#E6C998');
      rect(g, 0, HALL, G_WIDTH, 3, '#FBEFD0');
      rect(g, 0, HALL + SLAB - 6, G_WIDTH, 6, '#B9966C');
      hline(g, 0, HALL + SLAB - 1, G_WIDTH, INK);
      hline(g, 0, HALL, G_WIDTH, INK);
    }), BX, gy + DEPTH);
    lamps.push([BX + G_WIDTH * 0.3, gy + DEPTH + 14, 40], [BX + G_WIDTH * 0.75, gy + DEPTH + 14, 40]);

    for (const a of this.actors.list) if (a.floor === floorNo && !a.away && a.pose !== 'hidden') drawables.push(this.actorDrawable(a, gy));
    this.sorted(drawables);

    c.drawImage(cached('railing', G_WIDTH, 40, (g) => {
      for (let x = 4; x < G_WIDTH - 4; x += 16) { rect(g, x, 14, 3, 26, P.steel.d); rect(g, x, 14, 1, 26, P.metal.m); }
      rect(g, 0, 10, G_WIDTH, 7, INK);
      rect(g, 0, 11, G_WIDTH, 4, P.metal.m);
      rect(g, 0, 11, G_WIDTH, 1, P.metal.l);
      for (let x = 0; x < G_WIDTH; x += 192) block(g, Math.min(G_WIDTH - 16, x), 40, 16, 7, 28, P.cream, 2);
    }), BX, gy + DEPTH + HALL - 30);

    for (const { room, X0, W } of rooms) {
      const cx = BX + X0 + W / 2;
      if (!room.built) {
        const label = 'Ô SÀN TRỐNG';
        const tw = textWidth(label) * 3 + 20;
        panel(c, cx - tw / 2, top + 30, tw, 30, P.woodPale, 5);
        text(c, label, cx - tw / 2 + 10, top + 39, P.woodDark.o, 3);
      }
      if (room.issue && Math.floor(this.time * 2) % 2) bubble(c, cx, top + 24, 'worry', this.time);
    }

    // viền chọn
    if (sel?.type === 'room') {
      const hit = rooms.find((r) => r.room.id === sel.id);
      if (hit) this.outlineRoom(hit.X0, hit.X0 + hit.W, top);
    } else if (sel?.type === 'laundry' && sel.floorNo === floorNo) this.outlineRoom(0, COLUMN_W, top);
  }

  private dashed(x0: number, y0: number, x1: number, y1: number) {
    const c = this.w;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const off = (this.time * 24) % 24;
    const at = (k: number): [number, number] => [x0 + ((x1 - x0) * k) / len, y0 + ((y1 - y0) * k) / len];
    for (let d = off - 24; d < len; d += 24) {
      const a = Math.max(0, d), e = Math.min(len, d + 14);
      if (e <= a) continue;
      const [ax, ay] = at(a), [ex, ey] = at(e);
      stroke(c, ax, ay, ex, ey, INK, 7);
      stroke(c, ax + 1, ay + 1, ex + 1, ey + 1, LAMP, 4);
    }
  }

  private outlineRoom(X0: number, X1: number, top: number) {
    const a = BX + warp(X0, 0), b = BX + warp(X1, 0);
    const bottom = top + WALL + DEPTH - 6;
    this.dashed(a, top, b, top);
    this.dashed(b - 6, top, BX + X1 - 6, bottom);
    this.dashed(BX + X0, bottom, BX + X1 - 6, bottom);
    this.dashed(a, top, BX + X0, bottom);
  }

  private outline(x: number, y: number, w: number, h: number) {
    this.dashed(x, y, x + w - 6, y);
    this.dashed(x, y + h - 6, x + w - 6, y + h - 6);
    this.dashed(x, y, x, y + h - 6);
    this.dashed(x + w - 6, y, x + w - 6, y + h - 6);
  }

  private groundFloor(s: GameState, b: Branch, rainy: boolean, sel: Selection | null, lamps: [number, number, number][]) {
    const c = this.w;
    const n = b.floors.length;
    const top = floorTop(0, n);
    const gy = floorY(0, n);
    const night = this.night() > 0.5;
    const { gate, parking, trash } = b.ground;
    const key = `${gate}|${parking}|${trash}|${night}`;
    if (!this.ground) this.ground = { key: '', canvas: makeCanvas(G_WIDTH, G_HEIGHT)[0] };
    if (this.ground.key !== key) {
      this.ground.key = key;
      const g = this.ground.canvas.getContext('2d')!;
      g.clearRect(0, 0, G_WIDTH, G_HEIGHT);
      groundBg(g, gate, parking, trash, night);
    }
    c.drawImage(this.ground.canvas, BX, top);

    const drawables: Drawable[] = [];
    // xe dựng
    const cap = parkingCapacity(b);
    const adults = this.actors.list.filter((a) => !a.visitor && a.look.age !== 'child' && a.look.age !== 'baby');
    const forced = this.debug.parkingFill;
    const count = forced != null ? Math.round(cap * forced) : vehicleCount(s, b);
    for (let i = 0; i < count; i++) {
      const owner = forced == null ? adults[i] : undefined;
      if (owner && (owner.away || owner.bike)) continue;
      const over = i >= cap;
      const slot = over ? overflowSlot(i - cap) : parkingSlot(i);
      const messy = parking < 3 || over;
      const jx = messy ? ((i * 37) % 17) - 8 : 0;
      const jv = messy ? ((i * 13) % 17) - 8 : 0;
      const u = slot.u + (over ? 0 : jx);
      const v = slot.v + (over ? 0 : jv);
      drawables.push({ v, draw: () => parkedBike(c, screenX(BX + u, v, 0), gy + v, owner ? owner.bikeKind : i, messy ? ((i * 7) % 7) - 3 : 0) });
    }
    // rác
    const pct = this.debug.trashFill ?? Math.min(1, b.ground.trashFill / TRASH_CAPACITY[trash - 1]);
    for (const it of trashItems(trash, pct)) drawables.push({ v: it.v, draw: () => it.draw(c, BX + TRASH_X, gy) });
    // cổng
    const hasRoom = b.floors.some((f) => f.rooms.some((r) => r.built && !r.tenantIds.length));
    drawables.push({ v: FENCE_V, draw: () => drawGate(c, BX, gy, gate, ease(this.gateOpen), night, hasRoom, this.time) });
    for (const a of this.actors.list) if (a.floor === 0 && !a.away && a.pose !== 'hidden') drawables.push(this.actorDrawable(a, gy));
    this.sorted(drawables);

    // mùi hôi và ruồi
    const smell = (trash < 6 && pct > 0.8) || (trash <= 3 && pct > 0.4 && dateOf(s.week).season === 'Hạ');
    if (smell) {
      for (let i = 0; i < 6; i++) {
        const t = (this.time * 0.6 + i * 0.37) % 1;
        const px = BX + TRASH_X + 40 + i * 22 + Math.sin(this.time * 2 + i) * 8;
        rrect(c, px, gy + 80 - t * 80, 7, 7, `rgba(156,184,122,${(0.6 * (1 - t)).toFixed(2)})`, 3);
      }
      for (let i = 0; i < 3; i++) rect(c, BX + TRASH_X + 90 + Math.sin(this.time * (5 + i) + i * 2) * 40, gy + 100 + Math.cos(this.time * (4 + i)) * 22, 3, 3, '#4A3038');
    }
    // hiệu ứng sạch bóng sau khi thu gom
    if (this.actors.list.some((a) => a.visitor === 'collector' && a.carry === 'bag'))
      for (let i = 0; i < 3; i++) {
        const px = BX + TRASH_X + 48 + i * 48, py = gy + 80 + (i % 2) * 30;
        const k = 5 + (Math.floor(this.time * 6 + i) % 3) * 2;
        rect(c, px - k, py, k * 2 + 3, 3, LAMP);
        rect(c, px, py - k, 3, k * 2 + 3, LAMP);
      }

    if (parking >= 2 || night) for (const u of parking === 1 ? [650] : [320, 550, 780, 1010]) lamps.push([BX + u, top + 30, parking >= 8 ? 130 : 90]);
    else lamps.push([BX + 650, top + 30, 50]);
    lamps.push([BX + 130, top + 40, 60]);
    if (trash >= 7) lamps.push([BX + TRASH_X + 90, top + 80, 70]);
    if (gate >= 2) for (const u of [GATE_U.from - 8, GATE_U.to + 8]) lamps.push([BX + u, gy + FENCE_V - (gate >= 5 ? 86 : 70), 56]);

    if (sel?.type === 'gate') this.outline(BX, gy + FENCE_V - 150, 680, 170);
    if (sel?.type === 'parking') this.outline(BX + COLUMN_W, top, TRASH_X - COLUMN_W, WALL + G_DEPTH);
    if (sel?.type === 'trash') this.outline(BX + TRASH_X, top, G_WIDTH - TRASH_X, WALL + G_DEPTH);

    // mưa trên đường
    if (rainy) {
      const sy = gy + G_DEPTH;
      rect(c, BX, sy, G_WIDTH, G_HEIGHT - WALL - G_DEPTH, 'rgba(70,88,128,0.22)');
      for (let i = 0; i < 18; i++) {
        const t = (this.time * 1.4 + i * 0.29) % 1;
        const px = BX + ((i * 263) % G_WIDTH), py = sy + SIDEWALK + 10 + ((i * 23) % 56);
        const r = Math.round(4 + t * 12);
        rect(c, px - r, py, 6, 2, `rgba(225,240,235,${(0.8 * (1 - t)).toFixed(2)})`);
        rect(c, px + r - 4, py, 6, 2, `rgba(225,240,235,${(0.8 * (1 - t)).toFixed(2)})`);
      }
    }
  }

  private roof(b: Branch) {
    const c = this.w;
    const n = b.floors.length;
    const y = floorTop(n, n);
    const loc = locationById(b.locationId);
    // mép mái cắt theo phối cảnh
    const x0 = BX + warp(0, 0), x1 = BX + warp(G_WIDTH, 0);
    rect(c, x0 - 6, y - 16, x1 - x0 + 12, 16, INK);
    rect(c, x0 - 5, y - 15, x1 - x0 + 10, 14, '#E6C998');
    rect(c, x0 - 5, y - 15, x1 - x0 + 10, 5, '#FBEFD0');
    // biển hiệu
    const sign = `${b.name} - ${loc.city}`;
    const sw = textWidth(sign) * 4 + 40;
    for (const k of [16, sw - 24]) rect(c, BX + 200 + k, y - 46, 7, 30, P.steel.d);
    panel(c, BX + 200, y - 86, sw, 46, P.navy, 8);
    text(c, sign, BX + 220, y - 71, P.cream.l, 4);
    // bồn nước
    const tx = BX + G_WIDTH - 240;
    for (const k of [10, 92]) rect(c, tx + k, y - 34, 7, 20, P.steel.d);
    panel(c, tx, y - 108, 110, 76, P.metal, 14);
    for (let yy = y - 92; yy < y - 40; yy += 14) hline(c, tx + 4, yy, 102, P.metal.d);
    rect(c, tx + 14, y - 100, 10, 60, P.metal.l);
    // chậu cây trên mái
    for (let i = 0; i < 4; i++) {
      const px = BX + 700 + i * 80;
      block(c, px, y - 16, 34, 9, 14, P.clay, 3);
      for (let k = 0; k < 4; k++) {
        ellipse(c, px + 6 + k * 8, y - 42 - (k % 2) * 7, 9, 9, P.leaf.o);
        ellipse(c, px + 6 + k * 8, y - 42 - (k % 2) * 7, 7, 7, k % 2 ? P.leaf.m : P.green.m);
      }
    }
  }

  render(s: GameState, sel: Selection | null) {
    const b = s.branches[s.active];
    const n = b.floors.length;
    const height = worldHeight(n);
    this.ensure(height);
    const c = this.w;
    c.imageSmoothingEnabled = false;
    const rainy = this.rainy(s, b);
    const lamps: [number, number, number][] = [];
    this.picked = sel?.type === 'person' ? sel.id : undefined;
    this.sky(s, b, height);
    this.roof(b);

    for (let f = n; f >= 1; f--) this.upperFloor(b, f, rainy, sel, lamps);
    this.shaft(b);
    if (!b.elevator) {
      const gy = floorY(0, n);
      for (let y = gy - 110; y < gy + 180; y += 20) { rect(c, SHAFT_X + 6, y, 3, 10, P.cream.d); rect(c, SHAFT_X + 72, y, 3, 10, P.cream.d); }
      panel(c, SHAFT_X + 5, gy + 6, 72, 68, P.cream, 5);
      text(c, 'CHỜ LẮP', SHAFT_X + 13, gy + 14, INK, 2);
      text(c, 'THANG', SHAFT_X + 21, gy + 34, INK, 2);
      text(c, 'MÁY', SHAFT_X + 29, gy + 54, INK, 2);
    }
    this.groundFloor(s, b, rainy, sel, lamps);
    const ay = height - AMENITY_H;
    amenityStrip(c, b.amenities, ay, WORLD_W, this.night() > 0.5);
    if (sel?.type === 'amenity') this.outline(0, ay, WORLD_W, AMENITY_H);

    const night = this.night();
    if (night > 0) {
      rect(c, 0, 0, WORLD_W, height, `rgba(40,40,90,${(night * 0.4).toFixed(2)})`);
      for (const [x, y, r] of lamps) {
        ellipse(c, x, y + r * 0.55, r, Math.round(r * 0.8), `rgba(255,214,140,${(night * 0.08).toFixed(3)})`);
        ellipse(c, x, y + r * 0.35, Math.round(r * 0.62), Math.round(r * 0.5), `rgba(255,224,160,${(night * 0.1).toFixed(3)})`);
        ellipse(c, x, y + 4, Math.round(r * 0.28), Math.round(r * 0.18), `rgba(255,241,191,${(night * 0.2).toFixed(3)})`);
      }
    }
    if (rainy) this.rain(height, n);
    return this.world;
  }

  /** Mưa chỉ rơi ngoài tòa nhà (mái được cắt đi để nhìn vào trong) */
  private rain(height: number, floors: number) {
    const c = this.w;
    const roof = floorTop(floors, floors) - 16;
    const ground = floorY(0, floors) + G_DEPTH;
    for (let i = 0; i < 620; i++) {
      const x = (i * 197 + this.time * 60) % WORLD_W;
      const y = (i * 107 + this.time * 520) % height;
      const inside = x > BX - 4 && x < BX + G_WIDTH + 4 && y > roof && y < ground;
      if (!inside) { line(c, x, y, x - 4, y + 14, 'rgba(240,248,250,0.65)'); line(c, x + 1, y, x - 3, y + 14, 'rgba(240,248,250,0.65)'); }
    }
  }

  /** Vị trí của một người trên bản đồ, để camera bay tới. null nếu đang đi vắng. */
  locate(s: GameState, personId: string) {
    const a = this.actors.list.find((x) => x.personId === personId);
    if (!a || a.away) return null;
    const n = s.branches[s.active].floors.length;
    return { x: screenX(a.x, a.v, a.floor), y: floorY(a.floor, n) + a.v - a.lift - 40, floor: a.floor };
  }

  /** Tâm của một phòng trên bản đồ */
  roomCenter(s: GameState, roomId: string) {
    const b = s.branches[s.active];
    const n = b.floors.length;
    for (let f = 1; f <= n; f++) {
      const hit = this.floorRooms(b.floors[f - 1]).find((r) => r.room.id === roomId);
      if (hit) return { x: BX + warp(hit.X0 + hit.W / 2, DEPTH / 2), y: floorTop(f, n) + (WALL + DEPTH) / 2, floor: f };
    }
    return null;
  }

  /** Tâm của một lô tiện ích trên phố */
  amenityCenter(s: GameState, index: number) {
    const n = s.branches[s.active].floors.length;
    return { x: AMENITY_X(index) + AMENITY_W / 2, y: worldHeight(n) - AMENITY_H / 2 };
  }

  hit(s: GameState, wx: number, wy: number): Selection | null {
    const b = s.branches[s.active];
    const n = b.floors.length;
    for (const a of [...this.actors.list].reverse()) {
      if (a.visitor || a.away || a.pose === 'hidden' || !a.personId) continue;
      const x = screenX(a.x, a.v, a.floor);
      const y = floorY(a.floor, n) + a.v - a.lift;
      const tall = a.pose === 'sleep' ? 60 : 78;
      if (wx > x - 20 && wx < x + 20 && wy > y - tall && wy < y + 4) return { type: 'person', id: a.personId };
    }
    if (wy > worldHeight(n) - AMENITY_H) return { type: 'amenity' };
    for (let f = 1; f <= n; f++) {
      const top = floorTop(f, n);
      if (wy < top || wy >= top + WALL + DEPTH + HALL + SLAB) continue;
      if (wx < BX) return b.elevator ? { type: 'elevator' } : null;
      const X = unwarp(wx - BX, wy - top - WALL);
      if (X < COLUMN_W) return { type: 'laundry', floorNo: f };
      const hit = this.floorRooms(b.floors[f - 1]).find((r) => X < r.X0 + r.W);
      return hit ? { type: 'room', id: hit.room.id, floorNo: f } : null;
    }
    const gy = floorY(0, n);
    if (wy >= gy - WALL && wy < gy + G_HEIGHT - WALL) {
      if (wx < BX) return { type: 'elevator' };
      const x = wx - BX;
      if (wy > gy + FENCE_V - 110 && x < 680) return { type: 'gate' };
      if (x >= TRASH_X) return { type: 'trash' };
      if (x < COLUMN_W) return { type: 'gate' };
      return { type: 'parking' };
    }
    return null;
  }
}
