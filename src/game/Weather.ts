import Phaser from 'phaser';
import type { SceneId } from '../data';
import { hasScene } from '../sim/events';
import { findRoom, type GameState, type Property } from '../sim/state';
import { isTet, seasonOf, weatherOf } from '../sim/weather';
import type { Manifest } from './assets';
import type { Daylight } from './daylight';
import { daylightAt, mix } from './daylight';
import { BAY_W, BUILDING_W, BUILDING_X, COLUMN_W, DEPTH, GATE_WAY, GATE_X, IN_HOUSE, ROAD_BOTTOM, ROOM_H, ROOMS_W, SPAN, SPANS, YARD_BACK, YARD_FRONT, slotRect, streetEnds, yardEnds } from './layout';
import { Walker } from './Walker';

/** Điều người ngoài trời cần biết để che ô hay lội nước. */
export interface Outdoors {
  rain: boolean;
  storm: boolean;
  flood: boolean;
  roadwork: boolean;
  /** Mấy tuần giữa Tết, nhiều phòng về quê. */
  away: boolean;
}

/** Hình mưa vuông cạnh luỹ thừa của 2 để `tileSprite` không nhoè. */
const RAIN_TILE = 256;
/** Mưa vừa, mưa to, bão: số hạt trên một tấm, độ dài, độ nghiêng (gió) và tốc độ rơi. Độ nghiêng nhân cạnh tấm phải ra số chẵn tấm. */
const RAINS = [
  { drops: 60, length: 9, slant: 0, speed: 420, alpha: 0.55 },
  { drops: 130, length: 13, slant: 0.25, speed: 560, alpha: 0.65 },
  { drops: 190, length: 17, slant: 0.5, speed: 700, alpha: 0.7 },
] as const;
const WATER = 0x8fa9a0;
const OVERCAST: Daylight = { tint: 0xc3cbd6, skyTop: 0x7d8b9b, skyBottom: 0xb3bec4, lamp: 0 };
/** Mỗi kiểu trời phủ thêm một sắc lên cảnh. */
const TINTS: Partial<Record<Property['weather'], number>> = { nong: 0xfff0cf, ret: 0xd9e5f7, nom: 0xe8eeea };
/** Trời đổi dần trong chừng ấy mili giây. */
const FADE_MS = 2500;
const FLASH_MS = 160;

