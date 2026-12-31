import { economy, findArea } from '../data';
import { updateApplicants } from './applicants';
import { elevatorUpkeep } from './building';
import { isLastWeekOfMonth } from './clock';
import { billRoom, checkExpiry, checkUnhappy, liveOneWeek, roomUpkeep } from './contracts';
import { expireModifiers, rollEvents } from './events';
import { checkGoals } from './goals';
import { forgetStrangers, liveLives } from './lifecycle';
import { book, closeMonth } from './ledger';
import { manage, payStaff } from './manager';
import { changeWeather } from './weather';
import { averageMood } from './satisfaction';
import { roomsOf, tenantsOf, type GameState, type Property } from './state';

const isBankrupt = (state: GameState): boolean => state.finance.status === 'bankrupt';

/**
 * Đi tới một tuần. `state.week` là tuần đang sống: chốt xong tuần đó rồi mới sang tuần mới.
 * Còn sự kiện chờ quyết định thì đứng yên.
 * Sửa trực tiếp `state`. Không đọc giờ thật, không dùng Math.random.
 */
/** `restWeeks` là hai sự kiện phải cách nhau ít nhất bấy nhiêu tuần, dùng khi tua nhanh để sự kiện không dồn dập. */
export function tick(state: GameState, restWeeks = 0): void {
  if (isBankrupt(state) || state.pending.length > 0) return;
  // 1. Tuần vừa qua: điện nước, hài lòng, khách bỏ đi, danh tiếng
  for (const property of state.properties) {
    for (const spot of roomsOf(property)) {
      const { contract } = spot.room;
      if (!contract) continue;
      liveOneWeek(state, spot, contract);
      checkUnhappy(state, spot, contract);
    }
    updateReputation(state, property);
  }
  // 2. Cuối tháng: thu tiền, trả chi phí, chốt sổ, xét phá sản
  if (isLastWeekOfMonth(state.week)) {
    for (const property of state.properties) {
      for (const spot of roomsOf(property)) {
        if (spot.room.contract) billRoom(state, spot, spot.room.contract);
        else book(state, property, 'maintenance', roomUpkeep(state, spot.room));
      }
      book(state, property, 'elevator', property.buildings.reduce((sum, building) => sum + elevatorUpkeep(building), 0));
      book(state, property, 'landRent', findArea(property.regionId, property.areaId).area.landRent * property.buildings.length);
      payStaff(state, property);
    }
    closeMonth(state);
    forgetStrangers(state);
  }
  state.week += 1;
  // 3. Tuần mới: thời tiết, chuyện đời của khách thuê, hết hạn hợp đồng, khách tới hỏi phòng, quản lý làm việc, sự kiện, mục tiêu
  for (const property of state.properties) {
    changeWeather(state, property);
    expireModifiers(state, property);
  }
  if (!isBankrupt(state)) liveLives(state);
  for (const property of state.properties) {
    for (const spot of roomsOf(property)) if (spot.room.contract) checkExpiry(state, spot, spot.room.contract);
    if (isBankrupt(state)) continue;
    updateApplicants(state, property);
    manage(state, property);
    rollEvents(state, property, restWeeks);
  }
  if (!isBankrupt(state)) checkGoals(state);
}

function updateReputation(state: GameState, property: Property): void {
  const { start, weeklyShift } = economy.reputation;
  const people = roomsOf(property).flatMap(({ room }) => (room.contract ? tenantsOf(state, room.contract) : []));
  const goal = people.length ? averageMood(people) : start;
  property.reputation = Math.round((property.reputation + (goal - property.reputation) * weeklyShift) * 100) / 100;
}
