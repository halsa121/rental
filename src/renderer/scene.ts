/** Ghép cả tòa nhà, sắp theo chiều sâu, ngày đêm và thời tiết */
import { FLOOR_TYPES, ROOM_GRADES, TILE, TRASH_CAPACITY } from '../data/config';
import { locationById } from '../data/locations';
import { parkingCapacity } from '../engine/building';
import { vehicleCount } from '../engine/economy';
import { dateOf, isRainy } from '../engine/time';
import type { Branch, GameState } from '../engine/types';
import { Actors, type Actor, type Bubble } from './actors';
import {
  FENCE_V, G_DEPTH, G_HEIGHT, G_WIDTH, GATE_U, TRASH_X, amenityStrip, drawGate, groundBg, parkedBike,
  parkingSlot, sideBike, trashItems,
} from './cutaway/ground';
import { COLUMN_W, laundryLayout, loungeLayout, stairs, type ColumnLayout } from './cutaway/laundry';
import { DEPTH, WALL, emptySlot, paintFloor, roomLayout, type Item } from './cutaway/room';
import { text, textWidth } from './font';
import { INK, LAMP, P, SKY } from './palette';
import { cached, dot, ellipse, frame, hline, line, makeCanvas, rect, slab, vline, type Ctx } from './pixel';
import { drawCharacter, drawSleeper } from './sprites';
import { AMENITY_H, BX, HALL, SHAFT_X, SLAB, TOP, WORLD_W, floorTop, floorY, worldHeight } from './world';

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

const spriteCanvas = (item: Item) => cached(`spr|${item.sprite.key}`, item.sprite.w, item.sprite.h, item.sprite.draw);
const drawItem = (c: Ctx, item: Item, x: number, y: number) =>
  c.drawImage(spriteCanvas(item), Math.round(x + item.u), Math.round(y + item.v - item.sprite.h - (item.lift ?? 0)));

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function bubble(c: Ctx, x: number, y: number, kind: Exclude<Bubble, null>, t: number) {
  x = Math.round(x); y = Math.round(y);
  if (kind === 'zzz') {
    const o = Math.floor(t * 2) % 3;
    text(c, 'Z', x + 6 + o, y + 8 - o * 3, P.navy.d);
    return;
  }
  slab(c, x - 8, y - 2, 17, 13, P.white);
  rect(c, x - 1, y + 10, 3, 2, P.white.o);
  if (kind === 'queue') for (let i = 0; i < 3; i++) rect(c, x - 4 + i * 4, y + 4 + (Math.floor(t * 3) % 3 === i ? -1 : 0), 2, 2, P.steel.d);
  else if (kind === 'bell') { rect(c, x - 2, y + 1, 5, 5, P.mustard.m); rect(c, x - 4, y + 6, 9, 1, P.mustard.d); dot(c, x, y + 8, P.mustard.o); }
  else if (kind === 'worry') { rect(c, x, y + 1, 2, 5, P.red.m); rect(c, x, y + 7, 2, 2, P.red.m); }
  else if (kind === 'heart') { rect(c, x - 4, y + 2, 3, 3, P.red.m); rect(c, x + 2, y + 2, 3, 3, P.red.m); rect(c, x - 3, y + 4, 7, 3, P.red.m); rect(c, x - 1, y + 7, 3, 1, P.red.m); }
  else { line(c, x - 4, y + 4, x - 1, y + 7, P.green.d); line(c, x - 1, y + 7, x + 5, y + 1, P.green.d); }
}

export class Scene {
  readonly actors = new Actors();
  private world!: HTMLCanvasElement;
  private w!: Ctx;
  private gateOpen = 0;
  private time = 0;
  private lastRainWash = 0;
  private autoShipper = 14;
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

