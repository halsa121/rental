import Phaser from 'phaser';
import type { Property } from '../sim/state';
import { stripOf, type Manifest } from './assets';
import { BUILDING_X, BUILDING_W, DEPTH, GATE_WAY, LANE_FEET, laneY, STAIR_X, YARD_FEET, YARD_FRONT, YARD_RIGHT } from './layout';
import { planRoute, type Doors, type Place } from './routes';
import { Walker } from './Walker';

/** Người trong xóm: ra vào phòng, lên xuống cầu thang, ra phố rồi về. */
const LOCALS = ['bacGai', 'coToc', 'namSinh', 'namHoodie', 'beGai'];
/** Khách qua đường. Nhóm hai người thì đi cạnh nhau. */
const PASSERS: readonly (readonly string[])[] = [
  ['chiVanPhong'], ['coVayVang'], ['namCaro'], ['congNhan'], ['ongCu'], ['nuSoc'], ['anhKhoac'], ['nuSinhAoDai'], ['meTre', 'beTrai'],
];
const PASSERS_AT_ONCE = 6;
/** Vỉa hè chia hai làn: đi sau và đi trước các xe hàng. */
const PAVEMENT = [YARD_FRONT + 9, YARD_FRONT + 27] as const;
/** Chân các xe hàng trên vỉa hè. */
export const STALL_FEET = YARD_FRONT + 20;

/** Mỗi làn một tốc độ nên xe không bao giờ đè lên nhau. Xe đi bên phải: hướng sang phải ở làn gần người xem. */
const TRAFFIC = [
  { y: YARD_FRONT + 96, speed: 92, every: [5000, 13_000], cars: ['xe-giao-hang', 'xe-cho-con', 'xe-chi-ao-xanh', 'xe-doi-ban'] },
  { y: YARD_FRONT + 62, speed: -84, every: [5000, 13_000], cars: ['xe-doi-ban', 'xe-chi-ao-xanh', 'xe-giao-hang', 'xe-cho-con'] },
  { y: YARD_FRONT + 50, speed: -46, every: [12_000, 30_000], cars: ['xe-dap-nu-sinh'] },
] as const;

const { Between } = Phaser.Math;
/** Số ngẫu nhiên để ngắm, không dính tới mô phỏng. Phaser chỉ tạo bộ này khi game khởi động nên phải đọc lúc cần. */
const chance = (p: number): boolean => Phaser.Math.RND.frac() < p;
const pick = <T>(list: readonly T[]): T => list[Between(0, list.length - 1)]!;

interface Local {
  walker: Walker;
  place: Place;
}
interface Passer {
  group: readonly string[];
  walkers: Walker[];
  /** Hướng đang đi: 1 là sang phải. */
  heading: number;
  row: number;
  stopped: boolean;
}

/** Nhịp sống quanh khu trọ. Không ghi gì vào `state`, tắt đi thì game chạy y như cũ. */
export class Town {
  private locals: Local[];
  private passers: Passer[];
  private rovers: { walker: Walker; y: number }[];
  private lanes = TRAFFIC.map((lane) => ({ ...lane, waitMs: Between(1500, 6000), sprites: [] as Phaser.GameObjects.Sprite[] }));

