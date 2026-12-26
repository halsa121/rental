import type { Building, GameState, Person, Weather } from '../engine/types';
import { has, ROOM_KINDS } from '../data/floors';
import { laundryStat, parkingStat, people, trashStat, usableRooms } from '../engine/economy';
import { dateOf, isTet } from '../engine/time';
import { Crowd, hourOf, slotPos, type Actor, type RoomRef } from './actors';
import { emptyArt, floorArt, frameBudget, groundArt, isShared, roomArt, roomWidth } from './art';
import { roomX } from './cutaway/floor';
import {
  BUILDING_W, CORE_W, FENCE_Y, FLOOR_H, floorTop, GATE_W, GATE_X, GROUND_D, GROUND_H, HALL_D, HALL_Y, LIFT_W, LIFT_X, PARK_X, SIDEWALK_D, TRASH_X, TRASH_W, WALL_H,
} from './cutaway/geometry';
import { drawGate, paintStreet } from './cutaway/ground';
import type { Item, RoomArt } from './cutaway/room';
import { INK, makeCanvas, mix, noise, Pen, R, type Ctx } from './pixel';
import { CH, characterSprite, CW, FOOT_Y, personSprite, type CharOpts, type Pose } from './sprites/character';
import * as F from './sprites/furniture';
import { amenityArt, banhMiCart, bubble, cloud, emptyLot, lampHalo, liftCabin, liftCell, LOT_H, LOT_W, powerPole, roofArt, SKY, skyKey, skyline, tree, type SkyMood } from './sprites/outdoor';
import { car, cartonBox, garbageCart, parkedVehicle, sideVehicle, trashBag } from './sprites/vehicles';
import { pixelText, tinyNumber } from './text';

export type Target =
  | { type: 'person'; id: string }
  | { type: 'room'; id: string }
  | { type: 'laundry'; floor: number }
  | { type: 'applicants' }
  | { type: 'gate' | 'parking' | 'trash' | 'lift' }
  | { type: 'lot'; slot: number };

/** Ghi đè để kiểm thử hình ảnh từ Menu Debug, không đụng tới dữ liệu game. */
export interface Overrides {
  hour?: number;
  weather?: Weather;
  parkFill?: number;
  trashFill?: number;
}
const WORLD_L = -700;
const WORLD_R = 1370;
const lotX = (i: number) => (i < 3 ? BUILDING_W + 30 + i * 170 : LIFT_X - 30 - LOT_W - (i - 3) * 170);
const lotY = FENCE_Y - LOT_H;
const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const moodOf = (h: number): SkyMood => (h < 5 || h >= 18.7 ? 'night' : h < 6.4 ? 'dawn' : h < 17 ? 'day' : 'dusk');
export const isRain = (w: Weather) => w === 'rain' || w === 'storm' || w === 'drizzle';
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const topCache = new WeakMap<HTMLCanvasElement, number>();
/** Hàng pixel đầu tiên có màu, để đặt đầu người nằm đúng gối. */
function topOf(c: HTMLCanvasElement) {
  let t = topCache.get(c);
  if (t === undefined) {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    t = 0;
    while (t < c.height && !d.subarray(t * c.width * 4, (t + 1) * c.width * 4).some((v, i) => i % 4 === 3 && v > 0)) t++;
    topCache.set(c, t);
  }
  return t;
}
interface Draw {
  z: number;
  d: () => void;
}
interface Floaty {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
}

