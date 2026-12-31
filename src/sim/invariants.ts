import { events, goals, findAd, findAmenity, findArea, findEvent, findManager, findJob, findLook, findSegment, findTrait, floors, hasSharedLaundry, maxAdults } from '../data';
import { monthIndex, WEEKS_PER_YEAR } from './clock';
import { closingCash, totalExpense, totalIncome } from './ledger';
import { priceProblem } from './pricing';
import { roomsOf, splitHousehold, tenantsOf, type GameState, type Person } from './state';

/** Trả về danh sách chỗ sai trong trạng thái. Rỗng là ổn. */
export function findProblems(state: GameState): string[] {
  const problems: string[] = [];
  if (!Number.isSafeInteger(state.cash)) problems.push(`Tiền không phải số nguyên: ${state.cash}`);
  if (!Number.isSafeInteger(state.week) || state.week < 0) problems.push(`Tuần sai: ${state.week}`);
  if (state.properties.length === 0) problems.push('Không có khu trọ nào');

  const ids = new Set<number>();
  const checkId = (id: number, what: string) => {
    if (ids.has(id)) problems.push(`${what} trùng mã ${id}`);
    if (id >= state.nextId) problems.push(`${what} có mã ${id} chưa được cấp`);
    ids.add(id);
  };

  const isLevel = (level: number) => Number.isInteger(level) && level >= 1 && level <= floors.maxRoomLevel;

  for (const property of state.properties) {
    checkId(property.id, 'Khu trọ');
    let maxFloors: number;
    try {
      maxFloors = findArea(property.regionId, property.areaId).area.maxLivingFloors;
    } catch {
      problems.push(`Khu trọ ${property.id} ở khu vực không có thật`);
      continue;
    }
    const { buildings } = property;
    if (buildings[0]?.side !== 'giua' || new Set(buildings.map((b) => b.side)).size !== buildings.length) problems.push(`Khu trọ ${property.id} sai vị trí các toà`);
    for (const { side, floors: built, hasElevator } of buildings) {
      // Lô mới mua chỉ có tầng trệt, riêng toà đầu luôn có tầng ở
      if (built.length < (side === 'giua' ? 1 : 0) || built.length > maxFloors) problems.push(`Toà ${side} có ${built.length} tầng ở`);
      if (hasElevator && built.length === 0) problems.push(`Toà ${side} có thang máy mà chưa có tầng ở`);
      built.forEach((floor, i) => {
        if (floor.level !== i + 2) problems.push(`Tầng thứ ${i} mang số ${floor.level}`);
        const sizes = floors.floorTypes[floor.type].slots;
        if (floor.slots.length !== sizes.length) problems.push(`Tầng ${floor.level} sai số ô`);
        if (floor.slots.filter(Boolean).length < 2) problems.push(`Tầng ${floor.level} có ít hơn 2 phòng`);
        if ((floor.laundryLevel !== null) !== hasSharedLaundry(floor.type)) problems.push(`Tầng ${floor.level} sai khu đầu tầng`);
        if (floor.laundryLevel !== null && !isLevel(floor.laundryLevel)) {
          problems.push(`Khu giặt tầng ${floor.level} có cấp ${floor.laundryLevel}`);
        }
        floor.slots.forEach((room, s) => {
          if (!room) return;
          checkId(room.id, 'Phòng');
          if (room.size !== sizes[s]) problems.push(`Phòng ${room.id} sai loại`);
          if (!isLevel(room.level)) problems.push(`Phòng ${room.id} có cấp ${room.level}`);
        });
      });
    }
    for (const { eventId, roomIds } of property.modifiers) {
      problems.push(...lookupProblems(() => findEvent(eventId)));
      if (roomIds?.some((id) => !roomsOf(property).some(({ room }) => room.id === id))) problems.push(`Sự kiện ${eventId} chạm tới phòng không có`);
    }
    for (const [id, level] of Object.entries(property.amenities)) problems.push(...lookupProblems(() => { if (!findAmenity(id).levels[level - 1]) throw new Error(`Tiện ích ${id} không có cấp ${level}`); }));
    const { manager } = property;
    if (manager) problems.push(...lookupProblems(() => { findManager(manager.kindId); if (manager.adId !== null) findAd(manager.adId); }));
    if (!(property.reputation >= 0 && property.reputation <= 100)) problems.push(`Danh tiếng khu ${property.id} là ${property.reputation}`);
  }
  if (new Set(state.properties.map(({ regionId, areaId }) => `${regionId}/${areaId}`)).size !== state.properties.length) problems.push('Hai khu trọ ở cùng một khu vực');
  for (const { eventId, propertyId, roomId, personId } of state.pending) {
    problems.push(...lookupProblems(() => findEvent(eventId)));
    const property = state.properties.find(({ id }) => id === propertyId);
    if (!property || (roomId !== null && !roomsOf(property).some(({ room }) => room.id === roomId)) || (personId !== null && !state.people[personId])) problems.push(`Sự kiện ${eventId} đang chờ ở nơi không có thật`);
  }
  for (const [id, choice] of Object.entries(state.habits)) if (!events.find((event) => event.id === id)?.choices[choice]) problems.push(`Cách xử lý sẵn của ${id} không có`);
  for (const [id, week] of Object.entries(state.goals.done)) if (!goals.some((goal) => goal.id === id) || week > state.week) problems.push(`Mục tiêu ${id} ghi sai`);
  if (problems.length === 0) problems.push(...tenancyProblems(state, checkId), ...ledgerProblems(state));
  return problems;
}

