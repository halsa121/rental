/** Hình học mặt cắt 3 tường (px thế giới, lưới 16×16). Mọi tầng dùng chung nên khít từng pixel. */
export const CELL = 16;
export const WALL_H = 58;
export const ROOM_D = 6 * CELL;
export const HALL_D = 2 * CELL;
export const SLAB = 14;
export const FLOOR_H = WALL_H + ROOM_D + HALL_D + SLAB;
/** Trục cầu thang + lô gia tiện ích đầu tầng: 6 ô. */
export const CORE_W = 6 * CELL;
export const ROOMS_W = 36 * CELL;
export const BUILDING_W = CORE_W + ROOMS_W;
/** Tháp thang máy kính gắn ngoài hồi trái. */
export const LIFT_W = 44;
export const LIFT_X = -LIFT_W;
/** Nửa bề dày vách và độ vát của tường bên: trong hẹp, ngoài rộng tạo điểm tụ nhẹ. */
export const CAP = 3;
export const SPLAY_BACK = 9;
export const SPLAY_FRONT = 4;
export const HALL_Y = WALL_H + ROOM_D;

export const GROUND_D = 8 * CELL;
/** Dải mặt tiền trước hàng rào: vỉa hè rồi đường nhựa. */
export const FENCE_Y = WALL_H + GROUND_D;
export const SIDEWALK_D = 40;
export const ROAD_D = 74;
export const GROUND_H = FENCE_Y + SIDEWALK_D + ROAD_D;
export const PARK_X = CORE_W;
export const PARK_W = 30 * CELL;
export const TRASH_X = CORE_W + PARK_W;
export const TRASH_W = 6 * CELL;
export const GATE_X = 292;
export const GATE_W = 88;
export const WICKET_X = 250;
export const WICKET_W = 26;

/** y đỉnh của tầng: 0 = Tầng Trệt, 1.. = các tầng phòng. */
export const floorTop = (level: number) => (level === 0 ? 0 : -FLOOR_H * level);

/** Mép sàn trái/phải của phòng rộng W tại độ sâu fy. */
export const edgeL = (fy: number) => Math.round(CAP + SPLAY_BACK - ((SPLAY_BACK - SPLAY_FRONT) * fy) / ROOM_D);