  private sky(s: GameState, b: Branch, height: number) {
    const c = this.w;
    const n = this.night();
    const bands = this.rainy(s, b) ? SKY.rain : n > 0.75 ? SKY.night : n > 0.15 ? SKY.dusk : SKY.day;
    const bh = Math.ceil(height / 4);
    bands.forEach((col, i) => {
      rect(c, 0, i * bh, WORLD_W, bh, col);
      if (i) for (let x = 0; x < WORLD_W; x += 4) { rect(c, x, i * bh - 2, 2, 1, col); rect(c, x + 2, i * bh - 5, 1, 1, col); }
    });
    if (n > 0.75) for (let i = 0; i < 60; i++) dot(c, (i * 137) % WORLD_W, (i * 71) % Math.max(80, height / 3), i % 5 ? '#C9CCE0' : LAMP);
    // mây
    if (n < 0.75) for (let i = 0; i < 5; i++) {
      const x = ((i * 211 + this.time * (3 + i)) % (WORLD_W + 120)) - 60;
      const y = 14 + ((i * 47) % 50) + i * 130;
      ellipse(c, x, y, 22, 7, 'rgba(247,241,230,0.6)');
      ellipse(c, x + 14, y + 4, 26, 6, 'rgba(247,241,230,0.6)');
    }
    // phố xa
    const base = height - AMENITY_H - 80;
    const season = dateOf(s.week).season;
    for (let x = 0; x < WORLD_W; x += 44) {
      const hh = 40 + ((x * 31) % 90);
      rect(c, x, base - hh, 38, hh + 40, n > 0.5 ? '#343A5A' : '#9DB3B8');
      for (let y = base - hh + 6; y < base; y += 12) for (let i = 6; i < 34; i += 11) rect(c, x + i, y, 4, 5, n > 0.5 && (x + y + i) % 3 === 0 ? '#E9C97C' : n > 0.5 ? '#2B3050' : '#B9CDCE');
    }
    // tán cây đổi màu theo mùa
    const leaf = season === 'Thu' ? ['#C9853F', '#E0AE46'] : season === 'Đông' ? ['#7C8A6E', '#97A486'] : season === 'Hạ' ? ['#487C45', '#6FA653'] : ['#6FA653', '#9CCB6B'];
    const gy = height - AMENITY_H - G_HEIGHT + WALL + 40;
    for (const x of [6, WORLD_W - 12]) {
      rect(c, x, gy - 30, 6, 70, P.woodDark.m);
      ellipse(c, x + 3, gy - 46, 26, 22, leaf[0]);
      ellipse(c, x - 3, gy - 54, 16, 13, leaf[1]);
    }
    if (season === 'Thu' || season === 'Xuân') for (let i = 0; i < 16; i++) {
      const fall = (this.time * 14 + i * 53) % 130;
      rect(c, (i % 2 ? 4 : WORLD_W - 40) + ((i * 17) % 34) + Math.sin(this.time + i) * 4, gy - 40 + fall, 2, 2, season === 'Thu' ? leaf[i % 2] : '#F4B9B4');
    }
  }

  private shaft(b: Branch, height: number) {
    const c = this.w;
    const n = b.floors.length;
    const y0 = floorTop(n, n);
    const y1 = floorY(0, n) + 100;
    if (!b.elevator) return;
    rect(c, SHAFT_X, y0 - 14, 46, y1 - y0 + 14, P.steel.m);
    rect(c, SHAFT_X + 5, y0 - 8, 36, y1 - y0 + 2, 'rgba(185,217,221,0.85)');
    for (let y = y0; y < y1; y += 26) hline(c, SHAFT_X + 5, y, 36, P.steel.d);
    vline(c, SHAFT_X + 23, y0 - 8, y1 - y0 + 2, P.steel.m);
    frame(c, SHAFT_X, y0 - 14, 46, y1 - y0 + 14, INK);
    const travel = y1 - y0 - 60;
    const t = (Math.sin(this.time * 0.35) + 1) / 2;
    const cy = y0 + 4 + Math.round(travel * ease(t));
    slab(c, SHAFT_X + 7, cy, 32, 44, P.metal);
    rect(c, SHAFT_X + 12, cy + 6, 22, 32, P.mustard.l);
    vline(c, SHAFT_X + 23, cy + 6, 32, P.mustard.o);
  }

