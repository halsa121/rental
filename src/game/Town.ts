import Phaser from 'phaser';
import { tenantsOf, type GameState, type Property, type Side } from '../sim/state';
import { stripOf, type Manifest } from './assets';
import { BUILDING_X, BUILDING_W, DEPTH, GATE_WAY, LANE_FEET, laneY, stairX, YARD_FEET, YARD_FRONT, yardEnds } from './layout';
import { planRoute, type Doors, type Place } from './routes';
import { Walker } from './Walker';

/** Bác trông xóm, lúc nào cũng có mặt. */
const KEEPER = 'bacGai';
/** Khách qua đường. Nhóm hai người thì đi cạnh nhau. */
const PASSERS: readonly (readonly string[])[] = [
  ['chiVanPhong'], ['coVayVang'], ['namCaro'], ['congNhan'], ['ongCu'], ['nuSoc'], ['anhKhoac'], ['nuSinhAoDai'], ['meTre', 'beTrai'],
];
const PASSERS_AT_ONCE = 6;
/** Số nhóm khách chờ xem phòng cùng đứng trong sân. */
const WAITING_AT_ONCE = 4;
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

type Home = Extract<Place, { at: 'room' }>;
/** Người trong xóm: khách thuê, khách đang chờ xem phòng và bác trông xóm. */
interface Local {
  look: string;
  walker: Walker;
  place: Place;
  /** Phòng đang thuê; null là chưa có phòng. */
  home: Home | null;
  /** `leaving` là phải đi ra phố, `gone` là đang trên đường ra. */
  mood: 'here' | 'leaving' | 'gone';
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
  private locals = new Map<string, Local>();
  private passers: Passer[];
  private rovers: { walker: Walker; y: number }[];
  private lanes = TRAFFIC.map((lane) => ({ ...lane, waitMs: Between(1500, 6000), sprites: [] as Phaser.GameObjects.Sprite[] }));

