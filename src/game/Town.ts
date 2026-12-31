import Phaser from 'phaser';
import { floors, life } from '../data';
import { ageOf } from '../sim/clock';
import { tenantsOf, type GameState, type Person, type Property, type Side } from '../sim/state';
import { stripOf, type Manifest, type Spot } from './assets';
import { amenitySpots, isShop, streetEnds, BUILDING_X, BUILDING_W, DEPTH, GATE_WAY, FLOOR_DEPTH, LANE_FEET, laneY, stairX, YARD_FEET, YARD_FRONT, yardEnds } from './layout';
import { Haulage, type Buyer, type Goods, type RoomRef } from './Haulage';
import { INDOOR_FEET, planRoute, type Doors, type Place } from './routes';
import type { Outdoors } from './Weather';
import { Walker, type Act, type Load } from './Walker';

/** Bác trông xóm, lúc nào cũng có mặt. */
const KEEPER = 'bacGai';
/** Khách qua đường. Nhóm hai người thì đi cạnh nhau. */
const PASSERS: readonly (readonly string[])[] = [
  ['chiVanPhong'], ['coVayVang'], ['namCaro'], ['congNhan'], ['ongCu'], ['nuSoc'], ['anhKhoac'], ['nuSinhAoDai'], ['meTre', 'beTrai'],
  ['coTapThe'], ['namTocNhuom'], ['anhVanPhong'], ['nuCap3'], ['namCap3'], ['coHangXen'], ['chuPolo'], ['baGiao', 'beNa'], ['ongNgoai', 'beKem'], ['coJean'],
];
const PASSERS_AT_ONCE = 6;
/** Dưới tuổi này thì chưa biết đi, chỉ ở trong phòng. Từ tuổi này thì phụ nấu ăn, giặt giũ, bê đồ. */
const TODDLER = 2, HELPER = 14;
/** Dưới tuổi này thì đêm ngủ trong nôi nếu nôi trống. Từ `ADULT` thì đi mua đồ được. */
const CRIB_AGE = life.ownRoom.from, ADULT = 18;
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

/** Người trong xóm đi lại, sinh hoạt nhanh gấp mấy lần ở mỗi tốc độ game: x1 là 1,4 lần, x4 gần 5 lần, x16 là 17 lần. */
export const paceOf = (speed: number): number => 1.4 * speed ** 0.9;
/** Xe cộ, khách qua đường không nhanh hơn mức này, nếu không thì chỉ còn là vệt nhoè. */
const STREET_PACE = 6;

const { Between } = Phaser.Math;
/** Số ngẫu nhiên để ngắm, không dính tới mô phỏng. Phaser chỉ tạo bộ này khi game khởi động nên phải đọc lúc cần. */
const chance = (p: number): boolean => Phaser.Math.RND.frac() < p;
const pick = <T>(list: readonly T[]): T => list[Between(0, list.length - 1)]!;