  private actorDrawable(a: Actor, gy: number): Drawable {
    const c = this.w;
    return {
      v: a.lift ? a.v + 2 : a.v,
      draw: () => {
        const x = a.x;
        const y = gy + a.v - a.lift;
        if (a.pose === 'sleep') {
          drawSleeper(c, a.look, x, y - 14);
          if (a.bubble === 'zzz') bubble(c, x, y - 52, 'zzz', this.time);
          return;
        }
        const walking = a.pose === 'walk';
        if (a.bike) sideBike(c, x + (a.flip ? -13 : 13), y + 1, a.bikeKind, a.flip);
        drawCharacter(c, a.look, x, y, {
          dir: a.dir,
          frame: walking ? Math.floor(a.anim) % 4 : 0,
          flip: a.dir === 'side' && a.flip,
          sit: a.pose === 'sit',
          carry: a.carry,
          blink: !walking && (Math.floor(this.time * 10) + a.look.seed) % 37 === 0,
        });
        if (a.bubble) bubble(c, x, y - 66 + (a.look.age === 'child' ? 10 : 0), a.bubble, this.time);
      },
    };
  }

  private sorted(list: Drawable[]) {
    list.sort((a, b) => a.v - b.v).forEach((d) => d.draw());
  }

  private upperFloor(s: GameState, b: Branch, floorNo: number, rainy: boolean, sel: Selection | null, lamps: [number, number, number][]) {
    const c = this.w;
    const n = b.floors.length;
    const floor = b.floors[floorNo - 1];
    const top = floorTop(floorNo, n);
    const gy = floorY(floorNo, n);
    const spin = Math.floor(this.time * 6) % 4;

    // đầu tầng: cầu thang + khu giặt hoặc sảnh
    const column = FLOOR_TYPES[floor.type].column;
    const occupiedSmall = floor.rooms.some((r) => !ROOM_GRADES[r.grade].hasPrivateLaundry && r.tenantIds.length);
    const col: ColumnLayout = column === 'laundry'
      ? laundryLayout(floor.laundryLevel, occupiedSmall, rainy, spin, floorNo)
      : loungeLayout();
    const colKey = column === 'laundry' ? `col|${floor.laundryLevel}|${rainy}|${floorNo}` : 'col|lounge';
    const colBg = cached(colKey, COLUMN_W, WALL + DEPTH, (g) => { stairs(g); col.bg(g); });
    c.drawImage(colBg, BX, top);

    let x = BX + COLUMN_W;
    const actorsHere = this.actors.list.filter((a) => a.floor === floorNo && !a.away && a.pose !== 'hidden');
    const rooms = floor.rooms.map((room, i) => {
      const W = ROOM_GRADES[room.grade].cells * TILE;
      const rx = x;
      x += W;
      return { room, i, rx, W };
    });
    const drawables: Drawable[] = [];
    for (const { room, i, rx, W } of rooms) {
      if (!room.built) {
        c.drawImage(cached(`empty|${W}`, W, WALL + DEPTH, (g) => emptySlot(g, W)), rx, top);
        continue;
      }
      const occupied = room.tenantIds.length > 0;
      const layout = roomLayout({ grade: room.grade, level: room.level, occupied, rainy, seed: i });
      const bg = cached(`room|${room.grade}|${room.level}|${occupied}|${rainy}|${i % 7}`, W, WALL + DEPTH, layout.bg);
      c.drawImage(bg, rx, top);
      for (const item of layout.items) drawables.push({ v: item.sort ?? item.v, draw: () => drawItem(c, item, rx, gy) });
      layout.lamps.forEach((l) => occupied && lamps.push([rx + l.u, top + l.y, l.r]));
    }
    for (const item of col.items) drawables.push({ v: item.sort ?? item.v, draw: () => drawItem(c, item, BX, gy) });
    col.lamps.forEach((l) => lamps.push([BX + l.u, top + l.y, l.r]));

    // hành lang mặt trước
    paintFloor(c, BX, gy + DEPTH, G_WIDTH, HALL, 'wet', floorNo);
    hline(c, BX, gy + DEPTH, G_WIDTH, 'rgba(70,48,52,0.35)');
    rect(c, BX, gy + DEPTH + HALL, G_WIDTH, SLAB, P.block.d);
    hline(c, BX, gy + DEPTH + HALL, G_WIDTH, P.block.l);
    hline(c, BX, gy + DEPTH + HALL + SLAB - 1, G_WIDTH, INK);
    lamps.push([BX + G_WIDTH / 2, gy + DEPTH + 8, 16]);

    for (const a of actorsHere) drawables.push(this.actorDrawable(a, gy));
    this.sorted(drawables);

    // lan can mảnh mép hành lang
    for (let px = BX; px < BX + G_WIDTH; px += 24) vline(c, px, gy + DEPTH + HALL - 8, 8, P.steel.d);
    hline(c, BX, gy + DEPTH + HALL - 8, G_WIDTH, P.steel.m);
    // vách ngăn giữa các phòng và biển số
    for (const { room, rx, W } of rooms) {
      vline(c, rx, top + 24, WALL + DEPTH - 24, INK);
      const code = room.code;
      const bx = rx + 12, by = top + WALL + DEPTH + 3;
      rect(c, bx - 2, by, textWidth(code) + 4, 8, P.woodDark.d);
      text(c, code, bx, by + 2, P.cream.l);
      if (room.built && !room.tenantIds.length) {
        const label = b.ads.some((a) => a.roomId === room.id) ? 'ĐANG ĐĂNG TIN' : b.applicants.some((a) => a.roomId === room.id) ? 'CÓ KHÁCH HỎI' : 'PHÒNG TRỐNG';
        const tw = textWidth(label) + 8;
        slab(c, rx + (W - tw) / 2, top + WALL + 56, tw, 13, P.mustard);
        text(c, label, rx + (W - tw) / 2 + 4, top + WALL + 61, P.woodDark.o);
      }
      if (!room.built) text(c, 'Ô SÀN TRỐNG', rx + (W - textWidth('Ô SÀN TRỐNG')) / 2, top + 36, P.woodDark.o);
      if (room.issue && Math.floor(this.time * 2) % 2) bubble(c, rx + W / 2, top + 14, 'worry', this.time);
    }
    vline(c, BX + G_WIDTH - 1, top + 24, WALL + DEPTH + HALL - 24, INK);

    // viền chọn
    let area: [number, number, number, number] | null = null;
    if (sel?.type === 'room') {
      const hit = rooms.find((r) => r.room.id === sel.id);
      if (hit) area = [hit.rx, top, hit.W, WALL + DEPTH];
    } else if (sel?.type === 'laundry' && sel.floorNo === floorNo) area = [BX, top, COLUMN_W, WALL + DEPTH];
    if (area) this.outline(...area);
  }