/** Mỗi người ở đúng một phòng, quan hệ khớp hai chiều, không phòng nào quá người. */
function tenancyProblems(state: GameState, checkId: (id: number, what: string) => void): string[] {
  const problems: string[] = [];
  /** Ai ở phòng nào. */
  const housed = new Map<number, string>();
  const everyone = Object.values(state.people);
  for (const property of state.properties) {
    for (const { room, number } of roomsOf(property)) {
      const wrongPrice = priceProblem(room.listed);
      if (wrongPrice) problems.push(`Phòng ${number}: ${wrongPrice}`);
      const { contract } = room;
      if (!contract) continue;
      checkId(contract.id, 'Hợp đồng');
      const people = tenantsOf(state, contract), { adults, children } = splitHousehold(people);
      if (people.length !== contract.tenantIds.length) problems.push(`Phòng ${number} có người không tồn tại`);
      if (!adults.some((p) => p.id === contract.signerId)) problems.push(`Phòng ${number} không có người đứng tên`);
      if (adults.length > maxAdults(room.size, room.level) || children.length > floors.roomSizes[room.size].maxChildren) problems.push(`Phòng ${number} quá số người`);
      const rooms = people.flatMap((p) => (p.bedroom === null ? [] : [p.bedroom]));
      if (new Set(rooms).size !== rooms.length || rooms.some((i) => i < 0 || i >= floors.roomSizes[room.size].spareBedrooms) || adults.some((p) => p.bedroom !== null)) problems.push(`Phòng ${number} chia phòng ngủ riêng sai`);
      if (contract.endWeek < state.week || contract.endWeek <= contract.startWeek) problems.push(`Phòng ${number} sai hạn hợp đồng`);
      if (priceProblem(contract.prices)) problems.push(`Phòng ${number} sai giá hợp đồng`);
      for (const id of contract.tenantIds) {
        if (housed.has(id)) problems.push(`Người ${id} ở hai phòng`);
        housed.set(id, number);
      }
      problems.push(...lookupProblems(() => findSegment(contract.segmentId)));
    }
    problems.push(...property.ads.flatMap((ad) => lookupProblems(() => findAd(ad.channelId))));
    for (const applicant of property.applicants) {
      checkId(applicant.id, 'Hồ sơ');
      problems.push(...lookupProblems(() => { findSegment(applicant.segmentId); findAd(applicant.channelId); }));
      for (const person of applicant.people) {
        checkId(person.id, 'Người');
        everyone.push(person);
        if (person.status !== 'nguoiNgoai') problems.push(`${person.name} đang hỏi phòng mà ghi là ${person.status}`);
      }
    }
  }
  for (const [key, person] of Object.entries(state.people)) {
    checkId(person.id, 'Người');
    if (Number(key) !== person.id) problems.push(`${person.name} ghi sai mã`);
    if (housed.has(person.id) !== (person.status === 'dangO')) problems.push(`${person.name} ghi là ${person.status} nhưng ${housed.has(person.id) ? 'vẫn' : 'không'} ở trong phòng`);
    if ((person.leftWeek !== null) !== (person.status === 'daChuyenDi' || person.status === 'daMat')) problems.push(`${person.name} sai tuần rời đi`);
    if (person.bedroom !== null && !housed.has(person.id)) problems.push(`${person.name} đã đi mà vẫn giữ phòng ngủ`);
    const { partner } = person;
    if (partner?.married && housed.has(person.id) && housed.has(partner.id) && housed.get(person.id) !== housed.get(partner.id)) problems.push(`${person.name} không ở cùng phòng với vợ chồng`);
  }
  return [...problems, ...familyProblems(everyone)];
}

