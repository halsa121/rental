import LZString from 'lz-string';
import { z } from 'zod';
import { economy, floorTypeSchema, genderSchema, roomSizeSchema, sceneSchema, weatherSchema } from '../data';
import { monthIndex, WEEKS_PER_YEAR } from './clock';
import { findProblems } from './invariants';
import { usualPrices } from './pricing';
import { createRng } from './rng';
import { EXPENSE_LINES, INCOME_LINES, newFinance, newGoals, roomsOf, SAVE_VERSION, SIDES, splitHousehold, STATUSES, type Floor, type GameState, type Person, type Property, type Status } from './state';

const int = z.number().int();
const uint32 = int.min(0).max(0xffff_ffff);

const money = int.nonnegative();
const percent = z.number().min(0).max(100);

const pricesSchema = z.strictObject({ rent: money, electricity: money, water: money, service: money });

const contractSchema = z.strictObject({
  id: int,
  segmentId: z.string(),
  tenantIds: z.array(int).min(1),
  signerId: int,
  minLevel: int.positive(),
  minUnits: z.number().positive(),
  prices: pricesSchema,
  deposit: money,
  months: int.positive(),
  startWeek: int,
  endWeek: int,
  renew: z.boolean(),
  debt: money,
  weeks: money,
  kwh: money,
  liters: money,
  lastBill: z.strictObject({ week: int, rent: money, electricity: money, water: money, service: money, total: money, paid: z.boolean() }).nullable(),
  unhappyWeeks: money,
  complainedWeek: int.nullable(),
});

const personSchema = z.strictObject({
  id: int,
  name: z.string(),
  gender: genderSchema,
  birthWeek: int,
  jobId: z.string().nullable(),
  income: money,
  traitIds: z.array(z.string()),
  satisfaction: percent,
  look: z.string(),
  status: z.enum(STATUSES),
  leftWeek: int.nullable(),
  partner: z.strictObject({ id: int, married: z.boolean(), since: int }).nullable(),
  parentIds: z.array(int),
  childIds: z.array(int),
  friendIds: z.array(int),
  bedroom: money.nullable(),
  history: z.array(z.strictObject({ week: int, text: z.string() })),
});

const applicantSchema = z.strictObject({
  id: int,
  channelId: z.string(),
  segmentId: z.string(),
  people: z.array(personSchema).min(1),
  minLevel: int.positive(),
  minUnits: z.number().positive(),
  months: int.positive(),
  arrivedWeek: int,
  leaveWeek: int,
  offersLeft: int.positive(),
});

const stateSchema: z.ZodType<GameState> = z.strictObject({
  version: z.literal(SAVE_VERSION),
  seed: uint32,
  rng: z.strictObject({ applicants: uint32, events: uint32, lifecycle: uint32, misc: uint32, tenants: uint32, weather: uint32 }),
  week: int.nonnegative(),
  cash: int,
  nextId: int.positive(),
  properties: z.array(
    z.strictObject({
      id: int,
      regionId: z.string(),
      areaId: z.string(),
      name: z.string(),
      buildings: z.array(z.strictObject({
        side: z.enum(SIDES),
        floors: z.array(
          z.strictObject({
            level: int,
            type: floorTypeSchema,
            slots: z.array(z.strictObject({ id: int, size: roomSizeSchema, level: int, listed: pricesSchema, contract: contractSchema.nullable() }).nullable()),
            laundryLevel: int.nullable(),
          }),
        ),
        hasElevator: z.boolean(),
      })),
      reputation: percent,
      ads: z.array(z.strictObject({ channelId: z.string(), endWeek: int, visits: money })),
      applicants: z.array(applicantSchema),
      weather: weatherSchema,
      modifiers: z.array(z.strictObject({ eventId: z.string(), roomIds: z.array(int).nullable(), mood: z.number(), demand: z.number().positive(), scene: sceneSchema.nullable(), endWeek: int })),
      eventWeeks: z.record(z.string(), int),
      amenities: z.record(z.string(), int.positive()),
      manager: z.strictObject({ kindId: z.string(), sign: z.boolean(), adId: z.string().nullable(), events: z.boolean() }).nullable(),
    }),
  ),
  people: z.record(z.string().regex(/^\d+$/), personSchema),
  ledger: z
    .array(z.strictObject({ month: money, opening: int, income: z.partialRecord(z.enum(INCOME_LINES), money), expense: z.partialRecord(z.enum(EXPENSE_LINES), money), shares: z.record(z.string().regex(/^\d+$/), z.strictObject({ income: money, expense: money, building: money })) }))
    .min(1),
  finance: z.strictObject({
    negativeMonths: money,
    loan: z.strictObject({ monthsLeft: int.positive(), monthly: money }).nullable(),
    loanUsed: z.boolean(),
    status: z.enum(['playing', 'bankrupt', 'free']),
  }),
  goals: z.strictObject({ done: z.record(z.string(), money), happyWeeks: money }),
  pending: z.array(z.strictObject({ eventId: z.string(), propertyId: int, side: z.enum(SIDES).nullable(), roomId: int.nullable(), personId: int.nullable() })),
  habits: z.record(z.string(), money),
  news: z.array(z.strictObject({ week: int, propertyId: int.nullable(), tone: z.enum(['good', 'bad', 'plain']), text: z.string(), stop: z.enum(['visitors', 'money', 'event']).nullable() })),
});

