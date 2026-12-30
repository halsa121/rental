import { economy, findArea, findTrait, floors, type RoomSize } from '../data';
import type { Floor, Person, Prices, Property, Room } from './state';

const { pricing, utilities } = economy;
type RoomShape = Pick<Room, 'size' | 'level'>;

export const roundMoney = (amount: number, step = economy.roundTo): number => Math.round(amount / step) * step;

export function levelFactor(size: RoomSize, level: number): number {
  return 1 + (level - 1) * pricing.levelGain[size];
}

/** Số tầng phải leo bộ quá mức bình thường; có thang máy thì bằng 0. */
export const climbFloors = (property: Property, floor: Floor): number => (property.hasElevator ? 0 : Math.max(0, floor.level - pricing.highFloor.from + 1));

/** Giá thuê hợp lý theo mặt bằng khu vực. Công thức ở PLAN.md mục 5.1. */
export function fairRent(property: Property, floor: Floor, room: RoomShape): number {
  const { units, hasPrivateLaundry } = floors.roomSizes[room.size];
  const laundry = hasPrivateLaundry ? 1 + pricing.privateLaundry : 1 + ((floor.laundryLevel ?? 1) - 1) * pricing.sharedLaundryPerLevel;
  const height = 1 - climbFloors(property, floor) * pricing.highFloor.penalty;
  const { area } = findArea(property.regionId, property.areaId);
  return area.baseRent * units * levelFactor(room.size, room.level) * laundry * height;
}

/** Giá niêm yết mặc định: thuê đúng mặt bằng, điện nước theo giá phổ biến. */
export function usualPrices(property: Property, floor: Floor, room: RoomShape): Prices {
  return {
    rent: roundMoney(fairRent(property, floor, room), 10_000),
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
export function costRatio(property: Property, floor: Floor, room: RoomShape, prices: Prices, people: readonly Person[]): number {
  const kwh = monthlyKwh(people, room.level);
  const fair = { ...usualPrices(property, floor, room), rent: fairRent(property, floor, room) };
  return monthlyCost(prices, people.length, kwh) / monthlyCost(fair, people.length, kwh);
}

/** Như `costRatio` nhưng cho một người bình thường, dùng khi chưa biết ai thuê. */
export function listedRatio(property: Property, floor: Floor, room: RoomShape, prices: Prices): number {
  const kwh = utilities.electricity.kwhPerPerson * (1 + (room.level - 1) * utilities.electricity.perLevel);
  const fair = { ...usualPrices(property, floor, room), rent: fairRent(property, floor, room) };
  return monthlyCost(prices, 1, kwh) / monthlyCost(fair, 1, kwh);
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
