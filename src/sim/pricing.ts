import { economy, findAmenity, findArea, findTrait, floors, type RoomSize } from '../data';
import type { Building, Floor, Person, Place, Prices, Property, Room } from './state';

const { pricing, utilities } = economy;
type RoomShape = Pick<Room, 'size' | 'level'>;

export const roundMoney = (amount: number, step = economy.roundTo): number => Math.round(amount / step) * step;

export function levelFactor(size: RoomSize, level: number): number {
  return 1 + (level - 1) * pricing.levelGain[size];
}

/** Số tầng phải leo bộ quá mức bình thường; có thang máy thì bằng 0. */
export const climbFloors = (building: Building, floor: Floor): number => (building.hasElevator ? 0 : Math.max(0, floor.level - pricing.highFloor.from + 1));

/** Các tiện ích làm phòng có giá thêm bao nhiêu phần. */
export const amenityBonus = ({ amenities }: Property): number => Object.entries(amenities).reduce((sum, [id, level]) => sum + findAmenity(id).levels[level - 1]!.rentBonus, 0);

/** Giá thuê hợp lý theo mặt bằng khu vực. Công thức ở PLAN.md mục 5.1. */
export function fairRent({ property, building, floor }: Place, room: RoomShape): number {
  const { units, hasPrivateLaundry } = floors.roomSizes[room.size];
  const laundry = hasPrivateLaundry ? 1 + pricing.privateLaundry : 1 + ((floor.laundryLevel ?? 1) - 1) * pricing.sharedLaundryPerLevel;
  const height = 1 - climbFloors(building, floor) * pricing.highFloor.penalty;
  const { area } = findArea(property.regionId, property.areaId);
  return area.baseRent * units * levelFactor(room.size, room.level) * laundry * height * (1 + amenityBonus(property));
}

/** Giá niêm yết mặc định: thuê đúng mặt bằng, điện nước theo giá phổ biến. */
export function usualPrices(place: Place, room: RoomShape): Prices {
  return {
    rent: roundMoney(fairRent(place, room), 10_000),
    electricity: utilities.electricity.usual,
    water: utilities.water.usual,
    service: utilities.service.usual,
  };
}

/** Điện dùng mỗi tháng của cả hộ, chưa tính mùa. */
export function monthlyKwh(people: readonly Person[], level: number): number {
  const { kwhPerPerson, perLevel } = utilities.electricity;
  const energy = people.reduce((sum, person) => sum + person.traitIds.reduce((x, id) => x * (findTrait(id).energy ?? 1), 1), 0);
  return kwhPerPerson * (1 + (level - 1) * perLevel) * energy;
}

/** Tiền khách ước tính phải trả mỗi tháng, gồm thuê, điện, nước, dịch vụ. */
export function monthlyCost(prices: Prices, people: number, kwh: number): number {
  return prices.rent + kwh * prices.electricity + (people * utilities.water.litersPerPerson * prices.water) / 1000 + people * prices.service;
}

/** Tổng chi phí so với mặt bằng: 1 là đúng giá, 1,1 là đắt hơn 10%. */
export function costRatio(place: Place, room: RoomShape, prices: Prices, people: readonly Person[]): number {
  const kwh = monthlyKwh(people, room.level);
  const fair = { ...usualPrices(place, room), rent: fairRent(place, room) };
  return monthlyCost(prices, people.length, kwh) / monthlyCost(fair, people.length, kwh);
}

/** Như `costRatio` nhưng cho một người bình thường, dùng khi chưa biết ai thuê. */
export function listedRatio(place: Place, room: RoomShape, prices: Prices): number {
  const kwh = utilities.electricity.kwhPerPerson * (1 + (room.level - 1) * utilities.electricity.perLevel);
  const fair = { ...usualPrices(place, room), rent: fairRent(place, room) };
  return monthlyCost(prices, 1, kwh) / monthlyCost(fair, 1, kwh);
}

/**
 * Giá cao hơn mặt bằng thì nơi nhiều nhà trọ khách thấy đắt hơn, nơi ít nhà trọ thì bớt để ý.
 * Phòng càng nhỏ càng dễ bị chê đắt, vì thêm chút tiền là thuê được phòng rộng hơn. Giá rẻ thì đâu cũng như nhau.
 */
export function feltRatio({ regionId, areaId }: Property, size: RoomSize, ratio: number): number {
  return ratio <= 1 ? ratio : 1 + (ratio - 1) * (0.5 + findArea(regionId, areaId).area.competition) * pricing.dearness[size];
}

/** Khả năng khách chê đắt rồi bỏ đi luôn, theo giá cảm nhận từ `feltRatio`. */
export function walkAwayChance(felt: number): number {
  const { from, slope, max } = economy.acceptance.walkAway;
  return Math.min(max, Math.max(0, (felt - from) * slope));
}

/** Hạng phòng rộng nhất mà số tiền thuê này thuê được theo mặt bằng, cùng cấp. null là chưa đủ thuê hạng rộng hơn. */
export function roomierSize(place: Place, room: RoomShape, rent: number): RoomSize | null {
  const { units } = floors.roomSizes[room.size];
  const better = (Object.keys(floors.roomSizes) as RoomSize[]).filter((size) => floors.roomSizes[size].units > units && fairRent(place, { size, level: room.level }) <= rent);
  return better.sort((a, b) => floors.roomSizes[b].units - floors.roomSizes[a].units)[0] ?? null;
}

/** Xác suất khách bình thường nhận thuê ở tỉ lệ giá `ratio`. */
export function acceptance(ratio: number): number {
  const { steepness, middle } = economy.acceptance;
  return 1 / (1 + Math.exp(steepness * (ratio - middle)));
}

/** Lý do giá không hợp lệ, hoặc null. */
export function priceProblem(prices: Prices): string | null {
  const limits: [number, number, string][] = [
    [prices.rent, pricing.maxRent, 'Tiền thuê'],
    [prices.electricity, pricing.maxElectricity, 'Giá điện'],
    [prices.water, pricing.maxWater, 'Giá nước'],
    [prices.service, pricing.maxService, 'Phí dịch vụ'],
  ];
  for (const [value, max, name] of limits) {
    if (!Number.isSafeInteger(value) || value < 0) return `${name} phải là số từ 0 trở lên.`;
    if (value > max) return `${name} tối đa ${max.toLocaleString('vi-VN')}đ.`;
  }
  return null;
}
