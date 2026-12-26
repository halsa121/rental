export type RoomKind = 'small' | 'smallPlus' | 'medium' | 'mediumPlus' | 'large';
export type LayoutId = 'F6' | 'F4' | 'F3A' | 'F3B' | 'F2';
export type Gender = 'M' | 'F';
export type GroupId = 'student' | 'worker' | 'office' | 'family' | 'freelance' | 'service';
export type AreaType = 'uni' | 'industrial' | 'office' | 'suburb' | 'tourist';
export type FacilityId = 'gate' | 'parking' | 'trash';
export type AmenityId = 'minimart' | 'parkinglot' | 'laundromat' | 'cafe' | 'gym' | 'playground';
export type SkillId = 'negotiate' | 'handy' | 'social' | 'marketing' | 'finance';
export type Weather = 'sunny' | 'cloudy' | 'hot' | 'rain' | 'storm' | 'drizzle' | 'cold';
export type TraitId = 'tidy' | 'messy' | 'quiet' | 'nightowl' | 'noisy' | 'frugal' | 'friendly' | 'cook' | 'pet' | 'punctual';
export type VehicleKind = 'none' | 'bicycle' | 'motorbike' | 'scooter' | 'ebike';

/** Ngoại hình lưu gọn dưới dạng chỉ số, renderer/sprites/character.ts diễn giải thành các layer. */
export interface Look {
  skin: number;
  hair: number;
  hairColor: number;
  top: number;
  topColor: number;
  bottom: number;
  bottomColor: number;
  acc: number;
}

export interface Person {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  /** Tuần sinh nhật trong năm (0–47). */
  birthWeek: number;
  job: string;
  income: number;
  traits: TraitId[];
  mood: number;
  health: number;
  relation: 'single' | 'dating' | 'married' | 'widowed';
  partnerId?: string;
  relationSince?: number;
  parents: string[];
  children: string[];
  alive: boolean;
  deathYear?: number;
  buildingId?: string;
  roomId?: string;
  look: Look;
  vehicle: VehicleKind;
  /** Số tuần mang thai còn lại. */
  pregnant?: number;
  /** Tuần dự định cưới; báo trước để chủ trọ kịp chừa phòng trống. */
  wedding?: number;
  bornHere?: boolean;
  since?: number;
}

export interface Contract {
  holderId: string;
  start: number;
  end: number;
  deposit: number;
  rentAtSign: number;
  /** Số tháng đang nợ tiền trọ. */
  owedMonths: number;
  owed: number;
}

export interface Bill {
  week: number;
  rent: number;
  kwh: number;
  electric: number;
  m3: number;
  water: number;
  service: number;
  heads: number;
  total: number;
}

export interface Issue {
  id: string;
  label: string;
  cost: number;
  penalty: number;
}

export interface Room {
  id: string;
  code: string;
  slot: number;
  kind: RoomKind;
  built: boolean;
  level: number;
  rent: number;
  tenants: string[];
  contract?: Contract;
  kwh: number;
  m3: number;
  lastBill?: Bill;
  issue?: Issue;
  /** Số tuần bỏ trống. */
  vacant: number;
}

export interface Floor {
  layout: LayoutId;
  laundryLevel: number;
  rooms: Room[];
  /** >0: đang thi công. */
  building: number;
}

export interface Applicant {
  id: string;
  people: Person[];
  group: GroupId;
  budget: number;
  months: number;
  note: string;
  expires: number;
}

export interface Amenity {
  id: AmenityId;
  level: number;
}

export interface Prices {
  electric: number;
  waterMode: 'm3' | 'person';
  water: number;
  waterPerson: number;
  service: number;
}

export interface MonthReport {
  month: number;
  year: number;
  rent: number;
  utilities: number;
  service: number;
  extra: number;
  expense: number;
  net: number;
  lines: { label: string; value: number }[];
}

export interface Building {
  id: string;
  name: string;
  areaId: string;
  founded: number;
  landCost: number;
  floors: Floor[];
  gate: number;
  parking: number;
  trash: number;
  trashFill: number;
  elevator: boolean;
  amenities: (Amenity | null)[];
  prices: Prices;
  reputation: number;
  ad?: { id: string; weeks: number };
  applicants: Applicant[];
  manager: boolean;
  alert?: string;
  reports: MonthReport[];
  /** Biến động khu vực tạm thời: cộng vào nhu cầu thuê. */
  boost: number;
  boostWeeks: number;
  extraAmenities: string[];
  extraMonth: number;
}

export interface PendingEvent {
  uid: string;
  defId: string;
  buildingId: string;
  roomId?: string;
  personId?: string;
  otherId?: string;
  week: number;
}

export interface LogEntry {
  week: number;
  kind: 'money' | 'people' | 'event' | 'build' | 'info';
  text: string;
  buildingId?: string;
}

export interface GameState {
  version: number;
  rng: number;
  uid: number;
  cash: number;
  loan: number;
  week: number;
  weather: Weather;
  landlord: { name: string; gender: Gender; look: Look; exp: number; level: number; points: number; skills: Record<SkillId, number> };
  buildings: Building[];
  activeBuilding: string;
  people: Record<string, Person>;
  events: PendingEvent[];
  cooldown: Record<string, number>;
  log: LogEntry[];
  mission: number;
  missionReady: boolean;
  stats: { signed: number; births: number; deaths: number; weddings: number; generations: number; events: number; earned: number };
  netWorth: number[];
  debtMonths: number;
}
