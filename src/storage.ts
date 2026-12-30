import { pack, unpack, type LoadResult } from './sim/save';
import type { GameState } from './sim/state';

const KEY = 'khu-tro:save';
const BROKEN_KEY = 'khu-tro:save-hong';

/** false khi trình duyệt chặn hoặc hết chỗ. */
export function storeGame(state: GameState): boolean {
  try {
    localStorage.setItem(KEY, pack(state));
    return true;
  } catch {
    return false;
  }
}

/** null khi chưa từng lưu. Save không đọc được thì cất riêng một bản, không ghi đè mất. */
export function loadGame(): LoadResult | null {
  try {
    const packed = localStorage.getItem(KEY);
    if (packed === null) return null;
    const result = unpack(packed);
    if (!result.ok) localStorage.setItem(BROKEN_KEY, packed);
    return result;
  } catch {
    return null;
  }
}

const PAUSE_KEY = 'khu-tro:dung-khi-co-khach';

/** Lựa chọn của người chơi, không thuộc ván nào. */
export function storePauseForVisitors(on: boolean): void {
  try {
    localStorage.setItem(PAUSE_KEY, on ? '1' : '0');
  } catch { /* không lưu được thì lần sau dùng mặc định */ }
}

export function loadPauseForVisitors(): boolean {
  try {
    return localStorage.getItem(PAUSE_KEY) !== '0';
  } catch {
    return true;
  }
}
