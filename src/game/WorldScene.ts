import Phaser from 'phaser';
import { time } from '../data';
import type { Session } from '../session';
import { BUILDING_NAMES, roomNumber, type Building, type GameState, type Property, type Room, type Side } from '../sim/state';
import { createPeopleAnims, createPixelText, cutLoads, levelTexture, personKey, pixelTextWidth, preloadAll, stripOf, type Manifest, type Spot } from './assets';
import { mix } from './daylight';
import {
  ALL_IN,
  BAY_W, BUILDING_W, BUILDING_X, CURB_Y, DEPTH, ELEVATOR_W, GATE_X, IN_HOUSE, LANE_H, LOT_SIGN_Y, ROOF_H, ROOM_H, SIDE_WALL_W, SLAB_H, SPAN, SPANS, STAIR_W, YARD_BACK, YARD_FRONT,
  alleys, amenityAt, amenitySpots, clampScroll, defaultZoom, depthAt, isShop, laneY, lotAt, lotSigns, nextZoom, refRect, slotAt, slotRect, streetEnds, topOf, worldBounds, yardEnds, type SlotRef,
} from './layout';
import { goodsOf, type Goods, type RoomRef } from './Haulage';
import { STALL_FEET, Town } from './Town';
import { Weather } from './Weather';

/** Mép trái các xe hàng trên vỉa hè. */
const STALLS = { bread: 660, juice: 268, tea: 1052 };
/** Xe để trong nhà xe của từng toà: loại xe và ô để. Ô chẵn bị cột nhà che. */
const BIKES: Record<Side, readonly (readonly [string, number])[]> = {
  giua: [['do', 1], ['kem', 3], ['den', 5], ['xanh', 9]],
  trai: [['xanh', 1], ['den', 5], ['do', 7], ['kem', 11]],
  phai: [['kem', 3], ['do', 5], ['xanh', 7], ['den', 11]],
};
/** Nhà xe có 7 đèn, khớp với hình tang-tret. */
const GARAGE_LAMPS = 7;
/** Xe người ngoài gửi, đầy dần theo cấp bãi xe: loại xe, ô để, chân xe. */
const PARKED = [['do', 7, -30], ['kem', 0, -62], ['xanh', 2, -62], ['den', 9, -62], ['do', 4, -62], ['kem', 6, -62], ['xanh', 8, -62], ['den', 10, -62], ['do', 1, -62], ['kem', 11, -62], ['den', 3, -62], ['xanh', 7, -62]] as const;
/** Từng cấp bãi xe có mấy xe gửi. */
const PARKED_AT = [0, 3, 7, 12];
/** Người trông quán. */
const SHOPKEEPERS: Record<string, string> = { 'quan-an': 'coBaVang', 'tap-hoa': 'coHangXen', 'giat-ui': 'chiCongNhan', 'bai-xe': 'anhXeOm' };
/** Khách ăn quán, ngồi theo thứ tự ghế. */
const DINERS = ['chuPolo', 'anhThun', 'coJean', 'namCaro'];
/** Chỗ nằm, chỗ ngồi chỉ dùng được khi đợt đồ này đã vào phòng, xem `bring` ở art/ve/phong.ts. */
const SPOT_LOAD: Partial<Record<Spot['do'], number>> = { sleep: 1, baby: 1, desk: 2, study: 3, sofa: 3 };
const SKY_BANDS = 14;
const DRAG_THRESHOLD = 6;
/** Bảng thông tin phòng nằm bên trái, rộng bấy nhiêu điểm màn hình. */
const CARD_W = 348;
/** Đèn đường sáng quá mức này là chạng vạng, khách bắt đầu về giường. Đêm chỉ dài vài giây nên phải đi sớm. */
const NIGHT = 0.35;
/** Một ngày trên màn hình dài một tháng trong game. Nhanh hơn mức này thì ngày thôi ngắn lại, để trời khỏi chớp tắt liên tục. */
const FASTEST_DAY = 4;

