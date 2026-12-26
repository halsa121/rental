/** Kích thước dùng chung và phối cảnh một điểm tụ (tường xiên nhẹ vào giữa). */
export const CELL = 32; // một ô lưới = 32 điểm ảnh
export const COLUMN_W = 6 * CELL; // trục cầu thang + lô gia
export const G_WIDTH = 42 * CELL; // cả mặt bằng 42 ô
export const WALL = 120; // tường sau
export const DEPTH = 208; // chiều sâu sàn phòng
export const FW = 52; // tường trước thấp, có cửa và cửa sổ
export const HALL = 64; // hành lang
export const SLAB = 20;
export const FLOOR_H = WALL + DEPTH + HALL + SLAB;
export const G_DEPTH = 264;
export const SIDEWALK = 68;
export const ROAD = 76;
export const G_HEIGHT = WALL + G_DEPTH + SIDEWALK + ROAD;
export const PERSP = 0.05;

export const persp = (v: number, depth = DEPTH) => 1 - PERSP * (1 - Math.max(0, Math.min(1, v / depth)));
/** x (tính từ mép trái tòa nhà) sau khi áp phối cảnh ở độ sâu v */
export const warp = (x: number, v: number, depth = DEPTH) => G_WIDTH / 2 + (x - G_WIDTH / 2) * persp(v, depth);
export const unwarp = (x: number, v: number, depth = DEPTH) => G_WIDTH / 2 + (x - G_WIDTH / 2) / persp(v, depth);