  constructor(
    private scene: Phaser.Scene,
    private manifest: Manifest,
    private property: () => Property,
    private doorX: Doors,
    /** Chỗ khách hay ghé trên vỉa hè. */
    private stalls: readonly number[],
  ) {
    const starts: Place[] = [{ at: 'lane', level: 2, x: BUILDING_X + 240 }, { at: 'yard', x: 306 }, { at: 'room', level: 2, slot: 0, dx: 0 }, { at: 'yard', x: 226 }, { at: 'yard', x: 700 }];
    this.locals = LOCALS.map((name, i) => {
      const local = { walker: new Walker(scene, manifest, name, 0, 0), place: starts[i]! };
      this.settle(local, starts[i]!);
      return local;
    });
    const groups = Phaser.Math.RND.shuffle([...PASSERS]);
    this.passers = Array.from({ length: PASSERS_AT_ONCE }, (_, i) => {
      const heading = i % 2 ? 1 : -1, row = PAVEMENT[i % 2]! + Between(-1, 1);
      const x = -120 + ((i + 0.5) * (YARD_RIGHT + 220)) / PASSERS_AT_ONCE + Between(-50, 50);
      const group = groups[i]!;
      const passer: Passer = { group, walkers: group.map((name, k) => new Walker(scene, manifest, name, x - k * heading * 15, row - k)), heading, row, stopped: false };
      this.cross(passer);
      return passer;
    });
    this.rovers = [['ganh-tau-hu', 640], ['xe-trai-cay', -40]].map(([name, x], i) => {
      const y = PAVEMENT[1] - 1 - i * 1.5;
      return { walker: new Walker(scene, manifest, name as string, x as number, y, 0.75), y };
    });
    for (const [i, x] of [330, 880].entries()) this.drive(this.lanes[i]!, x);
  }

  update(ms: number): void {
    for (const local of this.locals) {
      local.walker.update(ms);
      if (local.walker.free) this.stroll(local);
    }
    for (const passer of this.passers) {
      for (const walker of passer.walkers) walker.update(ms);
      if (passer.walkers.every((walker) => walker.free)) this.next(passer);
    }
    for (const { walker, y } of this.rovers) {
      walker.update(ms);
      if (!walker.free) continue;
      walker.go([{ x: Between(-140, YARD_RIGHT + 60), y, zone: 'street' }]);
      walker.waitMs = Between(4000, 9000);
    }
    for (const lane of this.lanes) this.flow(lane, ms);
  }

  /** Gọi khi toà nhà đổi: ai đang ở chỗ không còn nữa thì về sân. */
  rebuild(): void {
    const top = laneY(this.property().floors.length + 1);
    for (const local of this.locals) {
      const { place, walker } = local;
      const gone = ('level' in place && laneY(place.level) < top) || (place.at === 'room' && this.doorX(place.level, place.slot) === null);
      if (gone || walker.y < top - 40) this.settle(local, { at: 'yard', x: Between(220, 340) });
    }
  }

  // ---- Người trong xóm ------------------------------------------------------

  /** Đặt vào chỗ mà không đi bộ tới. Chỗ không có thì ra sân. */
  private settle(local: Local, place: Place): void {
    const door = place.at === 'room' ? this.doorX(place.level, place.slot) : null;
    if (place.at === 'room' && door !== null) local.walker.warp(door, laneY(place.level) - 11);
    else if (place.at === 'lane') local.walker.warp(place.x, laneY(place.level) + LANE_FEET);
    else {
      place = { at: 'yard', x: place.at === 'yard' ? place.x : 300 };
      local.walker.warp(place.x, YARD_FEET);
    }
    local.place = place;
    local.walker.waitMs = Between(500, 5000);
  }

  private stroll(local: Local): void {
    const to = this.choosePlace(local.place);
    const route = planRoute(local.place, to, this.doorX);
    if (!route) return this.settle(local, { at: 'yard', x: 300 });
    local.place = to;
    local.walker.go(route);
    local.walker.waitMs = to.at === 'room' ? Between(5000, 14_000) : Between(2000, 7000);
  }

  private choosePlace(now: Place): Place {
    const { floors } = this.property();
    const dice = Phaser.Math.RND.frac();
    if (dice < 0.45) {
      const taken = new Set(this.locals.map(({ place }) => (place.at === 'room' ? `${place.level}:${place.slot}` : '')));
      const rooms = floors.flatMap((floor) => floor.slots.flatMap((room, slot) => (room && !taken.has(`${floor.level}:${slot}`) ? [{ level: floor.level, slot }] : [])));
      if (rooms.length) return { at: 'room', ...pick(rooms), dx: pick([-7, 0, 7]) };
    }
    if (dice < 0.65) return { at: 'lane', level: pick(floors).level, x: Between(STAIR_X + 50, BUILDING_X + BUILDING_W - 24) };
    // Vừa ở ngoài phố về thì không quay ra ngay
    if (dice < 0.8 && now.at !== 'street') {
      const { left, right } = this.ends();
      return { at: 'street', x: chance(0.5) ? left : right, y: pick(PAVEMENT) };
    }
    return { at: 'yard', x: chance(0.6) ? Between(GATE_WAY + 40, 345) : Between(420, YARD_RIGHT - 60) };
  }

