import { economy, findEvent, findManager, events, floors, life, maxAdults, segments, type Effect, type EventChoice, type GameEvent, type SimpleEffect } from '../data';
import { ageOf, dateOf } from './clock';
import { settleAndLeave } from './contracts';
import { book } from './ledger';
import { createPerson, findPerson, newJob, remember, residents, settleIn } from './people';
import { climbFloors, roundMoney } from './pricing';
import { chance, pick } from './rng';
import { addNews, BUILDING_NAMES, findRoom, roomsOf, splitHousehold, tenantsOf, type Contract, type GameState, type Pending, type Person, type Property, type RoomSpot } from './state';

const STREAM = 'events';
const ADULT = 18;

type Occupied = RoomSpot & { contract: Contract };
const occupied = (property: Property): Occupied[] => roomsOf(property).flatMap((spot) => (spot.room.contract ? [{ ...spot, contract: spot.room.contract }] : []));

// ---- Chọn sự kiện của tuần --------------------------------------------------

const isStudent = (person: Person): boolean => segments.find(({ id }) => id === 'sinh-vien')!.jobs.some(({ id }) => id === person.jobId);

/** Những người trong phòng hợp với vai mà sự kiện cần. */
function castFor(state: GameState, { contract }: Occupied, role: NonNullable<GameEvent['room']>['person']): Person[] {
  const people = tenantsOf(state, contract), { adults, children } = splitHousehold(people);
  switch (role) {
    case undefined: return people.filter((p) => p.id === contract.signerId);
    case 'worker': return adults.filter((p) => p.income > 0 && !isStudent(p) && p.jobId !== life.retire.job.id);
    case 'freshman': return children.filter((p) => isStudent(p) && ageOf(p.birthWeek, state.week) === ADULT);
    case 'newlywed': return people.filter((p) => p.partner?.married && contract.tenantIds.includes(p.partner.id) && p.history.length > 0 && state.week - p.partner.since <= life.marry.waitWeeks);
  }
}

/** Phòng này có hợp làm nơi xảy ra sự kiện không. */
function suits(state: GameState, spot: Occupied, want: NonNullable<GameEvent['room']>): boolean {
  const { contract, building, floor, room } = spot, people = tenantsOf(state, contract), { adults } = splitHousehold(people);
  const neighbours = floor.slots.filter((other) => other?.contract && other !== room).length;
  return (want.debt === undefined || contract.debt > 0 === want.debt)
    && adults.length >= (want.minAdults ?? 0)
    && neighbours >= (want.minNeighbours ?? 0)
    && (want.maxAge === undefined || people.every((p) => ageOf(p.birthWeek, state.week) <= want.maxAge!))
    && contract.endWeek - state.week >= (want.weeksLeft ?? 0)
    && (!want.topFloor || building.floors.at(-1) === floor)
    && (!want.sharedLaundry || (floor.laundryLevel !== null && !floors.roomSizes[room.size].hasPrivateLaundry))
    && (!want.freeAdult || adults.length < maxAdults(room.size, room.level))
    && (!want.single || (people.length === 1 && !people[0]!.partner))
    && castFor(state, spot, want.person).length > 0;
}

type Target = Pick<Pending, 'side' | 'roomId' | 'personId'>;

/** Mọi nơi sự kiện có thể xảy ra lúc này. Rỗng là chưa đủ điều kiện. */
export function targetsOf(state: GameState, property: Property, event: GameEvent): Target[] {
  const rooms = occupied(property), { weekOfYear, month } = dateOf(state.week);
  const people = rooms.reduce((sum, { contract }) => sum + contract.tenantIds.length, 0);
  if (people < event.minPeople || state.week < event.minWeek) return [];
  if (event.unless && (property.amenities[event.unless.amenity] ?? 0) >= event.unless.level) return [];
  if (event.months && !event.months.includes(month)) return [];
  if (event.weeksOfYear && (weekOfYear < event.weeksOfYear[0] || weekOfYear > event.weeksOfYear[1])) return [];
  if (event.weathers && !event.weathers.includes(property.weather)) return [];
  if (event.electricityAbove !== undefined && !rooms.some(({ contract }) => contract.prices.electricity > event.electricityAbove!)) return [];
  const { room, building } = event;
  if (room) return rooms.filter((spot) => suits(state, spot, room)).flatMap((spot) => castFor(state, spot, room.person).map((p) => ({ side: spot.building.side, roomId: spot.room.id, personId: p.id })));
  if (building) return property.buildings.filter((b) => rooms.some((spot) => spot.building === b) && (!building.elevator || b.hasElevator)).map(({ side }) => ({ side, roomId: null, personId: null }));
  return [{ side: null, roomId: null, personId: null }];
}