  private outline(x: number, y: number, w: number, h: number) {
    const c = this.w;
    const off = Math.floor(this.time * 8) % 8;
    for (let i = -8; i < w; i += 8) {
      const a = Math.max(0, i + off), e = Math.min(w, i + off + 5);
      if (e > a) { rect(c, x + a, y, e - a, 2, LAMP); rect(c, x + a, y + h - 2, e - a, 2, LAMP); }
    }
    for (let i = -8; i < h; i += 8) {
      const a = Math.max(0, i + off), e = Math.min(h, i + off + 5);
      if (e > a) { rect(c, x, y + a, 2, e - a, LAMP); rect(c, x + w - 2, y + a, 2, e - a, LAMP); }
    }
  }

  private groundFloor(s: GameState, b: Branch, rainy: boolean, sel: Selection | null, lamps: [number, number, number][]) {
    const c = this.w;
    const n = b.floors.length;
    const top = floorTop(0, n);
    const gy = floorY(0, n);
    const night = this.night() > 0.5;
    const { gate, parking, trash } = b.ground;
    const bg = cached(`ground|${gate}|${parking}|${trash}|${night}`, G_WIDTH, G_HEIGHT, (g) => groundBg(g, gate, parking, trash, night));
    c.drawImage(bg, BX, top);

    const drawables: Drawable[] = [];
    // xe dựng
    const cap = parkingCapacity(b);
    const adults = this.actors.list.filter((a) => !a.visitor && a.look.age !== 'child' && a.look.age !== 'baby');
    const forced = this.debug.parkingFill;
    const count = forced != null ? Math.round(cap * forced) : vehicleCount(s, b);
    for (let i = 0; i < count; i++) {
      const owner = forced == null ? adults[i] : undefined;
      if (owner && (owner.away || owner.bike)) continue;
      const slot = parkingSlot(i);
      const over = i >= cap;
      const messy = parking < 3 || over;
      const jx = messy ? ((i * 37) % 9) - 4 : 0;
      const jv = messy ? ((i * 13) % 9) - 4 : 0;
      const u = over ? PARK_LANE(i - cap) : slot.u + jx;
      const v = over ? 76 + ((i * 11) % 16) : slot.v + jv;
      drawables.push({ v, draw: () => parkedBike(c, BX + u, gy + v, owner ? owner.bikeKind : i, messy ? ((i * 7) % 7) - 3 : 0) });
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
        const px = BX + TRASH_X + 16 + i * 12 + Math.sin(this.time * 2 + i) * 4;
        rect(c, px, gy + 30 - t * 40, 3, 3, `rgba(156,184,122,${(0.55 * (1 - t)).toFixed(2)})`);
      }
      for (let i = 0; i < 3; i++) dot(c, BX + TRASH_X + 40 + Math.sin(this.time * (5 + i) + i * 2) * 20, gy + 40 + Math.cos(this.time * (4 + i)) * 10, '#2E2B33');
    }
    // hiệu ứng sạch bóng sau khi thu gom
    if (this.actors.list.some((a) => a.visitor === 'collector' && a.carry === 'bag'))
      for (let i = 0; i < 3; i++) {
        const px = BX + TRASH_X + 24 + i * 24, py = gy + 30 + (i % 2) * 14;
        const k = 2 + (Math.floor(this.time * 6 + i) % 3);
        rect(c, px - k, py, k * 2 + 1, 1, LAMP);
        rect(c, px, py - k, 1, k * 2 + 1, LAMP);
      }

