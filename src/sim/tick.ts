import type { GameState } from './state';

/**
 * Đi tới một tuần. Thứ tự các bước nằm ở PLAN.md mục 5.7, mỗi giai đoạn nối thêm vào đây.
 * Sửa trực tiếp `state`. Không đọc giờ thật, không dùng Math.random.
 */
export function tick(state: GameState): void {
  state.week += 1;
}
