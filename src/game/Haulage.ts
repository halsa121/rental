import type Phaser from 'phaser';
import { floors } from '../data';
import { hasCrib } from '../sim/home';
import { roomsOf, tenantsOf, type Contract, type GameState, type Property, type Room, type Side } from '../sim/state';
import { stripOf, type Manifest } from './assets';
import { ALL_IN, DEPTH, GATE_WAY } from './layout';
import type { Place, Waypoint } from './routes';
import type { Outdoors } from './Weather';
import { Walker, type Load } from './Walker';

/** Một ô phòng trong khu đang xem. */
export interface RoomRef { side: Side; level: number; slot: number }
/** Đồ sắm cho con: `noi` là nôi, `con-<i>` là phòng ngủ phụ thứ i. Hình là `<art>-<hạng>-<cấp>`. */
export interface Goods { id: string; art: string }

/** Số kiểu trang trí phòng con, khớp với KID_STYLES ở art/ve/phong-con.ts. */
const STYLES = 3;
export function goodsOf(state: GameState, contract: Contract): Goods[] {
  const kids = tenantsOf(state, contract).filter((person) => person.bedroom !== null);
  return [...kids.map(({ bedroom, id }) => ({ id: `con-${bedroom}`, art: `phong-con-${bedroom}-${id % STYLES}` })), ...(hasCrib(state, contract) ? [{ id: 'noi', art: 'noi' }] : [])];
}

/** Người trong phòng đi mua đồ cùng xe. */
export interface Buyer {
  /** Lên xe, xong thì gọi `then`. */
  board(at: Place, then: () => void): void;
  /** Xuống xe, xách đồ về phòng. */
  back(from: Place): void;
  /** Chuyến xe hỏng giữa chừng thì về nhà. */
  release(): void;
}
/** Những việc nhờ cảnh làm hộ. */
export interface Host {
  outdoors: Outdoors;
  ends(): { left: number; right: number };
  view(): { left: number; right: number };
  route(from: Place, to: Place): Waypoint[] | null;
  /** Chỗ đặt đồ trong phòng; null là phòng không còn. */
  inside(room: RoomRef, goods: string | null, dx: number): Place | null;
  /** Nhờ một người lớn trong phòng ra chỗ `at`, tới nơi thì gọi `there`. Không có ai thì trả về null. */
  buyer(room: RoomRef, at: Place, there: () => void): Buyer | null;
  /** Đồ vừa hiện ra, cần vẽ lại phòng. */
  changed(): void;
}

/** Dọn vào, dọn đi, hoặc mua thêm đồ. */
type Kind = 'in' | 'out' | 'buy';
interface Job {
  kind: Kind;
  room: RoomRef;
  contractId: number;
  goods: string[];
  items: Load[];
  /** Đã khuân xong mấy món. */
  done: number;
  /** Đã chờ, hoặc đã làm, bao lâu. */
  ms: number;
}
interface Stop { place: Place; load?: Load; ms: number; then?: () => void }
interface Porter { walker: Walker; place: Place; plan: Stop[] }

/** Xe đỗ sát lề bên trái cổng, đầu xe quay sang trái, thùng xe gần cổng. */
const PARK_X = GATE_WAY - 56, PARK_Y = 80;
const CAB: Place = { at: 'street', x: PARK_X - 34, y: PARK_Y - 1 };
const TAIL = (i: number): Place => ({ at: 'street', x: PARK_X + 64 + i * 13, y: PARK_Y - 4 - i * 3 });
const PORTERS = ['anhKhuan', 'chuKhuan'];
/** Đơn vị cảnh mỗi giây. */
const TRUCK_SPEED = 150;
/** Mỗi lúc một xe. Chờ quá lâu hoặc quá đông thì khỏi diễn, đồ hiện ngay; mua đồ cho con là chuyện hiếm nên đợi lâu hơn. */
const QUEUE = 3, PATIENCE_MS: Record<Kind, number> = { in: 160_000, out: 160_000, buy: 400_000 }, BUYER_MS = 200_000, TOO_LONG_MS = 700_000, SHOPPING_MS = 3500, BREAK_MS = 2500;
const belongings = ({ size, level }: Room, trips: number): Load[] => {
  const bed = floors.roomSizes[size].spareBedrooms || level > 3 ? 'do-giuong' : 'do-nem';
  return trips > 1 ? [bed, 'do-tu', 'do-ban', 'thung-do'] : [bed, 'do-ban'];
};
const ITEMS: Record<string, readonly Load[]> = { noi: ['do-noi', 'thung-do'], con: ['do-giuong', 'do-nem', 'do-tu', 'thung-do'] };

