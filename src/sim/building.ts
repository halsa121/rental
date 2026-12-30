import { amenities, economy, findAmenity, findArea, floors, regions, type Area, type FloorType, type RoomSize } from '../data';
import { book } from './ledger';
import { fairRent, roundMoney, usualPrices } from './pricing';
import { addNews, addProperty, BUILDING_NAMES, createFloor, roomNumber, roomsOf, takeId, type Building, type Floor, type GameState, type Property, type RoomSpot, type Side } from './state';

const { building: costs, pricing } = economy;
const STEP = 100_000;

/** Giá nhân công, vật liệu ở khu vực này đắt hay rẻ hơn mấy lần. */
const rate = ({ regionId, areaId }: Property): number => findArea(regionId, areaId).area.buildCost;

export const roomCost = (property: Property, size: RoomSize): number => roundMoney(costs.room.base * floors.roomSizes[size].units ** costs.room.sizePower * rate(property), STEP);

/** Tiền nâng phòng từ `level` lên cấp kế. */
export const upgradeCost = (property: Property, size: RoomSize, level: number): number =>
  roundMoney(costs.upgrade.base * floors.roomSizes[size].units * costs.upgrade.growth ** (level - 1) * rate(property), STEP);

export const laundryCost = (property: Property, level: number): number => roundMoney(costs.laundry.base * costs.laundry.growth ** (level - 1) * rate(property), STEP);

/** Tiền xây tầng kế tiếp, đã gồm 2 phòng giao sẵn và phần thang máy nối thêm nếu có. */
export function floorCost(property: Property, building: Building, type: FloorType): number {
  const { base, growth } = costs.floor, floor = base * floors.floorTypes[type].buildFactor * growth ** Math.max(0, building.floors.length - 1);
  return roundMoney((floor + (building.hasElevator ? costs.elevator.perFloor : 0)) * rate(property), STEP);
}

export const elevatorCost = (property: Property, building: Building): number => roundMoney((costs.elevator.base + costs.elevator.perFloor * building.floors.length) * rate(property), STEP);

export const lotCost = ({ regionId, areaId }: Property): number => findArea(regionId, areaId).area.landCost;

/** Tiền mở khu trọ thứ `owned + 1`: đất, tầng ở đầu tiên và giấy tờ. Càng nhiều khu thì càng tốn công xoay xở. */
export function openCost(area: Area, owned: number): number {
  const { paperwork, growth } = costs.newProperty, floor = costs.floor.base * floors.floorTypes[floors.start.floorType].buildFactor * area.buildCost;
  return roundMoney((area.landCost + floor + paperwork) * growth ** (owned - 1), 1_000_000);
}

/** Tiền xây hoặc nâng tiện ích lên cấp kế, đang ở cấp `level` (0 là chưa có). null là hết cấp. */
export function amenityCost(property: Property, id: string, level: number): number | null {
  const next = findAmenity(id).levels[level];
  return next ? roundMoney(next.cost * rate(property), STEP) : null;
}

export const elevatorUpkeep = (building: Building): number => (building.hasElevator ? costs.elevator.upkeep + costs.elevator.upkeepPerFloor * building.floors.length : 0);

export const canAddFloor = (property: Property, building: Building): boolean => building.floors.length < findArea(property.regionId, property.areaId).area.maxLivingFloors;

/**
 * Trả tiền rồi sửa toà nhà. Phòng nào có mặt bằng giá thay đổi thì giá niêm yết đổi theo cùng tỉ lệ,
 * để người chơi không phải đặt lại giá từng phòng. Hợp đồng đang chạy giữ nguyên.
 */
function pay(state: GameState, property: Property, cost: number, change: () => string): string | null {
  if (state.cash < cost) return 'Không đủ tiền.';
  const before = roomsOf(property).map((spot) => ({ spot, fair: fairRent(spot, spot.room) }));
  book(state, property, 'building', cost);
  const text = change();
  for (const { spot, fair } of before) {
    const { room } = spot, now = fairRent(spot, room);
    if (now !== fair) room.listed.rent = Math.min(pricing.maxRent, roundMoney((room.listed.rent / fair) * now, 10_000));
  }
  addNews(state, property, 'good', text);
  return null;
}

// Các hàm dưới trả về lý do không làm được, hoặc null khi xong.

export function buildRoom(state: GameState, property: Property, building: Building, floorLevel: number, slot: number): string | null {
  const floor = findFloor(building, floorLevel), size = floor && floors.floorTypes[floor.type].slots[slot];
  if (!floor || !size) return 'Không có ô này.';
  if (floor.slots[slot]) return 'Ô này đã có phòng.';
  return pay(state, property, roomCost(property, size), () => {
    const shape = { size, level: 1 };
    floor.slots[slot] = { id: takeId(state), ...shape, listed: usualPrices({ property, building, floor }, shape), contract: null };
    return `Đã xây xong phòng ${roomNumber(building.side, floor.level, slot)}.`;
  });
}

