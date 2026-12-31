import { economy, findArea, floors, hasSharedLaundry, type FloorType, type Gender, type RoomSize, type SceneId, type WeatherId } from '../data';
import { usualPrices } from './pricing';
import { createRng, type RngState } from './rng';

export const SAVE_VERSION = 10;

/** Giá một phòng: thuê mỗi tháng, điện mỗi kWh, nước mỗi m³, dịch vụ mỗi người mỗi tháng. */
export interface Prices {
  rent: number;
  electricity: number;
  water: number;
  service: number;
}

export interface Bill {
  /** Tuần chốt. */
  week: number;
  rent: number;
  electricity: number;
  water: number;
  service: number;
  total: number;
  paid: boolean;
}

export interface Contract {
  id: number;
  segmentId: string;
  tenantIds: number[];
  /** Người đứng tên, luôn là người lớn. */
  signerId: number;
  /** Cấp phòng thấp nhất khách chịu ở. */
  minLevel: number;
  /** Hệ số diện tích phòng nhỏ nhất khách chịu ở. */
  minUnits: number;
  /** Giá chụp lúc ký, đổi giá niêm yết không ảnh hưởng. */
  prices: Prices;
  /** Chủ trọ giữ hộ, không nằm trong tiền mặt. */
  deposit: number;
  months: number;
  startWeek: number;
  endWeek: number;
  /** Chủ trọ có cho gia hạn không. */
  renew: boolean;
  debt: number;
  /** Số liệu từ lần chốt trước: số tuần đã ở, điện, nước. */
  weeks: number;
  kwh: number;
  liters: number;
  lastBill: Bill | null;
  unhappyWeeks: number;
  complainedWeek: number | null;
}

export interface Room {
  id: number;
  size: RoomSize;
  level: number;
  /** Giá niêm yết, dùng khi ký mới và gia hạn. */
  listed: Prices;
  contract: Contract | null;
}

export interface Floor {
  /** Số tầng như người chơi đọc. Tầng 1 là chỗ để xe nên tầng ở đầu tiên là 2. */
  level: number;
  type: FloorType;
  /** null là ô chưa xây. Loại phòng của ô lấy từ floors.json. */
  slots: (Room | null)[];
  /** Cấp của khu giặt phơi chung đầu tầng. null là tầng có sảnh ban công. */
  laundryLevel: number | null;
}

/** Vị trí lô đất: `giua` có sẵn từ đầu, hai bên mua thêm. */
export const SIDES = ['giua', 'trai', 'phai'] as const;
export type Side = (typeof SIDES)[number];
/** `letter` đứng trước số phòng. Toà đầu không cần vì có từ trước. */
export const BUILDING_NAMES: Record<Side, { name: string; letter: string; where: string }> = {
  giua: { name: 'Toà A', letter: '', where: 'ở giữa' },
  trai: { name: 'Toà B', letter: 'B', where: 'bên trái' },
  phai: { name: 'Toà C', letter: 'C', where: 'bên phải' },
};

/** Một toà nhà trên một lô đất, có cầu thang và thang máy riêng. Lô mới mua chỉ có tầng trệt nên `floors` rỗng. */
export interface Building {
  side: Side;
  floors: Floor[];
  hasElevator: boolean;
}

export interface Property {
  id: number;
  regionId: string;
  areaId: string;
  name: string;
  /** Xếp theo thứ tự mua, toà giữa luôn đứng đầu. */
  buildings: Building[];
  /** 0 đến 100. */
  reputation: number;
  ads: { channelId: string; endWeek: number; visits: number }[];
  applicants: Applicant[];
  /** Thời tiết tuần này. */
  weather: WeatherId;
  /** Dư âm của các sự kiện. */
  modifiers: Modifier[];
  /** Lần gần nhất mỗi sự kiện xảy ra. */
  eventWeeks: Record<string, number>;
  /** Cấp của các tiện ích đã xây, theo mã trong amenities.json. */
  amenities: Record<string, number>;
  /** null là tự trông. */
  manager: Manager | null;
}

/** Người quản lý và những việc đã giao. */
export interface Manager {
  kindId: string;
  /** Duyệt khách, ký theo giá niêm yết. */
  sign: boolean;
  /** Còn phòng trống mà hết tin thì đăng kênh này. null là không đăng. */
  adId: string | null;
  /** Tự xử lý sự kiện. */
  events: boolean;
}

/** Dư âm của một sự kiện, có tác dụng tới trước `endWeek`. */
export interface Modifier {
  eventId: string;
  /** null là cả khu trọ. */
  roomIds: number[] | null;
  /** Cộng vào mức hài lòng hướng tới. */
  mood: number;
  /** Nhân vào số khách tới hỏi phòng. */
  demand: number;
  /** Cảnh đặc biệt để vẽ. */
  scene: SceneId | null;
  endWeek: number;
}