const keyOf = ({ side, level, slot }: RoomRef): string => `${side}:${level}:${slot}`;

/** Cảnh xe tới, thợ khuân đồ ra vào. Chỉ để ngắm: thứ gì có trong phòng vẫn do `state` quyết định, ở đây chỉ hoãn lúc hiện hình. */
export class Haulage {
  private known = new Map<string, { contractId: number; arts: Set<string> }>();
  private queue: Job[] = [];
  /** Đồ đã mua mà xe chưa chở tới, dạng `<ô phòng>/<đồ>`. */
  private hidden = new Set<string>();
  private job: Job | null = null;
  private truck: Phaser.GameObjects.Sprite | null = null;
  private target = 0;
  private loaded = false;
  private porters: Porter[] = [];
  private buyer: Buyer | null = null;
  /** Việc làm khi điều đang đợi đã xong. */
  private wait: { done: () => boolean; next: () => void } | null = null;
  private restMs = 0;

  constructor(private scene: Phaser.Scene, private manifest: Manifest, private host: Host) {}

  /** Đồ đang thấy được trong phòng. */
  visible(room: RoomRef, goods: Goods[]): Goods[] {
    return goods.filter(({ id }) => !this.hidden.has(`${keyOf(room)}/${id}`));
  }

  /** Phòng đang dọn thì đã có mấy đợt đồ trong phòng; null là không dọn gì. */
  loads(room: RoomRef): number | null {
    const job = [this.job, ...this.queue].find((other) => other && other.kind !== 'buy' && keyOf(other.room) === keyOf(room));
    if (!job) return null;
    const moved = Math.floor((job.done / job.items.length) * ALL_IN);
    return job.kind === 'in' ? moved : ALL_IN - moved;
  }

  /** So với lần trước xem phòng nào có người dọn vào, dọn đi hay sắm thêm đồ. `settled` là chỉ ghi nhớ, không diễn. */
  watch(state: GameState, property: Property, settled: boolean): void {
    const before = this.known;
    this.known = new Map();
    if (settled) this.reset();
    for (const { building, floor, index, room } of roomsOf(property)) {
      const ref: RoomRef = { side: building.side, level: floor.level, slot: index }, key = keyOf(ref), { contract } = room, was = before.get(key);
      const goods = contract ? goodsOf(state, contract) : [];
      if (contract) this.known.set(key, { contractId: contract.id, arts: new Set(goods.map(({ art }) => art)) });
      if (settled) continue;
      const same = was?.contractId === contract?.id;
      if (!same) {
        for (const id of [...this.hidden]) if (id.startsWith(`${key}/`)) this.hidden.delete(id);
        this.queue = this.queue.filter((job) => job.kind === 'out' || keyOf(job.room) !== key);
        // Đang chở đồ tới mà khách đã dọn đi thì thôi, cho xe đi
        if (this.job && this.job.kind !== 'out' && keyOf(this.job.room) === key) { this.finish(); this.leave(); }
        if (was) this.add('out', ref, room, was.contractId, []);
        if (contract) this.add('in', ref, room, contract.id, goods.map(({ id }) => id));
      } else if (contract) {
        const fresh = goods.filter(({ art }) => !was!.arts.has(art));
        if (fresh.length) this.add('buy', ref, room, contract.id, fresh.map(({ id }) => id));
      }
    }
  }

