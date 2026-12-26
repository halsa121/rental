import type { AdId, FloorTypeId, GradeId } from '../data/config';
import type { Group } from '../data/locations';

export type Gender = 'm' | 'f';

export interface Person {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  group: Group;
  job: string;
  income: number; // triệu đồng / tháng, dạng đồng
  traits: string[];
  happiness: number; // 0-100
  health: number; // 0-100
  alive: boolean;
  seed: number; // ngoại hình
  partnerId?: string;
  married?: boolean;
  datingMonths?: number;
  parentIds: string[];
  childIds: string[];
  /** tuần sinh con dự kiến */
  dueWeek?: number;
}

export interface Contract {
  startWeek: number;
  months: number;
  deposit: number;
}

export interface Bill {
  week: number;
  rent: number;
  kwh: number;
  elec: number;
  m3: number;
  water: number;
  service: number;
  total: number;
}

export interface Room {
  id: string;
  code: string;
  grade: GradeId;
  built: boolean;
  level: number;
  rent: number;
  tenantIds: string[];
  contract?: Contract;
  lastBill?: Bill;
  issue?: { kind: string; label: string };
}

export interface Floor {
  id: string;
  type: FloorTypeId;
  laundryLevel: number;
  rooms: Room[];
}

export interface Applicant {
  id: string;
  roomId: string;
  person: Person;
  extras: Person[]; // người ở cùng
  budget: number;
  expiresWeek: number;
}

export interface Ad {
  roomId: string;
  kind: AdId;
  week: number;
}

export interface Ground {
  gate: number;
  parking: number;
  trash: number;
  trashFill: number; // đơn vị rác
}

export interface Pricing {
  elec: number;
  water: number;
  service: number;
}

export interface Branch {
  id: string;
  name: string;
  locationId: string;
  floors: Floor[];
  elevator: boolean;
  ground: Ground;
  amenities: string[];
  pricing: Pricing;
  reputation: number;
  applicants: Applicant[];
  ads: Ad[];
}

export interface LogEntry {
  week: number;
  text: string;
  tone: 'good' | 'bad' | 'info';
}

export interface EventChoice {
  label: string;
  hint: string;
  action: string;
  cost?: number;
}

export interface GameEvent {
  id: string;
  branchId: string;
  kind: string;
  title: string;
  body: string;
  choices: EventChoice[];
  roomId?: string;
  personId?: string;
  data?: Record<string, number | string>;
}

export interface MonthReport {
  week: number;
  rent: number;
  utilities: number;
  extra: number;
  costs: number;
  net: number;
}

export interface GameState {
  version: number;
  money: number;
  week: number;
  nextId: number;
  seed: number;
  branches: Branch[];
  active: number;
  people: Record<string, Person>;
  log: LogEntry[];
  events: GameEvent[];
  reports: MonthReport[];
}