    text(c, 'TẦNG TRỆT', BX + 38, top + 6, P.woodDark.o);
    if (parking >= 2 || night) for (const u of parking === 1 ? [247] : [183, 343, 503]) lamps.push([BX + u, top + 14, parking >= 8 ? 64 : 44]);
    else lamps.push([BX + 343, top + 14, 24]);
    lamps.push([BX + 66, top + 20, 30]);
    if (trash >= 7) lamps.push([BX + TRASH_X + 49, top + 44, 34]);
    if (gate >= 2) for (const u of [GATE_U.from - 4, GATE_U.to + 4]) lamps.push([BX + u, gy + FENCE_V - (gate >= 5 ? 44 : 36), 30]);

    if (sel?.type === 'gate') this.outline(BX, gy + FENCE_V - 74, 340, 82);
    if (sel?.type === 'parking') this.outline(BX + 96, top, 480, WALL + G_DEPTH);
    if (sel?.type === 'trash') this.outline(BX + TRASH_X, top, G_WIDTH - TRASH_X, WALL + G_DEPTH);

    // mưa trên đường
    if (rainy) {
      const sy = gy + G_DEPTH;
      rect(c, BX, sy, G_WIDTH, G_HEIGHT - WALL - G_DEPTH, 'rgba(52,62,96,0.22)');
      for (let i = 0; i < 14; i++) {
        const t = (this.time * 1.4 + i * 0.29) % 1;
        const px = BX + ((i * 131) % G_WIDTH), py = sy + 14 + ((i * 23) % 60);
        const r = Math.round(2 + t * 6);
        hline(c, px - r, py, 3, `rgba(207,226,220,${(0.8 * (1 - t)).toFixed(2)})`);
        hline(c, px + r - 2, py, 3, `rgba(207,226,220,${(0.8 * (1 - t)).toFixed(2)})`);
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
    this.sky(s, b, height);

    // tường cắt phía trên tầng cao nhất
    const roofY = floorTop(n, n);
    rect(c, BX - 2, roofY - 8, G_WIDTH + 4, 8, P.block.m);
    hline(c, BX - 2, roofY - 8, G_WIDTH + 4, P.block.l);
    frame(c, BX - 3, roofY - 9, G_WIDTH + 6, 10, INK);
    const loc = locationById(b.locationId);
    const sign = `${b.name} - ${loc.city}`;
    const sw = textWidth(sign) + 16;
    vline(c, BX + 120, roofY - 22, 14, P.steel.d);
    vline(c, BX + 120 + sw - 8, roofY - 22, 14, P.steel.d);
    slab(c, BX + 112, roofY - 36, sw + 8, 18, P.navy);
    text(c, sign, BX + 124, roofY - 29, P.cream.l);
    // bồn nước
    slab(c, BX + G_WIDTH - 90, roofY - 42, 40, 30, P.metal);
    for (let y = roofY - 36; y < roofY - 14; y += 6) hline(c, BX + G_WIDTH - 88, y, 36, P.metal.d);
    vline(c, BX + G_WIDTH - 86, roofY - 12, 4, P.steel.d);
    vline(c, BX + G_WIDTH - 56, roofY - 12, 4, P.steel.d);

    for (let f = n; f >= 1; f--) this.upperFloor(s, b, f, rainy, sel, lamps);
    this.shaft(b, height);
    if (!b.elevator) {
      const gy = floorY(0, n);
      for (let y = gy - 60; y < gy + 90; y += 10) { vline(c, SHAFT_X + 6, y, 5, P.cream.d); vline(c, SHAFT_X + 42, y, 5, P.cream.d); }
      text(c, 'CHỜ LẮP', SHAFT_X + 11, gy + 6, INK);
      text(c, 'THANG', SHAFT_X + 15, gy + 16, INK);
      text(c, 'MÁY', SHAFT_X + 19, gy + 26, INK);
    }
    this.groundFloor(s, b, rainy, sel, lamps);
    const ay = height - AMENITY_H;
    amenityStrip(c, b.amenities, ay, WORLD_W, this.night() > 0.5);
    if (sel?.type === 'amenity') this.outline(0, ay, WORLD_W, AMENITY_H);

    const night = this.night();
    if (night > 0) {
      rect(c, 0, 0, WORLD_W, height, `rgba(36,38,82,${(night * 0.42).toFixed(2)})`);
      for (const [x, y, r] of lamps) {
        ellipse(c, x, y + r * 0.55, r, Math.round(r * 0.8), `rgba(255,214,140,${(night * 0.08).toFixed(3)})`);
        ellipse(c, x, y + r * 0.35, Math.round(r * 0.62), Math.round(r * 0.5), `rgba(255,224,160,${(night * 0.1).toFixed(3)})`);
        ellipse(c, x, y + 2, Math.round(r * 0.28), Math.round(r * 0.18), `rgba(255,241,191,${(night * 0.22).toFixed(3)})`);
      }
    }
    if (rainy) this.rain(height, n);
    return this.world;
  }

  /** Mưa chỉ rơi ngoài tòa nhà (mái được cắt đi để nhìn vào trong) */
  private rain(height: number, floors: number) {
    const c = this.w;
    const roof = floorTop(floors, floors) - 8;
    const ground = floorY(0, floors) + G_DEPTH;
    for (let i = 0; i < 520; i++) {
      const x = (i * 97 + this.time * 30) % WORLD_W;
      const y = (i * 53 + this.time * 260) % height;
      const inside = x > BX - 2 && x < BX + G_WIDTH + 2 && y > roof && y < ground;
      if (!inside) line(c, x, y, x - 2, y + 7, 'rgba(226,238,240,0.6)');
    }
  }

  hit(s: GameState, wx: number, wy: number): Selection | null {
    const b = s.branches[s.active];
    const n = b.floors.length;
    for (const a of [...this.actors.list].reverse()) {
      if (a.visitor || a.away || a.pose === 'hidden' || !a.personId) continue;
      const y = floorY(a.floor, n) + a.v - a.lift;
      const tall = a.pose === 'sleep' ? 34 : 52;
      if (wx > a.x - 11 && wx < a.x + 11 && wy > y - tall && wy < y + 3) return { type: 'person', id: a.personId };
    }
    if (wy > worldHeight(n) - AMENITY_H) return { type: 'amenity' };
    for (let f = 1; f <= n; f++) {
      const top = floorTop(f, n);
      if (wy < top || wy >= top + WALL + DEPTH + HALL + SLAB) continue;
      if (wx < BX) return b.elevator ? { type: 'elevator' } : null;
      if (wx < BX + COLUMN_W) return { type: 'laundry', floorNo: f };
      let x = BX + COLUMN_W;
      for (const room of b.floors[f - 1].rooms) {
        x += ROOM_GRADES[room.grade].cells * TILE;
        if (wx < x) return { type: 'room', id: room.id, floorNo: f };
      }
      return null;
    }
    const gy = floorY(0, n);
    if (wy >= gy - WALL && wy < gy + G_HEIGHT) {
      if (wx < BX) return { type: 'elevator' };
      if (wy > gy + 100 && wx < BX + 360) return { type: 'gate' };
      if (wx >= BX + TRASH_X) return { type: 'trash' };
      if (wx < BX + 96) return { type: 'gate' };
      return { type: 'parking' };
    }
    return null;
  }
}

const PARK_LANE = (i: number) => 110 + ((i * 41) % 450);
