import { z } from 'zod';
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

// ---- Lựa chọn của người chơi, không thuộc ván nào ---------------------------

function storePreference(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* không lưu được thì lần sau dùng mặc định */ }
}

/** Chưa có, đọc không được hoặc bị sửa sai thì dùng `fallback`. */
function loadPreference<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  try {
    const parsed = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

const PAUSE_KEY = 'khu-tro:dung-khi-co-khach';
export const storePauseForVisitors = (on: boolean): void => storePreference(PAUSE_KEY, on ? 1 : 0);
export const loadPauseForVisitors = (): boolean => loadPreference(PAUSE_KEY, z.number(), 1) !== 0;

const volume = z.number().min(0).max(100);
const soundSchema = z.strictObject({ muted: z.boolean(), music: volume, ambience: volume, effects: volume });
/** Độ to từng loại tiếng, 0 đến 100. */
export type SoundSettings = z.infer<typeof soundSchema>;
const SOUND_KEY = 'khu-tro:am-thanh';
export const storeSound = (settings: SoundSettings): void => storePreference(SOUND_KEY, settings);
export const loadSound = (): SoundSettings => loadPreference(SOUND_KEY, soundSchema, { muted: false, music: 60, ambience: 60, effects: 70 });

const guideSchema = z.strictObject({ on: z.boolean(), seen: z.array(z.string()), tucked: z.boolean().optional() });
/** Hướng dẫn đang bật hay tắt, đã thu vào nút i chưa, và những bảng người chơi đã mở theo hướng dẫn. */
export type GuideState = z.infer<typeof guideSchema>;
const GUIDE_KEY = 'khu-tro:huong-dan';
export const storeGuide = (state: GuideState): void => storePreference(GUIDE_KEY, state);
/** null là chưa từng chơi với hướng dẫn. */
export const loadGuide = (): GuideState | null => loadPreference(GUIDE_KEY, guideSchema.nullable(), null);