/** Trước bản 5, khu trọ chỉ có một toà nên tầng và thang máy nằm thẳng trong khu trọ. */
type OldProperty = Omit<Property, 'buildings'> & { floors: Floor[]; hasElevator: boolean };

/** Trước bản 6, người chỉ ghi mã bạn đời và chỉ có người đang ở trọ. */
type OldPerson = Omit<Person, 'partner' | 'status' | 'leftWeek' | 'history' | 'friendIds' | 'bedroom'> & { partnerId: number | null };

/** Trước bản 10 chưa có bạn bè và phòng riêng của con. */
type BeforeFriends = Omit<Person, 'friendIds' | 'bedroom'>;

/** Đổi save bản n sang bản n+1. Tăng SAVE_VERSION thì thêm một mục ở đây. */
const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {
  // Bản 1 chỉ có sàn 6 phòng nhỏ, chưa có khu giặt phơi chung.
  1: (old) => ({
    ...old,
    properties: (old['properties'] as { floors: object[] }[]).map((property) => ({
      ...property,
      floors: property.floors.map((floor) => ({ ...floor, laundryLevel: 1 })),
    })),
  }),
  // Bản 2 chưa có khách thuê, giá và sổ thu chi.
  2: (old) => ({
    ...old,
    rng: { ...(old['rng'] as object), tenants: createRng(old['seed'] as number).tenants },
    properties: (old['properties'] as OldProperty[]).map((property) => ({
      ...property,
      reputation: economy.reputation.start,
      ads: [],
      applicants: [],
      floors: property.floors.map((floor: Floor) => ({
        ...floor,
        slots: floor.slots.map((room) => room && { ...room, listed: usualPrices({ property: { ...property, buildings: [], amenities: {} }, building: { side: 'giua', floors: property.floors, hasElevator: property.hasElevator }, floor }, room), contract: null }),
      })),
    })),
    people: [],
    ledger: [{ month: monthIndex(old['week'] as number), opening: old['cash'], income: {}, expense: {} }],
    finance: newFinance(),
    news: [],
  }),
  // Bản 3 chưa ghi khách đòi phòng rộng cỡ nào.
  3: (old) => ({
    ...old,
    properties: (old['properties'] as OldProperty[]).map((property) => ({
      ...property,
      applicants: property.applicants.map((a) => ({ ...a, minUnits: 1 })),
      floors: property.floors.map((floor) => ({ ...floor, slots: floor.slots.map((room) => (room?.contract ? { ...room, contract: { ...room.contract, minUnits: 1 } } : room)) })),
    })),
  }),
  // Bản 5 chưa có vòng đời. Đôi nào cũng coi như đã cưới được một năm.
  5: (old) => {
    const week = old['week'] as number;
    const grow = (status: Status) => ({ partnerId, ...person }: OldPerson): BeforeFriends => ({ ...person, status, leftWeek: null, partner: partnerId === null ? null : { id: partnerId, married: true, since: week - WEEKS_PER_YEAR }, history: [] });
    return {
      ...old,
      people: Object.fromEntries((old['people'] as OldPerson[]).map((person) => [person.id, grow('dangO')(person)])),
      properties: (old['properties'] as (Omit<Property, 'applicants'> & { applicants: { people: OldPerson[] }[] })[]).map((property) => ({
        ...property, applicants: property.applicants.map((a) => ({ ...a, people: a.people.map(grow('nguoiNgoai')) })),
      })),
    };
  },
  // Bản 6 chưa có thời tiết và sự kiện.
  6: (old) => ({
    ...old,
    rng: { ...(old['rng'] as object), weather: createRng(old['seed'] as number).weather },
    properties: (old['properties'] as object[]).map((property) => ({ ...property, weather: 'dep', modifiers: [], eventWeeks: {} })),
    pending: [],
    habits: {},
  }),
  // Bản 7 chỉ có một khu trọ, chưa có tiện ích và quản lý.
  7: (old) => {
    const [first] = old['properties'] as { id: number }[], sum = (lines: Record<string, number>, skip: string) => Object.entries(lines).reduce((total, [line, amount]) => (line === skip ? total : total + amount), 0);
    return {
      ...old,
      properties: (old['properties'] as object[]).map((property) => ({ ...property, amenities: {}, manager: null })),
      ledger: (old['ledger'] as { income: Record<string, number>; expense: Record<string, number> }[]).map((month) => {
        const share = { income: sum(month.income, 'loan'), expense: sum(month.expense, 'loanRepayment'), building: month.expense['building'] ?? 0 };
        return { ...month, shares: share.income || share.expense ? { [first!.id]: share } : {} };
      }),
      news: (old['news'] as object[]).map((news) => ({ ...news, propertyId: null })),
    };
  },
  // Bản 8 chưa có mục tiêu. Việc đã làm được thì tuần sau tự nhận thưởng.
  8: (old) => ({ ...old, goals: newGoals() }),
  // Bản 9 chưa có bạn bè. Người lớn cùng thuê một phòng mà không phải họ hàng thì coi là bạn.
  9: (old) => {
    const people = old['people'] as Record<string, BeforeFriends>, properties = old['properties'] as Property[];
    const together = new Map<number, number[]>();
    const pair = (group: readonly BeforeFriends[]) => {
      const { adults } = splitHousehold(group as readonly Person[]);
      for (const a of adults) together.set(a.id, adults.filter((b) => b !== a && a.partner?.id !== b.id && !a.parentIds.some((id) => b.parentIds.includes(id))).map(({ id }) => id));
    };
    for (const property of properties) {
      for (const { room } of roomsOf(property)) if (room.contract) pair(room.contract.tenantIds.flatMap((id) => people[id] ?? []));
      for (const applicant of property.applicants) pair(applicant.people);
    }
    const grow = (person: BeforeFriends): Person => ({ ...person, friendIds: together.get(person.id) ?? [], bedroom: null });
    return {
      ...old,
      people: Object.fromEntries(Object.entries(people).map(([id, person]) => [id, grow(person)])),
      properties: properties.map((property) => ({ ...property, applicants: property.applicants.map((a) => ({ ...a, people: a.people.map(grow) })) })),
    };
  },
  // Bản 4 chỉ có một toà nhà.
  4: (old) => ({
    ...old,
    properties: (old['properties'] as OldProperty[]).map(({ floors, hasElevator, ...property }) => ({ ...property, buildings: [{ side: 'giua', floors, hasElevator }] })),
  }),
};

