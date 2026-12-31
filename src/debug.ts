import { floors, type FloorType, type RoomSize } from './data';
import { createFloor, SIDES, type GameState } from './sim/state';

/** Thứ tự từ dưới lên của toà nhà kiểm tra. */
const TOWER: FloorType[] = ['9', '6', '4', '3A', '3B', '2'];

/** Đổi cấp mọi phòng cùng hạng, hoặc mọi khu giặt chung. Chỉ dùng khi phát triển. */
export function withLevel(source: GameState, what: RoomSize | 'giat-phoi', level: number): GameState {
  const state = structuredClone(source);
  for (const floor of state.properties[0]!.buildings.flatMap((building) => building.floors)) {
    if (what === 'giat-phoi') { if (floor.laundryLevel !== null) floor.laundryLevel = level; } else for (const room of floor.slots) if (room?.size === what) room.level = level;
  }
  return state;
}

/** Bản sao của ván đang chơi với `count` toà nhà 6 tầng đủ 6 kiểu sàn, mọi phòng đã xây. Chỉ dùng khi phát triển. */
export function withDebugTower(source: GameState, count = 1): GameState {
  const state = structuredClone(source);
  const property = state.properties[0]!;
  state.people = {};
  property.applicants = [];
  property.buildings = SIDES.slice(0, count).map((side) => ({ side, floors: [], hasElevator: false }));
  for (const building of property.buildings) TOWER.forEach((type, i) => building.floors.push(createFloor(state, { property, building }, i + 2, type, floors.floorTypes[type].slots.length)));
  return state;
}