type Home = Extract<Place, { at: 'room' }>;
/** Một chặng: đi tới đâu, bê gì theo, tới nơi làm gì, trong bao lâu. */
interface Step {
  place: Place;
  act?: Act | undefined;
  load?: Load | undefined;
  ms?: number;
}
/** Người trong xóm: khách thuê, khách đang chờ xem phòng và bác trông xóm. */
interface Local {
  look: string;
  age: number;
  walker: Walker;
  place: Place;
  /** Phòng đang thuê; null là chưa có phòng. */
  home: Home | null;
  /** `leaving` là phải đi ra phố, `gone` là đang trên đường ra. */
  mood: 'here' | 'leaving' | 'gone';
  /** Các chặng đã định sẵn, ví dụ giặt xong thì phơi rồi mang giỏ về. */
  plan: Step[];
  asleep: boolean;
  /** Có người đang đi tới bắt chuyện. */
  talking?: boolean;
  /** Đang đi mua đồ cho con nên bước nhanh. */
  errand?: boolean;
  /** Vừa lên xe, nhịp sau thì khuất khỏi cảnh. */
  riding?: boolean;
  /** Khoá của bạn bè, và phòng ngủ riêng nếu là con trong nhà. */
  friends: readonly string[];
  bedroom: number | null;
}
/** Người phải có mặt trong cảnh, tính từ `state`. */
type Resident = Pick<Local, 'look' | 'age' | 'home' | 'friends' | 'bedroom'>;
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
  private haulage: Haulage;
  private lanes = TRAFFIC.map((lane) => ({ ...lane, waitMs: Between(1500, 6000), sprites: [] as Phaser.GameObjects.Sprite[] }));

  constructor(
    private scene: Phaser.Scene,
    private manifest: Manifest,
    private state: () => GameState,
    private viewed: () => Property,
    private doorX: Doors,
    /** Mép trái và các chỗ sinh hoạt của một phòng, hoặc của khu giặt chung. */
    private roomSpots: (side: Side, level: number, slot: number | 'bay') => { x: number; spots: readonly Spot[] } | null,
    /** Trời đã tối chưa. */
    private night: () => boolean,
    /** Chỗ khách hay ghé trên vỉa hè. */
    private stalls: readonly number[],
    private outdoors: Outdoors,
    /** Lối vào phòng ngủ đặt món đồ, tính trong hình phòng. */
    private goodsDoor: (side: Side, level: number, slot: number, goods: string) => readonly [number, number] | null,
    /** Đồ trong phòng vừa đổi, cần vẽ lại. */
    changed: () => void,
  ) {
    this.haulage = new Haulage(scene, manifest, {
      outdoors, changed,
      ends: () => this.ends(),
      view: () => scene.cameras.main.worldView,
      route: (from, to) => this.route(from, to),
      inside: (room, goods, dx) => this.inside(room, goods, dx),
      buyer: (room, at, there) => this.buyer(room, at, there),
    });
    const { left, right } = streetEnds(this.property);
    const groups = Phaser.Math.RND.shuffle(this.strangers());
    this.passers = Array.from({ length: PASSERS_AT_ONCE }, (_, i) => {
      const heading = i % 2 ? 1 : -1, row = PAVEMENT[i % 2]! + Between(-1, 1);
      const x = left - 120 + ((i + 0.5) * (right - left + 220)) / PASSERS_AT_ONCE + Between(-50, 50);
      const group = groups[i]!;
      const passer: Passer = { group, walkers: group.map((name, k) => new Walker(scene, manifest, name, x - k * heading * 15, row - k, 1, outdoors)), heading, row, stopped: false };
      this.cross(passer);
      return passer;
    });
    this.rovers = [['ganh-tau-hu', 640], ['xe-trai-cay', -40]].map(([name, x], i) => {
      const y = PAVEMENT[1] - 1 - i * 1.5;
      return { walker: new Walker(scene, manifest, name as string, x as number, y, 0.75, outdoors), y };
    });
    for (const [i, x] of [330, 880].entries()) this.drive(this.lanes[i]!, x);
  }

  /** `speed` là tốc độ của game: người, xe và chuyện dọn đồ đều nhanh theo, xem `paceOf`. */
  update(ms: number, speed: number): void {
    const pace = paceOf(speed), hurry = pace * 1.3, street = Math.min(pace, STREET_PACE);
    for (const [key, local] of this.locals) {
      local.walker.hurry(local.errand ? hurry * 1.2 : pace);
      local.walker.update(ms);
      if (local.riding) {
        // Ngồi trong xe: đứng đợi ngoài tầm nhìn tới khi xe về
        local.riding = false;
        local.place = { at: 'street', x: this.ends().right + 60, y: PAVEMENT[0] };
        local.walker.warp(local.place.x, local.place.y);
        local.walker.waitMs = 400_000;
      }
      // Trời tối thì ai đang ở trong phòng cũng bỏ dở việc đi ngủ, trời sáng thì dậy, mỗi người một lúc
      if (!local.asleep && local.home && local.plan.length === 0 && local.place.at === 'room' && local.walker.resting && this.night()) local.walker.waitMs = Math.min(local.walker.waitMs, Between(0, 1500));
      if (local.asleep && !this.night()) { local.asleep = false; local.walker.waitMs = Math.min(local.walker.waitMs, Between(0, 3500)); }
      if (local.home && this.outdoors.rain && (local.place.at === 'yard' || local.place.at === 'shop') && local.walker.resting && !local.talking) local.walker.waitMs = Math.min(local.walker.waitMs, 300);
      if (!local.walker.free) continue;
      if (local.mood === 'gone') {
        local.walker.destroy();
        this.locals.delete(key);
      } else this.stroll(local);
    }
    for (const passer of this.passers) {
      for (const walker of passer.walkers) { walker.hurry(street); walker.update(ms); }
      if (passer.walkers.every((walker) => walker.free)) this.next(passer);
    }
    for (const { walker, y } of this.rovers) {
      walker.hurry(street);
      walker.update(ms);
      if (!walker.free) continue;
      const { left, right } = streetEnds(this.property);
      walker.go([{ x: Between(left - 140, right + 60), y, zone: 'street' }]);
      walker.waitMs = Between(4000, 9000);
    }
    for (const lane of this.lanes) this.flow(lane, ms * street);
    this.haulage.update(ms, hurry);
  }

  /** Xem phòng nào vừa có người dọn vào, dọn đi, mua đồ. Gọi trước khi vẽ lại toà nhà. */
  watch(settled: boolean): void {
    this.haulage.watch(this.state(), this.property, settled);
  }

  /** Đồ của con đã được khuân vào phòng. */
  visible(room: RoomRef, goods: Goods[]): Goods[] {
    return this.haulage.visible(room, goods);
  }

  /** Số đợt đồ đã khuân vào phòng đang dọn; null là không dọn gì. */
  loads(room: RoomRef): number | null {
    return this.haulage.loads(room);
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
    for (const [key, resident] of wanted) {
      const { look, age, home } = resident;
      const local = this.locals.get(key);
      if (!local) {
        this.arrive(key, resident, settled);
        continue;
      }
      local.age = age;
      local.friends = resident.friends;
      local.bedroom = resident.bedroom;
      if (local.look !== look) {
        // Lớn thêm một lứa tuổi thì đổi hình tại chỗ
        local.look = look;
        local.walker.become(look);
        local.walker.waitMs = 0;
      }
      if (local.home?.side !== home?.side || local.home?.level !== home?.level || local.home?.slot !== home?.slot) {
        local.home = home;
        this.moveIn(local);
        local.walker.waitMs = 0;
      }
    }
    for (const [key, local] of this.locals) {
      if (wanted.has(key) || local.mood !== 'here') continue;
      local.mood = 'leaving';
      local.plan = [];
      local.walker.waitMs = 0;
      if (local.age < TODDLER) { local.walker.destroy(); this.locals.delete(key); }
    }
    if (settled) this.dressAll();
  }

  /** Che ô, lội nước cho đúng thời tiết, kể cả khi game đang tạm dừng. */
  private dressAll(): void {
    for (const walker of [...[...this.locals.values()].map((local) => local.walker), ...this.passers.flatMap(({ walkers }) => walkers), ...this.rovers.map((rover) => rover.walker)]) walker.dress();
  }

  /** Mã khách thuê hoặc khách hỏi phòng ở điểm này, ưu tiên người đứng trước. */
  personAt(x: number, y: number): number | null {
    const hits = [...this.locals].filter(([key, { walker }]) => key !== KEEPER && walker.hit(x, y)).sort(([, a], [, b]) => b.walker.y - a.walker.y);
    return hits[0] ? Number(hits[0][0]) : null;
  }

  private get property(): Property {
    return this.viewed();
  }

  /** Những người phải có mặt lúc này, theo khoá riêng của từng người. */
  private residents(): Map<string, Resident> {
    const state = this.state(), { buildings, applicants } = this.property;
    const all = new Map<string, Resident>([[KEEPER, { look: KEEPER, age: 60, home: null, friends: [], bedroom: null }]]);
    const about = ({ look, birthWeek, friendIds, bedroom }: Person) => ({ look, age: ageOf(birthWeek, state.week), friends: friendIds.map(String), bedroom });
    for (const { side, floors } of buildings) for (const floor of floors) {
      floor.slots.forEach((room, slot) => {
        if (!room?.contract || (this.outdoors.away && (floor.level + slot) % 3)) return;
        tenantsOf(state, room.contract).forEach((person, i) => all.set(`${person.id}`, { ...about(person), home: { at: 'room', side, level: floor.level, slot, dx: [0, -8, 8][i % 3]! } }));
      });
    }
    for (const { people } of applicants.slice(0, WAITING_AT_ONCE)) for (const person of people) if (ageOf(person.birthWeek, state.week) >= TODDLER) all.set(`${person.id}`, { ...about(person), home: null });
    return all;
  }

  // ---- Người trong xóm ------------------------------------------------------

  private arrive(key: string, resident: Resident, settled: boolean): void {
    const { look, age, home } = resident;
    const { left, right } = this.ends(), start: Place = { at: 'street', x: chance(0.5) ? left : right, y: pick(PAVEMENT) };
    const local: Local = { ...resident, walker: new Walker(this.scene, this.manifest, look, start.x, start.y, 1, this.outdoors), place: start, mood: 'here', plan: [], asleep: false };
    this.locals.set(key, local);
    if (home && age < TODDLER) return this.settle(local, this.cradle(local, home));
    if (home && !settled) this.moveIn(local);
    if (!settled) return;
    const step = home && chance(this.night() ? 0.95 : 0.7) ? this.homeStep(local, home) : home && !this.night() && !this.outdoors.rain && chance(0.5) ? this.shopStep(age) : null;
    this.settle(local, step ?? { place: home && chance(0.7) ? this.inYard() : { at: 'yard', x: Between(GATE_WAY + 40, 345) } });
  }

  /** Khách mới bê thùng đồ từ chỗ đang đứng về phòng. */
  private moveIn(local: Local): void {
    local.plan = local.home ? [{ place: local.home, load: local.age >= HELPER ? 'thung-do' : undefined, ms: 3000 }] : [];
  }

  /** Đặt vào chỗ mà không đi bộ tới. Chỗ không có thì ra sân. */
  private settle(local: Local, step: Step): void {
    let { place } = step;
    const { walker } = local, door = place.at === 'room' ? this.doorX(place.side, place.level, place.slot) : null;
    if (place.at === 'room' && door !== null) {
      const [x, y] = place.spot?.path.at(-1) ?? [door + place.dx, INDOOR_FEET];
      walker.warp(x, laneY(place.level) + y);
      if (step.act) walker.start(step.act);
    } else if (place.at === 'lane') walker.warp(place.x, laneY(place.level) + LANE_FEET);
    else if (place.at === 'shop') walker.warp(place.x, place.y);
    else {
      place = { at: 'yard', x: place.at === 'yard' ? place.x : 300 };
      walker.warp(place.x, YARD_FEET);
    }
    local.place = place;
    local.asleep = step.act?.pose === 'lie';
    walker.waitMs = step.ms ? Between(1000, step.ms) : Between(500, 5000);
  }

  private stroll(local: Local): void {
    const { walker, home } = local;
    if (home && local.age < TODDLER && local.mood === 'here') return this.settle(local, this.cradle(local, home));
    const step = this.nextStep(local), route = this.route(local.place, step.place);
    if (local.mood === 'leaving') local.mood = 'gone';
    if (!route) return this.settle(local, { place: { at: 'yard', x: 300 } });
    local.place = step.place;
    local.asleep = step.act?.pose === 'lie';
    walker.go(route, step.act, step.load);
    walker.waitMs = local.mood === 'gone' ? 0 : step.ms ?? (step.place.at === 'room' ? Between(4000, 9000) : Between(2000, 7000));
  }

  private route(from: Place, to: Place) {
    return planRoute(from, to, this.doorX, (side) => this.property.buildings.some((b) => b.side === side && b.hasElevator));
  }

  private nextStep(local: Local): Step {
    const { place: now, home, mood, look, age } = local, { left, right } = this.ends();
    const out: Step = { place: { at: 'street', x: chance(0.5) ? left : right, y: pick(PAVEMENT) } };
    if (mood === 'leaving') return { ...out, load: home && age >= HELPER ? 'thung-do' : undefined };
    const planned = local.plan.shift();
    if (planned) return planned;
    const nearGate: Step = { place: { at: 'yard', x: Between(GATE_WAY + 40, 345) } };
    if (!home) {
      // Khách chờ xem phòng quanh quẩn gần cổng, bác trông xóm thì đi khắp nơi
      if (look !== KEEPER || chance(0.4)) return nearGate;
      const { side, floors } = pick(this.property.buildings);
      return this.chat(local) ?? { place: chance(0.4) && floors.length ? this.onLane(side, pick(floors).level) : this.inYard() };
    }
    if (this.night()) return this.homeStep(local, home) ?? { place: home };
    // Trời mưa, ngập thì ở nhà, có ra ngoài cũng chỉ đứng hành lang
    if (this.outdoors.rain || this.outdoors.flood) return (chance(0.8) ? this.homeStep(local, home) : null) ?? { place: chance(0.5) ? home : this.onLane(home.side, home.level) };
    const dice = Phaser.Math.RND.frac();
    // Vừa ở ngoài phố về thì vào phòng
    if (now.at === 'street' || dice < 0.55) return this.homeStep(local, home) ?? { place: home };
    const visit = this.shopStep(age);
    if (visit && dice < 0.78) return this.together(local, visit);
    if (dice < 0.75) return this.chat(local) ?? { place: this.onLane(home.side, home.level) };
    if (dice < 0.85 && age > 6) return out;
    return chance(0.3) ? nearGate : this.together(local, { place: this.inYard() });
  }

  /** Ra sân chơi (trẻ em), hoặc ra quán ngoài cổng. Chưa có tiện ích thì trả về null. */
  private shopStep(age: number): Step | null {
    const { amenities } = this.property, kid = age < HELPER, spots = amenitySpots(this.property);
    const open = Object.keys(spots).filter((id) => amenities[id] && (kid ? id === 'san-choi' : isShop(id)));
    if (!open.length) return null;
    const id = pick(open), { x, w } = spots[id]!, to = Between(x + 24, x + w - 24);
    return { place: kid ? { at: 'yard', x: to } : { at: 'shop', x: to, y: Between(8, 20) }, ms: Between(5000, 11_000) };
  }

  // ---- Sinh hoạt trong phòng ------------------------------------------------

  /** Một việc trong phòng mình, tuỳ tuổi và giờ. Không còn chỗ thì trả về null. */
  private homeStep(local: Local, home: Home): Step | null {
    const all = this.spots(home.side, home.level, home.slot), { age } = local, room = local.bedroom === null ? null : `con-${local.bedroom}`;
    // Phòng riêng của con thì chỉ đứa đó dùng. Đồ chưa chở tới thì vẫn ngủ chung với bố mẹ
    const spots = all, mine = all.some((spot) => spot.goods === room), open = (spot: Spot) => !spot.waiting && (spot.goods?.startsWith('con-') ? spot.goods === room : !(mine && spot.do === 'sleep'));
    const free = (what: Spot['do'], spare = false) => spots.filter((spot) => spot.do === what && open(spot) && !!spot.spare === spare && !this.taken(local, home, spots.indexOf(spot)));
    const use = (spot: Spot | undefined, pose: string, ms: number): Step | null => (spot ? this.useSpot(home, spots.indexOf(spot), spot, pose, ms) : null);
    if (this.night() && age < CRIB_AGE && !this.babies(home).length && free('crib')[0]) return use(free('crib')[0], 'lie', 60_000);
    if (this.night()) return use(free('sleep')[0] ?? free('sleep', true)[0], 'lie', 60_000);
    const jobs: (() => Step | null)[] = [
      () => use(free('desk')[0] ?? free('study')[0], free('desk')[0] ? 'desk' : 'study', Between(9000, 16_000)),
      () => use(free('study')[0], 'study', Between(8000, 14_000)),
      () => use(pick(free('sofa')), 'desk', Between(8000, 14_000)),
    ];
    // Có phòng riêng thì con hay chơi, học trong phòng mình
    if (mine && chance(0.6)) return use(free('play')[0], 'study', Between(9000, 16_000));
    if (age >= HELPER) jobs.push(() => use(free('cook')[0], 'work', Between(8000, 13_000)), () => this.laundry(local, home));
    return Phaser.Math.RND.shuffle(jobs).reduce<Step | null>((found, job) => found ?? job(), null);
  }

  /** Những em bé chưa biết đi trong một phòng. */
  private babies(home: Home): Local[] {
    return [...this.locals.values()].filter((other) => other.age < TODDLER && other.home?.side === home.side && other.home.level === home.level && other.home.slot === home.slot);
  }

  /** Em bé nằm trong nôi. Chưa có nôi, hoặc nôi đã có em nằm, thì nằm trên giường bố mẹ. */
  private cradle(local: Local, home: Home): Step {
    const spots = this.spots(home.side, home.level, home.slot), beds = spots.filter((spot) => spot.do === 'baby' && !spot.waiting).sort((a, b) => Number(!!b.goods) - Number(!!a.goods));
    // Giường chưa khuân tới thì bố mẹ bế, không thấy bé trong cảnh
    local.walker.conceal(!beds.length);
    if (!beds.length) return { place: home };
    const twin = Math.max(0, this.babies(home).indexOf(local)), n = Math.min(twin, beds.length - 1), bed = beds[n]!, [x, y] = bed.at;
    return this.useSpot(home, spots.indexOf(bed), { ...bed, at: [x + (twin - n) * 7, y] }, this.night() ? 'lie' : 'idle', 8000);
  }

  // ---- Dọn đồ, mua đồ -------------------------------------------------------

  /** Chỗ thợ đặt đồ: trước cửa phòng ngủ có món đồ, hoặc ngay trong cửa ra vào. */
  private inside({ side, level, slot }: RoomRef, goods: string | null, dx: number): Place | null {
    const found = this.roomSpots(side, level, slot);
    if (!found) return null;
    const door = goods && this.goodsDoor(side, level, slot, goods);
    return { at: 'room', side, level, slot, dx: door ? 0 : dx, ...(door ? { spot: { id: `khuan${dx}`, path: [[found.x + door[0] + dx, INDOOR_FEET], [found.x + door[0] + dx, door[1] - FLOOR_DEPTH]] } } : {}) };
  }

  /** Nhờ người lớn trong phòng đi mua đồ. */
  private buyer({ side, level, slot }: RoomRef, at: Place, there: () => void): Buyer | null {
    // Ưu tiên người đang rảnh trong phòng, sau đó tới người đang đứng gần cổng
    const wait = ({ walker, place }: Local) => (walker.resting ? 0 : 2000) + (place.at === 'room' ? 0 : Math.abs(walker.x - GATE_WAY));
    const local = [...this.locals.values()].filter(({ home, age, mood, plan, talking }) => home?.side === side && home.level === level && home.slot === slot && age >= ADULT && mood === 'here' && !plan.length && !talking).sort((a, b) => wait(a) - wait(b))[0];
    if (!local) return null;
    const here = () => local.mood === 'here' && !!local.errand && [...this.locals.values()].includes(local);
    const send = (step: Step) => { local.plan = [step]; local.asleep = false; local.walker.waitMs = 0; };
    local.errand = true;
    send({ place: at, act: { pose: 'idle', then: there }, ms: 400_000 });
    return {
      board: (cab, then) => (here() ? send({ place: cab, act: { pose: 'idle', then: () => {
        local.riding = true;
        then();
      } }, ms: 400_000 }) : then()),
      back: (from) => {
        if (!here() || !local.home || from.at !== 'street') return;
        local.walker.warp(from.x, from.y);
        local.place = from;
        send({ place: local.home, load: 'do-trang-tri', ms: 3000, act: { pose: 'idle', then: () => { local.errand = false; } } });
      },
      release: () => { if (here()) { local.errand = false; local.walker.waitMs = 0; } },
    };
  }

  /** Mang giỏ đồ đi giặt, phơi rồi mang giỏ về. Phòng không có góc giặt thì ra khu chung đầu tầng. */
  private laundry(local: Local, home: Home): Step | null {
    const own = this.spots(home.side, home.level, home.slot), bay: Home = { at: 'room', side: home.side, level: home.level, slot: 'bay', dx: 0 };
    const where = own.some((spot) => spot.do === 'wash') ? home : bay, spots = where === home ? own : this.spots(bay.side, bay.level, 'bay');
    const [wash, hang] = (['wash', 'hang'] as const).map((what) => spots.findIndex((spot) => spot.do === what));
    // Khu giặt chung chưa lợp mái thì trời mưa không phơi được
    if (where === bay && this.outdoors.rain && !this.covered(home)) return null;
    if (wash === undefined || hang === undefined || wash < 0 || hang < 0 || this.taken(local, where, wash) || this.taken(local, where, hang)) return null;
    // Đang ở ngoài thì về phòng lấy giỏ trước đã
    const { place: now } = local, inside = now.at === 'room' && now.side === home.side && now.level === home.level && now.slot === home.slot;
    const [first, ...rest]: Step[] = [
      ...(inside ? [] : [{ place: home, ms: 1500 }]),
      { ...this.useSpot(where, wash, spots[wash]!, 'work', 8000), load: 'gio-do' },
      this.useSpot(where, hang, spots[hang]!, 'hang', 9000),
      { place: home, load: 'gio-do', ms: 2000 },
    ];
    local.plan = rest;
    return first!;
  }

  private covered({ side, level }: Home): boolean {
    const floor = this.property.buildings.find((b) => b.side === side)?.floors.find((f) => f.level === level);
    return (floor?.laundryLevel ?? 0) >= floors.sharedLaundry.coveredFrom;
  }

  private spots(side: Side, level: number, slot: Home['slot']): readonly Spot[] {
    return this.roomSpots(side, level, slot)?.spots ?? [];
  }

  /** Có người khác đang ở, hoặc đang đi tới, chỗ thứ `i` của phòng này. */
  private taken(self: Local, { side, level, slot }: Home, i: number): boolean {
    const claims = (place: Place) => place.at === 'room' && place.side === side && place.level === level && place.slot === slot && place.spot?.id === `${i}`;
    return [...this.locals.values()].some((other) => other !== self && (claims(other.place) || other.plan.some((step) => claims(step.place))));
  }

  private useSpot(room: Home, i: number, { do: what, at, via, turn, crop }: Spot, pose: string, ms: number): Step {
    const { side, level, slot } = room, left = this.roomSpots(side, level, slot)!.x, base = laneY(level), stand = via ?? at;
    /** Độ sâu trong phòng tính từ chân tường sau đổi ra độ cao so với mép hành lang. */
    const lift = (depth: number) => depth - FLOOR_DEPTH, x = left + stand[0];
    const act: Act = { pose, steam: what === 'cook', ...(turn && pose === 'lie' ? { turn } : {}), ...(crop ? { crop: [crop[0] * this.manifest.density, crop[1]] as const } : {}), ...(via ? { at: [left + at[0], base + lift(at[1])] as const } : {}) };
    return { place: { at: 'room', side, level, slot, dx: 0, spot: { id: `${i}`, path: [[x, INDOOR_FEET], [x, lift(stand[1])]] } }, act, ms };
  }

  // ---- Trò chuyện -----------------------------------------------------------

  /** Tới bắt chuyện với một người đang đứng ngoài sân hoặc ngoài hành lang. */
  private chat(local: Local): Step | null {
    const idle = [...this.locals.values()].filter((other) => other !== local && other.mood === 'here' && other.age >= TODDLER && other.plan.length === 0 && (other.place.at === 'yard' || other.place.at === 'lane') && other.walker.resting && !other.talking && other.walker.waitMs > 800);
    if (!idle.length || !chance(0.8)) return null;
    const friend = pick(idle.some((other) => this.friends(local, other)) ? idle.filter((other) => this.friends(local, other)) : idle), there = friend.place as Extract<Place, { x: number }>, side = friend.walker.x > local.walker.x ? -1 : 1;
    friend.talking = true;
    // Đứng đợi người kia đi tới
    friend.walker.waitMs = 40_000;
    const then = () => {
      friend.talking = false;
      if (friend.mood !== 'here' || friend.place !== there || !friend.walker.resting) return;
      friend.walker.start({ pose: 'talk', left: side < 0 });
      friend.walker.waitMs = local.walker.waitMs = Between(6000, 10_000);
    };
    return { place: { ...there, x: friend.walker.x + side * 17 }, act: { pose: 'talk', left: side > 0, then } };
  }

  private friends({ friends }: Local, other: Local): boolean {
    return friends.some((key) => this.locals.get(key) === other);
  }

  /** Bạn cùng phòng đang rảnh ở nhà thì rủ đi cùng, tới nơi đứng nói chuyện. */
  private together(local: Local, step: Step): Step {
    const { place } = step, { home } = local;
    if (place.at !== 'yard' && place.at !== 'shop') return step;
    const friend = [...this.locals.values()].find((other) => this.friends(local, other) && other.home?.side === home?.side && other.home?.level === home?.level && other.home?.slot === home?.slot
      && other.mood === 'here' && !other.asleep && !other.errand && !other.talking && !other.plan.length && other.place.at === 'room' && other.walker.resting);
    if (!friend || !chance(0.7)) return step;
    const ms = Between(8000, 13_000);
    friend.plan = [{ place: { ...place, x: place.x + 17 }, act: { pose: 'talk', left: true }, ms }];
    friend.walker.waitMs = 0;
    return { place, act: { pose: 'talk', left: false }, ms };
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
    const view = this.scene.cameras.main.worldView, yard = streetEnds(this.property);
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
    // Bão thì không ai ra đường nữa
    if (this.outdoors.storm) { passer.walkers[0]!.waitMs = 1500; return; }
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
    // Ngập thì xe cộ đi đường khác, đang đào đường thì chỉ còn làn ngoài
    if (this.outdoors.flood || this.outdoors.storm || (this.outdoors.roadwork && lane.speed < 0)) return;
    lane.waitMs -= ms;
    if (lane.waitMs > 0) return;
    this.drive(lane, lane.speed > 0 ? left : right);
    lane.waitMs = Between(lane.every[0], lane.every[1]);
  }
}