  constructor(
    private scene: Phaser.Scene,
    private manifest: Manifest,
    private state: () => GameState,
    private doorX: Doors,
    /** Chỗ khách hay ghé trên vỉa hè. */
    private stalls: readonly number[],
  ) {
    const { left, right } = yardEnds(this.property);
    const groups = Phaser.Math.RND.shuffle(this.strangers());
    this.passers = Array.from({ length: PASSERS_AT_ONCE }, (_, i) => {
      const heading = i % 2 ? 1 : -1, row = PAVEMENT[i % 2]! + Between(-1, 1);
      const x = left - 120 + ((i + 0.5) * (right - left + 220)) / PASSERS_AT_ONCE + Between(-50, 50);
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
    for (const [key, local] of this.locals) {
      local.walker.update(ms);
      if (!local.walker.free) continue;
      if (local.mood === 'gone') {
        local.walker.destroy();
        this.locals.delete(key);
      } else this.stroll(local);
    }
    for (const passer of this.passers) {
      for (const walker of passer.walkers) walker.update(ms);
      if (passer.walkers.every((walker) => walker.free)) this.next(passer);
    }
    for (const { walker, y } of this.rovers) {
      walker.update(ms);
      if (!walker.free) continue;
      const { left, right } = yardEnds(this.property);
      walker.go([{ x: Between(left - 140, right + 60), y, zone: 'street' }]);
      walker.waitMs = Between(4000, 9000);
    }
    for (const lane of this.lanes) this.flow(lane, ms);
  }

  /**
   * Cho người trong cảnh khớp với `state`: khách mới đi từ phố vào, khách hết thuê đi ra, khách vừa ký thì về phòng.
   * `settled` là đặt mọi người vào chỗ ngay, dùng khi vừa mở một ván.
   */
  sync(settled: boolean): void {
    if (settled) {
      for (const { walker } of this.locals.values()) walker.destroy();
      this.locals.clear();
    }
    const wanted = this.residents();
    for (const [key, { look, home }] of wanted) {
      const local = this.locals.get(key);
      if (!local) {
        this.arrive(key, look, home, settled);
      } else if (local.home?.side !== home?.side || local.home?.level !== home?.level || local.home?.slot !== home?.slot) {
        local.home = home;
        local.walker.waitMs = 0;
      }
    }
    for (const [key, local] of this.locals) {
      if (wanted.has(key) || local.mood !== 'here') continue;
      local.mood = 'leaving';
      local.walker.waitMs = 0;
    }
  }

  private get property(): Property {
    return this.state().properties[0]!;
  }

  /** Những người phải có mặt lúc này, theo khoá riêng của từng người. */
  private residents(): Map<string, { look: string; home: Home | null }> {
    const state = this.state(), { buildings, applicants } = this.property;
    const all = new Map<string, { look: string; home: Home | null }>([[KEEPER, { look: KEEPER, home: null }]]);
    for (const { side, floors } of buildings) for (const floor of floors) {
      floor.slots.forEach((room, slot) => {
        if (!room?.contract) return;
        tenantsOf(state, room.contract).forEach((person, i) => all.set(`${person.id}`, { look: person.look, home: { at: 'room', side, level: floor.level, slot, dx: [0, -8, 8][i % 3]! } }));
      });
    }
    for (const { people } of applicants.slice(0, WAITING_AT_ONCE)) for (const person of people) all.set(`${person.id}`, { look: person.look, home: null });
    return all;
  }

  // ---- Người trong xóm ------------------------------------------------------

  private arrive(key: string, look: string, home: Home | null, settled: boolean): void {
    const { left, right } = this.ends(), start: Place = { at: 'street', x: chance(0.5) ? left : right, y: pick(PAVEMENT) };
    const local: Local = { look, home, walker: new Walker(this.scene, this.manifest, look, start.x, start.y), place: start, mood: 'here' };
    this.locals.set(key, local);
    if (settled) this.settle(local, home && chance(0.7) ? home : home && chance(0.7) ? this.inYard() : { at: 'yard', x: Between(GATE_WAY + 40, 345) });
  }

  /** Đặt vào chỗ mà không đi bộ tới. Chỗ không có thì ra sân. */
  private settle(local: Local, place: Place): void {
    const door = place.at === 'room' ? this.doorX(place.side, place.level, place.slot) : null;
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
    const to = this.choosePlace(local), route = planRoute(local.place, to, this.doorX, (side) => this.property.buildings.some((b) => b.side === side && b.hasElevator));
    if (local.mood === 'leaving') local.mood = 'gone';
    if (!route) return this.settle(local, { at: 'yard', x: 300 });
    local.place = to;
    local.walker.go(route);
    local.walker.waitMs = local.mood === 'gone' ? 0 : to.at === 'room' ? Between(6000, 18_000) : Between(2000, 7000);
  }

  private choosePlace({ place: now, home, mood, look }: Local): Place {
    const { left, right } = this.ends(), out: Place = { at: 'street', x: chance(0.5) ? left : right, y: pick(PAVEMENT) };
    if (mood === 'leaving') return out;
    const nearGate: Place = { at: 'yard', x: Between(GATE_WAY + 40, 345) };
    if (!home) {
      // Khách chờ xem phòng quanh quẩn gần cổng, bác trông xóm thì đi khắp nơi
      if (look !== KEEPER || chance(0.4)) return nearGate;
      const { side, floors } = pick(this.property.buildings);
      return chance(0.4) && floors.length ? this.onLane(side, pick(floors).level) : this.inYard();
    }
    const dice = Phaser.Math.RND.frac();
    // Vừa dọn tới hoặc vừa ở ngoài phố về thì vào phòng
    if (dice < 0.5 || now.at === 'street') return now.at === 'room' ? this.onLane(home.side, home.level) : home;
    if (dice < 0.65) return this.onLane(home.side, home.level);
    if (dice < 0.8) return out;
    return chance(0.3) ? nearGate : this.inYard();
  }

  /** Một chỗ bất kỳ trước mặt các toà nhà. */
  private inYard(): Place {
    const { left, right } = yardEnds(this.property);
    return { at: 'yard', x: Between(Math.max(left + 60, BUILDING_X.trai), right - 60) };
  }

  private onLane(side: Side, level: number): Place {
    return { at: 'lane', side, level, x: Between(stairX(side) + 50, BUILDING_X[side] + BUILDING_W - 24) };
  }

  // ---- Khách qua đường ------------------------------------------------------

  /** Các nhóm không giống ai trong xóm. Xóm đông quá thì đành cho trùng. */
  private strangers(): (readonly string[])[] {
    const looks = new Set([...this.residents().values()].map(({ look }) => look));
    const fresh = PASSERS.filter((group) => !group.some((name) => looks.has(name)));
    return fresh.length >= PASSERS_AT_ONCE ? fresh : [...PASSERS];
  }

  /** Hai đầu phố, luôn nằm ngoài khung nhìn. */
  private ends(): { left: number; right: number } {
    const view = this.scene.cameras.main.worldView, yard = yardEnds(this.property);
    return { left: Math.min(yard.left - 230, view.x) - 60, right: Math.max(yard.right + 230, view.right) + 60 };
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
    const fresh = this.strangers().filter((group) => group.length === passer.group.length && !this.passers.some((other) => other.group === group));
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