function lookupProblems(find: () => unknown): string[] {
  try {
    find();
    return [];
  } catch (error) {
    return [(error as Error).message];
  }
}

function familyProblems(people: readonly Person[]): string[] {
  const problems: string[] = [];
  const byId = new Map(people.map((person) => [person.id, person]));
  for (const person of people) {
    const { id, name } = person;
    const { partner } = person, back = partner && byId.get(partner.id)?.partner;
    if (partner && (partner.id === id || back?.id !== id || back.married !== partner.married || back.since !== partner.since)) problems.push(`${name} có bạn đời không khớp`);
    // Bố mẹ luôn sinh trước con đủ lâu, nên không ai là tổ tiên của chính mình
    if (person.parentIds.length > 2 || person.parentIds.some((p) => { const parent = byId.get(p); return !parent?.childIds.includes(id) || person.birthWeek - parent.birthWeek < 15 * WEEKS_PER_YEAR; })) problems.push(`${name} có bố mẹ không khớp`);
    if (person.childIds.some((c) => c === id || !byId.get(c)?.parentIds.includes(id))) problems.push(`${name} có con không khớp`);
    if (new Set(person.friendIds).size !== person.friendIds.length || person.friendIds.some((f) => f === id || !byId.get(f)?.friendIds.includes(id))) problems.push(`${name} có bạn bè không khớp`);
    problems.push(...lookupProblems(() => { findLook(person.look); person.traitIds.forEach(findTrait); if (person.jobId !== null) findJob(person.jobId); }));
  }
  return problems;
}

/** Tiền đầu kỳ + thu − chi = tiền cuối kỳ, tháng này nối đúng tháng trước. */
function ledgerProblems(state: GameState): string[] {
  const problems: string[] = [];
  state.ledger.forEach((month, i) => {
    const next = state.ledger[i + 1];
    if (closingCash(month) !== (next ? next.opening : state.cash)) problems.push(`Sổ tháng ${month.month} lệch tiền`);
    const shares = Object.entries(month.shares), { loan = 0, goalReward = 0 } = month.income, { loanRepayment = 0 } = month.expense;
    const total = (key: 'income' | 'expense') => shares.reduce((sum, [, share]) => sum + share[key], 0);
    if (total('income') !== totalIncome(month) - loan - goalReward || total('expense') !== totalExpense(month) - loanRepayment) problems.push(`Sổ tháng ${month.month} không khớp phần của các khu trọ`);
    if (next && next.month !== month.month + 1) problems.push(`Sổ nhảy từ tháng ${month.month} sang ${next.month}`);
  });
  if (state.ledger.at(-1)?.month !== monthIndex(state.week)) problems.push('Sổ không khớp với tháng đang chạy');
  return problems;
}