export class Scene {
  cam = { x: BUILDING_W / 2, y: -10, z: 2 };
  crowd = new Crowd();
  over: Overrides = {};
  selected?: Target;
  hover?: Target;
  onPick?: (t: Target | undefined) => void;
  onLevel?: (level: number) => void;
  /** Phần đáy bị thanh menu che (px thiết bị). */
  pad = { top: 0, bottom: 0, left: 0, right: 0 };
  private g: Ctx;
  private s!: GameState;
  private b!: Building;
  private t = 0;
  private clock = 0;
  private glide?: { x: number; y: number };
  private floaties: Floaty[] = [];
  private street = new Map<string, HTMLCanvasElement>();
  private sky?: { key: string; c: HTMLCanvasElement };
  private refs = new Map<string, RoomRef>();
  private arts = new Map<string, RoomArt>();
  private dirty = true;
  private lastLevel = 0;
  private off: (() => void)[] = [];
  private still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private cv: HTMLCanvasElement) {
    this.g = cv.getContext('2d', { alpha: false })!;
    this.bind();
  }
  destroy() {
    this.off.forEach((f) => f());
  }

  /* ───────── Camera ───────── */

  resize(w: number, h: number, dpr: number) {
    const W = Math.max(1, Math.round(w * dpr));
    const H = Math.max(1, Math.round(h * dpr));
    if (this.cv.width === W && this.cv.height === H) return;
    const first = this.cv.width === 300 || !this.sized;
    this.cv.width = W;
    this.cv.height = H;
    this.dpr = dpr;
    if (first) {
      this.sized = true;
      this.cam.z = this.fitZoom();
    }
    this.clamp();
  }
  private sized = false;
  private dpr = 1;
  private fitZoom() {
    return Math.max(1, Math.min(6, Math.round(this.cv.width / 700)));
  }
  zoomBy(step: number, cx = this.cv.width / 2, cy = this.cv.height / 2) {
    const z = Math.max(Math.max(1, Math.floor(this.fitZoom() / 2)), Math.min(this.fitZoom() + 3, this.cam.z + step));
    if (z === this.cam.z) return;
    const wx = this.cam.x + (cx - this.cv.width / 2) / this.cam.z;
    const wy = this.cam.y + (cy - this.cv.height / 2) / this.cam.z;
    this.cam.z = z;
    this.cam.x = wx - (cx - this.cv.width / 2) / z;
    this.cam.y = wy - (cy - this.cv.height / 2) / z;
    this.glide = undefined;
    this.clamp();
  }
  pan(dx: number, dy: number) {
    this.glide = undefined;
    this.cam.x -= dx / this.cam.z;
    this.cam.y -= dy / this.cam.z;
    this.clamp();
  }
  private clamp() {
    const { z } = this.cam;
    const hw = this.cv.width / 2 / z;
    const hh = this.cv.height / 2 / z;
    const top = floorTop(this.b?.floors.length ?? 1) - 110 - this.pad.top / z;
    const bottom = GROUND_H + this.pad.bottom / z;
    this.cam.x = hw * 2 > WORLD_R - WORLD_L ? (WORLD_L + WORLD_R) / 2 : Math.max(WORLD_L + hw, Math.min(WORLD_R - hw, this.cam.x));
    this.cam.y = bottom - top < hh * 2 ? bottom - hh : Math.max(top + hh, Math.min(bottom - hh, this.cam.y));
  }
  /** Lướt êm tới một tầng (0 = Tầng Trệt). */
  focusLevel(level: number, x?: number) {
    const mid = level === 0 ? 120 : floorTop(level) + FLOOR_H / 2;
    const free = (this.cv.height - this.pad.top - this.pad.bottom) / 2 + this.pad.top - this.cv.height / 2;
    this.glide = { x: x ?? this.cam.x, y: mid - free / this.cam.z };
  }
  focusRoom(id: string) {
    this.b?.floors.forEach((f, i) => f.rooms.forEach((r, k) => r.id === id && this.focusLevel(i + 1, this.shiftX(roomX(f, k) + roomWidth(r) / 2))));
  }
  private shiftX(x: number) {
    return x + (this.pad.right - this.pad.left) / 2 / this.cam.z;
  }
  focusLot(slot: number) {
    this.focusLevel(0, this.shiftX(lotX(slot) + LOT_W / 2));
  }
  home() {
    this.cam.x = this.shiftX(BUILDING_W / 2);
    this.cam.y = 26;
    this.cam.z = this.fitZoom();
    this.glide = undefined;
    this.clamp();
  }

  /* ───────── Chuột & cảm ứng ───────── */

  private bind() {
    const c = this.cv;
    const pts = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    const at = (e: { clientX: number; clientY: number }) => {
      const r = c.getBoundingClientRect();
      return { x: (e.clientX - r.left) * this.dpr, y: (e.clientY - r.top) * this.dpr };
    };
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      c.addEventListener(k, f as EventListener, o);
      this.off.push(() => c.removeEventListener(k, f as EventListener, o));
    };
    on('pointerdown', (e) => {
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* con trỏ đã nhả */
      }
      pts.set(e.pointerId, at(e));
      if (pts.size === 1) moved = 0;
      if (pts.size === 2) pinch = dist();
    });
    const dist = () => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    on('pointermove', (e) => {
      const p = at(e);
      const q = pts.get(e.pointerId);
      if (!q) {
        this.hover = e.pointerType === 'mouse' ? this.pick(p.x, p.y) : undefined;
        c.style.cursor = this.hover ? 'pointer' : 'grab';
        return;
      }
      pts.set(e.pointerId, p);
      if (pts.size === 1) {
        moved += Math.hypot(p.x - q.x, p.y - q.y);
        if (moved > 6 * this.dpr) this.pan(p.x - q.x, p.y - q.y);
      } else if (pts.size === 2) {
        moved = 99;
        const d = dist();
        const [a, b] = [...pts.values()];
        if (d > pinch * 1.3) (this.zoomBy(1, (a.x + b.x) / 2, (a.y + b.y) / 2), (pinch = d));
        else if (d < pinch / 1.3) (this.zoomBy(-1, (a.x + b.x) / 2, (a.y + b.y) / 2), (pinch = d));
      }
    });
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (e.type === 'pointerup' && pts.size === 0 && moved <= 6 * this.dpr) {
        const p = at(e);
        this.onPick?.(this.pick(p.x, p.y));
      }
    };
    on('pointerup', up);
    on('pointercancel', up);
    on('pointerleave', () => (this.hover = undefined));
    let acc = 0;
    on('wheel', (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        acc += e.deltaY;
        const p = at(e);
        if (Math.abs(acc) > 24) (this.zoomBy(acc > 0 ? -1 : 1, p.x, p.y), (acc = 0));
      } else this.pan(-e.deltaX * this.dpr * 0.8, -e.deltaY * this.dpr * 0.8);
    }, { passive: false });
  }
  private toWorld(px: number, py: number) {
    return { x: this.cam.x + (px - this.cv.width / 2) / this.cam.z, y: this.cam.y + (py - this.cv.height / 2) / this.cam.z };
  }
  pick(px: number, py: number): Target | undefined {
    if (!this.b) return;
    const { x, y } = this.toWorld(px, py);
    let best: Actor | undefined;
    for (const a of this.crowd.actors.values()) {
      if (!a.p || a.hidden || a.inLift) continue;
      const q = this.actorPos(a);
      const h = a.bed ? 28 : a.p.age < 13 ? 36 : 52;
      const top = a.bed ? q.y - 2 : q.y - h;
      if (Math.abs(x - q.x) < 13 && y > top && y < (a.bed ? q.y + 32 : q.y + 3) && (!best || this.actorPos(best).y < q.y)) best = a;
    }
    if (best?.p) return { type: 'person', id: best.p.id };
    const n = Math.min(4, this.b.applicants.length);
    if (n && y > FENCE_Y - 38 && y < FENCE_Y + 22 && x < GATE_X - 30 && x > GATE_X - 30 - n * 27) return { type: 'applicants' };
    if (x > LIFT_X - 2 && x < 0 && this.b.elevator && y < FENCE_Y && y > floorTop(this.b.floors.length)) return { type: 'lift' };
    if (x >= 0 && x < BUILDING_W) {
      if (y >= 0 && y < FENCE_Y + 6) return { type: y > FENCE_Y - 46 && x > GATE_X - 70 && x < GATE_X + GATE_W + 20 ? 'gate' : x < PARK_X ? 'gate' : x < TRASH_X ? 'parking' : 'trash' };
      const fi = Math.floor(-y / FLOOR_H - 1e-6);
      const f = this.b.floors[fi];
      if (y < 0 && f) {
        if (x < CORE_W) return x > 48 && isShared(f) && f.building === 0 ? { type: 'laundry', floor: fi } : undefined;
        const k = f.rooms.findIndex((r, i) => x >= roomX(f, i) && x < roomX(f, i) + roomWidth(r));
        if (k >= 0) return { type: 'room', id: f.rooms[k].id };
      }
    }
    for (let i = 0; i < 6; i++) if (x > lotX(i) && x < lotX(i) + LOT_W && y > lotY + 40 && y < FENCE_Y + 4) return { type: 'lot', slot: i };
    return undefined;
  }

  /* ───────── Dữ liệu ───────── */

  setState(s: GameState, b: Building) {
    if (this.b && this.b.id !== b.id) this.home();
    const first = !this.b;
    this.s = s;
    this.b = b;
    this.dirty = true;
    if (first) this.home();
    this.clamp();
  }
  /** Đổi hẳn sang ván khác: bỏ toàn bộ nhân vật đang hiển thị. */
  reset() {
    this.crowd = new Crowd();
    this.refs.clear();
    this.arts.clear();
    this.floaties = [];
  }
  float(target: { room?: string; level?: number }, text: string, color = '#FFE08A') {
    let x = BUILDING_W / 2;
    let y = 40;
    if (target.room) this.b.floors.forEach((f, i) => f.rooms.forEach((r, k) => {
      if (r.id === target.room) (x = roomX(f, k) + roomWidth(r) / 2), (y = floorTop(i + 1) + 40);
    }));
    this.floaties.push({ x, y, text, color, t: 0 });
    if (this.floaties.length > 40) this.floaties.shift();
  }
  /** Hoạt cảnh thử nhanh cho Menu Debug. */
  demo(kind: 'exit' | 'late' | 'shipper' | 'garbage' | 'laundry') {
    if (!this.b) return;
    const c = this.crowd;
    this.focusLevel(kind === 'laundry' ? 1 : 0, this.shiftX(BUILDING_W / 2));
    if (kind === 'shipper') return c.shipper();
    if (kind === 'garbage') return c.collector();
    if (kind === 'laundry') {
      for (const { room, fi } of usableRooms(this.b)) {
        const a = [...c.actors.values()].find((q) => q.roomId === room.id && q.p && q.p.age >= 15 && !q.hidden && q.level === fi + 1);
        const r = this.refs.get(room.id);
        if (a && r) (c.wakeUp(a), ROOM_KINDS[room.kind].hasPrivateLaundry ? c.privateLaundry(a, r) : c.sharedLaundry(a, r));
      }
      return;
    }
    if (kind === 'late') this.over.hour = 23.5;
    c.demoCommute(kind);
  }

  /* ───────── Vẽ ───────── */

  frame(dtReal: number, dtGame: number, dayFrac: number) {
    if (!this.b || !this.s) return;
    this.clock += dtReal;
    this.t += dtGame;
    const hour = this.over.hour ?? hourOf(dayFrac);
    const weather = this.over.weather ?? this.s.weather;
    const rain = isRain(weather);
    const mood = moodOf(hour);
    const night = mood === 'night';
    const g = this.g;
    const { cam } = this;
    if (this.glide) {
      const k = 1 - Math.exp(-dtReal * 7);
      cam.x += (this.glide.x - cam.x) * k;
      cam.y += (this.glide.y - cam.y) * k;
      const x = cam.x;
      const y = cam.y;
      this.clamp();
      if (Math.abs(this.glide.x - cam.x) + Math.abs(this.glide.y - cam.y) < 0.6 || (Math.abs(x - cam.x) > 0.01 && Math.abs(y - cam.y) > 0.01)) this.glide = undefined;
    }
    frameBudget(7);
    const win = rain ? 'rain' : night ? 'night' : 'day';
    this.arts.clear();
    this.b.floors.forEach((f, i) => {
      if (f.building > 0) return;
      f.rooms.forEach((r, k) => {
        if (!r.built) return;
        const a = roomArt(this.s, r, win, rain);
        this.arts.set(r.id, a);
        const old = this.refs.get(r.id);
        if (old && old.room === r && old.spots === a.spots) return;
        this.refs.set(r.id, { room: r, level: i + 1, x: roomX(f, k), w: a.w, spots: a.spots });
        this.dirty = true;
      });
    });
    if (this.dirty) {
      this.crowd.sync(this.s, this.b, this.refs, hour);
      this.dirty = false;
    }
    this.crowd.update(dtGame, hour, rain);

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    const vw = Math.ceil(this.cv.width / cam.z) + 1;
    const vh = Math.ceil(this.cv.height / cam.z) + 1;
    const ox = Math.round(this.cv.width / 2 - cam.x * cam.z);
    const oy = Math.round(this.cv.height / 2 - cam.y * cam.z);
    const x0 = Math.floor(-ox / cam.z);
    const y0 = Math.floor(-oy / cam.z);
    const sk = skyKey(mood, weather);
    this.drawSky(sk, vw, vh);
    g.setTransform(cam.z, 0, 0, cam.z, ox, oy);
    this.outdoor(sk, night, weather, x0, vw);
    this.ground(hour, night, rain);
    // Sắc độ ngoài trời
    const tint = { night: ['#1B2148', 0.5], dusk: ['#8A4A5A', 0.16], dawn: ['#F2B48A', 0.12], day: ['', 0] }[mood] as [string, number];
    const w2: [string, number] = weather === 'storm' ? ['#2C3654', 0.24] : rain || weather === 'cloudy' ? ['#4B5D78', 0.12] : weather === 'hot' && mood === 'day' ? ['#FFC860', 0.09] : weather === 'cold' ? ['#8FA9C8', 0.12] : ['', 0];
    for (const [c, a] of [tint, night ? (['', 0] as [string, number]) : w2]) if (a) (g.globalAlpha = a), (g.fillStyle = c), g.fillRect(x0, y0, vw, vh);
    g.globalAlpha = 1;
    this.building(night, mood, rain, y0, vh);
    if (night || mood === 'dusk' || weather === 'storm') this.lamps(night);
    this.fx(weather, rain, x0, y0, vw, vh);
    this.overlay();
    const level = this.levelAt();
    if (level !== this.lastLevel) (this.lastLevel = level), this.onLevel?.(level);
  }
  levelAt() {
    const mid = this.cam.y + (this.pad.top - this.pad.bottom) / 2 / this.cam.z;
    return Math.max(0, Math.min(this.b?.floors.length ?? 0, Math.ceil(-mid / FLOOR_H - 0.001)));
  }

  private drawSky(key: keyof typeof SKY, w: number, h: number) {
    const k = `${key}|${w}|${h}`;
    if (this.sky?.key !== k) {
      const [c, g] = makeCanvas(w, h);
      const p = new Pen(g);
      const cols = SKY[key];
      const at = [0, 0.3, 0.56, 0.8, 1].map((v) => Math.round(v * h));
      for (let i = 0; i < 4; i++) {
        p.r(0, at[i], w, at[i + 1] - at[i] + 1, cols[i]);
        if (i) p.dither(0, at[i] - 3, w, 3, cols[i], 4).dither(0, at[i], w, 3, cols[i - 1], 4);
      }
      if (key === 'night') {
        const r = noise(9);
        for (let i = 0; i < (w * h) / 2600; i++) p.p(r() * w, r() * h * 0.7, r() < 0.3 ? '#F6E7B8' : '#8E9AC4');
        p.oval(w * 0.8, h * 0.17, 11, 11, '#F2E6B8').oval(w * 0.8 - 3, h * 0.17 - 2, 3, 3, '#D9CB98').oval(w * 0.8 + 4, h * 0.17 + 4, 2, 2, '#D9CB98');
      } else if (key === 'day' || key === 'hot') p.oval(w * 0.84, h * 0.16, 13, 13, '#F9E9A8').oval(w * 0.84, h * 0.16, 10, 10, '#F6D66E');
      this.sky = { key: k, c };
    }
    this.g.drawImage(this.sky.c, 0, 0, w * this.cam.z, h * this.cam.z);
  }

  private outdoor(sk: keyof typeof SKY, night: boolean, weather: Weather, x0: number, vw: number) {
    const g = this.g;
    const wet = isRain(weather);
    const tint = SKY[sk][2];
    if (!night) for (let i = 0; i < 7; i++) {
      const c = cloud(i % 4, wet || weather === 'cloudy');
      const span = vw + 200;
      const x = x0 - 100 + ((i * 317 + this.clock * (2 + (i % 3))) % span);
      g.drawImage(c, Math.round(x), -160 - ((i * 263) % 1500) + Math.round(this.cam.y * 0.4));
    }
    const far = skyline(0, night, tint);
    const near = skyline(1, night, tint);
    const px = Math.round(this.cam.x * 0.25);
    for (let x = WORLD_L - 640; x < WORLD_R + 640; x += 640) if (x + px > x0 - 640 && x + px < x0 + vw) g.drawImage(far, x + px, 112 - far.height);
    const qx = Math.round(this.cam.x * 0.1);
    for (let x = WORLD_L - 320; x < WORLD_R + 640; x += 640) if (x + qx > x0 - 640 && x + qx < x0 + vw) g.drawImage(near, x + qx, 116 - near.height);
    // Nền đất sau vỉa hè
    const { season } = dateOf(this.s.week);
    const grass = ['#8FB070', '#86A862', '#A99E62', '#98996F'][season];
    const p = new Pen(g);
    p.r(WORLD_L, 112, WORLD_R - WORLD_L, FENCE_Y - 112, wet ? mix(grass, '#3B4A5A', 0.2) : grass).r(WORLD_L, 112, WORLD_R - WORLD_L, 2, mix(grass, '#3B2A4A', 0.3));
    const key = `st${wet}`;
    let st = this.street.get(key);
    if (!st) {
      const [c, sg] = makeCanvas(WORLD_R - WORLD_L, GROUND_H - FENCE_Y + 60);
      paintStreet(new Pen(sg, -WORLD_L, -FENCE_Y), WORLD_L, WORLD_R, wet);
      if (wet) {
        const r = noise(3);
        const q = new Pen(sg);
        for (let i = 0; i < 26; i++) {
          const x = r() * c.width;
          const y = 8 + r() * 86;
          q.oval(x, y, 14 + Math.round(r() * 14), 3, '#6F8294').oval(x + 2, y, 9, 1, '#93A8B8');
        }
      }
      this.street.set(key, (st = c));
    }
    g.drawImage(st, WORLD_L, FENCE_Y);
    // Vỉa hè bên kia đường, nằm sau thanh menu
    p.r(WORLD_L, GROUND_H, WORLD_R - WORLD_L, 220, wet ? '#9A938E' : '#B8AA9C').r(WORLD_L, GROUND_H, WORLD_R - WORLD_L, 3, wet ? '#B5ADA2' : '#D9CFB8').r(WORLD_L, GROUND_H + 3, WORLD_R - WORLD_L, 2, '#8C8078');
    if (wet) {
      const f = Math.floor(this.clock * 6);
      const r = noise(3);
      for (let i = 0; i < 26; i++) {
        const x = WORLD_L + r() * (WORLD_R - WORLD_L);
        const y = FENCE_Y + 8 + r() * 86;
        r();
        const k = (f + i * 3) % 7;
        if (k < 4) p.r(x - k * 2 - 1, y, 2, 1, '#B9CDD6').r(x + k * 2, y, 2, 1, '#B9CDD6');
      }
    }
    for (const [x, v] of [[-86, 0], [-590, 1], [BUILDING_W + 4, 2], [1218, 3], [-676, 2], [1296, 1]] as const) g.drawImage(tree(season, v), x, FENCE_Y - 92);
    this.b.amenities.forEach((a, i) => {
      const x = lotX(i);
      if (x > x0 + vw || x + LOT_W < x0) return;
      g.drawImage(a ? amenityArt(a.id, a.level, night) : emptyLot(), x, lotY);
    });
    for (const x of [-66, 700, 1050, -420]) g.drawImage(powerPole(), x, FENCE_Y - 158);
    for (const [a, b] of [[-420, -66], [700, 1050], [1050, 1400], [-774, -420]]) for (const [dy, sag] of [[13, 16], [13, 22], [27, 19]]) {
      let last = FENCE_Y - 158 + dy;
      for (let i = 0; i <= 354; i += 6) {
        const t = i / 354;
        const y = Math.round(FENCE_Y - 158 + dy + sag * 4 * t * (1 - t));
        p.r(a + 26 + ((b - a - 12) * i) / 354, Math.min(y, last), 7, 1, '#4A4650');
        last = y;
      }
    }
    if (!isTet(this.s.week)) g.drawImage(banhMiCart(), 760, FENCE_Y - 30);
    g.drawImage(car(1), 860, FENCE_Y + 16);
  }

  private posY = (a: Actor) => floorTop(a.level) + WALL_H + a.fy - a.lift;
  private actorPos(a: Actor) {
    if (a.inLift) return { x: a.x, y: this.cabinY() + 62 };
    if (a.bed) return { x: a.bed.x, y: floorTop(a.level) + WALL_H + a.bed.y };
    return { x: a.x, y: this.posY(a) };
  }
  private cabinY() {
    return Math.round(-FLOOR_H * this.crowd.w.cabin.level + WALL_H + 112 - 60);
  }

  /** Vẽ một nhân vật; dy là gốc y của tầng đang vẽ. */
  private actor(a: Actor) {
    const g = this.g;
    const q = this.actorPos(a);
    const x = Math.round(q.x);
    const y = Math.round(q.y);
    const f = Math.floor(a.step) % 4;
    let pose: Pose = a.pose;
    const loaded = !!a.carry && a.carry !== 'trash';
    if (a.ride === 'ride') pose = 'sit';
    else if (a.moving) pose = (loaded || a.ride === 'push' ? `hold${f}` : `walk${f}`) as Pose;
    else if (loaded && pose === 'stand') pose = 'hold';
    const extra: Partial<CharOpts> = { back: a.back && a.ride !== 'ride', outfit: a.npc?.outfit ?? (a.coat ? 'raincoat' : undefined), helmet: a.ride === 'ride' && a.vehicle !== 'bicycle' };
    if (a.bed) Object.assign(extra, { face: 'closed', outfit: a.p!.age >= 13 ? 'pajama' : undefined, back: false });
    else if ((this.clock * 1.2 + (hash(a.id) % 50) / 8) % 4 < 0.14) extra.face = 'closed';
    const s = a.p ? personSprite(a.p, pose, { ...extra, shadow: a.ride !== 'ride' && !a.bed }) : characterSprite({ look: a.npc!.look, gender: a.npc!.gender, age: 28, job: 'x', pose, shadow: a.ride !== 'ride', ...extra });
    if (a.bed) {
      const t = topOf(s);
      const h = a.p!.age < 13 ? 24 : 29;
      if (a.bed.floor) {
        const mat = F.bed('mat', a.bed.w, hash(a.id) % 6);
        g.drawImage(mat, 0, 0, mat.width, 46, x - Math.round(a.bed.w / 2), y - 4, mat.width, 46);
      }
      g.drawImage(s, 0, t, CW, h, x - CW / 2, y, CW, h);
      if (a.bed.floor) g.drawImage(F.blanket(a.bed.w - 2, hash(a.id) % 6, true, true), x - Math.round(a.bed.w / 2) + 1, y + 17);
      return;
    }
    const flip = a.dir < 0;
    const put = (c: HTMLCanvasElement, dx: number, dy: number, fl = flip) => {
      if (fl) {
        g.save();
        g.translate(x, 0);
        g.scale(-1, 1);
        g.drawImage(c, dx, y + dy);
        g.restore();
      } else g.drawImage(c, x + dx, y + dy);
    };
    if (a.ride === 'ride') {
      const v = sideVehicle(a.vehicle, a.vColor, a.moving ? Math.floor(this.clock * 12) : 0);
      const lift = a.vehicle === 'bicycle' ? 20 : 17;
      put(s, -CW / 2 - 6, -FOOT_Y - lift + 10);
      put(v, -24, -32);
      if (a.carry === 'box') put(cartonBox(), -24, -33);
      return;
    }
    if (a.ride === 'push' && a.dir > 0) put(sideVehicle(a.vehicle, a.vColor, a.moving ? Math.floor(a.step) : 0), -6, -34);
    if (a.npc?.kind === 'collector' && a.back) put(garbageCart(), 10, -42);
    put(s, -CW / 2, -FOOT_Y);
    if (a.ride === 'push' && a.dir <= 0) put(sideVehicle(a.vehicle, a.vColor, a.moving ? Math.floor(a.step) : 0), -6, -30);
    if (a.npc?.kind === 'collector' && !a.back) put(garbageCart(), 4, -36);
    if (a.carry === 'basket') put(F.basket('plastic', true), -8, -29);
    if (a.carry === 'box') put(cartonBox(), -6, -30);
    if (a.carry === 'trash') put(trashBag(), 8, -18);
  }

  private items(list: Item[], x: number, y: number, out: Draw[]) {
    for (const it of list) {
      const s = it.a ? it.a[Math.floor(this.clock * (it.fps ?? 4)) % it.a.length] : it.s;
      out.push({ z: it.z, d: () => this.g.drawImage(s, x + it.x, y + it.y) });
    }
  }
  private trashFill() {
    return this.over.trashFill ?? trashStat(this.b).fill;
  }

  private ground(hour: number, night: boolean, rain: boolean) {
    const g = this.g;
    const b = this.b;
    const fill = this.trashFill();
    const full = !usableRooms(b).some((r) => !r.room.tenants.length);
    const { art, fence } = groundArt(b, fill, full, rain);
    g.drawImage(art.base, 0, 0);
    const list: Draw[] = [];
    this.items(art.items, 0, 0, list);
    const cap = parkingStat(this.s, b).cap;
    const parked = this.over.parkFill === undefined ? this.crowd.parked() : Array.from({ length: Math.round(this.over.parkFill * cap) }, (_, i) => ({ slot: i, kind: (['motorbike', 'scooter', 'bicycle', 'ebike'] as const)[i % 4], color: (i * 5) % 6 }));
    for (const v of parked) {
      const s = slotPos(v.slot, cap);
      const c = parkedVehicle(v.kind, v.color);
      list.push({ z: WALL_H + s.fy, d: () => g.drawImage(c, s.x, WALL_H + s.fy - c.height) });
    }
    for (let i = 0; i < this.crowd.w.parcels; i++) list.push({ z: WALL_H + 40.5, d: () => g.drawImage(cartonBox(), 56 + i * 9, WALL_H + (i % 2 ? 17 : 6)) });
    if (isTet(this.s.week)) for (const x of [GATE_X - 34, GATE_X + GATE_W + 10]) list.push({ z: WALL_H + 126, d: () => g.drawImage(F.plant('tet', x % 2), x, WALL_H + 126 - F.plant('tet').height) });
    const street: Draw[] = [];
    for (const a of this.crowd.actors.values()) {
      if (a.level !== 0 || a.hidden || a.inLift) continue;
      const out = a.fy > GROUND_D + 2;
      (out ? street : list).push({ z: a.z ?? WALL_H + a.fy + 0.1, d: () => this.actor(a) });
    }
    list.sort((p, q) => p.z - q.z);
    g.save();
    g.beginPath();
    g.rect(-60, 0, BUILDING_W + 120, 400);
    g.clip();
    for (const d of list) d.d();
    if (fill > 0.8 && b.trash <= 5) this.stink(fill);
    if (this.crowd.w.sparkle > 0) {
      const p = new Pen(g);
      for (let i = 0; i < 6; i++) if ((Math.floor(this.clock * 6) + i) % 3) F.sparkle(p, TRASH_X + 14 + ((i * 29) % 70), WALL_H + 20 + ((i * 41) % 66));
    }
    g.restore();
    g.drawImage(fence, 0, FENCE_Y - 76);
    const p = new Pen(g);
    drawGate(p, b.gate, easeInOutQuad(this.crowd.w.gate), easeInOutQuad(this.crowd.w.wicket));
    if (b.gate >= 6 && this.crowd.w.wicket > 0.05 && night) p.r(276, FENCE_Y - 23, 6, 3, '#9CF08A');
    if (b.gate >= 5 && night && Math.floor(this.clock * 1.5) % 2) p.p(GATE_X - 21, FENCE_Y - 51, '#FF5A4A').p(GATE_X - 20, FENCE_Y - 51, '#FF5A4A');
    if (rain && b.gate >= 4) for (let i = 0; i < 9; i++) if ((Math.floor(this.clock * 9) + i * 2) % 5 < 2) p.r(GATE_X - 14 + i * 13, FENCE_Y - 69 - (i % 2), 2, 1, '#CDE6EE');
    if (night && full && b.gate >= 9 && Math.floor(this.clock * 2) % 2) p.r(GATE_X + GATE_W + 110, FENCE_Y - 24, 3, 1, '#FF7A6A');
    if (hour > 6.5 && hour < 21.5) b.applicants.slice(0, 4).forEach((q, i) => {
      const a = q.people[0];
      const x = GATE_X - 44 - i * 27;
      const y = WALL_H + GROUND_D + 13 + (i % 2) * 5;
      street.push({ z: y, d: () => {
        g.drawImage(personSprite(a, 'stand', { outfit: rain ? 'raincoat' : undefined, face: (this.clock + i) % 4 < 0.14 ? 'closed' : 'happy' }), x - CW / 2, y - FOOT_Y);
        if (i === 0) g.drawImage(bubble('key'), x - 7, y - 70 - (Math.floor(this.clock * 3) % 2));
      } });
    });
    street.sort((x, y) => x.z - y.z);
    for (const d of street) d.d();
    void hour;
  }
  private stink(fill: number) {
    const g = this.g;
    const p = new Pen(g);
    g.globalAlpha = 0.35;
    for (let i = 0; i < 4; i++) {
      const k = (this.clock * 0.35 + i * 0.27) % 1;
      const x = TRASH_X + 20 + i * 18 + Math.round(Math.sin(this.clock * 2 + i * 2) * 4);
      const y = WALL_H + 34 - k * 46;
      p.r(x, y, 4, 2, '#9CB87A').r(x + 3, y + 3, 4, 2, '#9CB87A').r(x - 2, y + 6, 5, 3, '#9CB87A');
    }
    g.globalAlpha = 1;
    const n = 2 + Math.round((fill - 0.8) * 10);
    for (let i = 0; i < Math.min(6, n); i++) {
      const a = this.clock * (3 + i * 0.7) + i * 2;
      p.p(TRASH_X + 46 + Math.cos(a) * (12 + i * 4), WALL_H + 16 + Math.sin(a * 1.7) * 9 + i * 3, '#2E2B33');
    }
  }

  private building(night: boolean, mood: SkyMood, rain: boolean, y0: number, vh: number) {
    const g = this.g;
    const b = this.b;
    const n = b.floors.length;
    const byLevel = new Map<number, Actor[]>();
    for (const a of this.crowd.actors.values()) if (a.level > 0 && !a.hidden && !a.inLift) byLevel.set(a.level, [...(byLevel.get(a.level) ?? []), a]);
    if (b.elevator) {
      for (let l = 0; l <= n; l++) g.drawImage(liftCell(l ? FLOOR_H : FENCE_Y, l === 0), LIFT_X, floorTop(l));
      new Pen(g).r(LIFT_X - 2, floorTop(n) - 22, LIFT_W + 4, 22, '#475061').r(LIFT_X - 2, floorTop(n) - 22, LIFT_W + 4, 2, '#6B7890').frame(LIFT_X - 2, floorTop(n) - 22, LIFT_W + 4, 23, INK);
      const y = this.cabinY();
      g.drawImage(liftCabin(0), LIFT_X + 5, y);
      for (const a of this.crowd.actors.values()) if (a.inLift) this.actor(a);
      g.globalAlpha = 0.22;
      new Pen(g).r(LIFT_X + 5, y, 34, 66, '#A9CFDA');
      g.globalAlpha = 1;
      new Pen(g).r(LIFT_X + 21, y, 1, 66, '#5D707D');
    }
    const roof = roofArt(BUILDING_W, n);
    if (floorTop(n) > y0) {
      g.drawImage(roof, 0, floorTop(n) - 62);
      if (isTet(this.s.week)) for (let x = 30; x < BUILDING_W; x += 44) new Pen(g).r(x + 4, floorTop(n) - 12, 1, 4, INK).oval(x + 4, floorTop(n) - 4, 5, 4, '#C93E36').r(x + 2, floorTop(n) - 7, 1, 6, '#E8736A').r(x + 3, floorTop(n) + 1, 3, 2, '#E5B742');
    }
    const win = rain ? 'rain' : night ? 'night' : 'day';
    b.floors.forEach((f, i) => {
      const top = floorTop(i + 1);
      if (top > y0 + vh || top + FLOOR_H < y0) return;
      g.save();
      g.beginPath();
      g.rect(0, top, BUILDING_W, FLOOR_H);
      g.clip();
      const done = f.building === 0;
      const frame = floorArt(b, i, f, Math.ceil(laundryStat(this.s, b, f).used), win, rain);
      g.drawImage(frame.base, 0, top);
      const list: Draw[] = [];
      if (done) this.items(frame.items, 0, top, list);
      f.rooms.forEach((r, k) => {
        const x = roomX(f, k);
        const art = done && r.built ? this.arts.get(r.id) : undefined;
        if (!art) return g.drawImage(emptyArt(roomWidth(r), !done), x, top);
        g.drawImage(art.base, x, top);
        this.items(art.items, x, top, list);
      });
      const beds = new Set<string>();
      for (const a of byLevel.get(i + 1) ?? []) {
        list.push({ z: a.bed ? a.bed.z : a.z ?? WALL_H + a.fy + 0.1, d: () => this.actor(a) });
        if (a.bed && !a.bed.floor && a.roomId) {
          const key = a.roomId + (a.bed.w > 38 ? '' : a.bed.x);
          if (!beds.has(key)) {
            beds.add(key);
            const ref = this.refs.get(a.roomId);
            const bed = a.bed;
            const big = !!ref && ref.spots.beds.length > 1;
            const w = bed.short ? bed.w - 4 : bed.w;
            const cx = big ? ref.x + (ref.spots.beds[0].x + ref.spots.beds[1].x) / 2 : bed.x;
            const solo = big && [...(byLevel.get(i + 1) ?? [])].filter((q) => q.roomId === a.roomId && q.bed && !q.bed.floor).length < 2;
            list.push({ z: bed.z + 0.4, d: () => {
              g.drawImage(F.blanket(w, this.variant(a.roomId!), !solo, bed.short), Math.round(cx - w / 2), top + (bed.short ? WALL_H + 18 - 34 : WALL_H + (big ? 50 : 48) - 34));
              if (solo) new Pen(g).r(bed.x - 8, top + WALL_H + 24, 2, 18, '#F0EADD').r(bed.x + 8, top + WALL_H + 24, 1, 18, '#8A7F98');
            } });
          }
        }
      }
      list.sort((p, q) => p.z - q.z);
      for (const d of list) d.d();
      g.drawImage(frame.rail, 0, top + 170);
      this.lights(f, i, top, night, mood, done);
      this.plates(f, top, done);
      g.restore();
    });
    // Mép hồi nhà
    const p = new Pen(g);
    p.r(-3, floorTop(n), 3, n * FLOOR_H, '#CFC4AF').r(-3, floorTop(n), 1, n * FLOOR_H, INK).r(BUILDING_W, floorTop(n), 3, n * FLOOR_H, '#A9998A').r(BUILDING_W + 2, floorTop(n), 1, n * FLOOR_H, INK);
  }
  private variant(id: string) {
    return ([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 5) % 24) as number;
  }
  private lights(f: Building['floors'][number], _i: number, top: number, night: boolean, mood: SkyMood, done: boolean) {
    if (!night && mood === 'day') return;
    const p = new Pen(this.g);
    const g = this.g;
    const k = night ? 1 : 0.35;
    const shade = (x: number, y: number, w: number, h: number, a: number, c = '#1B2148') => {
      g.globalAlpha = a * k;
      p.r(x, y, w, h, c);
      g.globalAlpha = 1;
    };
    shade(0, top + HALL_Y, BUILDING_W, HALL_D + 14, 0.34);
    shade(0, top, CORE_W, HALL_Y, 0.36);
    f.rooms.forEach((r, s) => {
      const x = roomX(f, s);
      const w = roomWidth(r);
      const lit = done && r.built && r.tenants.length > 0 && this.crowd.awake(r.id);
      if (lit) shade(x, top, w, HALL_Y, 0.07, '#F0A04A');
      else shade(x, top, w, HALL_Y, 0.5);
      if (!lit && done && r.level >= 9 && has(r.kind, r.level, 'ledStrip')) shade(x + 12, top + 5, w - 24, 2, 0.6, '#F6D88E');
    });
  }
  private plates(f: Building['floors'][number], top: number, done: boolean) {
    const g = this.g;
    const p = new Pen(g);
    f.rooms.forEach((r, k) => {
      const x = roomX(f, k);
      const w = roomWidth(r);
      const ref = this.refs.get(r.id);
      const cx = x + (ref?.spots.door.x ?? w / 2);
      const pw = r.code.length * 4 + 5;
      p.slab(cx - Math.round(pw / 2), top + FLOOR_H - 12, pw, 11, R(r.tenants.length ? '#2F6B8A' : done && r.built ? '#C9793A' : '#7E7A80'));
      tinyNumber(g, r.code, cx - Math.round(pw / 2) + 3, top + FLOOR_H - 9, '#F6EFE0');
      if (!done) return;
      const tag = (text: string, c: string) => {
        const t = pixelText(text, '#F6EFE0');
        const tx = Math.round(x + w / 2 - t.width / 2);
        p.slab(tx - 4, top + 155, t.width + 8, 14, R(c));
        g.drawImage(t, tx, top + 155);
      };
      if (!r.built) tag('Ô TRỐNG', '#7E7A80');
      else if (!r.tenants.length) tag('CHO THUÊ', '#C9793A');
      if (r.issue) g.drawImage(F.issueMark(), x + w - 32, top + 12 + (Math.floor(this.clock * 3) % 2));
    });
    if (!done) {
      const t = pixelText(`ĐANG XÂY – CÒN ${f.building} TUẦN`, '#5A2F1E');
      p.slab(BUILDING_W / 2 - t.width / 2 - 6, top + 60, t.width + 12, 16, R('#E5B742'));
      g.drawImage(t, Math.round(BUILDING_W / 2 - t.width / 2), top + 61);
    }
  }

  private lamps(night: boolean) {
    const g = this.g;
    const b = this.b;
    g.globalAlpha = night ? 1 : 0.5;
    const halo = (x: number, y: number, r: number, c?: string) => g.drawImage(lampHalo(r, c), Math.round(x - r), Math.round(y - r));
    if (b.gate >= 2) for (const x of [GATE_X - 6, GATE_X + GATE_W + 6]) halo(x, FENCE_Y - 52, 30);
    if (b.gate >= 7) halo(GATE_X + GATE_W / 2, FENCE_Y - 66, 44, '#F6D88E');
    if (b.gate >= 5) for (const x of [42, 182, 472, 622]) halo(x, FENCE_Y - 34, 18);
    const n = b.parking >= 8 ? 5 : b.parking >= 2 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const x = PARK_X + ((i + 0.5) * 480) / n;
      const near = b.parking < 8 || [...this.crowd.actors.values()].some((a) => a.level === 0 && a.fy < GROUND_D && Math.abs(a.x - x) < 70);
      halo(x, WALL_H - 20, near ? 50 : 24);
    }
    halo(46, 40, 40);
    if (b.trash >= 7) halo(TRASH_X + TRASH_W / 2, WALL_H, 40);
    for (const x of [-46, 720, 1070, -400]) halo(x, FENCE_Y - 120, 34);
    halo(786, FENCE_Y - 8, 28);
    if (night) for (const a of this.crowd.actors.values()) if (a.ride === 'ride' && a.vehicle !== 'bicycle') halo(a.x + a.dir * 26, WALL_H + a.fy - 20, 14);
    g.globalAlpha = 1;
  }

  /** Thời tiết: chỉ rơi ngoài trời, không xuyên vào mặt cắt trong nhà. */
  private fx(weather: Weather, rain: boolean, x0: number, y0: number, vw: number, vh: number) {
    const g = this.g;
    const p = new Pen(g);
    const { season } = dateOf(this.s.week);
    const T = this.clock;
    const top = floorTop(this.b.floors.length) - 14;
    const falling = rain || season === 0 || season === 2;
    if (falling) {
      g.save();
      g.beginPath();
      const L = this.b.elevator ? LIFT_X : 0;
      g.rect(x0, y0, vw, Math.max(0, top - y0));
      g.rect(x0, top, Math.max(0, L - x0), 4000);
      g.rect(BUILDING_W + 3, top, 3000, 4000);
      g.rect(x0, FENCE_Y - 30, vw, 600);
      g.clip();
      if (rain) {
        const n = Math.round(((vw * vh) / 900) * (weather === 'storm' ? 0.55 : weather === 'rain' ? 0.36 : 0.16));
        const v = this.still ? 0 : weather === 'drizzle' ? 90 : 330;
        const len = weather === 'drizzle' ? 3 : 7;
        const slant = weather === 'storm' ? 3 : 1;
        const r = noise(21);
        g.globalAlpha = 0.62;
        for (let i = 0; i < n; i++) {
          const y = (r() * vh + T * v * (0.85 + r() * 0.3)) % (vh + 10);
          const x = (((r() * vw - y * slant * 0.14) % vw) + vw) % vw;
          p.r(x0 + x, y0 + y - 5, 1, len, i % 3 ? '#B9CDD6' : '#DCE9EC');
          if (weather === 'storm') p.r(x0 + x - 1, y0 + y, 1, len - 2, '#B9CDD6');
        }
        g.globalAlpha = 1;
        if (weather === 'storm' && !this.still && T % 11 < 0.09) (g.globalAlpha = 0.3), p.r(x0, y0, vw, vh, '#E4ECF2'), (g.globalAlpha = 1);
      } else {
        const n = Math.round((vw * vh) / 26000);
        const r = noise(77);
        const cols = season === 0 ? ['#F2A0B0', '#F6C6CE', '#E8829A'] : ['#C98A3A', '#B5673A', '#D9B04A'];
        for (let i = 0; i < n; i++) {
          const y = (r() * vh + T * (this.still ? 0 : 12 + r() * 14)) % (vh + 6);
          const x = (r() * vw + Math.sin(T * 1.4 + i) * 8 + T * 6) % vw;
          p.r(x0 + x, y0 + y, 2 + (Math.floor(T * 3 + i) % 2), 2, cols[i % 3]);
        }
      }
      g.restore();
    }
    if (weather === 'hot') for (let i = 0; i < 8; i++) {
      const x = x0 + ((i * 97 + 40) % vw);
      const w = Math.round(Math.sin(T * 3 + i) * 2);
      g.globalAlpha = 0.3;
      for (let k = 0; k < 4; k++) p.r(x + (k % 2 ? w : -w), FENCE_Y + 52 - k * 5, 9, 1, '#F6E3B0');
      g.globalAlpha = 1;
    }
    if (weather === 'cold') {
      g.globalAlpha = 0.2;
      for (let i = 0; i < 4; i++) p.dither(x0 + (((i * 211 + T * 5) % (vw + 160)) - 160), FENCE_Y - 26 + i * 9, 160, 6, '#E4ECF2', 2);
      g.globalAlpha = 1;
    }
  }

  private overlay() {
    const g = this.g;
    const p = new Pen(g);
    const b = this.b;
    for (const a of this.crowd.actors.values()) {
      if (a.hidden || !a.bubble) continue;
      const q = this.actorPos(a);
      const kid = a.p && a.p.age < 13;
      g.drawImage(bubble(a.bubble.k), Math.round(q.x) - 7, Math.round(q.y) - (a.bed ? 14 : kid ? 52 : 70) - (Math.floor(this.clock * 3) % 2));
    }
    const mark = (t: Target | undefined, c: string) => {
      if (!t) return;
      const box = (x: number, y: number, w: number, h: number) => p.frame(x, y, w, h, c).frame(x + 1, y + 1, w - 2, h - 2, c);
      const k = Math.floor(this.clock * 2.5) % 2;
      if (t.type === 'room') b.floors.forEach((f, i) => f.rooms.forEach((r, s) => r.id === t.id && box(roomX(f, s) + 1 - k, floorTop(i + 1) - k, roomWidth(r) - 2 + k * 2, HALL_Y + 2 + k * 2)));
      else if (t.type === 'person') {
        const a = this.crowd.actors.get(t.id);
        if (!a || a.hidden) return;
        const q = this.actorPos(a);
        const y = Math.round(q.y) - (a.bed ? 12 : (a.p?.age ?? 30) < 13 ? 48 : 64) - k * 2;
        const x = Math.round(q.x);
        for (let i = 0; i < 5; i++) p.r(x - 5 + i, y - 6 + i, 10 - i * 2, 1, INK);
        for (let i = 0; i < 4; i++) p.r(x - 4 + i, y - 6 + i, 8 - i * 2, 1, c);
      } else if (t.type === 'laundry') box(49, floorTop(t.floor + 1), CORE_W - 50, HALL_Y + 2);
      else if (t.type === 'gate') box(GATE_X - 16, FENCE_Y - 72, GATE_W + 32, 76);
      else if (t.type === 'parking') box(PARK_X, 0, TRASH_X - PARK_X, FENCE_Y);
      else if (t.type === 'trash') box(TRASH_X, 0, TRASH_W, FENCE_Y);
      else if (t.type === 'lift') box(LIFT_X, floorTop(b.floors.length), LIFT_W, FENCE_Y - floorTop(b.floors.length));
      else if (t.type === 'lot') box(lotX(t.slot), lotY + (b.amenities[t.slot] ? 30 : 84), LOT_W, LOT_H - (b.amenities[t.slot] ? 30 : 84));
    };
    if (this.hover && JSON.stringify(this.hover) !== JSON.stringify(this.selected)) mark(this.hover, '#F6EFE0');
    mark(this.selected, '#FFD84A');
    this.floaties = this.floaties.filter((f) => (f.t += 1 / 60) < 1.8);
    for (const f of this.floaties) {
      const t = pixelText(f.text, f.color, 8);
      const x = Math.round(f.x - t.width / 2);
      const y = Math.round(f.y - f.t * 22);
      p.slab(x - 4, y - 1, t.width + 8, 15, R('#3A3340'));
      g.drawImage(t, x, y);
    }
  }
  /** Chân dung phóng to dùng trong UI. */
  static portrait(p: Person, h = CH): HTMLCanvasElement {
    const s = personSprite(p, 'stand', { shadow: false });
    const [c, g] = makeCanvas(CW, h);
    g.drawImage(s, 0, -Math.max(0, topOf(s) - 2));
    return c;
  }
  roomPeople(id: string) {
    const r = this.b.floors.flatMap((f) => f.rooms).find((x) => x.id === id);
    return r ? people(this.s, r.tenants) : [];
  }
}
void SIDEWALK_D;
