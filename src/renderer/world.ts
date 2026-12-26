/** Kích thước và quy đổi tọa độ của cả thế giới */
import { FLOOR_TYPES, TILE } from '../data/config';
import type { Branch } from '../engine/types';
import { COLUMN_W } from './cutaway/laundry';
import { G_HEIGHT, G_WIDTH } from './cutaway/ground';
import { DEPTH, WALL } from './cutaway/room';

export const HALL = 32;
export const SLAB = 10;
export const FLOOR_H = WALL + DEPTH + HALL + SLAB;
export const BX = 64; // mép trái tòa nhà (chừa chỗ trục thang máy)
export const TOP = 84;
export const AMENITY_H = 92;
export const WORLD_W = BX + G_WIDTH + 16;
export const SHAFT_X = 14;

export const worldHeight = (floors: number) => TOP + floors * FLOOR_H + G_HEIGHT + AMENITY_H;

/** y của chân tường sau (v = 0). floor = 0 là tầng trệt. */
export const floorY = (floor: number, floors: number) =>
  TOP + (floors - floor) * FLOOR_H + WALL;

export const floorTop = (floor: number, floors: number) => floorY(floor, floors) - WALL;

/** Vị trí x của phòng thứ i trên một tầng */
export function roomX(b: Branch, floorNo: number, i: number, cells: number[]) {
  let x = BX + COLUMN_W;
  for (let k = 0; k < i; k++) x += cells[k] * TILE;
  return x;
}

export const floorColumn = (b: Branch, floorNo: number) => FLOOR_TYPES[b.floors[floorNo - 1].type].column;
