import { findArea, floors, hasSharedLaundry } from '../data';
import type { GameState } from './state';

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
    if (property.floors.length === 0 || property.floors.length > maxFloors) {
      problems.push(`Khu trọ ${property.id} có ${property.floors.length} tầng ở`);
    }
    property.floors.forEach((floor, i) => {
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
  return problems;
}