  // ---- Khách qua đường ------------------------------------------------------

  /** Hai đầu phố, luôn nằm ngoài khung nhìn. */
  private ends(): { left: number; right: number } {
    const view = this.scene.cameras.main.worldView;
    return { left: Math.min(-170, view.x) - 60, right: Math.max(YARD_RIGHT + 130, view.right) + 60 };
  }

  /** Đi về phía trước: có khi ghé một xe hàng, còn không thì đi hết phố. */
  private cross(passer: Passer): void {
    const { heading, row, walkers } = passer, x = walkers[0]!.x, ends = this.ends();
    const ahead = this.stalls.filter((stall) => (stall - x) * heading > 30);
    const stall = !passer.stopped && ahead.length && chance(0.4) ? pick(ahead) : null;
    passer.stopped = stall !== null;
    const goal = stall === null ? (heading > 0 ? ends.right : ends.left) : stall + Between(-12, 12);
    walkers.forEach((walker, k) => {
      walker.go([{ x: goal - k * heading * 15, y: (stall === null ? row : PAVEMENT[1]) - k, zone: 'street' }]);
      walker.waitMs = stall === null ? Between(500, 6000) : 5500;
    });
  }

  private next(passer: Passer): void {
    if (passer.stopped) return this.cross(passer);
    // Đã khuất ở đầu phố: người khác đi vào thay
    const fresh = PASSERS.filter((group) => group.length === passer.group.length && !this.passers.some((other) => other.group === group));
    if (fresh.length) {
      passer.group = pick(fresh);
      passer.group.forEach((name, k) => passer.walkers[k]!.become(name));
    }
    const ends = this.ends();
    passer.heading = chance(0.5) ? 1 : -1;
    passer.row = pick(PAVEMENT) + Between(-1, 1);
    const x = passer.heading > 0 ? ends.left : ends.right;
    passer.walkers.forEach((walker, k) => walker.warp(x - k * passer.heading * 15, passer.row - k));
    this.cross(passer);
  }

  // ---- Xe cộ ----------------------------------------------------------------

  private drive(lane: (typeof this.lanes)[number], x: number): void {
    // Không cho hai chiếc giống hệt nhau cùng ở trên đường nếu còn xe khác
    const onRoad = new Set(this.lanes.flatMap((l) => l.sprites.map((s) => s.name)));
    const others = lane.cars.filter((car) => !onRoad.has(car)), car = pick(others.length ? others : lane.cars);
    const { key, strip } = stripOf(this.manifest, car);
    const sprite = this.scene.add.sprite(x, lane.y, key).setName(car).setOrigin(strip.anchor[0] / strip.frameW, strip.anchor[1] / strip.frameH);
    sprite.setScale(1 / this.manifest.density).setFlipX(lane.speed < 0).setDepth(DEPTH.ground + lane.y);
    sprite.play(`${key}:go`);
    lane.sprites.push(sprite);
  }

  private flow(lane: (typeof this.lanes)[number], ms: number): void {
    const { left, right } = this.ends();
    for (const sprite of lane.sprites) sprite.x += (lane.speed * ms) / 1000;
    const gone = lane.sprites.filter((s) => (lane.speed > 0 ? s.x > right : s.x < left));
    for (const sprite of gone) sprite.destroy();
    if (gone.length) lane.sprites = lane.sprites.filter((s) => !gone.includes(s));
    lane.waitMs -= ms;
    if (lane.waitMs > 0) return;
    this.drive(lane, lane.speed > 0 ? left : right);
    lane.waitMs = Between(lane.every[0], lane.every[1]);
  }
}