/** Mưa, ngập, Tết và đồ vật của sự kiện. Chỉ để ngắm, đọc `state` chứ không ghi. */
export class Weather {
  readonly outdoors: Outdoors = { rain: false, storm: false, flood: false, roadwork: false, away: false };
  private rain: Phaser.GameObjects.TileSprite[];
  /** Phần đang thấy của từng mức mưa, 0 đến 1. */
  private shown = [0, 0, 0];
  private gloom = 0;
  private tint = 0xffffff;
  private flash = 0;
  private nextFlash = 6000;
  private parts: Phaser.GameObjects.GameObject[] = [];
  private waves: Phaser.GameObjects.TileSprite | null = null;
  private marks: Phaser.GameObjects.Image[] = [];
  private cat: Walker | null = null;
  private partsKey = '';
  private calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private scene: Phaser.Scene, private manifest: Manifest, private state: () => GameState, private viewed: () => Property, private onThunder: () => void) {
    this.createTextures();
    // Lớp sau rơi ngoài trời phía sau nhà, lớp trước rơi trên sân và đường. Trong nhà không có mưa.
    this.rain = RAINS.flatMap((_, i) => [
      this.sheet(`mua-${i}`, -3072, -4600, 7168, 4600 + ROAD_BOTTOM, DEPTH.land + 0.6),
      this.sheet(`mua-${i}`, -3072, 2, 7168, ROAD_BOTTOM - 2, DEPTH.night - 1),
    ]);
  }

  private get property(): Property {
    return this.viewed();
  }

  /** Mây trôi nhanh gấp mấy lần và ngả màu gì. */
  get clouds(): { speed: number; tint: number } {
    return { speed: 1 + this.gloom * 5, tint: mix(0xffffff, 0x98a3af, this.gloom) };
  }

  update(ms: number): void {
    const { rain } = weatherOf(this.property), k = Math.min(1, ms / FADE_MS);
    RAINS.forEach(({ slant, speed, alpha }, i) => {
      const goal = rain === i + 1 ? 1 : 0;
      this.shown[i] = this.shown[i]! + Phaser.Math.Clamp(goal - this.shown[i]!, -k, k);
      for (const [layer, sprite] of [this.rain[i * 2]!, this.rain[i * 2 + 1]!].entries()) {
        sprite.setVisible(this.shown[i]! > 0).setAlpha(this.shown[i]! * alpha * (layer ? 1 : 0.7));
        const fall = (speed * (layer ? 1.15 : 1) * ms) / 1000;
        sprite.tilePositionY = (sprite.tilePositionY - fall) % RAIN_TILE;
        sprite.tilePositionX = (sprite.tilePositionX + fall * slant) % RAIN_TILE;
      }
    });
    if (this.waves) this.waves.tilePositionX += ms * 0.008;
    this.flash = Math.max(0, this.flash - ms);
    this.nextFlash -= ms;
    if (this.nextFlash <= 0) {
      this.nextFlash = Phaser.Math.Between(5000, 11_000);
      if (this.outdoors.storm) {
        if (!this.calm) this.flash = FLASH_MS;
        this.onThunder();
      }
    }
    if (this.cat) {
      this.cat.update(ms);
      if (this.cat.free) {
        const { left, right } = yardEnds(this.property);
        // Trời mưa thì mèo nằm dưới mái nhà xe
        const x = Phaser.Math.Between(left + 40, right - 60), dry = this.outdoors.rain || this.outdoors.flood;
        this.cat.go([{ x: dry ? Phaser.Math.Clamp(x, BUILDING_X.giua + BAY_W + 20, BUILDING_X.giua + BUILDING_W - 20) : x, y: dry ? -8 : Phaser.Math.Between(8, 24), zone: 'yard' }]);
        this.cat.waitMs = Phaser.Math.Between(4000, 12_000);
      }
    }
  }

  /** Trời, ánh sáng sau khi tính thời tiết. `day` là phần đã qua của ngày trên màn hình. */
  light(day: number, ms: number): Daylight {
    const property = this.property, { cloud } = weatherOf(property), k = Math.min(1, ms / FADE_MS);
    this.gloom += Phaser.Math.Clamp(cloud - this.gloom, -k, k);
    this.tint = mix(this.tint, TINTS[property.weather] ?? 0xffffff, k);
    const dark = hasScene(property, 'cup-dien'), base = daylightAt(dark ? 0.8 : day), g = this.gloom * 0.85;
    // Mây che ban ngày thì xám, ban đêm vẫn là đêm
    const grey = g * (1 - base.lamp * 0.7);
    const spark = this.flash > 0 ? 0.55 : 0;
    return {
      tint: mix(multiply(mix(base.tint, OVERCAST.tint, grey), this.tint), 0xffffff, spark),
      skyTop: mix(mix(base.skyTop, OVERCAST.skyTop, grey), 0xe9eefc, spark),
      skyBottom: mix(mix(base.skyBottom, OVERCAST.skyBottom, grey), 0xe9eefc, spark),
      lamp: dark ? 0 : Math.max(base.lamp, this.gloom > 0.7 ? 0.35 : 0),
    };
  }

  /** Dựng lại đồ vật khi mùa, sự kiện hoặc toà nhà đổi. `settled` là vừa mở một ván: trời đổi ngay. */
  sync(settled: boolean): void {
    const state = this.state(), property = this.property, { rain, cloud } = weatherOf(property), on = (id: SceneId) => hasScene(property, id);
    const tet = isTet(state.week), dark = on('cup-dien');
    Object.assign(this.outdoors, { rain: rain > 0, storm: rain === 3, flood: on('ngap'), roadwork: on('lam-duong'), away: tet && isTet(state.week - 1) && isTet(state.week + 1) });
    if (settled) {
      this.shown = RAINS.map((_, i) => (rain === i + 1 ? 1 : 0));
      this.gloom = cloud;
      this.tint = TINTS[property.weather] ?? 0xffffff;
      this.update(0);
    }
    this.syncMarks(state);
    const candles = dark ? property.buildings.flatMap(({ side, floors }) => floors.flatMap((floor) => floor.slots.flatMap((room, i) => (room?.contract ? [slotRect(side, floor, i)] : [])))) : [];
    const key = JSON.stringify([property.id, tet && seasonOf(property, state.week).id, this.outdoors.flood, this.outdoors.roadwork, on('meo'), property.buildings.map(({ side }) => side), candles]);
    if (key === this.partsKey && !settled) return;
    this.partsKey = key;
    for (const part of this.parts) part.destroy();
    this.parts = [];
    this.waves = null;
    if (this.outdoors.flood) this.flood(property);
    if (this.outdoors.roadwork) {
      this.stand('ho-dao', GATE_X + 18, YARD_FRONT + 62, 4);
      for (const x of [GATE_X - 48, GATE_X + 176]) this.stand('rao-chan', x, YARD_FRONT + 66, 2);
      for (const x of [GATE_X - 70, GATE_X + 60, GATE_X + 120, GATE_X + 240]) this.stand('coc-tieu', x, YARD_FRONT + 74, 2);
    }
    if (tet) this.decorate(property);
    for (const { x, y, w, h } of candles) this.parts.push(this.scene.add.image(x + w / 2, y + h - 74, 'quang-nen').setDepth(DEPTH.light).setBlendMode(Phaser.BlendModes.ADD));
    if (on('meo') !== (this.cat !== null)) {
      this.cat?.destroy();
      this.cat = on('meo') ? new Walker(this.scene, this.manifest, 'meo', GATE_WAY + 60, 16, 0.8) : null;
    }
  }

  // ---- Đồ vật ---------------------------------------------------------------

  /** Dấu chấm than trên phòng, hoặc trên cổng, nơi có chuyện đang chờ quyết định. */
  private syncMarks(state: GameState): void {
    for (const mark of this.marks) mark.destroy();
    this.marks = state.pending.map((pending) => {
      const spot = pending.roomId === null ? undefined : findRoom(state, pending.roomId), r = spot && slotRect(spot.building.side, spot.floor, spot.index);
      const [x, y] = r ? [r.x + r.w / 2, r.y + 40] : pending.side ? [BUILDING_X[pending.side] + BUILDING_W / 2, -ROOM_H + 50] : [GATE_WAY, -100];
      return this.scene.add.image(x, y, 'cham-than').setOrigin(0.5, 1).setScale(1 / this.manifest.density).setDepth(DEPTH.select);
    });
  }

  private stand(key: string, x: number, foot: number, below: number): void {
    const { h } = this.manifest.sprites[key]!;
    this.parts.push(this.scene.add.image(x, foot - h + below, key).setOrigin(0, 0).setScale(1 / this.manifest.density).setDepth(DEPTH.ground + foot));
  }

  /** Nước phủ sân, đường và nền nhà xe. Chân người lội nước do `Walker` lo. */
  private flood(property: Property): void {
    const { left, right } = yardEnds(property), pool = (x: number, y: number, w: number, h: number, depth: number) => this.parts.push(this.scene.add.rectangle(x, y, w, h, WATER, 0.72).setOrigin(0, 0).setDepth(depth));
    pool(-3072, YARD_FRONT, 7168, ROAD_BOTTOM - YARD_FRONT, DEPTH.land + 0.4);
    pool(left, YARD_BACK, right - left, YARD_FRONT - YARD_BACK, DEPTH.land + 0.4);
    for (const { side } of property.buildings) pool(BUILDING_X[side] + BAY_W, -46, ROOMS_W, 46, DEPTH.ground + IN_HOUSE.room + 0.01);
    const { left: street } = streetEnds(property);
    pool(street, -20, left - street - 10, YARD_FRONT + 20, DEPTH.land + 0.71);
    this.waves = this.sheet('song', -3072, 0, 7168, ROAD_BOTTOM, DEPTH.land + 0.5);
    this.parts.push(this.waves);
  }

  /** Tết: miền Bắc chơi đào, các miền khác chơi mai, nhà nào cũng có quất và lồng đèn. */
  private decorate(property: Property): void {
    const flower = seasonOf(property, 0).id === 'dong' ? 'chau-dao' : 'chau-mai';
    this.stand(flower, GATE_X - 50, YARD_FRONT - 8, 3);
    this.stand('chau-quat', GATE_X + 180, YARD_FRONT - 8, 3);
    for (const { side } of property.buildings) {
      const x = BUILDING_X[side] + BAY_W;
      // Đặt và treo ngay trước cột nhà, để không che xe
      const column = (i: number) => x + COLUMN_W / 2 + i * SPAN;
      this.stand('chau-quat', column(2), 10, 3);
      this.stand(flower, column(5), 10, 3);
      for (let i = 0; i <= SPANS; i++) this.parts.push(this.scene.add.image(column(i), -ROOM_H + 2, 'long-den').setOrigin(0.5, 0).setScale(1 / this.manifest.density).setDepth(DEPTH.ground + IN_HOUSE.rail + 0.001));
    }
  }

  private sheet(key: string, x: number, y: number, w: number, h: number, depth: number): Phaser.GameObjects.TileSprite {
    return this.scene.add.tileSprite(x, y, w, h, key).setOrigin(0, 0).setDepth(depth);
  }

  private createTextures(): void {
    const g = this.scene.make.graphics({}, false), rnd = new Phaser.Math.RandomDataGenerator(['mua']);
    RAINS.forEach(({ drops, length, slant }, n) => {
      g.clear();
      for (let i = 0; i < drops; i++) {
        const x0 = rnd.between(0, RAIN_TILE - 1), y0 = rnd.between(0, RAIN_TILE - 1);
        g.fillStyle(i % 3 ? 0xdfeaf2 : 0xb9cfdf);
        // Từng điểm một và vòng qua mép, để các tấm nối liền nhau
        for (let j = 0; j < length; j++) g.fillRect(Phaser.Math.Wrap(x0 - Math.round(j * slant), 0, RAIN_TILE), (y0 + j) % RAIN_TILE, 1, 1);
      }
      g.generateTexture(`mua-${n}`, RAIN_TILE, RAIN_TILE);
    });
    g.clear();
    for (let i = 0; i < 34; i++) {
      const w = rnd.between(5, 16), x = rnd.between(0, RAIN_TILE - 18), y = rnd.between(1, RAIN_TILE - 3);
      g.fillStyle(i % 2 ? 0xc3d6cf : 0x7d978f).fillRect(x, y, w, 1).fillRect(x + 2, y + 1, Math.max(2, w - 6), 1);
    }
    g.generateTexture('song', RAIN_TILE, RAIN_TILE).clear();
    // Vòng nước quanh chân người lội
    g.fillStyle(WATER).fillRect(2, 1, 20, 6).fillRect(0, 2, 24, 4);
    g.fillStyle(0xd3e2dc).fillRect(3, 1, 6, 1).fillRect(15, 1, 6, 1).fillRect(5, 6, 14, 1);
    g.generateTexture('gon-nuoc', 24, 8).clear();
    for (const [r, alpha] of [[46, 0.1], [32, 0.12], [18, 0.16]] as const) {
      g.fillStyle(0xffc46b, alpha);
      for (let y = -r; y < r; y += 4) { const w = Math.round(Math.sqrt(r * r - (y + 2) ** 2) / 2) * 2; g.fillRect(48 - w, 48 + y, w * 2, 4); }
    }
    g.generateTexture('quang-nen', 96, 96).destroy();
  }
}

/** Nhân hai màu với nhau. */
function multiply(a: number, b: number): number {
  const channel = (shift: number) => Math.round((((a >> shift) & 0xff) * ((b >> shift) & 0xff)) / 255) << shift;
  return channel(16) | channel(8) | channel(0);
}