/** Mỗi tuần xét một khu trọ, và chỉ xét khi đã qua khoảng nghỉ sau sự kiện trước. Người chơi đã dặn cách xử lý thì làm luôn, chưa dặn thì chờ quyết định. */
export function rollEvents(state: GameState, property: Property, restWeeks = 0): void {
  const { quietWeeks } = economy.events, gapWeeks = Math.max(economy.events.gapWeeks, restWeeks), { properties, week } = state;
  if (week < quietWeeks || properties[week % properties.length] !== property) return;
  if (properties.some(({ eventWeeks }) => Object.values(eventWeeks).some((last) => week - last < gapWeeks))) return;
  const start = Math.floor(events.length * (state.week % 7) / 7);
  for (let i = 0; i < events.length; i++) {
    // Không bắt đầu mãi ở một chỗ, để sự kiện xếp sau trong file không bị lép vế
    const event = events[(start + i) % events.length]!, last = property.eventWeeks[event.id];
    if (last !== undefined && state.week - last < event.cooldownWeeks) continue;
    if (!chance(state.rng, STREAM, event.weeklyChance)) continue;
    const targets = targetsOf(state, property, event);
    if (targets.length === 0) continue;
    startEvent(state, property, event, pick(state.rng, STREAM, targets));
    return;
  }
}

export function startEvent(state: GameState, property: Property, event: GameEvent, target: Target): void {
  const pending: Pending = { eventId: event.id, propertyId: property.id, ...target }, habit = state.habits[event.id];
  property.eventWeeks[event.id] = state.week;
  if (event.memory && target.personId !== null) { const person = findPerson(state, target.personId); if (person) remember(state, person, event.memory); }
  if (habit !== undefined && choiceBlocker(state, pending, event.choices[habit]!) === null) return void resolve(state, pending, habit);
  const { manager } = property;
  if (manager?.events && findManager(manager.kindId).events) {
    // Quản lý chọn cách chu đáo nhất còn đủ tiền; trong events.json các cách xếp từ chu đáo tới mặc kệ
    return void resolve(state, pending, event.choices.findIndex((choice) => choiceBlocker(state, pending, choice) === null), ' (Quản lý đã lo.)');
  }
  state.pending.push(pending);
  addNews(state, property, 'plain', waitingText(event), 'event');
}

const waitingText = (event: GameEvent): string => `${event.title}: đang chờ bạn quyết định.`;

// ---- Hậu quả ----------------------------------------------------------------

const propertyOf = (state: GameState, pending: Pending): Property => state.properties.find(({ id }) => id === pending.propertyId)!;

/** Thay {phong}, {ten}, {toa} bằng tên thật. */
export function fillText(state: GameState, pending: Pending, text: string): string {
  const room = pending.roomId === null ? undefined : findRoom(state, pending.roomId), person = pending.personId === null ? undefined : findPerson(state, pending.personId);
  return text.replaceAll('{phong}', room?.number ?? '').replaceAll('{ten}', person?.name ?? 'Khách').replaceAll('{toa}', pending.side ? `toà ${BUILDING_NAMES[pending.side].name.slice(-1)}` : '');
}

/** Số tiền thật của một khoản: âm là tốn, dương là thu. */
export function amountOf(state: GameState, pending: Pending, { value, per }: Extract<SimpleEffect, { type: 'cash' }>): number {
  const property = propertyOf(state, pending), rooms = roomsOf(property);
  const buildings = property.buildings.filter(({ side, floors: list }) => list.length > 0 && (pending.side === null || pending.side === side));
  const count = {
    once: 1,
    room: rooms.length,
    person: rooms.reduce((sum, { room }) => sum + (room.contract?.tenantIds.length ?? 0), 0),
    floor: buildings.reduce((sum, b) => sum + b.floors.length, 0),
    building: buildings.length,
    rent: rooms.find(({ room }) => room.id === pending.roomId)?.room.contract?.prices.rent ?? 0,
  }[per];
  return roundMoney(value * count, 10_000);
}

/** Tiền chắc chắn phải bỏ ra ngay khi chọn, chưa kể phần may rủi. */
export function certainCost(state: GameState, pending: Pending, choice: EventChoice): number {
  return choice.effects.reduce((sum, effect) => (effect.type === 'cash' ? sum - amountOf(state, pending, effect) : sum), 0);
}

export const choiceBlocker = (state: GameState, pending: Pending, choice: EventChoice): string | null => {
  const cost = certainCost(state, pending, choice);
  return cost > 0 && cost > state.cash ? 'Không đủ tiền.' : null;
};