  private add(kind: Kind, room: RoomRef, kindOf: Room, contractId: number, goods: string[]): void {
    const { storm, flood, roadwork } = this.host.outdoors;
    if (storm || flood || roadwork) return;
    // Lầu cao thì mỗi người chỉ khuân một lượt
    const bought = goods.flatMap((id) => ITEMS[id.split('-')[0]!] ?? []), trips = room.level > 3 ? 1 : 2;
    const items = kind === 'buy' ? bought.slice(0, trips * PORTERS.length) : belongings(kindOf, trips);
    const job: Job = { kind, room, contractId, goods, items, done: 0, ms: 0 };
    for (const id of goods) this.hidden.add(`${keyOf(room)}/${id}`);
    // Mua đồ là chuyện hiếm nên được đi trước
    if (kind === 'buy') this.queue.unshift(job);
    else this.queue.push(job);
    while (this.queue.length > QUEUE) this.reveal(this.queue.pop()!);
  }

  /** Cho đồ của một chuyến hiện ra. */
  private reveal({ room, goods }: Job): void {
    for (const id of goods) this.hidden.delete(`${keyOf(room)}/${id}`);
  }

  private reset(): void {
    this.queue = [];
    this.hidden.clear();
    this.finish();
    this.truck?.destroy();
    this.truck = null;
  }

  /** Thôi diễn chuyến này, thợ và người mua về chỗ. */
  private finish(): void {
    for (const { walker } of this.porters) walker.destroy();
    this.porters = [];
    this.buyer?.release();
    this.buyer = null;
    this.wait = null;
    this.job = null;
    this.restMs = BREAK_MS;
  }

  /** `hurry` là nhanh gấp mấy lần bình thường, theo tốc độ của game. */
  update(ms: number, hurry: number): void {
    ms *= hurry;
    let shown = false;
    const { storm, flood } = this.host.outdoors;
    for (const job of [...this.queue]) {
      job.ms += ms;
      if (job.ms <= PATIENCE_MS[job.kind] && !storm && !flood) continue;
      this.queue.splice(this.queue.indexOf(job), 1);
      this.reveal(job);
      shown = true;
    }
    this.roll(ms);
    for (const porter of this.porters) {
      porter.walker.update(ms);
      porter.walker.hurry(hurry);
      if (porter.walker.free) this.next(porter);
    }
    const { job } = this;
    if (job) {
      job.ms += ms;
      if (job.ms > TOO_LONG_MS) { this.reveal(job); this.finish(); this.leave(); shown = true; }
      else if (this.wait?.done()) { const { next } = this.wait; this.wait = null; next(); }
    } else if (this.queue.length && !this.truck && (this.restMs -= ms) <= 0) this.start(this.queue.shift()!);
    if (shown) this.host.changed();
  }

  // ---- Từng chuyến ----------------------------------------------------------

  private start(job: Job): void {
    this.job = job;
    job.ms = 0;
    if (this.known.get(keyOf(job.room))?.contractId !== job.contractId && job.kind !== 'out') { this.reveal(job); this.finish(); return this.host.changed(); }
    if (job.kind !== 'buy') return this.deliver(job);
    let ready = false;
    this.buyer = this.host.buyer(job.room, TAIL(0), () => { ready = true; });
    if (!this.buyer) return this.deliver(job);
    // Đợi người mua ra tới lề đường rồi mới gọi xe; chờ mãi không thấy thì xe tự chở đồ tới
    const { buyer } = this, late = () => job.ms > BUYER_MS;
    this.wait = { done: () => ready || late(), next: () => {
      if (!ready) { this.buyer?.release(); this.buyer = null; return this.deliver(job); }
      this.come(false, () => {
        let aboard = false;
        buyer.board(CAB, () => { aboard = true; });
        this.wait = { done: () => aboard || late(), next: () => { this.leave(); this.shopping(job); } };
      });
    } };
  }

  /** Xe đi khuất, mua sắm một lúc rồi chở đồ về. */
  private shopping(job: Job): void {
    let since = Infinity;
    this.wait = { done: () => { if (this.truck) return false; since = Math.min(since, job.ms); return job.ms > since + SHOPPING_MS; }, next: () => this.deliver(job) };
  }

