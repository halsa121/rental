import { economy, findArea, floors, hasSharedLaundry, type FloorType, type RoomSize } from '../data';
import { createRng, type RngState } from './rng';

export const SAVE_VERSION = 2;

export interface Room {
  id: number;
  size: RoomSize;
  level: number;
}

export interface Floor {
  /** Số tầng như người chơi đọc. Tầng 1 là chỗ để xe nên tầng ở đầu tiên là 2. */
  level: number;
  type: FloorType;
  /** null là ô chưa xây. Loại phòng của ô lấy từ floors.json. */
  slots: (Room | null)[];
  /** Cấp của khu giặt phơi chung đầu tầng. null là tầng có sảnh ban công. */
  laundryLevel: number | null;
}

export interface Property {
  id: number;
  regionId: string;
  areaId: string;
  name: string;
  floors: Floor[];
  hasElevator: boolean;
}

export interface GameState {
  version: number;
  seed: number;
  rng: RngState;
  /** Số tuần đã trôi qua. */
  week: number;
  /** Đồng, luôn là số nguyên. */
  cash: number;
  nextId: number;
  properties: Property[];
}

export interface NewGameOptions {
  seed: number;
  regionId: string;
  areaId: string;
  name?: string;
}

export function newGame(options: NewGameOptions): GameState {
  findArea(options.regionId, options.areaId);
  const state: GameState = {
    version: SAVE_VERSION,
    seed: options.seed >>> 0,
    rng: createRng(options.seed),
    week: 0,
    cash: economy.startCash,
    nextId: 1,
    properties: [],
  };
  state.properties.push({
    id: takeId(state),
    regionId: options.regionId,
    areaId: options.areaId,
    name: options.name ?? 'Khu trọ của tôi',
    floors: [createFloor(state, 2, floors.start.floorType, floors.start.rooms)],
    hasElevator: false,
  });
  return state;
}

export function takeId(state: GameState): number {
  return state.nextId++;
}

/** Tạo một tầng với `builtRooms` phòng cấp 1 đầu tiên, các ô còn lại để trống. */
export function createFloor(state: GameState, level: number, type: FloorType, builtRooms: number): Floor {
  return {
    level,
    type,
    slots: floors.floorTypes[type].slots.map((size, i) =>
      i < builtRooms ? { id: takeId(state), size, level: 1 } : null,
    ),
    laundryLevel: hasSharedLaundry(type) ? 1 : null,
  };
}

/** Số phòng như trên cửa: tầng 2 ô thứ nhất là 201. */
export function roomNumber(floorLevel: number, slotIndex: number): string {
  return `${floorLevel}${String(slotIndex + 1).padStart(2, '0')}`;
}