/** Các phòng có người mà một khoản vui buồn chạm tới. */
function reach(state: GameState, pending: Pending, scope: 'room' | 'neighbours' | 'floor' | 'building' | 'high' | 'all'): Occupied[] {
  const rooms = occupied(propertyOf(state, pending)), target = pending.roomId === null ? undefined : findRoom(state, pending.roomId);
  switch (scope) {
    case 'all': return rooms;
    case 'room': return rooms.filter(({ room }) => room === target?.room);
    case 'neighbours': return rooms.filter(({ room, floor }) => floor === target?.floor && room !== target?.room);
    case 'floor': return rooms.filter(({ floor }) => floor === target?.floor);
    case 'building': return rooms.filter(({ building }) => building.side === pending.side);
    case 'high': return rooms.filter(({ building, floor }) => building.side === pending.side && climbFloors({ ...building, hasElevator: false }, floor) > 0);
  }
}

function apply(state: GameState, pending: Pending, effect: SimpleEffect): void {
  const property = propertyOf(state, pending), event = findEvent(pending.eventId);
  const spot = reach(state, pending, 'room')[0], person = pending.personId === null ? undefined : state.people[pending.personId];
  const modify = (part: Partial<Property['modifiers'][number]>, weeks: number) =>
    property.modifiers.push({ eventId: event.id, roomIds: null, mood: 0, demand: 1, scene: null, endWeek: state.week + weeks, ...part });
  switch (effect.type) {
    case 'cash': {
      const amount = amountOf(state, pending, effect);
      return amount < 0 ? book(state, property, 'events', -amount) : book(state, property, 'eventIncome', amount);
    }
    case 'joy':
      for (const { contract } of reach(state, pending, effect.scope)) for (const p of tenantsOf(state, contract)) p.satisfaction = Math.min(100, Math.max(0, Math.round((p.satisfaction + effect.value) * 10) / 10));
      return;
    case 'mood': {
      const rooms = reach(state, pending, effect.scope).map(({ room }) => room.id);
      if (effect.scope === 'all') modify({ mood: effect.value }, effect.weeks);
      else if (rooms.length) modify({ mood: effect.value, roomIds: rooms }, effect.weeks);
      return;
    }
    case 'reputation':
      property.reputation = Math.min(100, Math.max(0, Math.round((property.reputation + effect.value) * 100) / 100));
      return;
    case 'demand': return void modify({ demand: effect.factor }, effect.weeks);
    case 'scene': return void modify({ scene: effect.id }, effect.weeks);
    case 'capElectricity':
      for (const { room } of roomsOf(property)) for (const prices of [room.listed, ...(room.contract ? [room.contract.prices] : [])]) prices.electricity = Math.min(prices.electricity, effect.value);
      return;
  }
  // Các khoản còn lại cần phòng có người
  if (!spot) return;
  const { contract } = spot;
  switch (effect.type) {
    case 'collectDebt': {
      const paid = Math.min(contract.debt, roundMoney(contract.debt * effect.share));
      book(state, property, 'debtCollected', paid);
      contract.debt -= paid;
      return;
    }
    case 'leave':
      if (!effect.refund) book(state, property, 'depositKept', contract.deposit);
      return settleAndLeave(state, spot, contract);
    case 'rentChange':
      contract.prices.rent = Math.min(economy.pricing.maxRent, roundMoney(contract.prices.rent * (1 + effect.share), 10_000));
      return;
    case 'addTenant': {
      const signer = state.people[contract.signerId]!, segment = segments.find(({ id }) => id === contract.segmentId)!;
      if (splitHousehold(tenantsOf(state, contract)).adults.length >= maxAdults(spot.room.size, spot.room.level)) return;
      const age = Math.max(ADULT, Math.min(segment.age[1], ageOf(signer.birthWeek, state.week)));
      const friend = createPerson(state, STREAM, new Set(residents(state).map((p) => p.look)), { age, segment, gender: signer.gender });
      settleIn(state, friend, spot.number);
      contract.tenantIds.push(friend.id);
      return;
    }
    case 'income':
      if (person) person.income = roundMoney(person.income * effect.factor, 100_000);
      return;
    case 'newJob':
      if (person) Object.assign(person, newJob(state, STREAM, [contract.segmentId]));
      return;
  }
}