export function upgradeRoom(state: GameState, { property, room, number }: RoomSpot): string | null {
  if (room.level >= floors.maxRoomLevel) return 'Phòng đã ở cấp cao nhất.';
  return pay(state, property, upgradeCost(property, room.size, room.level), () => {
    room.level += 1;
    return `Phòng ${number} lên cấp ${room.level}: ${floors.roomSizes[room.size].levelNames[room.level - 1]!.toLowerCase()}.`;
  });
}

export function upgradeLaundry(state: GameState, property: Property, building: Building, floorLevel: number): string | null {
  const floor = findFloor(building, floorLevel), level = floor?.laundryLevel ?? null;
  if (!floor || level === null) return 'Tầng này không có khu giặt phơi chung.';
  if (level >= floors.maxRoomLevel) return 'Khu giặt phơi đã ở cấp cao nhất.';
  return pay(state, property, laundryCost(property, level), () => {
    floor.laundryLevel = level + 1;
    return `Khu giặt phơi tầng ${floor.level}${ofBuilding(property, building)} lên cấp ${level + 1}: ${floors.sharedLaundry.levelNames[level]!.toLowerCase()}.`;
  });
}

export function buildFloor(state: GameState, property: Property, building: Building, type: FloorType): string | null {
  if (!canAddFloor(property, building)) return 'Khu vực này không cho xây cao hơn nữa.';
  return pay(state, property, floorCost(property, building, type), () => {
    const level = building.floors.length + 2;
    building.floors.push(createFloor(state, { property, building }, level, type, costs.floor.rooms));
    return `Đã xây xong tầng ${level}${ofBuilding(property, building)}, ${floors.floorTypes[type].name.toLowerCase()}.`;
  });
}

export function buildElevator(state: GameState, property: Property, building: Building): string | null {
  if (building.hasElevator) return 'Toà này đã có thang máy.';
  if (building.floors.length === 0) return 'Hãy xây tầng ở trước khi lắp thang máy.';
  return pay(state, property, elevatorCost(property, building), () => {
    building.hasElevator = true;
    return `Thang máy${ofBuilding(property, building)} đã chạy.`;
  });
}

/** Mở thêm một toà ở lô đất bên cạnh. Mới có tầng trệt, các tầng ở xây dần như toà đầu. */
export function buyLot(state: GameState, property: Property, side: Side): string | null {
  if (property.buildings.some((building) => building.side === side)) return 'Lô đất này đã là của bạn.';
  return pay(state, property, lotCost(property), () => {
    property.buildings.push({ side, floors: [], hasElevator: false });
    return `Đã mở ${lowerName(side)} ${BUILDING_NAMES[side].where}, mới có tầng trệt. Hãy xây tầng ở đầu tiên.`;
  });
}

/** Xây hoặc nâng cấp một tiện ích. */
export function buildAmenity(state: GameState, property: Property, id: string): string | null {
  const amenity = amenities.find((a) => a.id === id);
  if (!amenity) return 'Không có tiện ích này.';
  const level = property.amenities[id] ?? 0, cost = amenityCost(property, id, level);
  if (cost === null) return `${amenity.name} đã ở cấp cao nhất.`;
  return pay(state, property, cost, () => {
    property.amenities[id] = level + 1;
    return level === 0 ? `Đã mở ${amenity.levels[0]!.name.toLowerCase()}.` : `${amenity.name} lên cấp ${level + 1}: ${amenity.levels[level]!.name.toLowerCase()}.`;
  });
}

/** Mở khu trọ ở khu vực khác. Mỗi khu vực chỉ mở được một khu. */
export function openProperty(state: GameState, regionId: string, areaId: string, name: string): string | null {
  const area = regions.find((r) => r.id === regionId)?.areas.find((a) => a.id === areaId);
  if (!area) return 'Không có khu vực này.';
  if (state.properties.some((p) => p.regionId === regionId && p.areaId === areaId)) return 'Bạn đã có khu trọ ở khu vực này.';
  const cost = openCost(area, state.properties.length);
  if (state.cash < cost) return 'Không đủ tiền.';
  const property = addProperty(state, { regionId, areaId, name });
  book(state, property, 'building', cost);
  addNews(state, property, 'good', `Đã mở khu trọ ở ${area.name}, có sẵn ${floors.start.rooms} phòng trống.`);
  return null;
}

const lowerName = (side: Side): string => BUILDING_NAMES[side].name.replace('T', 't');
/** Chỉ nhắc tên toà khi khu trọ có từ hai toà. */
export const ofBuilding = (property: Property, { side }: Building): string => (property.buildings.length > 1 ? ` ${lowerName(side)}` : '');

const findFloor = (building: Building, level: number): Floor | undefined => building.floors.find((floor) => floor.level === level);