/** Sự kiện đang chờ người chơi quyết định. Còn sự kiện chờ thì thời gian không trôi. */
export interface Pending {
  eventId: string;
  propertyId: number;
  side: Side | null;
  roomId: number | null;
  personId: number | null;
}

/** `nguoiNgoai`: chưa từng ở trọ, gồm khách đang hỏi phòng và người yêu ở nơi khác. */
export const STATUSES = ['dangO', 'daChuyenDi', 'daMat', 'nguoiNgoai'] as const;
export type Status = (typeof STATUSES)[number];

export interface LifeEvent {
  week: number;
  text: string;
}

/** Người yêu, hoặc vợ chồng khi `married`. `since` là tuần bắt đầu yêu hoặc tuần cưới. */
export interface Partner {
  id: number;
  married: boolean;
  since: number;
}

export interface Person {
  id: number;
  name: string;
  gender: Gender;
  /** Tuần sinh, âm nếu sinh trước khi game bắt đầu. */
  birthWeek: number;
  /** null là chưa đi làm. */
  jobId: string | null;
  income: number;
  traitIds: string[];
  /** 0 đến 100. */
  satisfaction: number;
  /** Tên bộ hình trong data/looks.json. */
  look: string;
  status: Status;
  /** Tuần chuyển đi hoặc qua đời. */
  leftWeek: number | null;
  /** Vợ hoặc chồng đã mất thì vẫn ghi ở đây. */
  partner: Partner | null;
  parentIds: number[];
  childIds: number[];
  /** Bạn bè, ở chung phòng hoặc ở nơi khác. */
  friendIds: number[];
  /** Phòng ngủ phụ thứ mấy của căn đang ở là phòng riêng của người này. Chỉ con cái mới có. */
  bedroom: number | null;
  /** Cũ trước, mới sau. */
  history: LifeEvent[];
}

/** Một hộ tới hỏi phòng. Người trong hộ chưa nằm trong `state.people`. */
export interface Applicant {
  id: number;
  channelId: string;
  segmentId: string;
  people: Person[];
  minLevel: number;
  /** Hệ số diện tích phòng nhỏ nhất chịu ở. */
  minUnits: number;
  /** Thời hạn muốn ký, tính bằng tháng. */
  months: number;
  arrivedWeek: number;
  leaveWeek: number;
  /** Còn chịu nghe mấy lời đề nghị nữa. */
  offersLeft: number;
}

export const INCOME_LINES = ['rent', 'electricity', 'water', 'service', 'debtCollected', 'depositKept', 'eventIncome', 'amenityIncome', 'goalReward', 'loan'] as const;
export const EXPENSE_LINES = ['landRent', 'electricityCost', 'waterCost', 'serviceCost', 'maintenance', 'elevator', 'building', 'ads', 'events', 'amenities', 'managers', 'compensation', 'loanRepayment'] as const;
export type IncomeLine = (typeof INCOME_LINES)[number];
export type ExpenseLine = (typeof EXPENSE_LINES)[number];

/** Sổ thu chi một tháng. Phần tử cuối của `state.ledger` là tháng đang chạy. */
export interface LedgerMonth {
  /** Đếm từ 0. */
  month: number;
  opening: number;
  income: Partial<Record<IncomeLine, number>>;
  expense: Partial<Record<ExpenseLine, number>>;
  /** Phần của từng khu trọ, theo mã. Cộng lại bằng cả sổ, trừ khoản vay gia đình và tiền thưởng mục tiêu. */
  shares: Record<number, LedgerShare>;
}

/** `building` là phần xây dựng nằm trong `expense`. */
export interface LedgerShare {
  income: number;
  expense: number;
  building: number;
}

export interface News {
  week: number;
  /** Chuyện của khu trọ nào, null là chuyện chung. */
  propertyId: number | null;
  tone: 'good' | 'bad' | 'plain';
  text: string;
  /** Tin cần dừng game để người chơi xử lý. */
  stop: 'visitors' | 'money' | 'event' | null;
}

export interface Finance {
  /** Số lần chốt tháng liên tiếp mà tiền âm. */
  negativeMonths: number;
  loan: { monthsLeft: number; monthly: number } | null;
  loanUsed: boolean;
  /** `free`: đã phá sản và chọn chơi tiếp không tính thua. */
  status: 'playing' | 'bankrupt' | 'free';
}

export interface Goals {
  /** Mục tiêu đã đạt, và đạt ở tuần nào. */
  done: Record<string, number>;
  /** Số tuần liền mà cả xóm rất vui. */
  happyWeeks: number;
}

export interface GameState {
  version: number;
  seed: number;
  rng: RngState;
  /** Số tuần đã trôi qua. */
  week: number;
  /** Đồng, luôn là số nguyên. */
  cash: number;
  nextId: number;
  properties: Property[];
  /** Người đang ở trọ, người thân của họ, và người đã rời đi chưa lâu, theo mã. Khách đang hỏi phòng nằm trong `applicants`. */
  people: Record<number, Person>;
  ledger: LedgerMonth[];
  finance: Finance;
  goals: Goals;
  pending: Pending[];
  /** Sự kiện nào thì tự xử lý theo cách thứ mấy, người chơi đã dặn. */
  habits: Record<string, number>;
  /** Cũ trước, mới sau. */
  news: News[];
}