/** Làm theo lựa chọn thứ `index` và báo kết quả. `by` viết thêm vào cuối tin. */
export function resolve(state: GameState, pending: Pending, index: number, by = ''): string {
  const event = findEvent(pending.eventId), choice = event.choices[index]!, property = propertyOf(state, pending);
  // Viết lời kể trước khi khách dọn đi
  let text = choice.result ?? '';
  const effects: SimpleEffect[] = [];
  let lucky: boolean | null = null;
  for (const effect of choice.effects) {
    if (effect.type !== 'gamble') { effects.push(effect); continue; }
    lucky = chance(state.rng, STREAM, effect.chance);
    const side = lucky ? effect.win : effect.lose;
    text = side.text;
    effects.push(...side.effects);
  }
  const story = fillText(state, pending, text);
  for (const effect of effects) apply(state, pending, effect);
  state.pending = state.pending.filter((other) => other !== pending);
  // Đã có kết quả thì bỏ tin "đang chờ"
  state.news = state.news.filter(({ stop, propertyId, text: old }) => stop !== 'event' || propertyId !== property.id || old !== waitingText(event));
  const joy = effects.reduce((sum, effect) => sum + (effect.type === 'joy' || effect.type === 'mood' ? effect.value : 0), 0);
  addNews(state, property, lucky === false || joy < -3 ? 'bad' : joy > 3 ? 'good' : 'plain', `${event.title}: ${story}${by}`);
  return story;
}

/** Hết hạn thì bỏ, và phòng đã đổi khách thì thôi tính chuyện của khách cũ. */
export function expireModifiers(state: GameState, property: Property): void {
  property.modifiers = property.modifiers.filter(({ endWeek }) => endWeek > state.week);
}

/** Sự kiện đang làm nhu cầu thuê phòng tăng giảm bao nhiêu lần. */
export const eventDemand = (property: Property): number => property.modifiers.reduce((product, { demand }) => product * demand, 1);

/** Cảnh đặc biệt đang hiện, ví dụ ngập nước. */
export const hasScene = (property: Property, scene: string): boolean => property.modifiers.some((m) => m.scene === scene);

// ---- Lời giải thích cho người chơi ------------------------------------------

const vnd = (amount: number): string => `${Math.abs(amount).toLocaleString('vi-VN')}đ`;

/** "Tốn 300.000đ", "Phòng 201 vui hơn 6 điểm"... */
export function describeEffect(state: GameState, pending: Pending, effect: SimpleEffect): string {
  const number = pending.roomId === null ? '' : findRoom(state, pending.roomId)?.number ?? '';
  const who = { room: `phòng ${number}`, neighbours: 'hàng xóm cùng tầng', floor: 'cả tầng', building: 'cả toà', high: 'người ở tầng cao', all: 'cả xóm' };
  switch (effect.type) {
    case 'cash': { const amount = amountOf(state, pending, effect); return amount < 0 ? `tốn ${vnd(amount)}` : `thu ${vnd(amount)}`; }
    case 'joy': return `${who[effect.scope]} ${effect.value > 0 ? 'vui thêm' : 'buồn đi'} ${Math.abs(effect.value)}`;
    case 'mood': return `${who[effect.scope]} ${effect.value > 0 ? 'vui thêm' : 'buồn đi'} ${Math.abs(effect.value)} trong ${effect.weeks} tuần`;
    case 'reputation': return `uy tín ${effect.value > 0 ? 'tăng' : 'giảm'} ${Math.abs(effect.value)}`;
    case 'demand': return `khách tới hỏi ${effect.factor < 1 ? 'giảm' : 'tăng'} ${Math.round(Math.abs(1 - effect.factor) * 100)}% trong ${effect.weeks} tuần`;
    case 'scene': return '';
    case 'capElectricity': return `giá điện mọi phòng về tối đa ${vnd(effect.value)}/kWh`;
    case 'collectDebt': return effect.share === 1 ? 'thu hết nợ' : `thu ${Math.round(effect.share * 100)}% số nợ`;
    case 'leave': return effect.refund ? `phòng ${number} trống, trả lại tiền cọc` : `phòng ${number} trống, giữ tiền cọc`;
    case 'rentChange': return `tiền nhà phòng ${number} tăng ${Math.round(effect.share * 100)}%`;
    case 'addTenant': return `phòng ${number} thêm một người`;
    case 'income': return `thu nhập của khách còn ${Math.round(effect.factor * 100)}%`;
    case 'newJob': return 'khách có việc mới';
  }
}

export interface Outlook {
  sure: string[];
  /** Phần may rủi. */
  risk: { chance: number; win: string[]; lose: string[] } | null;
}

/** Những gì sẽ xảy ra nếu chọn cách này. */
export function outlook(state: GameState, pending: Pending, choice: EventChoice): Outlook {
  const list = (effects: readonly Effect[]) => effects.flatMap((effect) => (effect.type === 'gamble' ? [] : [describeEffect(state, pending, effect)])).filter(Boolean);
  const gamble = choice.effects.find((effect) => effect.type === 'gamble');
  return { sure: list(choice.effects), risk: gamble ? { chance: gamble.chance, win: list(gamble.win.effects), lose: list(gamble.lose.effects) } : null };
}
