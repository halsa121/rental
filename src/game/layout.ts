import { floors } from '../data';
import type { Floor, Property } from '../sim/state';

/**
 * Toạ độ thế giới, đơn vị là pixel gốc. y = 0 là mặt đất, lên cao là số âm.
 * Mỗi tầng cao 112: trong phòng 88, hành lang trước 12, mép sàn 12.
 */
export const UNIT_W = 96;
export const FLOOR_H = 112;
export const ROOM_H = 88;
export const LANE_H = 12;
export const BUILDING_X = 360;
export const STAIR_W = 64;
export const SHAFT_W = 48;
export const ROOMS_X = BUILDING_X + STAIR_W + SHAFT_W;
export const BUILDING_W = STAIR_W + SHAFT_W + UNIT_W * floors.slotUnits;
export const ROOF_H = 72;
/** Phần đất nhìn thấy được dưới mặt sân. */
export const GROUND_DEPTH = 56;
/** Bàn chân người đi ở giữa lối đi. */
export const LANE_FEET = 9;

/** Mép trên của lối đi ở một tầng, cũng là đáy của phòng. */
export function laneY(level: number): number {
  return -(level - 1) * FLOOR_H;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function slotRect(floor: Floor, index: number): Rect {
  const sizes = floors.floorTypes[floor.type].slots;
  const unitsBefore = sizes.slice(0, index).reduce((sum, size) => sum + floors.roomSizes[size].units, 0);
  const size = sizes[index];
  if (!size) throw new Error(`Tầng ${floor.level} không có ô ${index}`);
  return {
    x: ROOMS_X + unitsBefore * UNIT_W,
    y: laneY(floor.level) - ROOM_H,
    w: floors.roomSizes[size].units * UNIT_W,
    h: ROOM_H,
  };
}

export interface SlotRef {
  propertyId: number;
  floorLevel: number;
  slotIndex: number;
}

export function slotAt(property: Property, x: number, y: number): SlotRef | null {
  for (const floor of property.floors) {
    for (let i = 0; i < floor.slots.length; i++) {
      const r = slotRect(floor, i);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h + LANE_H) {
        return { propertyId: property.id, floorLevel: floor.level, slotIndex: i };
      }
    }
  }
  return null;
}

/** Vùng camera được phép nhìn tới. */
export function worldBounds(property: Property): Rect {
  const top = laneY(property.floors.length + 1) - ROOM_H - ROOF_H - 80;
  const x = -330;
  return { x, y: top, w: BUILDING_X + BUILDING_W + 170 - x, h: GROUND_DEPTH - top };
}

/** Giữ khung nhìn dài `view` trong [min, min + size]. Khung lớn hơn vùng thì đặt vùng ở giữa. */
export function clampScroll(scroll: number, view: number, min: number, size: number): number {
  if (view >= size) return min + (size - view) / 2;
  return Math.min(Math.max(scroll, min), min + size - view);
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export function defaultZoom(viewW: number, viewH: number): number {
  const fit = Math.min(Math.round(viewW / 800), Math.floor(viewH / 330));
  return Math.min(Math.max(fit, MIN_ZOOM), MAX_ZOOM);
}
