/** Kích thước và quy đổi tọa độ của cả thế giới */
import { FLOOR_TYPES } from '../data/config';
import type { Branch } from '../engine/types';
import { CELL, COLUMN_W, DEPTH, FLOOR_H, G_DEPTH, G_HEIGHT, G_WIDTH, WALL, warp } from './geom';

export { FLOOR_H, HALL, SLAB } from './geom';

export const BX = 96; // mép trái tòa nhà (chừa chỗ trục thang máy)
export const TOP = 170;
export const AMENITY_H = 196;
export const WORLD_W = BX + G_WIDTH + 40;
export const SHAFT_X = 14;

export const worldHeight = (floors: number) => TOP + floors * FLOOR_H + G_HEIGHT + AMENITY_H;

/** y của chân tường sau (v = 0). floor = 0 là tầng trệt. */
export const floorY = (floor: number, floors: number) => TOP + (floors - floor) * FLOOR_H + WALL;

export const floorTop = (floor: number, floors: number) => floorY(floor, floors) - WALL;

/** Vị trí x (chưa áp phối cảnh) của phòng thứ i trên một tầng */
export function roomX(_b: Branch, _floorNo: number, i: number, cells: number[]) {
  let x = BX + COLUMN_W;
  for (let k = 0; k < i; k++) x += cells[k] * CELL;
  return x;
}

/** x trên màn hình của một điểm (x, v) ở tầng floor, sau phối cảnh */
export const screenX = (x: number, v: number, floor: number) => BX + warp(x - BX, v, floor === 0 ? G_DEPTH : DEPTH);

export const floorColumn = (b: Branch, floorNo: number) => FLOOR_TYPES[b.floors[floorNo - 1].type].column;
