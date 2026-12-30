import Phaser from 'phaser';
import { floors, time } from '../data';
import type { Session } from '../session';
import { roomNumber, type Property, type Room } from '../sim/state';
import { createCharacter, createPixelText, preloadAll, textureOr, type Manifest } from './assets';
import { daylightAt, mix } from './daylight';
import {
  BUILDING_W, BUILDING_X, LANE_FEET, LANE_H, MAX_ZOOM, MIN_ZOOM, ROOF_H, ROOM_H, STAIR_W, UNIT_W,
  clampScroll, defaultZoom, laneY, slotAt, slotRect, worldBounds, type SlotRef,
} from './layout';
import { Walker } from './Walker';

const DEPTH = { sky: 0, far: 1, back: 2, building: 3, stairs: 4, label: 5, prop: 6, people: 7, front: 8, night: 20, light: 21, select: 30 };
const SKY_BANDS = 14;
const DRAG_THRESHOLD = 6;

export interface WorldEvents {
  onSelect(slot: SlotRef | null): void;
  onZoom(zoom: number): void;
}

export class WorldScene extends Phaser.Scene {
  private building: Phaser.GameObjects.GameObject[] = [];
  private buildingKey = '';
  private signName = '';
  private sign!: Phaser.GameObjects.Image;
  private sky!: Phaser.GameObjects.Graphics;
  private night!: Phaser.GameObjects.Rectangle;
  private lamps: Phaser.GameObjects.Image[] = [];
  private clouds: Phaser.GameObjects.Image[] = [];
  private walkers: Walker[] = [];
  private frame!: Phaser.GameObjects.Graphics;
  private selected: SlotRef | null = null;
  private lastSkyTint = -1;
  private lastUpdate = performance.now();
  private center = { x: 0, y: 0 };

  constructor(
    private session: Session,
    private manifest: Manifest,
    private hooks: WorldEvents,
  ) {
    super('world');
  }

  /** Khu trọ đang xem. Nhiều khu trọ sẽ tới ở giai đoạn 6. */
  private get property(): Property {
    return this.session.state.properties[0] as Property;
  }

  preload(): void {
    preloadAll(this, this.manifest);
  }

  create(): void {
    this.createEffects();
    this.createScenery();
    this.createPeople();
    this.frame = this.add.graphics().setDepth(DEPTH.select);
    this.syncProperty();

    const camera = this.cameras.main;
    camera.setOrigin(0, 0);
    camera.setBackgroundColor(0x7b6048);
    this.center = { x: BUILDING_X - 20, y: laneY(2) - 10 }; // thấy cả cổng lẫn hai phòng đầu
    this.setZoom(defaultZoom(this.scale.width, this.scale.height));
    this.scale.on(Phaser.Scale.Events.RESIZE, () => this.applyCamera());
    this.setupInput();
    const off = this.session.onChange(() => this.syncProperty());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
  }

  override update(): void {
    // Không dùng delta của Phaser: nó được làm mượt nên máy yếu thì đồng hồ game chạy chậm hơn giờ thật
    const now = performance.now();
    const delta = now - this.lastUpdate;
    this.lastUpdate = now;
    this.session.update(delta);
    const paused = this.session.speed === 0;
    if (paused !== this.anims.paused) {
      if (paused) this.anims.pauseAll();
      else this.anims.resumeAll();
    }
    if (!paused) {
      const ms = Math.min(delta, 100);
      for (const walker of this.walkers) walker.update(ms);
      for (const cloud of this.clouds) {
        cloud.x += (cloud.getData('speed') as number) * (ms / 1000);
        if (cloud.x > 2200) cloud.x = -1400;
      }
    }
    this.syncDaylight();
  }

  // ---- Dựng cảnh ------------------------------------------------------------

  private createEffects(): void {
    const g = this.make.graphics({}, false);
    g.fillStyle(0x000000).fillRect(4, 0, 20, 5).fillRect(2, 1, 24, 3).fillRect(0, 2, 28, 1);
    g.generateTexture('bong', 28, 5).clear();
    // Quầng đèn hắt xuống, sáng dần theo từng bậc thay vì chuyển mềm
    for (const [half, alpha] of [[35, 0.09], [27, 0.08], [19, 0.08]] as const) {
      g.fillStyle(0xffd98a, alpha);
      for (let y = 0; y < 84; y += 4) {
        const top = half / 2;
        const w = Math.round(top + ((half - top) * y) / 84);
        g.fillRect(36 - w, y, w * 2, 4);
      }
    }
    g.generateTexture('quang-den', 72, 84).destroy();
  }