export interface NewGameOptions {
  seed: number;
  regionId: string;
  areaId: string;
  name?: string;
}

export function newGame(options: NewGameOptions): GameState {
  findArea(options.regionId, options.areaId);
  const state: GameState = {
    version: SAVE_VERSION,
    seed: options.seed >>> 0,
    rng: createRng(options.seed),
    week: 0,
    cash: economy.startCash,
    nextId: 1,
    properties: [],
    people: {},
    ledger: [{ month: 0, opening: economy.startCash, income: {}, expense: {}, shares: {} }],
    finance: newFinance(),
    goals: newGoals(),
    pending: [],
    habits: {},
    news: [],
  };
  addProperty(state, options);
  return state;
}

/** Khu trọ mới có sẵn một toà với tầng ở đầu tiên. */
export function addProperty(state: GameState, { regionId, areaId, name = 'Khu trọ của tôi' }: Omit<NewGameOptions, 'seed'>): Property {
  const property: Property = {
    id: takeId(state),
    regionId,
    areaId,
    name,
    buildings: [],
    reputation: economy.reputation.start,
    ads: [],
    applicants: [],
    weather: 'dep',
    modifiers: [],
    eventWeeks: {},
    amenities: {},
    manager: null,
  };
  const building: Building = { side: 'giua', floors: [], hasElevator: false };
  property.buildings.push(building);
  building.floors.push(createFloor(state, { property, building }, 2, floors.start.floorType, floors.start.rooms));
  state.properties.push(property);
  return property;
}

export const newGoals = (): Goals => ({ done: {}, happyWeeks: 0 });
export const newFinance = (): Finance => ({ negativeMonths: 0, loan: null, loanUsed: false, status: 'playing' });

export function takeId(state: GameState): number {
  return state.nextId++;
}

/** Tạo một tầng với `builtRooms` phòng cấp 1 đầu tiên, các ô còn lại để trống. */
export function createFloor(state: GameState, site: Omit<Place, 'floor'>, level: number, type: FloorType, builtRooms: number): Floor {
  const floor: Floor = {
    level,
    type,
    slots: [],
    laundryLevel: hasSharedLaundry(type) ? 1 : null,
  };
  floor.slots = floors.floorTypes[type].slots.map((size, i) => {
    if (i >= builtRooms) return null;
    const room = { size, level: 1 };
    return { id: takeId(state), ...room, listed: usualPrices({ ...site, floor }, room), contract: null };
  });
  return floor;
}

/** Một tầng kèm toà nhà và khu trọ chứa nó. */
export interface Place {
  property: Property;
  building: Building;
  floor: Floor;
}

export interface RoomSpot extends Place {
  room: Room;
  /** Vị trí trên tầng, từ cầu thang ra. */
  index: number;
  number: string;
}

/** Mọi phòng đã xây của một khu trọ. */
export function roomsOf(property: Property): RoomSpot[] {
  return property.buildings.flatMap((building) => building.floors.flatMap((floor) =>
    floor.slots.flatMap((room, index) => (room ? [{ property, building, floor, room, index, number: roomNumber(building.side, floor.level, index) }] : [])),
  ));
}

export function findRoom(state: GameState, roomId: number): RoomSpot | undefined {
  for (const property of state.properties) {
    const spot = roomsOf(property).find(({ room }) => room.id === roomId);
    if (spot) return spot;
  }
  return undefined;
}

export function tenantsOf(state: GameState, contract: Contract): Person[] {
  return contract.tenantIds.flatMap((id) => state.people[id] ?? []);
}

/** Con là người có bố hoặc mẹ ở cùng hộ. */
export function splitHousehold(people: readonly Person[]): { adults: Person[]; children: Person[] } {
  const ids = new Set(people.map((person) => person.id));
  const isChild = (person: Person) => person.parentIds.some((id) => ids.has(id));
  return { adults: people.filter((p) => !isChild(p)), children: people.filter(isChild) };
}

const MAX_NEWS = 60;
export function addNews(state: GameState, property: Property | null, tone: News['tone'], text: string, stop: News['stop'] = null): void {
  state.news.push({ week: state.week, propertyId: property?.id ?? null, tone, text, stop });
  if (state.news.length > MAX_NEWS) state.news.splice(0, state.news.length - MAX_NEWS);
}

/** Số phòng như trên cửa: tầng 2 ô thứ nhất là 201, bên toà B là B201. */
export function roomNumber(side: Side, floorLevel: number, slotIndex: number): string {
  return `${BUILDING_NAMES[side].letter}${floorLevel}${String(slotIndex + 1).padStart(2, '0')}`;
}