const DAMAGED = 'File lưu bị hỏng hoặc đã bị sửa sai.';

export type LoadResult = { ok: true; state: GameState } | { ok: false; reason: string };

/** JSON đọc được bằng mắt, dùng khi xuất file. */
export function toJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function fromJson(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'File này không phải file lưu của Khu Trọ.' };
  }
  if (typeof raw !== 'object' || raw === null || !('version' in raw) || typeof raw.version !== 'number') {
    return { ok: false, reason: 'File này không phải file lưu của Khu Trọ.' };
  }
  let data = raw as Record<string, unknown> & { version: number };
  if (data.version > SAVE_VERSION) {
    return { ok: false, reason: 'File lưu này từ bản game mới hơn. Hãy tải lại trang để cập nhật game.' };
  }
  while (data.version < SAVE_VERSION) {
    const migrate = migrations[data.version];
    if (!migrate) return { ok: false, reason: 'File lưu này quá cũ, bản game hiện tại không đọc được.' };
    try {
      data = { ...migrate(data), version: data.version + 1 };
    } catch {
      return { ok: false, reason: DAMAGED };
    }
  }
  const parsed = stateSchema.safeParse(data);
  if (!parsed.success || findProblems(parsed.data).length > 0) {
    return { ok: false, reason: DAMAGED };
  }
  return { ok: true, state: parsed.data };
}

/** Bản nén cho localStorage. */
export function pack(state: GameState): string {
  return LZString.compressToUTF16(JSON.stringify(state));
}

export function unpack(packed: string): LoadResult {
  return fromJson(LZString.decompressFromUTF16(packed) ?? '');
}
