import Phaser from 'phaser';
import { time } from '../data';
import type { Session } from '../session';
import { roomNumber, type GameState, type Property, type Room } from '../sim/state';
import { createPeopleAnims, createPixelText, levelTexture, personKey, pixelTextWidth, preloadAll, stripOf, type Manifest } from './assets';
import { daylightAt, mix } from './daylight';
import {
  BUILDING_W, BUILDING_X, CURB_Y, DEPTH, GATE_X, IN_HOUSE, LANE_H, ROOF_H, ROOM_H, ROOMS_X, YARD_BACK, YARD_FRONT, YARD_RIGHT,
  ELEVATOR_W, clampScroll, defaultZoom, laneY, nextZoom, refRect, slotAt, slotRect, worldBounds, type SlotRef,
} from './layout';
import { STALL_FEET, Town } from './Town';

/** Mép trái các xe hàng trên vỉa hè. */
const STALLS = { bread: -92, juice: 268, tea: 1052 };
const SKY_BANDS = 14;
const DRAG_THRESHOLD = 6;

export interface WorldEvents {
  onSelect(slot: SlotRef | null): void;
  onZoom(zoom: number): void;
}

export class WorldScene extends Phaser.Scene {
  private building: Phaser.GameObjects.GameObject[] = [];
  /** Số phòng, chỉ hiện khi đủ gần để đọc. */
  private labels: Phaser.GameObjects.Image[] = [];
  private buildingKey = '';
  /** Ván đang hiện. Mở ván khác thì người trong xóm đứng sẵn vào chỗ, không đi bộ từ ngoài vào. */
  private shownState: GameState | null = null;
  private signName = '';
  private sign!: Phaser.GameObjects.Image;
  private signArea = { x: 0, y: 0, w: 0, h: 0 };
  private sky!: Phaser.GameObjects.Graphics;
  private night!: Phaser.GameObjects.Rectangle;
  private lamps: Phaser.GameObjects.Image[] = [];
  private clouds: Phaser.GameObjects.Image[] = [];
  private town!: Town;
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
    const zoom = defaultZoom(this.scale.width);
    const viewW = this.scale.width / zoom;
    const viewH = this.scale.height / zoom;
    // Màn hình rộng thì thấy từ cổng, hẹp thì bắt đầu ở toà nhà. Trần tầng 2 nằm ngay dưới thanh trên cùng;
    // nếu vỉa hè còn bị cắt thì hạ khung xuống thêm chút, chấp nhận khuất phần tường sát trần.
    const ceiling = laneY(2) - ROOM_H - 76 / zoom;
    const top = Phaser.Math.Clamp(CURB_Y + 8 - viewH, ceiling, ceiling + 26);
    this.center = { x: (viewW > 700 ? 60 : BUILDING_X - 20) + viewW / 2, y: top + viewH / 2 };
    this.setZoom(zoom);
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
      this.town.update(ms);
      for (const cloud of this.clouds) {
        cloud.x += (cloud.getData('speed') as number) * (ms / 1000);
        if (cloud.x > 2600) cloud.x = -1600;
      }
    }
    this.syncDaylight();
  }

  // ---- Dựng cảnh ------------------------------------------------------------

  private createEffects(): void {
    const g = this.make.graphics({}, false);
    g.fillStyle(0x4a3350, 0.2).fillRect(4, 0, 32, 12).fillRect(2, 2, 36, 8).fillRect(0, 4, 40, 4);
    g.generateTexture('bong', 40, 12).clear();
    // Quầng đèn hắt xuống, sáng dần theo từng bậc thay vì chuyển mềm
    for (const [half, alpha] of [[70, 0.09], [54, 0.08], [38, 0.08]] as const) {
      g.fillStyle(0xffd98a, alpha);
      for (let y = 0; y < 168; y += 4) {
        const w = Math.round((half / 2) * (1 + y / 168));
        g.fillRect(72 - w, y, w * 2, 4);
      }
    }
    g.generateTexture('quang-den', 144, 168).destroy();
  }

  /** Đặt một hình, `x`, `y` là góc trên trái theo đơn vị cảnh. */
  private place(key: string, x: number, y: number, depth: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, key).setOrigin(0, 0).setScale(1 / this.manifest.density).setDepth(depth);
  }

  private info(key: string) {
    const info = this.manifest.sprites[key];
    if (!info) throw new Error(`Manifest thiếu hình ${key}`);
    return info;
  }

  /** Lát hình nối tiếp nhau từ `from` tới `to`, tấm cuối bị cắt cho vừa. */
  private tile(key: string, from: number, to: number, y: number, depth: number): void {
    const { w, h } = this.info(key);
    for (let x = from; x < to; x += w) {
      const image = this.place(key, x, y, depth);
      if (x + w > to) image.setCrop(0, 0, (to - x) * this.manifest.density, h * this.manifest.density);
    }
  }

  private createScenery(): void {
    this.sky = this.add.graphics().setDepth(DEPTH.sky);
    for (const [x, y, speed] of [[-300, -430, 3], [180, -520, 5], [640, -400, 4], [1100, -560, 3], [1600, -450, 5]] as const) {
      this.clouds.push(this.place('may', x, y, DEPTH.sky).setData('speed', speed));
    }
    const [left, right] = [-3072, 4096];
    this.tile('pho-xa', left, right, YARD_BACK - this.info('pho-xa').h, DEPTH.far);
    this.tile('co', left, right, YARD_BACK, DEPTH.land);
    this.tile('san', 0, YARD_RIGHT, YARD_BACK, DEPTH.land);
    this.tile('duong', left, right, YARD_FRONT, DEPTH.land);
    this.tile('tuong-rao', 0, YARD_RIGHT, YARD_BACK - this.info('tuong-rao').h, DEPTH.land);

    /** `foot` là chỗ chân vật chạm đất, `below` là phần hình nằm dưới chân (bóng, gờ). */
    const stand = (key: string, x: number, foot: number, below = 2) =>
      this.place(key, x, foot - this.info(key).h + below, DEPTH.ground + foot);
    const front = YARD_FRONT - 1;
    const gate = this.info('cong');
    // Hàng rào chạy hết mặt tiền khu trọ, chỉ chừa cổng
    this.tile('hang-rao', 0, GATE_X, front - this.info('hang-rao').h, DEPTH.ground + front);
    this.tile('hang-rao', GATE_X + gate.w, YARD_RIGHT, front - this.info('hang-rao').h, DEPTH.ground + front);
    stand('cong', GATE_X, front);
    stand('cay', 2, -50, 12);
    stand('cay-phuong', YARD_RIGHT - 150, -44, 8);
    stand('bon-hoa', 196, YARD_BACK + 12);
    stand('bon-hoa', 268, YARD_BACK + 12);
    stand('bon-hoa', BUILDING_X + BUILDING_W + 26, 8);
    stand('xe-dap', 268, -46, 4);
    const pole = this.info('cot-dien'), poleFoot = YARD_FRONT + 26;
    for (const [x, key] of [[-700, 'cot-dien'], [-460, 'cot-dien'], [-220, 'cot-dien-cuoi']] as const) stand(key, x, poleFoot, 3);
    stand('xe-banh-mi', STALLS.bread, STALL_FEET, 4);
    stand('xe-nuoc-mia', STALLS.juice, STALL_FEET, 4);
    stand('quan-tra-da', STALLS.tea, STALL_FEET, 3);
    // Xe trong nhà xe tầng trệt
    for (const [key, slot] of [['xe-may-do', 0], ['xe-may-kem', 1], ['xe-may-den', 3], ['xe-may-xanh', 6]] as const) stand(key, ROOMS_X + 119 + slot * 58, -30, 4).setDepth(DEPTH.ground + IN_HOUSE.people);

    const sign = this.info('cong').sign;
    if (!sign) throw new Error('Hình cổng thiếu vùng chữ');
    this.sign = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(DEPTH.ground + front + 0.1);
    this.signArea = { ...sign, x: sign.x + GATE_X, y: sign.y + front - gate.h + 2 };

    this.night = this.add.rectangle(left, -4600, right - left, 4900, 0xffffff).setOrigin(0, 0).setDepth(DEPTH.night);
    this.night.setBlendMode(Phaser.BlendModes.MULTIPLY);
    const lamp = (x: number, y: number, h: number) =>
      this.lamps.push(this.add.image(x, y, 'quang-den').setOrigin(0.5, 0).setDisplaySize(72, h).setDepth(DEPTH.light).setBlendMode(Phaser.BlendModes.ADD));
    const bulb = pole.lamp;
    if (bulb) for (const x of [-460, -220]) lamp(x + bulb[0], poleFoot - pole.h + 3 + bulb[1], pole.h - bulb[1]);
    for (let i = 0; i < 5; i++) lamp(ROOMS_X + 85 + i * 116, -ROOM_H + 11, 120);
  }

  /** Người đứng bán hoặc ngồi quán, không đi đâu. */
  private createSellers(): void {
    const sit = (name: string, pose: string, x: number, y: number, left = false) => {
      const { key, strip } = stripOf(this.manifest, name);
      const sprite = this.add.sprite(x, y, key).setOrigin(strip.anchor[0] / strip.frameW, strip.anchor[1] / strip.frameH);
      sprite.setScale(1 / this.manifest.density).setFlipX(left).setDepth(DEPTH.ground + y).play(`${personKey(name)}:${pose}`);
    };
    sit('coBanhMi', 'idle', STALLS.bread + 86, STALL_FEET, true);
    sit('chuNuocMia', 'idle', STALLS.juice + 82, STALL_FEET, true);
    // Bà bán nước đứng sau bàn, hai khách ngồi hai ghế quay mặt vào nhau
    const [left = 0, right = 0] = this.info('quan-tra-da').seats ?? [];
    sit('baTraDa', 'idle', STALLS.tea + 72, STALL_FEET - 14);
    sit('chuBaLo', 'sit', STALLS.tea + left, STALL_FEET + 2);
    sit('anhTho', 'sit', STALLS.tea + right, STALL_FEET + 2, true);
  }

  private createPeople(): void {
    createPeopleAnims(this, this.manifest);
    this.createSellers();
    this.town = new Town(this, this.manifest, () => this.session.state, (level, slot) => this.doorX(level, slot), [STALLS.bread + 40, STALLS.juice + 36, STALLS.tea + 56]);
  }

  /** Giữa cửa của một phòng đã xây. */
  private doorX(level: number, slot: number): number | null {
    const floor = this.property.floors.find((f) => f.level === level), room = floor?.slots[slot];
    if (!floor || !room) return null;
    const { x, w } = slotRect(floor, slot);
    return x + (this.info(this.roomTexture(room, w)).door ?? w / 2);
  }

  // ---- Toà nhà --------------------------------------------------------------

  /** Vẽ lại toà nhà khi cấu trúc đổi, và biển tên khi tên đổi. */
  private syncProperty(): void {
    const property = this.property;
    const rooms = property.floors.map((floor) => [floor.level, floor.type, floor.laundryLevel, floor.slots.map((room) => room && [room.size, room.level, room.contract !== null])]);
    const key = JSON.stringify([property.id, property.hasElevator, rooms]);
    if (key !== this.buildingKey) {
      this.buildingKey = key;
      this.drawBuilding(property);
      this.select(this.selected);
    }
    this.town.sync(this.session.state !== this.shownState);
    this.shownState = this.session.state;
    if (property.name !== this.signName) {
      this.signName = property.name;
      const area = this.signArea;
      // Tên ngắn viết chữ to, tên dài thì thu còn một nửa
      const scale = pixelTextWidth(property.name) <= area.w ? 1 : 0.5;
      this.sign.setTexture(createPixelText(this, `chu:cong:${property.name}`, property.name, '#f9d977', area.w / scale)).setScale(scale);
      this.sign.setPosition(area.x + Math.round((area.w - this.sign.displayWidth) / 2), area.y + Math.round((area.h - this.sign.displayHeight) / 2));
      this.applyFilter();
    }
  }

  private drawBuilding(property: Property): void {
    for (const part of this.building) part.destroy();
    this.building = [];
    this.labels = [];
    const put = (key: string, x: number, y: number, layer: number = IN_HOUSE.room) => {
      const image = this.place(key, x, y, DEPTH.ground + layer);
      this.building.push(image);
      return image;
    };
    const rail = this.info('lan-can'), column = this.info('cot-nha');

    put('dau-tang-tret', BUILDING_X, -ROOM_H);
    put('tang-tret', ROOMS_X, -ROOM_H);
    for (let i = 0; i <= 5; i++) put('cot-nha', ROOMS_X + (i * (BUILDING_X + BUILDING_W - ROOMS_X - column.w)) / 5, -ROOM_H, IN_HOUSE.rail);
    for (const floor of property.floors) {
      const lane = laneY(floor.level);
      put(floor.laundryLevel === null ? 'sanh' : levelTexture(this.manifest, 'giat-phoi', floor.laundryLevel), BUILDING_X, lane - ROOM_H);
      put('hanh-lang', BUILDING_X, lane);
      // Từ ô đầu tầng dưới lên tới mép hành lang tầng này
      put('cau-thang', BUILDING_X + 2, lane + LANE_H - 2, IN_HOUSE.stairs);
      put('lan-can', BUILDING_X, lane + LANE_H - rail.h, IN_HOUSE.rail);
      floor.slots.forEach((room, i) => {
        const r = slotRect(floor, i);
        put(this.roomTexture(room, r.w), r.x, r.y);
        const label = roomNumber(floor.level, i);
        const text = put(createPixelText(this, `chu:phong:${label}`, label, '#6b3a24'), 0, lane + LANE_H, IN_HOUSE.label);
        text.x = r.x + Math.round(r.w / 2 - text.displayWidth / 2);
        this.labels.push(text);
      });
    }
    const roof = this.info('mai');
    const top = laneY(property.floors.length + 1) - ROOM_H;
    put('mai', BUILDING_X - (roof.w - BUILDING_W) / 2, top - ROOF_H);
    if (property.hasElevator) {
      const x = BUILDING_X - ELEVATOR_W, cap = this.info('thang-may-noc'), landing = this.info('thang-may-lan-can');
      put('thang-may-tret', x, -ROOM_H);
      for (const { level } of property.floors) {
        put('thang-may', x, laneY(level) - ROOM_H);
        put('thang-may-lan-can', x, laneY(level) + LANE_H - landing.h, IN_HOUSE.rail);
      }
      put('thang-may-noc', x - (cap.w - ELEVATOR_W) / 2, top - cap.h, IN_HOUSE.stairs);
    }
    this.applyFilter();
  }

  private roomTexture(room: Room | null, w: number): string {
    return room ? levelTexture(this.manifest, `${room.contract ? 'phong' : 'phong-trong'}-${room.size}`, room.level) : `o-trong-${w}`;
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
    this.sky.fillStyle(light.skyTop).fillRect(-3100, -4600, 7200, 4000);
    for (let i = 0; i < SKY_BANDS; i++) {
      const h = 520 / SKY_BANDS;
      const y = Math.round(-600 + i * h);
      this.sky.fillStyle(mix(light.skyTop, light.skyBottom, (i + 1) / SKY_BANDS)).fillRect(-3100, y, 7200, Math.ceil(h) + 1);
    }
  }

  // ---- Camera ---------------------------------------------------------------

  get zoom(): number {
    return this.cameras.main.zoom;
  }

  stepZoom(step: number, at?: { x: number; y: number }): void {
    this.setZoom(nextZoom(this.zoom, step), at);
  }

  /** `at` là điểm trên màn hình cần giữ yên. */
  setZoom(next: number, at?: { x: number; y: number }): void {
    const camera = this.cameras.main;
    if (at) {
      const dx = at.x - this.scale.width / 2;
      const dy = at.y - this.scale.height / 2;
      this.center.x += dx / camera.zoom - dx / next;
      this.center.y += dy / camera.zoom - dy / next;
    }
    camera.setZoom(next);
    this.applyFilter();
    this.applyCamera();
    this.hooks.onZoom(next);
  }

  /** Nhìn xa thì mỗi điểm màn hình gom 2 × 2 điểm ảnh, phải lấy trung bình để nét mảnh không bị rụng. */
  private applyFilter(): void {
    const far = this.zoom < this.manifest.density;
    for (const label of this.labels) label.setVisible(!far);
    const mode = far ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST;
    this.textures.each((texture: Phaser.Textures.Texture) => { if (!texture.key.startsWith('__')) texture.setFilter(mode); }, this);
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
      this.stepZoom(-Math.sign(wheel), p);
      wheel = 0;
    });
  }

  /** Đưa một tầng vào giữa khung nhìn. */
  showFloor(level: number): void {
    this.center = { x: BUILDING_X + BUILDING_W / 2, y: laneY(level) - ROOM_H / 2 };
    this.applyCamera();
  }

  select(slot: SlotRef | null): void {
    this.selected = slot;
    this.frame.clear();
    const floor = slot && this.property.floors.find((f) => f.level === slot.floorLevel);
    if (slot && floor) {
      const r = refRect(floor, slot.slotIndex);
      this.frame.lineStyle(2, 0xffe08a).strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
    this.hooks.onSelect(floor ? slot : null);
  }
}

