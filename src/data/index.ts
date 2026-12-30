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

export const roomSizeSchema = z.enum(['nho', 'vua', 'lon', 'lonNhat']);
export const floorTypeSchema = z.enum(['6', '4', '3', '2']);
export type RoomSize = z.infer<typeof roomSizeSchema>;
export type FloorType = z.infer<typeof floorTypeSchema>;

const floorsSchema = z
  .strictObject({
    slotUnits: positiveInt,
    maxRoomLevel: positiveInt,
    artTiers: z.array(positiveInt).min(1),
    roomSizes: z.record(
      roomSizeSchema,
      z.strictObject({
        name: z.string(),
        units: z.number().positive(),
        maxAdults: positiveInt,
        maxChildren: z.number().int().nonnegative(),
      }),
    ),
    floorTypes: z.record(
      floorTypeSchema,
      z.strictObject({
        name: z.string(),
        slots: z.array(roomSizeSchema).min(2),
        sharedUnits: z.number().nonnegative(),
      }),
    ),
    start: z.strictObject({ floorType: floorTypeSchema, rooms: positiveInt }),
  })
  .superRefine((floors, ctx) => {
    for (const [id, type] of Object.entries(floors.floorTypes)) {
      const units = type.slots.reduce((sum, size) => sum + floors.roomSizes[size].units, type.sharedUnits);
      if (units !== floors.slotUnits) {
        ctx.addIssue({ code: 'custom', message: `Sàn ${id} rộng ${units} ô, phải là ${floors.slotUnits} ô` });
      }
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

export function findArea(regionId: string, areaId: string): { region: Region; area: Area } {
  const region = regions.find((r) => r.id === regionId);
  const area = region?.areas.find((a) => a.id === areaId);
  if (!region || !area) throw new Error(`Không có khu vực ${regionId}/${areaId}`);
  return { region, area };
}