  /** Xe vào đỗ, thợ khuân đồ, rồi xe đi. */
  private deliver(job: Job): void {
    const out = job.kind === 'out';
    // Lấy món cuối thì thùng xe trống, chất xong món cuối thì thùng đầy
    let left = job.items.length;
    const moved = () => { if (!--left) this.dress(out); };
    // Dọn đến thì đặt món nào hiện món đó, dọn đi thì bê món nào mất món đó. Đồ mua cho con hiện ngay từ món đầu
    const carried = () => { job.done++; if (job.kind === 'buy') this.reveal(job); this.host.changed(); };
    this.come(!out, () => {
      this.buyer?.back(CAB);
      this.buyer = null;
      this.porters = PORTERS.map((name, i): Porter => {
        const walker = new Walker(this.scene, this.manifest, name, (CAB as { x: number }).x, (CAB as { y: number }).y), mine = job.items.filter((_, k) => k % PORTERS.length === i), tail = TAIL(i);
        const door = this.host.inside(job.room, job.goods[0] ?? null, i ? 9 : -9);
        // Người thứ hai chậm hơn vài bước để không đi trùng nhau
        const pause = i ? 1700 : 600, plan: Stop[] = [{ place: tail, ms: pause, ...(out || !mine.length ? {} : { then: moved }) }];
        for (const [k, load] of door ? mine.entries() : []) {
          if (out) plan.push({ place: door!, ms: 1300, then: carried }, { place: tail, load, ms: 700, then: moved });
          else plan.push({ place: door!, load, ms: 1100, then: carried }, { place: tail, ms: 700, ...(k < mine.length - 1 ? { then: moved } : {}) });
        }
        plan.push({ place: CAB, ms: 100 });
        return { walker, place: CAB, plan };
      });
      this.wait = { done: () => this.porters.length === 0, next: () => { this.reveal(job); this.finish(); this.leave(); this.host.changed(); } };
    });
  }

  private next(porter: Porter): void {
    const stop = porter.plan.shift(), route = stop && this.host.route(porter.place, stop.place);
    if (!stop || !route) {
      porter.walker.destroy();
      this.porters = this.porters.filter((other) => other !== porter);
      return;
    }
    porter.place = stop.place;
    porter.walker.go(route, { pose: 'idle', ...(stop.then ? { then: stop.then } : {}) }, stop.load ?? null);
    porter.walker.waitMs = stop.ms;
  }

  // ---- Xe -------------------------------------------------------------------

  /** Xe từ bên phải vào đỗ, tới nơi thì gọi `then`. */
  private come(loaded: boolean, then: () => void): void {
    const { right } = this.host.ends(), from = Math.min(right, Math.max(this.host.view().right + 80, PARK_X + 420)), { key, strip } = stripOf(this.manifest, 'xe-tai');
    this.truck?.destroy();
    this.truck = this.scene.add.sprite(from, PARK_Y, key).setOrigin(strip.anchor[0] / strip.frameW, strip.anchor[1] / strip.frameH).setScale(1 / this.manifest.density).setFlipX(true).setDepth(DEPTH.ground + PARK_Y);
    this.target = PARK_X;
    this.dress(loaded);
    this.wait = { done: () => this.truck?.x === PARK_X, next: then };
  }

  private leave(): void {
    if (!this.truck) return;
    this.target = -Infinity;
    this.dress(this.loaded);
  }

  /** Đổi hình theo việc xe đang chạy hay đỗ, còn đồ hay không. */
  private dress(loaded: boolean): void {
    this.loaded = loaded;
    if (!this.truck) return;
    const pose = `${this.truck.x === this.target ? 'idle' : 'go'}${loaded ? '' : 'Empty'}`;
    this.truck.play(`${stripOf(this.manifest, 'xe-tai').key}:${pose}`, true);
  }

  private roll(ms: number): void {
    const { truck } = this;
    if (!truck || truck.x === this.target) return;
    // Phanh dần khi gần tới chỗ đỗ, nhích dần khi vừa nổ máy
    const speed = this.target === -Infinity ? Math.min(TRUCK_SPEED, 30 + (PARK_X - truck.x) * 2) : Math.min(TRUCK_SPEED, 16 + (truck.x - PARK_X) * 1.6);
    truck.x = Math.max(this.target, truck.x - (speed * ms) / 1000);
    if (truck.x === this.target) this.dress(this.loaded);
    else if (truck.x < Math.max(this.host.ends().left, Math.min(this.host.view().left - 80, PARK_X - 420))) { truck.destroy(); this.truck = null; }
  }
}