export interface WorldEvents {
  onSelect(slot: SlotRef | null): void;
  onZoom(zoom: number): void;
  /** Bấm vào một người. */
  onPerson(id: number): void;
  /** Bấm vào biển trên lô đất trống. */
  onLot(side: Side): void;
  /** Bấm vào hàng quán, mặt bằng trống, bãi xe hoặc sân chơi. */
  onAmenity(): void;
  /** Đang tải hình, từ 0 đến 1. */
  onLoading(share: number): void;
  /** Cảnh đã dựng xong. */
  onReady(): void;
  /** Sấm vừa chớp lúc trời bão. */
  onThunder(): void;
}

export class WorldScene extends Phaser.Scene {
  /** Mọi thứ dựng lại khi khu trọ đổi: sân, hàng rào, các toà nhà. */
  private built: Phaser.GameObjects.GameObject[] = [];
  /** Số phòng, chỉ hiện khi đủ gần để đọc. */
  private labels: Phaser.GameObjects.Image[] = [];
  private builtKey = '';
  /** Ván và khu trọ đang hiện. Đổi sang chỗ khác thì người trong xóm đứng sẵn vào chỗ, không đi bộ từ ngoài vào. */
  private shown: { state: GameState | null; propertyId: number } = { state: null, propertyId: 0 };
  private signName = '';
  private sign!: Phaser.GameObjects.Image;
  private signArea = { x: 0, y: 0, w: 0, h: 0 };
  private sky!: Phaser.GameObjects.Graphics;
  private night!: Phaser.GameObjects.Rectangle;
  /** Đèn đường, đèn nhà xe và đèn quán, sáng dần khi trời tối. */
  private lamps: Phaser.GameObjects.Image[] = [];
  private clouds: Phaser.GameObjects.Image[] = [];
  private weather!: Weather;
  private town!: Town;
  /** Chỉ có sau `create`. Hộp thoại mở được trước khi hình tải xong, nên các hàm gọi từ ngoài phải xem đã có chưa. */
  private frame?: Phaser.GameObjects.Graphics;
  private selected: SlotRef | null = null;
  private lastSkyTint = -1;
  /** Giờ trong ngày để chiếu sáng, từ 0 đến 1. */
  private day = 0;
  private dark = false;
  private lastUpdate = performance.now();
  private center = { x: 0, y: 0 };

  constructor(
    private session: Session,
    private manifest: Manifest,
    private hooks: WorldEvents,
  ) {
    super('world');
  }

  /** Trên màn hình đang là ban đêm. */
  get isNight(): boolean {
    return this.dark;
  }

