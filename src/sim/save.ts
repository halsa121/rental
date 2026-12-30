import LZString from 'lz-string';
import { z } from 'zod';
import { floorTypeSchema, roomSizeSchema } from '../data';
import { findProblems } from './invariants';
import { SAVE_VERSION, type GameState } from './state';

const int = z.number().int();
const uint32 = int.min(0).max(0xffff_ffff);

const stateSchema: z.ZodType<GameState> = z.strictObject({
  version: z.literal(SAVE_VERSION),
  seed: uint32,
  rng: z.strictObject({ applicants: uint32, events: uint32, lifecycle: uint32, misc: uint32 }),
  week: int.nonnegative(),
  cash: int,
  nextId: int.positive(),
  properties: z.array(
    z.strictObject({
      id: int,
      regionId: z.string(),
      areaId: z.string(),
      name: z.string(),
      floors: z.array(
        z.strictObject({
          level: int,
          type: floorTypeSchema,
          slots: z.array(z.strictObject({ id: int, size: roomSizeSchema, level: int }).nullable()),
          laundryLevel: int.nullable(),
        }),
      ),
      hasElevator: z.boolean(),
    }),
  ),
});

/** Đổi save bản n sang bản n+1. Tăng SAVE_VERSION thì thêm một mục ở đây. */
const migrations: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {
  // Bản 1 chỉ có sàn 6 phòng nhỏ, chưa có khu giặt phơi chung.
  1: (old) => ({
    ...old,
    properties: (old['properties'] as { floors: object[] }[]).map((property) => ({
      ...property,
      floors: property.floors.map((floor) => ({ ...floor, laundryLevel: 1 })),
    })),
  }),
};

const DAMAGED = 'File lưu bị hỏng hoặc đã bị sửa sai.';

export type LoadResult = { ok: true; state: GameState } | { ok: false; reason: string };

/** JSON đọc được bằng mắt, dùng khi xuất file. */
export function toJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function fromJson(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'File này không phải file lưu của Khu Trọ.' };
  }
  if (typeof raw !== 'object' || raw === null || !('version' in raw) || typeof raw.version !== 'number') {
    return { ok: false, reason: 'File này không phải file lưu của Khu Trọ.' };
  }
  let data = raw as Record<string, unknown> & { version: number };
  if (data.version > SAVE_VERSION) {
    return { ok: false, reason: 'File lưu này từ bản game mới hơn. Hãy tải lại trang để cập nhật game.' };
  }
  while (data.version < SAVE_VERSION) {
    const migrate = migrations[data.version];
    if (!migrate) return { ok: false, reason: 'File lưu này quá cũ, bản game hiện tại không đọc được.' };
    try {
      data = { ...migrate(data), version: data.version + 1 };
    } catch {
      return { ok: false, reason: DAMAGED };
    }
  }
  const parsed = stateSchema.safeParse(data);
  if (!parsed.success || findProblems(parsed.data).length > 0) {
    return { ok: false, reason: DAMAGED };
  }
  return { ok: true, state: parsed.data };
}

/** Bản nén cho localStorage. */
export function pack(state: GameState): string {
  return LZString.compressToUTF16(JSON.stringify(state));
}

export function unpack(packed: string): LoadResult {
  return fromJson(LZString.decompressFromUTF16(packed) ?? '');
}