  private createScenery(): void {
    this.sky = this.add.graphics().setDepth(DEPTH.sky);
    for (const [x, y, speed] of [[-300, -330, 3], [180, -400, 5], [640, -300, 4], [1000, -430, 3], [1500, -350, 5]] as const) {
      this.clouds.push(this.add.image(x, y, 'may').setOrigin(0, 0).setDepth(DEPTH.sky).setData('speed', speed));
    }
    this.add.tileSprite(-3072, -128, 7168, 128, 'nha-xa').setOrigin(0, 0).setDepth(DEPTH.far);
    this.add.tileSprite(-3072, 0, 3072, 64, 'duong').setOrigin(0, 0).setDepth(DEPTH.back);
    this.add.tileSprite(0, 0, 4096, 64, 'dat').setOrigin(0, 0).setDepth(DEPTH.back);

    const prop = (key: string, x: number, depth = DEPTH.prop, y = 4) =>
      this.add.image(x, y, key).setOrigin(0, 1).setDepth(depth);
    prop('tuong-rao', 200, DEPTH.back, 0);
    prop('tuong-rao', BUILDING_X + BUILDING_W, DEPTH.back, 0);
    prop('cay', 244, DEPTH.back);
    prop('cay', BUILDING_X + BUILDING_W + 44, DEPTH.back);
    prop('chau-cay', 206);
    prop('chau-cay', 308);
    for (const x of [-210, -450, -690]) prop('cot-dien', x, DEPTH.back);
    prop('xe-banh-mi', -262);
    prop('cong', 0, DEPTH.building);
    prop('xe-may-do', 520);
    prop('xe-may-den', 592);
    prop('xe-may-xanh', 764);

    const sign = this.manifest.sprites['cong']?.sign;
    if (!sign) throw new Error('Hình cổng thiếu vùng chữ');
    this.sign = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(DEPTH.label);

    this.night = this.add.rectangle(-3100, -4000, 7200, 4200, 0xffffff).setOrigin(0, 0).setDepth(DEPTH.night);
    this.night.setBlendMode(Phaser.BlendModes.MULTIPLY);
    const lamp = (x: number, y: number) =>
      this.lamps.push(this.add.image(x, y, 'quang-den').setOrigin(0.5, 0).setDisplaySize(72, 6 - y).setDepth(DEPTH.light).setBlendMode(Phaser.BlendModes.ADD));
    lamp(-210 + 149, 4 - 176 + 68);
    for (let i = 0; i < 4; i++) lamp(BUILDING_X + STAIR_W + 187 + i * 124, -80);
  }

  private createPeople(): void {
    const people: [string, [number, number], number][] = [
      ['girl', [215, 440], LANE_FEET],
      ['bac-gai', [215, 330], LANE_FEET - 3],
      ['nam-sinh', [-300, -30], LANE_FEET + 5],
      ['co-bob', [-190, 150], LANE_FEET + 2],
    ];
    people.sort((a, b) => a[2] - b[2]);
    for (const [name, range, y] of people) {
      const look = this.manifest.character.samples[name];
      if (!look) continue;
      createCharacter(this, this.manifest, `nguoi:${name}`, look);
      this.walkers.push(new Walker(this, this.manifest, `nguoi:${name}`, range, y, DEPTH.people));
    }
  }

  // ---- Toà nhà --------------------------------------------------------------

  /** Vẽ lại toà nhà khi cấu trúc đổi, và biển tên khi tên đổi. */
  private syncProperty(): void {
    const property = this.property;
    const key = JSON.stringify([property.id, property.hasElevator, property.floors]);
    if (key !== this.buildingKey) {
      this.buildingKey = key;
      this.drawBuilding(property);
      this.select(this.selected);
    }
    if (property.name !== this.signName) {
      this.signName = property.name;
      const area = this.manifest.sprites['cong']!.sign!;
      const gateTop = 4 - this.manifest.sprites['cong']!.h;
      this.sign.setTexture(createPixelText(this, `chu:cong:${property.name}`, property.name, '#f6d273', area.w));
      this.sign.setPosition(area.x + Math.round((area.w - this.sign.width) / 2), gateTop + area.y);
    }
  }

  private drawBuilding(property: Property): void {
    for (const part of this.building) part.destroy();
    this.building = [];
    const put = (key: string, x: number, y: number, depth = DEPTH.building) => {
      const image = this.add.image(x, y, key).setOrigin(0, 0).setDepth(depth);
      this.building.push(image);
      return image;
    };

    put('buong-thang', BUILDING_X, -ROOM_H);
    put('tang-tret', BUILDING_X + STAIR_W, -ROOM_H);
    for (const floor of property.floors) {
      const lane = laneY(floor.level);
      put('buong-thang', BUILDING_X, lane - ROOM_H);
      put('ho-thang-may', BUILDING_X + STAIR_W, lane - ROOM_H);
      put('hanh-lang', BUILDING_X, lane);
      put('cau-thang', BUILDING_X, lane + LANE_H / 2, DEPTH.stairs); // từ tầng dưới lên tầng này
      floor.slots.forEach((room, i) => {
        const r = slotRect(floor, i);
        put(this.roomTexture(room, r.w), r.x, r.y);
        if (!room) return;
        const label = roomNumber(floor.level, i);
        const text = put(createPixelText(this, `chu:phong:${label}`, label, '#6f4227'), 0, lane + LANE_H - 2, DEPTH.label);
        text.x = r.x + Math.round((r.w - text.width) / 2);
      });
    }
    const top = laneY(property.floors.length + 1) - ROOM_H;
    put('mai', BUILDING_X - 8, top - ROOF_H);
  }

