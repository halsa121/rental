import { economy, findArea, floors, type FloorType, type RoomSize } from '../data';
import { book } from './ledger';
import { fairRent, roundMoney, usualPrices } from './pricing';
import { addNews, BUILDING_NAMES, createFloor, roomNumber, roomsOf, takeId, type Building, type Floor, type GameState, type Property, type RoomSpot, type Side } from './state';

const { building: costs, pricing } = economy;
const STEP = 100_000;

export const roomCost = (size: RoomSize): number => roundMoney(costs.room.base * floors.roomSizes[size].units ** costs.room.sizePower, STEP);

/** Tiền nâng phòng từ `level` lên cấp kế. */
export const upgradeCost = (size: RoomSize, level: number): number =>
  roundMoney(costs.upgrade.base * floors.roomSizes[size].units * costs.upgrade.growth ** (level - 1), STEP);

export const laundryCost = (level: number): number => roundMoney(costs.laundry.base * costs.laundry.growth ** (level - 1), STEP);

/** Tiền xây tầng kế tiếp, đã gồm 2 phòng giao sẵn và phần thang máy nối thêm nếu có. */
export function floorCost(building: Building, type: FloorType): number {
  const { base, growth } = costs.floor;
  return roundMoney(base * floors.floorTypes[type].buildFactor * growth ** Math.max(0, building.floors.length - 1), STEP) + (building.hasElevator ? costs.elevator.perFloor : 0);
}

export const elevatorCost = (building: Building): number => costs.elevator.base + costs.elevator.perFloor * building.floors.length;

export const elevatorUpkeep = (building: Building): number => (building.hasElevator ? costs.elevator.upkeep + costs.elevator.upkeepPerFloor * building.floors.length : 0);

export const canAddFloor = (property: Property, building: Building): boolean => building.floors.length < findArea(property.regionId, property.areaId).area.maxLivingFloors;

/**
 * Trả tiền rồi sửa toà nhà. Phòng nào có mặt bằng giá thay đổi thì giá niêm yết đổi theo cùng tỉ lệ,
 * để người chơi không phải đặt lại giá từng phòng. Hợp đồng đang chạy giữ nguyên.
 */
function pay(state: GameState, property: Property, cost: number, change: () => string): string | null {
  if (state.cash < cost) return 'Không đủ tiền.';
  const before = roomsOf(property).map((spot) => ({ spot, fair: fairRent(spot, spot.room) }));
  book(state, 'building', cost);
  const text = change();
  for (const { spot, fair } of before) {
    const { room } = spot, now = fairRent(spot, room);
    if (now !== fair) room.listed.rent = Math.min(pricing.maxRent, roundMoney((room.listed.rent / fair) * now, 10_000));
  }
  addNews(state, 'good', text);
  return null;
}

// Các hàm dưới trả về lý do không làm được, hoặc null khi xong.

export function buildRoom(state: GameState, property: Property, building: Building, floorLevel: number, slot: number): string | null {
  const floor = findFloor(building, floorLevel), size = floor && floors.floorTypes[floor.type].slots[slot];
  if (!floor || !size) return 'Không có ô này.';
  if (floor.slots[slot]) return 'Ô này đã có phòng.';
  return pay(state, property, roomCost(size), () => {
    const shape = { size, level: 1 };
    floor.slots[slot] = { id: takeId(state), ...shape, listed: usualPrices({ property, building, floor }, shape), contract: null };
    return `Đã xây xong phòng ${roomNumber(building.side, floor.level, slot)}.`;
  });
}

export function upgradeRoom(state: GameState, { property, room, number }: RoomSpot): string | null {
  if (room.level >= floors.maxRoomLevel) return 'Phòng đã ở cấp cao nhất.';
  return pay(state, property, upgradeCost(room.size, room.level), () => {
    room.level += 1;
    return `Phòng ${number} lên cấp ${room.level}: ${floors.roomSizes[room.size].levelNames[room.level - 1]!.toLowerCase()}.`;
  });
}

export function upgradeLaundry(state: GameState, property: Property, building: Building, floorLevel: number): string | null {
  const floor = findFloor(building, floorLevel), level = floor?.laundryLevel ?? null;
  if (!floor || level === null) return 'Tầng này không có khu giặt phơi chung.';
  if (level >= floors.maxRoomLevel) return 'Khu giặt phơi đã ở cấp cao nhất.';
  return pay(state, property, laundryCost(level), () => {
    floor.laundryLevel = level + 1;
    return `Khu giặt phơi tầng ${floor.level}${ofBuilding(property, building)} lên cấp ${level + 1}: ${floors.sharedLaundry.levelNames[level]!.toLowerCase()}.`;
  });
}

export function buildFloor(state: GameState, property: Property, building: Building, type: FloorType): string | null {
  if (!canAddFloor(property, building)) return 'Khu vực này không cho xây cao hơn nữa.';
  return pay(state, property, floorCost(building, type), () => {
    const level = building.floors.length + 2;
    building.floors.push(createFloor(state, { property, building }, level, type, costs.floor.rooms));
    return `Đã xây xong tầng ${level}${ofBuilding(property, building)}, ${floors.floorTypes[type].name.toLowerCase()}.`;
  });
}

export function buildElevator(state: GameState, property: Property, building: Building): string | null {
  if (building.hasElevator) return 'Toà này đã có thang máy.';
  if (building.floors.length === 0) return 'Hãy xây tầng ở trước khi lắp thang máy.';
  return pay(state, property, elevatorCost(building), () => {
    building.hasElevator = true;
    return `Thang máy${ofBuilding(property, building)} đã chạy.`;
  });
}

/** Mở thêm một toà ở lô đất bên cạnh. Mới có tầng trệt, các tầng ở xây dần như toà đầu. */
export function buyLot(state: GameState, property: Property, side: Side): string | null {
  if (property.buildings.some((building) => building.side === side)) return 'Lô đất này đã là của bạn.';
  return pay(state, property, costs.lot.cost, () => {
    property.buildings.push({ side, floors: [], hasElevator: false });
    return `Đã mở ${lowerName(side)} ${BUILDING_NAMES[side].where}, mới có tầng trệt. Hãy xây tầng ở đầu tiên.`;
  });
}

const lowerName = (side: Side): string => BUILDING_NAMES[side].name.replace('T', 't');
/** Chỉ nhắc tên toà khi khu trọ có từ hai toà. */
export const ofBuilding = (property: Property, { side }: Building): string => (property.buildings.length > 1 ? ` ${lowerName(side)}` : '');

const findFloor = (building: Building, level: number): Floor | undefined => building.floors.find((floor) => floor.level === level);
