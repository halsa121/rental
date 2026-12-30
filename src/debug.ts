import { floors, type FloorType } from './data';
import { createFloor, type GameState } from './sim/state';

/** Thứ tự từ dưới lên của toà nhà kiểm tra. */
const TOWER: FloorType[] = ['6', '4', '3A', '3B', '2'];

/** Bản sao của ván đang chơi với toà nhà 5 tầng đủ 5 kiểu sàn, mọi phòng đã xây. Chỉ dùng khi phát triển. */
export function withDebugTower(source: GameState): GameState {
  const state = structuredClone(source);
  const property = state.properties[0]!;
  state.people = [];
  property.applicants = [];
  property.floors = TOWER.map((type, i) => createFloor(state, property, i + 2, type, floors.floorTypes[type].slots.length));
  return state;
}