  private get property(): Property {
    return this.session.property;
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.PROGRESS, (share: number) => this.hooks.onLoading(share));
    preloadAll(this, this.manifest);
  }

  create(): void {
    this.createEffects();
    this.createScenery();
    this.weather = new Weather(this, this.manifest, () => this.session.state, () => this.property, () => this.hooks.onThunder());
    this.createPeople();
    this.frame = this.add.graphics().setDepth(DEPTH.select);
    this.syncProperty();
    this.day = ((this.session.state.week % time.weeksPerMonth) + this.session.weekProgress) / time.weeksPerMonth;
    this.syncDaylight(0);

    const camera = this.cameras.main;
    camera.setOrigin(0, 0);
    camera.setBackgroundColor(0x7b6048);
    const zoom = defaultZoom(this.scale.width);
    this.lookAtGate(zoom);
    this.setZoom(zoom);
    this.scale.on(Phaser.Scale.Events.RESIZE, () => this.applyCamera());
    this.setupInput();
    const off = this.session.onChange(() => this.syncProperty());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
    this.hooks.onReady();
  }

  /** Khung nhìn lúc mới vào một khu trọ. */
  private lookAtGate(zoom: number): void {
    const viewW = this.scale.width / zoom;
    const viewH = this.scale.height / zoom;
    // Màn hình rộng thì thấy từ cổng, hẹp thì bắt đầu ở toà nhà. Trần tầng 2 nằm ngay dưới thanh trên cùng;
    // nếu vỉa hè còn bị cắt thì hạ khung xuống thêm chút, chấp nhận khuất phần tường sát trần.
    const ceiling = laneY(2) - ROOM_H - 76 / zoom;
    const top = Phaser.Math.Clamp(CURB_Y + 8 - viewH, ceiling, ceiling + 26);
    this.center = { x: (viewW > 700 ? 60 : BUILDING_X.giua - 20) + viewW / 2, y: top + viewH / 2 };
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
    const { speed: wind, tint } = this.weather.clouds;
    if (!paused) {
      const ms = Math.min(delta, 100), { speed } = this.session;
      this.town.update(ms, speed);
      this.day = (this.day + (ms * Math.min(speed, FASTEST_DAY)) / (time.secondsPerWeek * time.weeksPerMonth * 1000)) % 1;
      this.weather.update(ms);
      for (const cloud of this.clouds) {
        cloud.x += (cloud.getData('speed') as number) * wind * (ms / 1000);
        if (cloud.x > 4000) cloud.x = -3000;
      }
    }
    for (const cloud of this.clouds) cloud.setTint(tint);
    this.syncDaylight(paused ? 0 : Math.min(delta, 100));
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
    g.generateTexture('quang-den', 144, 168).clear();
    g.fillStyle(0xffffff, 0.75).fillRect(2, 0, 2, 2).fillRect(0, 2, 4, 2).fillRect(2, 4, 4, 2).fillRect(4, 6, 2, 2).fillRect(2, 8, 2, 2);
    g.generateTexture('hoi-nuoc', 6, 10).destroy();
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

  /** Đặt vật có chân chạm đất ở `foot`; `below` là phần hình nằm dưới chân (bóng, gờ). */
  private stand(key: string, x: number, foot: number, below = 2): Phaser.GameObjects.Image {
    return this.place(key, x, foot - this.info(key).h + below, DEPTH.ground + foot);
  }

  /** Lát hình nối tiếp nhau từ `from` tới `to`, tấm cuối bị cắt cho vừa. */
  private tile(key: string, from: number, to: number, y: number, depth: number): Phaser.GameObjects.Image[] {
    const row: Phaser.GameObjects.Image[] = [];
    const { w, h } = this.info(key);
    for (let x = from; x < to; x += w) {
      const image = this.place(key, x, y, depth);
      row.push(image);
      if (x + w > to) image.setCrop(0, 0, (to - x) * this.manifest.density, h * this.manifest.density);
    }
    return row;
  }

  private createScenery(): void {
    this.sky = this.add.graphics().setDepth(DEPTH.sky);
    for (const [x, y, speed] of [[-300, -430, 3], [180, -520, 5], [640, -400, 4], [1100, -560, 3], [1600, -450, 5], [-1300, -500, 4], [2500, -540, 3]] as const) {
      this.clouds.push(this.place('may', x, y, DEPTH.sky).setData('speed', speed));
    }
    const [left, right] = [-3072, 4096];
    this.tile('pho-xa', left, right, YARD_BACK - this.info('pho-xa').h, DEPTH.far);
    this.tile('co', left, right, YARD_BACK, DEPTH.land);
    this.tile('duong', left, right, YARD_FRONT, DEPTH.land);

    const stand = this.stand.bind(this);
    const front = YARD_FRONT - 1;
    const gate = this.info('cong');
    stand('cong', GATE_X, front);
    stand('cay', 2, -50, 12);
    stand('bon-hoa', 196, YARD_BACK + 12);
    stand('bon-hoa', 268, YARD_BACK + 12);
    stand('xe-dap', 268, -46, 4);
    stand('xe-banh-mi', STALLS.bread, STALL_FEET, 4);
    stand('xe-nuoc-mia', STALLS.juice, STALL_FEET, 4);
    stand('quan-tra-da', STALLS.tea, STALL_FEET, 3);

    const sign = this.info('cong').sign;
    if (!sign) throw new Error('Hình cổng thiếu vùng chữ');
    this.sign = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(DEPTH.ground + front + 0.1);
    this.signArea = { ...sign, x: sign.x + GATE_X, y: sign.y + front - gate.h + 2 };

    this.night = this.add.rectangle(left, -4600, right - left, 4900, 0xffffff).setOrigin(0, 0).setDepth(DEPTH.night);
    this.night.setBlendMode(Phaser.BlendModes.MULTIPLY);
  }

  private lamp(x: number, y: number, h: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'quang-den').setOrigin(0.5, 0).setDisplaySize(72, h).setDepth(DEPTH.light).setBlendMode(Phaser.BlendModes.ADD);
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
    cutLoads(this, this.manifest);
    this.createSellers();
    this.town = new Town(this, this.manifest, () => this.session.state, () => this.property, (side, level, slot) => this.doorX(side, level, slot), (side, level, slot) => this.roomSpots(side, level, slot), () => this.dark, [STALLS.bread + 40, STALLS.juice + 36, STALLS.tea + 56], this.weather.outdoors, (side, level, slot, goods) => this.goodsDoor(side, level, slot, goods), () => this.syncProperty());
  }

  /** Giữa cửa của một phòng đã xây. */
  private doorX(side: Side, level: number, slot: number | 'bay'): number | null {
    const floor = this.floorAt(side, level);
    if (slot === 'bay') return floor ? BUILDING_X[side] + (BAY_W + STAIR_W) / 2 : null;
    const room = floor?.slots[slot];
    if (!floor || !room) return null;
    const { x, w } = slotRect(side, floor, slot);
    return x + (this.info(this.roomArt(room, 'phong')).door ?? w / 2);
  }

  /** Mép trái và các chỗ sinh hoạt của một phòng, hoặc của khu giặt chung. */
  private roomSpots(side: Side, level: number, slot: number | 'bay'): { x: number; spots: readonly Spot[] } | null {
    const floor = this.floorAt(side, level);
    if (!floor) return null;
    if (slot === 'bay') return { x: BUILDING_X[side], spots: floor.laundryLevel === null ? [] : this.info(levelTexture(this.manifest, 'giat-phoi', floor.laundryLevel)).spots ?? [] };
    const room = floor.slots[slot];
    if (!room) return null;
    const { x } = slotRect(side, floor, slot), loads = this.town.loads({ side, level, slot }) ?? ALL_IN;
    return { x, spots: [...(this.info(this.roomArt(room, 'phong')).spots ?? []).map((spot) => (loads < (SPOT_LOAD[spot.do] ?? 0) && !spot.spare ? { ...spot, waiting: true } : spot)), ...this.goods(side, level, slot).flatMap((goods) => (this.info(this.goodsTexture(room, goods)).spots ?? []).map((spot) => ({ ...spot, goods: goods.id })))] };
  }

  /** Đồ của con đang thấy trong một phòng. */
  private goods(side: Side, level: number, slot: number): Goods[] {
    const contract = this.floorAt(side, level)?.slots[slot]?.contract;
    return contract ? this.town.visible({ side, level, slot }, goodsOf(this.session.state, contract)) : [];
  }

  private goodsTexture({ size, level }: Room, { art }: Goods): string {
    return levelTexture(this.manifest, `${art}-${size}`, level);
  }

  /** Lối vào phòng ngủ đặt món đồ, kể cả khi đồ chưa hiện ra. */
  private goodsDoor(side: Side, level: number, slot: number, id: string): readonly [number, number] | null {
    const room = this.floorAt(side, level)?.slots[slot], goods = room?.contract && goodsOf(this.session.state, room.contract).find((one) => one.id === id);
    return room && goods ? this.info(this.goodsTexture(room, goods)).spots?.[0]?.via ?? null : null;
  }

  private floorAt(side: Side, level: number) {
    return this.property.buildings.find((b) => b.side === side)?.floors.find((f) => f.level === level);
  }

  // ---- Toà nhà --------------------------------------------------------------

  /** Vẽ lại toà nhà khi cấu trúc đổi, và biển tên khi tên đổi. */
  private syncProperty(): void {
    const property = this.property, { state } = this.session;
    const elsewhere = this.shown.state === state && this.shown.propertyId !== property.id, settled = elsewhere || this.shown.state !== state;
    this.shown = { state, propertyId: property.id };
    if (elsewhere) this.selected = null;
    this.town.watch(settled);
    const key = JSON.stringify([property.id, property.amenities, property.buildings.map(({ side, hasElevator, floors }) =>
      [side, hasElevator, floors.map((floor) => [floor.level, floor.type, floor.laundryLevel, floor.slots.map((room, i) => room && [room.size, room.level, room.contract !== null, this.town.loads({ side, level: floor.level, slot: i }), this.goods(side, floor.level, i).map(({ art }) => art)])])])]);
    if (key !== this.builtKey) {
      this.builtKey = key;
      this.drawProperty(property);
      this.select(this.selected);
    }
    if (elsewhere) { this.lookAtGate(this.zoom); this.applyCamera(); }
    this.weather.sync(settled);
    this.town.sync(settled);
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

  private drawProperty(property: Property): void {
    for (const part of [...this.built, ...this.lamps]) part.destroy();
    this.built = [];
    this.labels = [];
    this.lamps = [];
    this.drawYard(property);
    for (const building of property.buildings) this.drawBuilding(property, building);
    this.drawAmenities(property);
    this.applyFilter();
  }

  /** Sân, tường rào và cây ở hai đầu, dài ngắn theo số lô đất đã mua. */
  private drawYard(property: Property): void {
    const pole = this.info('cot-dien'), poleFoot = YARD_BACK + 10, poles: number[] = [];
    for (let x = yardEnds(property).left - 458; x + 240 > worldBounds(property).x; x -= 240) poles.push(x);
    const bulb = pole.lamp;
    // Đèn của cột đứng sau quán bị mái che, chỉ cột ngoài dãy quán mới rọi xuống đường
    if (bulb) for (const x of poles.filter((x) => x < streetEnds(property).left)) this.lamps.push(this.lamp(x + bulb[0], poleFoot - pole.h + 3 + bulb[1], YARD_FRONT - poleFoot + pole.h - bulb[1]));
    const { left, right } = yardEnds(property), { left: far } = streetEnds(property), front = YARD_FRONT - 1, wall = this.info('tuong-rao'), fence = this.info('hang-rao'), gate = this.info('cong');
    this.built.push(
      ...this.tile('san', left, right, YARD_BACK, DEPTH.land),
      ...this.tile('tuong-rao', left, right, YARD_BACK - wall.h, DEPTH.land),
      // Dãy quán: tường sau liền với khu trọ, hẻm giữa các căn, tường hông ngăn với sân
      ...this.tile('tuong-rao', far, left, YARD_BACK - wall.h, DEPTH.land + 0.33),
      ...alleys(property).map(({ key, x }) => this.place(key, x, YARD_BACK - wall.h, DEPTH.land + 0.35)),
      ...[far - SIDE_WALL_W + 1, left - SIDE_WALL_W + 1, right - 1].map((x) => this.place('tuong-hong', x, YARD_BACK - wall.h, DEPTH.land + 0.8)),
      // Hàng rào chạy hết mặt tiền khu trọ, chỉ chừa cổng
      ...this.tile('hang-rao', left, GATE_X, front - fence.h, DEPTH.ground + front),
      ...this.tile('hang-rao', GATE_X + gate.w, right, front - fence.h, DEPTH.ground + front),
      // Đường dây điện chạy sau lưng dãy quán, kéo ra hết tầm nhìn
      ...poles.map((x, i) => this.stand(i ? 'cot-dien' : 'cot-dien-cuoi', x, poleFoot, 3).setDepth(DEPTH.land + 0.3)),
      this.stand('cay-phuong', right - 164, -44, 8),
      ...property.buildings.filter(({ side }) => side === 'phai' || (side === 'giua' && !property.amenities['san-choi'])).map(({ side }) => this.stand('bon-hoa', BUILDING_X[side] + BUILDING_W + 14, 8)),
      ...lotSigns(property).map(({ x }) => this.stand('bien-dat', x, LOT_SIGN_Y, 3)),
    );
  }

  private drawBuilding(property: Property, { side, floors, hasElevator }: Building): void {
    const x0 = BUILDING_X[side], rooms = x0 + BAY_W;
    const put = (key: string, x: number, y: number, layer: number = IN_HOUSE.room) => {
      const image = this.place(key, x, y, DEPTH.ground + layer);
      this.built.push(image);
      return image;
    };
    /** Chữ nằm giữa đoạn từ `x`, dài `w`, trên mặt tấm sàn ở `y`. */
    const write = (id: string, label: string, x: number, w: number, y: number) => {
      const text = put(createPixelText(this, `chu:${id}:${label}`, label, '#6b3a24'), 0, y, IN_HOUSE.label);
      text.x = x + Math.round(w / 2 - text.displayWidth / 2);
      this.labels.push(text);
    };
    const rail = this.info('lan-can'), top = topOf(floors.length);

    put('dau-tang-tret', x0, -ROOM_H);
    put('tang-tret', rooms, -ROOM_H);
    for (let i = 0; i <= SPANS; i++) put('cot-nha', rooms + i * SPAN, -ROOM_H, IN_HOUSE.rail);
    for (let i = 0; i < GARAGE_LAMPS; i++) this.lamps.push(this.lamp(rooms + 85 + i * 116, -ROOM_H + 11, 120));
    const bike = (dye: string, slot: number, foot: number) => this.built.push(this.stand(`xe-may-${dye}`, rooms + 119 + slot * 58, foot, 4).setDepth(DEPTH.ground + IN_HOUSE.people + foot * 1e-5));
    for (const [dye, slot] of BIKES[side]) bike(dye, slot, -30);
    if (side === 'giua') for (const [dye, slot, foot] of PARKED.slice(0, PARKED_AT[property.amenities['bai-xe'] ?? 0])) bike(dye, slot, foot);
    if (property.buildings.length > 1) write('toa', BUILDING_NAMES[side].name, x0 + STAIR_W, BAY_W - STAIR_W, -ROOM_H - SLAB_H);
    for (const floor of floors) {
      const lane = laneY(floor.level);
      put(floor.laundryLevel === null ? 'sanh' : levelTexture(this.manifest, 'giat-phoi', floor.laundryLevel), x0, lane - ROOM_H);
      put('hanh-lang', x0, lane);
      // Từ ô đầu tầng dưới lên tới mép hành lang tầng này
      put('cau-thang', x0 + 2, lane + LANE_H - 2, IN_HOUSE.stairs);
      put('lan-can', x0, lane + LANE_H - rail.h, IN_HOUSE.rail);
      floor.slots.forEach((room, i) => {
        const r = slotRect(side, floor, i);
        if (room) this.furnish(room, { side, level: floor.level, slot: i }, r, put);
        else put(`o-trong-${r.w}`, r.x, r.y);
        if (room) for (const goods of this.goods(side, floor.level, i)) {
          const art = this.goodsTexture(room, goods), [dx, dy] = this.info(art).at ?? [0, 0];
          put(art, r.x + dx, r.y + dy, IN_HOUSE.room + 0.001);
        }
        write('phong', roomNumber(side, floor.level, i), r.x, r.w, lane + LANE_H);
      });
    }
    put('mai', x0 - (this.info('mai').w - BUILDING_W) / 2, top - ROOF_H);
    if (hasElevator) {
      const x = x0 - ELEVATOR_W, cap = this.info('thang-may-noc'), landing = this.info('thang-may-lan-can');
      put('thang-may-tret', x, -ROOM_H);
      for (const { level } of floors) {
        put('thang-may', x, laneY(level) - ROOM_H);
        put('thang-may-lan-can', x, laneY(level) + LANE_H - landing.h, IN_HOUSE.rail);
      }
      put('thang-may-noc', x - (cap.w - ELEVATOR_W) / 2, top - cap.h, IN_HOUSE.stairs);
    }
  }

  /** Dãy quán ngoài hàng rào, bãi xe và sân chơi, kèm người trông và khách ngồi. Chưa mở quán thì hiện mặt bằng trống. */
  private drawAmenities(property: Property): void {
    const { amenities } = property;
    const people = (name: string, pose: string, x: number, y: number, left: boolean) => {
      const { key, strip } = stripOf(this.manifest, name);
      this.built.push(this.add.sprite(x, y, key).setOrigin(strip.anchor[0] / strip.frameW, strip.anchor[1] / strip.frameH)
        .setScale(1 / this.manifest.density).setFlipX(left).setDepth(depthAt(x, y)).play(`${personKey(name)}:${pose}`));
    };
    for (const [id, { x, y, w, h }] of Object.entries(amenitySpots(property))) {
      const level = amenities[id] ?? 0, outside = isShop(id);
      if (!level && !outside) continue;
      const key = `tien-ich-${id}-${level}`, { shop = {} } = this.info(key);
      // Quán nằm trên mặt đất, trước lớp mưa phía sau và dưới mọi người
      this.built.push(this.place(key, x, y, outside ? DEPTH.land + 0.7 : DEPTH.ground + (id === 'bai-xe' ? IN_HOUSE.room + 0.005 : y + h - 4)));
      if (level && outside) for (let k = w > 200 ? 0.27 : 0.5; k < 1; k += 0.46) this.lamps.push(this.lamp(x + w * k, -ROOM_H + 11, 120));
      const keeper = SHOPKEEPERS[id];
      if (keeper && shop.seller) people(keeper, 'idle', x + shop.seller[0], y + shop.seller[1], true);
      shop.seats?.forEach(([dx, dy, facing], i) => people(DINERS[i % DINERS.length]!, 'sit', x + dx, y + dy, facing < 0));
    }
  }

  private roomArt({ size, level }: Room, prefix: string): string {
    return levelTexture(this.manifest, `${prefix}-${size}`, level);
  }

  /** Phòng đủ đồ là một hình. Phòng trống thêm tấm biển, phòng đang dọn thì chồng từng đợt đồ đã khuân vào. */
  private furnish(room: Room, ref: RoomRef, { x, y }: { x: number; y: number }, put: (key: string, x: number, y: number, layer?: number) => Phaser.GameObjects.Image): void {
    const moving = this.town.loads(ref), loads = moving ?? (room.contract ? ALL_IN : 0);
    if (loads === ALL_IN) return void put(this.roomArt(room, 'phong'), x, y);
    put(this.roomArt(room, 'phong-trong'), x, y);
    const sign = this.roomArt(room, 'cho-thue'), [dx, dy] = this.info(sign).at ?? [0, 0];
    if (moving === null) put(sign, x + dx, y + dy, IN_HOUSE.room + 0.0005);
    const stack = this.roomArt(room, 'do-dac');
    this.info(stack).loads?.slice(0, loads).forEach(({ at }, i) => put(stack, x + at[0], y + at[1], IN_HOUSE.room + 0.0005 + i * 1e-5).setFrame(`${i}`));
  }

  // ---- Ánh sáng -------------------------------------------------------------

  private syncDaylight(ms: number): void {
    const light = this.weather.light(this.day, ms);
    this.dark = light.lamp > NIGHT;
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
    if (!this.frame) return;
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
    if (!this.frame) return;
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
        const x = scrollX + p.x / this.zoom, y = scrollY + p.y / this.zoom, lot = lotAt(this.property, x, y), person = this.town.personAt(x, y);
        this.select(slotAt(this.property, x, y));
        if (person !== null) this.hooks.onPerson(person);
        else if (lot) this.hooks.onLot(lot);
        else if (amenityAt(this.property, x, y)) this.hooks.onAmenity();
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

  /** Đưa một tầng vào giữa khung nhìn. Tầng 1 là tầng trệt. */
  showFloor(side: Side, level: number): void {
    this.center = { x: BUILDING_X[side] + BUILDING_W / 2, y: laneY(level) - ROOM_H / 2 };
    this.applyCamera();
  }

  /** Đưa một tiện ích vào giữa khung nhìn. */
  showAmenity(id: string): void {
    const { x, y, w, h } = amenitySpots(this.property)[id]!;
    this.center = { x: x + w / 2, y: y + h / 2 };
    this.applyCamera();
  }

  /** Chọn một phòng và đưa nó vào giữa phần màn hình không bị bảng thông tin che. */
  showRoom(slot: SlotRef & { slotIndex: number }): void {
    const floor = this.floorAt(slot.side, slot.floorLevel);
    if (!floor) return;
    const r = slotRect(slot.side, floor, slot.slotIndex), covered = this.scale.width > 860 ? CARD_W : 0;
    this.center = { x: r.x + r.w / 2 - covered / 2 / this.zoom, y: r.y + r.h / 2 };
    this.applyCamera();
    this.select(slot);
  }

  /** Toà có ô đang chọn. */
  get selectedSide(): Side | null {
    return this.selected?.side ?? null;
  }

  select(slot: SlotRef | null): void {
    if (!this.frame) return;
    this.selected = slot;
    this.frame.clear();
    const floor = slot && this.floorAt(slot.side, slot.floorLevel);
    if (slot && floor) {
      const r = refRect(slot.side, floor, slot.slotIndex);
      this.frame.lineStyle(2, 0xffe08a).strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
    this.hooks.onSelect(floor ? slot : null);
  }
}

