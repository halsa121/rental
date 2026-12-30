import { economy, findArea, floors, type FloorType, type RoomSize } from '../data';
import { book } from './ledger';
import { fairRent, roundMoney, usualPrices } from './pricing';
import { addNews, createFloor, roomNumber, roomsOf, takeId, type Floor, type GameState, type Property, type RoomSpot } from './state';

const { building, pricing } = economy;
const STEP = 100_000;

export const roomCost = (size: RoomSize): number => roundMoney(building.room.base * floors.roomSizes[size].units ** building.room.sizePower, STEP);

/** Tiền nâng phòng từ `level` lên cấp kế. */
export const upgradeCost = (size: RoomSize, level: number): number =>
  roundMoney(building.upgrade.base * floors.roomSizes[size].units * building.upgrade.growth ** (level - 1), STEP);

export const laundryCost = (level: number): number => roundMoney(building.laundry.base * building.laundry.growth ** (level - 1), STEP);

/** Tiền xây tầng kế tiếp, đã gồm 2 phòng giao sẵn và phần thang máy nối thêm nếu có. */
export function floorCost(property: Property, type: FloorType): number {
  const { base, growth } = building.floor;
  return roundMoney(base * floors.floorTypes[type].buildFactor * growth ** (property.floors.length - 1), STEP) + (property.hasElevator ? building.elevator.perFloor : 0);
}

export const elevatorCost = (property: Property): number => building.elevator.base + building.elevator.perFloor * property.floors.length;

export const elevatorUpkeep = (property: Property): number => (property.hasElevator ? building.elevator.upkeep + building.elevator.upkeepPerFloor * property.floors.length : 0);

export const canAddFloor = (property: Property): boolean => property.floors.length < findArea(property.regionId, property.areaId).area.maxLivingFloors;

/**
 * Trả tiền rồi sửa toà nhà. Phòng nào có mặt bằng giá thay đổi thì giá niêm yết đổi theo cùng tỉ lệ,
 * để người chơi không phải đặt lại giá từng phòng. Hợp đồng đang chạy giữ nguyên.
 */
function pay(state: GameState, property: Property, cost: number, change: () => string): string | null {
  if (state.cash < cost) return 'Không đủ tiền.';
  const before = roomsOf(property).map((spot) => ({ spot, fair: fairRent(property, spot.floor, spot.room) }));
  book(state, 'building', cost);
  const text = change();
  for (const { spot: { floor, room }, fair } of before) {
    const now = fairRent(property, floor, room);
    if (now !== fair) room.listed.rent = Math.min(pricing.maxRent, roundMoney((room.listed.rent / fair) * now, 10_000));
  }
  addNews(state, 'good', text);
  return null;
}

// Các hàm dưới trả về lý do không làm được, hoặc null khi xong.

export function buildRoom(state: GameState, property: Property, floorLevel: number, slot: number): string | null {
  const floor = findFloor(property, floorLevel), size = floor && floors.floorTypes[floor.type].slots[slot];
  if (!floor || !size) return 'Không có ô này.';
  if (floor.slots[slot]) return 'Ô này đã có phòng.';
  return pay(state, property, roomCost(size), () => {
    const shape = { size, level: 1 };
    floor.slots[slot] = { id: takeId(state), ...shape, listed: usualPrices(property, floor, shape), contract: null };
    return `Đã xây xong phòng ${roomNumber(floor.level, slot)}.`;
  });
}

export function upgradeRoom(state: GameState, { property, room, number }: RoomSpot): string | null {
  if (room.level >= floors.maxRoomLevel) return 'Phòng đã ở cấp cao nhất.';
  return pay(state, property, upgradeCost(room.size, room.level), () => {
    room.level += 1;
    return `Phòng ${number} lên cấp ${room.level}: ${floors.roomSizes[room.size].levelNames[room.level - 1]!.toLowerCase()}.`;
  });
}

export function upgradeLaundry(state: GameState, property: Property, floorLevel: number): string | null {
  const floor = findFloor(property, floorLevel), level = floor?.laundryLevel ?? null;
  if (!floor || level === null) return 'Tầng này không có khu giặt phơi chung.';
  if (level >= floors.maxRoomLevel) return 'Khu giặt phơi đã ở cấp cao nhất.';
  return pay(state, property, laundryCost(level), () => {
    floor.laundryLevel = level + 1;
    return `Khu giặt phơi tầng ${floor.level} lên cấp ${level + 1}: ${floors.sharedLaundry.levelNames[level]!.toLowerCase()}.`;
  });
}

export function buildFloor(state: GameState, property: Property, type: FloorType): string | null {
  if (!canAddFloor(property)) return 'Khu vực này không cho xây cao hơn nữa.';
  return pay(state, property, floorCost(property, type), () => {
    const level = property.floors.length + 2;
    property.floors.push(createFloor(state, property, level, type, building.floor.rooms));
    return `Đã xây xong tầng ${level}, ${floors.floorTypes[type].name.toLowerCase()}.`;
  });
}

export function buildElevator(state: GameState, property: Property): string | null {
  if (property.hasElevator) return 'Khu trọ đã có thang máy.';
  return pay(state, property, elevatorCost(property), () => {
    property.hasElevator = true;
    return 'Thang máy đã chạy.';
  });
}

const findFloor = (property: Property, level: number): Floor | undefined => property.floors.find((floor) => floor.level === level);
