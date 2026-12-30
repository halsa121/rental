import { floors, hasSharedLaundry, type FloorType } from '../data';
import type { Floor, Property } from '../sim/state';

/**
 * Toạ độ thế giới, 16 đơn vị là một ô sàn. Nhìn chếch từ trên: y tăng là đi lại gần người xem.
 * y = 0 là chân mặt trước toà nhà ở tầng trệt, lên cao là số âm.
 * Mỗi tầng cao 208: phòng 166 (tường sau 70, sàn sâu 96), hành lang trước 32, mặt tấm sàn 10.
 */
export const UNIT_W = 96;
export const ROOM_H = 166;
export const LANE_H = 32;
export const SLAB_H = 10;
export const FLOOR_H = ROOM_H + LANE_H + SLAB_H;
export const BUILDING_X = 360;
/** Ô đầu tầng: cầu thang bên trái, khu giặt phơi chung hoặc sảnh ban công bên phải. */
export const BAY_W = 96;
export const STAIR_W = 40;
export const ROOMS_X = BUILDING_X + BAY_W;
export const BUILDING_W = BAY_W + UNIT_W * floors.slotUnits;
/** Tháp thang máy đứng sát hồi trái. */
export const ELEVATOR_W = 48;
export const LIFT_X = BUILDING_X - ELEVATOR_W / 2;
/** Hình mái cao bấy nhiêu, đã gồm mặt tấm sàn ở đáy. */
export const ROOF_H = 146;
/** Sân sâu 96 sau mặt nhà và 32 trước mặt nhà, rồi tới vỉa hè và đường. */
export const YARD_BACK = -96;
export const YARD_FRONT = 32;
export const ROAD_BOTTOM = 160;
/** Mép trước vỉa hè, sát lòng đường. */
export const CURB_Y = 68;
export const YARD_RIGHT = BUILDING_X + BUILDING_W + 144;
/** Bàn chân người đi giữa hành lang, tính từ mép trên hành lang. */
export const LANE_FEET = 19;

/** Cổng ở mép trước sân; lối đi giữa hai cánh cổng. */
export const GATE_X = 84;
export const GATE_WAY = GATE_X + 88;
/** Lối đi trong sân, chạy trước mặt nhà. */
export const YARD_FEET = 14;
/** Lòng cầu thang, và chỗ chân bậc đầu, bậc cuối tính từ mép trên hành lang của tầng mà thang dẫn lên. */
export const STAIR_X = BUILDING_X + 2 + STAIR_W / 2;
export const STAIR_FOOT = LANE_H - 2 + 160;
export const STAIR_TOP = LANE_H - 2;

/** Mọi thứ đứng trên mặt đất xếp lớp theo chân: `ground + y`. Toà nhà có chân ở y = 0, các lớp trong nhà cách nhau phần lẻ. */
export const DEPTH = { sky: 0, far: 1, land: 2, ground: 200, night: 1000, light: 1001, select: 1002 };
export const IN_HOUSE = { room: 0, stairs: 0.1, people: 0.2, rail: 0.3, label: 0.4 };
/** Lớp của người có chân ở (x, y). Ai ở sau vạch mặt nhà là đang ở trong nhà. */
export function depthAt(x: number, y: number): number {
  const indoors = y <= 0 && x >= BUILDING_X - ELEVATOR_W && x <= BUILDING_X + BUILDING_W;
  return DEPTH.ground + (indoors ? IN_HOUSE.people + y * 1e-5 : y);
}

/** Mép trên của hành lang ở một tầng, cũng là đáy của phòng. */
export function laneY(level: number): number {
  return -(level - 1) * FLOOR_H;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function slotRect(floor: { level: number; type: FloorType }, index: number): Rect {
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

/** Phần chọn được của ô đầu tầng: khu giặt phơi chung hoặc sảnh, không gồm cầu thang. */
export function bayRect(floor: { level: number }): Rect {
  const x = BUILDING_X + STAIR_W + 6;
  return { x, y: laneY(floor.level) - ROOM_H, w: ROOMS_X - x, h: ROOM_H };
}

export interface SlotRef {
  propertyId: number;
  floorLevel: number;
  /** Số thứ tự ô phòng, hoặc `bay` là ô đầu tầng. */
  slotIndex: number | 'bay';
}

export function refRect(floor: Floor, slotIndex: SlotRef['slotIndex']): Rect {
  return slotIndex === 'bay' ? bayRect(floor) : slotRect(floor, slotIndex);
}

export function slotAt(property: Property, x: number, y: number): SlotRef | null {
  for (const floor of property.floors) {
    for (const slotIndex of ['bay', ...floor.slots.keys()] as const) {
      const r = refRect(floor, slotIndex);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h + LANE_H) {
        return { propertyId: property.id, floorLevel: floor.level, slotIndex };
      }
    }
  }
  return null;
}

export const bayName = (type: FloorType): string => (hasSharedLaundry(type) ? floors.sharedLaundry : floors.lounge).name;

/** Vùng camera được phép nhìn tới. */
export function worldBounds(property: Property): Rect {
  const top = laneY(property.floors.length + 1) - ROOM_H - ROOF_H - 40;
  const x = -170;
  return { x, y: top, w: YARD_RIGHT + 130 - x, h: ROAD_BOTTOM - top };
}

/** Giữ khung nhìn dài `view` trong [min, min + size]. Khung lớn hơn vùng thì đặt vùng ở giữa. */
export function clampScroll(scroll: number, view: number, min: number, size: number): number {
  if (view >= size) return min + (size - view) / 2;
  return Math.min(Math.max(scroll, min), min + size - view);
}

/** Hình có 2 điểm ảnh mỗi đơn vị, nên x2 là nét nguyên gốc và x3 sẽ méo điểm ảnh. */
export const ZOOMS = [1, 2, 4] as const;

export function defaultZoom(viewW: number): number {
  return viewW >= 1000 ? 2 : 1;
}

/** Mức zoom kế tiếp theo hướng `step`, đứng yên ở hai đầu. */
export function nextZoom(zoom: number, step: number): number {
  const i = ZOOMS.findIndex((z) => z >= zoom) + Math.sign(step);
  return ZOOMS[Math.min(Math.max(i, 0), ZOOMS.length - 1)]!;
}
