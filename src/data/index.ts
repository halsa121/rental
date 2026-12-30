import { z } from 'zod';
import economyJson from '../../data/economy.json';
import floorsJson from '../../data/floors.json';
import timeJson from '../../data/time.json';
import tpHcmJson from '../../data/regions/tp-hcm.json';

const positiveInt = z.number().int().positive();

const economySchema = z.strictObject({
  startCash: z.number().int().nonnegative(),
  roundTo: positiveInt,
});

const timeSchema = z.strictObject({
  secondsPerWeek: z.number().positive(),
  speeds: z.array(positiveInt).min(1),
  weeksPerMonth: positiveInt,
  monthsPerYear: positiveInt,
});

export const roomSizeSchema = z.enum(['nho', 'nhoRong', 'vua', 'toVua', 'lon']);
export const floorTypeSchema = z.enum(['6', '4', '3A', '3B', '2']);
export type RoomSize = z.infer<typeof roomSizeSchema>;
export type FloorType = z.infer<typeof floorTypeSchema>;

const levelNames = z.array(z.string().min(1));

const floorsSchema = z
  .strictObject({
    slotUnits: positiveInt,
    maxRoomLevel: positiveInt,
    roomSizes: z.record(
      roomSizeSchema,
      z.strictObject({
        name: z.string(),
        /** 1 đơn vị là 6 ô sàn, cũng là hệ số diện tích để tính giá. */
        units: z.number().positive(),
        /** Số người lớn tối đa, tăng khi phòng có thêm chỗ ngủ. */
        adultsByLevel: z.array(z.strictObject({ from: positiveInt, max: positiveInt })).min(1),
        maxChildren: z.number().int().nonnegative(),
        hasPrivateBathroom: z.literal(true),
        hasPrivateLaundry: z.boolean(),
        levelNames,
      }),
    ),
    floorTypes: z.record(
      floorTypeSchema,
      z.strictObject({
        name: z.string(),
        /** Xếp từ cầu thang ra cuối tầng. */
        slots: z.array(roomSizeSchema).min(2),
        buildFactor: z.number().positive(),
      }),
    ),
    /** `coveredFrom`: từ cấp này trở lên đồ phơi không bị ướt mưa. */
    sharedLaundry: z.strictObject({ name: z.string(), coveredFrom: positiveInt, levelNames }),
    lounge: z.strictObject({ name: z.string() }),
    start: z.strictObject({ floorType: floorTypeSchema, rooms: positiveInt }),
  })
  .superRefine((floors, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    for (const [id, type] of Object.entries(floors.floorTypes)) {
      const units = type.slots.reduce((sum, size) => sum + floors.roomSizes[size].units, 0);
      if (units !== floors.slotUnits) fail(`Sàn ${id} rộng ${units} đơn vị, phải là ${floors.slotUnits}`);
    }
    for (const { name, adultsByLevel, levelNames: names } of [...Object.values(floors.roomSizes), { ...floors.sharedLaundry, adultsByLevel: null }]) {
      if (names.length !== floors.maxRoomLevel) fail(`${name} có ${names.length} tên cấp`);
      if (adultsByLevel && adultsByLevel[0]?.from !== 1) fail(`${name} thiếu sức chứa ở cấp 1`);
      if (adultsByLevel?.some((step, i) => i > 0 && step.from <= adultsByLevel[i - 1]!.from)) fail(`${name} xếp sai thứ tự sức chứa`);
    }
  });

const regionSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  climate: z.enum(['bac', 'trung', 'nam']),
  areas: z
    .array(z.strictObject({ id: z.string(), name: z.string(), maxLivingFloors: positiveInt }))
    .min(1),
});
export type Region = z.infer<typeof regionSchema>;
export type Area = Region['areas'][number];

export const economy = economySchema.parse(economyJson);
export const time = timeSchema.parse(timeJson);
export const floors = floorsSchema.parse(floorsJson);
export const regions: Region[] = [regionSchema.parse(tpHcmJson)];

/** Số người lớn tối đa của phòng ở một cấp. */
export function maxAdults(size: RoomSize, level: number): number {
  return floors.roomSizes[size].adultsByLevel.findLast((step) => step.from <= level)!.max;
}

/** Tầng có phòng không giặt phơi riêng thì đầu tầng là khu giặt chung, nếu không là sảnh ban công. */
export function hasSharedLaundry(type: FloorType): boolean {
  return floors.floorTypes[type].slots.some((size) => !floors.roomSizes[size].hasPrivateLaundry);
}

export function findArea(regionId: string, areaId: string): { region: Region; area: Area } {
  const region = regions.find((r) => r.id === regionId);
  const area = region?.areas.find((a) => a.id === areaId);
  if (!region || !area) throw new Error(`Không có khu vực ${regionId}/${areaId}`);
  return { region, area };
}