  private roomTexture(room: Room | null, w: number): string {
    if (!room) return textureOr(this, `o-trong-${w / UNIT_W}`, w, ROOM_H);
    const tier = floors.artTiers.filter((level) => level <= room.level).at(-1);
    return textureOr(this, `phong-${room.size}-${tier}`, w, ROOM_H);
  }

  // ---- Ánh sáng -------------------------------------------------------------

  private syncDaylight(): void {
    const week = this.session.state.week % time.weeksPerMonth;
    const light = daylightAt((week + this.session.weekProgress) / time.weeksPerMonth);
    this.night.setFillStyle(light.tint);
    for (const lamp of this.lamps) lamp.setAlpha(light.lamp);
    const signature = light.skyTop * 0x1000000 + light.skyBottom;
    if (signature === this.lastSkyTint) return;
    this.lastSkyTint = signature;
    this.sky.clear();
    this.sky.fillStyle(light.skyTop).fillRect(-3100, -4000, 7200, 3500);
    for (let i = 0; i < SKY_BANDS; i++) {
      const h = 500 / SKY_BANDS;
      const y = Math.round(-500 + i * h);
      this.sky.fillStyle(mix(light.skyTop, light.skyBottom, (i + 1) / SKY_BANDS)).fillRect(-3100, y, 7200, Math.ceil(h) + 1);
    }
  }

  // ---- Camera ---------------------------------------------------------------

  get zoom(): number {
    return this.cameras.main.zoom;
  }

  /** Chỉ zoom theo số nguyên. `at` là điểm trên màn hình cần giữ yên. */
  setZoom(zoom: number, at?: { x: number; y: number }): void {
    const camera = this.cameras.main;
    const next = Phaser.Math.Clamp(Math.round(zoom), MIN_ZOOM, MAX_ZOOM);
    if (at) {
      const dx = at.x - this.scale.width / 2;
      const dy = at.y - this.scale.height / 2;
      this.center.x += dx / camera.zoom - dx / next;
      this.center.y += dy / camera.zoom - dy / next;
    }
    camera.setZoom(next);
    this.applyCamera();
    this.hooks.onZoom(next);
  }

  private applyCamera(): void {
    const camera = this.cameras.main;
    const { zoom } = camera;
    const viewW = this.scale.width / zoom;
    const viewH = this.scale.height / zoom;
    const bounds = worldBounds(this.property);
    const x = clampScroll(this.center.x - viewW / 2, viewW, bounds.x, bounds.w);
    // Màn hình cao hơn cảnh thì chừa trời ở trên, giữ đất ở đáy
    const y = viewH >= bounds.h ? bounds.y + bounds.h - viewH : clampScroll(this.center.y - viewH / 2, viewH, bounds.y, bounds.h);
    this.center = { x: x + viewW / 2, y: y + viewH / 2 };
    camera.setScroll(Math.round(x * zoom) / zoom, Math.round(y * zoom) / zoom);
  }

  private setupInput(): void {
    let from: { x: number; y: number; cx: number; cy: number } | null = null;
    let dragging = false;
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      from = { x: p.x, y: p.y, cx: this.center.x, cy: this.center.y };
      dragging = false;
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!from || !p.isDown) return;
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      this.input.setDefaultCursor('grabbing');
      this.center = { x: from.cx - dx / this.zoom, y: from.cy - dy / this.zoom };
      this.applyCamera();
    });
    const release = (p: Phaser.Input.Pointer, click: boolean) => {
      if (from && !dragging && click) {
        const { scrollX, scrollY } = this.cameras.main;
        this.select(slotAt(this.property, scrollX + p.x / this.zoom, scrollY + p.y / this.zoom));
      }
      from = null;
      dragging = false;
      this.input.setDefaultCursor('grab');
    };
    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer) => release(p, true));
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, (p: Phaser.Input.Pointer) => release(p, false));
    this.input.setDefaultCursor('grab');

    // Bàn di chuột bắn rất nhiều sự kiện nhỏ, nên gom đủ một nấc mới zoom
    let wheel = 0;
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, (p: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      wheel = Math.sign(wheel) === -Math.sign(dy) ? dy : wheel + dy;
      if (Math.abs(wheel) < 60) return;
      this.setZoom(this.zoom - Math.sign(wheel), p);
      wheel = 0;
    });
  }

  select(slot: SlotRef | null): void {
    this.selected = slot;
    this.frame.clear();
    const floor = slot && this.property.floors.find((f) => f.level === slot.floorLevel);
    if (slot && floor) {
      const r = slotRect(floor, slot.slotIndex);
      this.frame.lineStyle(2, 0xffe08a).strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
    this.hooks.onSelect(floor ? slot : null);
  }
}

