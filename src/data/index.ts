import { z } from 'zod';
import adsJson from '../../data/ads.json';
import economyJson from '../../data/economy.json';
import floorsJson from '../../data/floors.json';
import jobsJson from '../../data/jobs.json';
import lifeJson from '../../data/life.json';
import looksJson from '../../data/looks.json';
import namesJson from '../../data/names.json';
import timeJson from '../../data/time.json';
import traitsJson from '../../data/traits.json';
import tpHcmJson from '../../data/regions/tp-hcm.json';

const positiveInt = z.number().int().positive();

const timeSchema = z.strictObject({
  secondsPerWeek: z.number().positive(),
  speeds: z.array(positiveInt).min(1),
  weeksPerMonth: positiveInt,
  monthsPerYear: positiveInt,
});

export const roomSizeSchema = z.enum(['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon']);
export const floorTypeSchema = z.enum(['9', '6', '4', '3A', '3B', '2']);
export type RoomSize = z.infer<typeof roomSizeSchema>;
export type FloorType = z.infer<typeof floorTypeSchema>;

const money = z.number().int().nonnegative();
const share = z.number().min(0).max(1);
const range = z.tuple([z.number(), z.number()]).refine(([low, high]) => low <= high, 'Khoảng bị ngược');
const byMonth = z.array(z.number().positive()).length(12);

const economySchema = z.strictObject({
  startCash: money,
  /** Mọi hoá đơn làm tròn đến số tiền này. */
  roundTo: positiveInt,
  pricing: z.strictObject({
    /** Giá thuê tăng thêm bao nhiêu phần mỗi cấp. */
    levelGain: z.record(roomSizeSchema, share),
    privateLaundry: share,
    sharedLaundryPerLevel: share,
    /** Không có thang máy thì từ tầng `from` mỗi tầng giảm `penalty`. */
    highFloor: z.strictObject({ from: positiveInt, penalty: share }),
    maxRent: money,
    maxElectricity: money,
    maxWater: money,
    maxService: money,
  }),
  /** `cost` là giá chủ trọ trả, `usual` là giá phổ biến thu khách. */
  utilities: z.strictObject({
    electricity: z.strictObject({ cost: money, usual: money, kwhPerPerson: positiveInt, perLevel: share }),
    water: z.strictObject({ cost: money, usual: money, litersPerPerson: positiveInt }),
    service: z.strictObject({ cost: money, usual: money }),
  }),
  /** Giá xây ở sim/building.ts. `growth` là hệ số nhân mỗi cấp hoặc mỗi tầng. */
  building: z.strictObject({
    /** Nhân với (hệ số diện tích)^sizePower. */
    room: z.strictObject({ base: positiveInt, sizePower: z.number().positive() }),
    /** Nhân với hệ số diện tích. */
    upgrade: z.strictObject({ base: positiveInt, growth: z.number().min(1) }),
    laundry: z.strictObject({ base: positiveInt, growth: z.number().min(1) }),
    /** Nhân với hệ số kiểu sàn. `rooms` là số phòng được giao kèm. */
    floor: z.strictObject({ base: positiveInt, growth: z.number().min(1), rooms: positiveInt.min(2) }),
    /** Tính theo số tầng ở. Xây thêm tầng sau này phải trả thêm `perFloor`. */
    elevator: z.strictObject({ base: positiveInt, perFloor: money, upkeep: money, upkeepPerFloor: money }),
    /** Sang lô đất bên cạnh, san nền và xây tầng trệt. Tiền thuê đất hằng tháng tính thêm như lô đầu. */
    lot: z.strictObject({ cost: positiveInt }),
  }),
  maintenance: z.strictObject({ perRoom: money, perUnit: money, rentShare: share }),
  /** Xác suất nhận thuê = 1 / (1 + e^(steepness × (r − middle))). Các khoản còn lại cộng vào r. */
  acceptance: z.strictObject({
    steepness: z.number().positive(),
    middle: z.number().positive(),
    incomeShare: share,
    perDepositMonth: share,
    wrongTerm: share,
    perSpareLevel: share,
    /** Người già, con nhỏ ngại mỗi tầng cao khi không có thang máy. */
    climbPerFloor: share,
  }),
  contract: z.strictObject({
    termMonths: z.array(positiveInt).min(1),
    depositMonths: z.array(money).min(1),
    noticeWeeks: positiveInt,
    /** Nợ từ mấy tháng tiền nhà thì được chấm dứt mà không phải đền. */
    evictDebtMonths: positiveInt,
    payChance: share,
  }),
  applicants: z.strictObject({ maxWaiting: positiveInt, waitWeeks: range, offers: positiveInt, interestWhenFull: share, sureVisitFrom: z.number().min(0) }),
  satisfaction: z.strictObject({
    base: z.number(),
    weeklyShift: share,
    pricePerPercent: z.number().positive(),
    priceRange: range,
    perSpareLevel: z.number(),
    levelRange: range,
    sharedLaundryMax: z.number(),
    /** Trừ bấy nhiêu cho mỗi phòng vượt sức phục vụ của khu giặt. */
    laundryQueue: z.number(),
    perExtraPerson: z.number(),
    crowdMax: z.number(),
    climbPerFloor: z.number(),
    /** Có bố mẹ, con cái, người yêu ở phòng khác trong khu trọ. */
    familyNearby: z.number(),
    complainBelow: z.number(),
    complainEveryWeeks: positiveInt,
    leaveBelow: z.number(),
    leaveAfterWeeks: positiveInt,
    leaveChance: share,
    renewFrom: z.number(),
    renewSpan: z.number().positive(),
    renewRange: range,
  }),
  reputation: z.strictObject({ start: z.number().min(0).max(100), weeklyShift: share }),
  bankruptcy: z.strictObject({ negativeMonths: positiveInt, debtMonths: positiveInt, debtFloor: money }),
  familyLoan: z.strictObject({ amount: positiveInt, months: positiveInt }),
});

const weights = z.record(z.string(), z.number().nonnegative());

/** Kênh tìm khách. `weeks` bằng 0 là luôn chạy, không phải mua. */
const adSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  note: z.string(),
  cost: money,
  weeks: money,
  /** Số người tới hỏi trung bình mỗi tuần khi nhu cầu bình thường. */
  perWeek: z.number().positive(),
  segments: weights,
});
export type AdChannel = z.infer<typeof adSchema>;

export const householdSchema = z.enum(['single', 'roommates', 'couple', 'singleParent', 'family']);
export type HouseholdKind = z.infer<typeof householdSchema>;

const segmentSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  age: range,
  jobs: z.array(z.strictObject({ id: z.string(), name: z.string(), income: range })).min(1),
  households: z.partialRecord(householdSchema, share),
  /** Tỉ lệ khách đòi phòng từ cấp 1, 2, 3... */
  minLevels: z.array(share).min(1),
  /** Hệ số diện tích nhỏ nhất khách chịu ở, kèm tỉ lệ. */
  minUnits: z.record(z.string(), share.positive()),
  termMonths: weights,
});
export type Segment = z.infer<typeof segmentSchema>;

const traitSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  note: z.string(),
  payChance: share.optional(),
  /** Nhân vào lượng điện dùng. */
  energy: z.number().positive().optional(),
  /** Cộng vào tỉ lệ giá khi cân nhắc thuê. */
  priceSense: z.number().optional(),
  mood: z.number().optional(),
  /** Nhân vào phí bảo trì phòng. */
  wear: z.number().positive().optional(),
});
export type Trait = z.infer<typeof traitSchema>;

export const genderSchema = z.enum(['nam', 'nu']);
export type Gender = z.infer<typeof genderSchema>;
const givenNames = z.strictObject({ middle: z.array(z.string()).min(1), given: z.array(z.string()).min(1) });
const namesSchema = z.strictObject({ family: z.array(z.string()).min(1), nam: givenNames, nu: givenNames });
export const skinSchema = z.enum(['sang', 'vang', 'ngam']);
export type SkinTone = z.infer<typeof skinSchema>;
/** Bộ hình nhân vật dùng được cho giới tính và độ tuổi nào. Lớn lên thì đổi sang bộ khác cùng màu da. */
const lookSchema = z.strictObject({ id: z.string(), gender: genderSchema, skin: skinSchema, ages: range });

/** Vòng đời. `yearly` là xác suất mỗi năm, sim/lifecycle.ts đổi sang tuần. */
const lifeSchema = z.strictObject({
  yearly: z.strictObject({ love: share, marry: share, birth: share, changeJob: share, leaveHome: share }),
  /** `neighbour`: có người hợp trong xóm thì bấy nhiêu phần là yêu người trong xóm. */
  love: z.strictObject({ age: range, maxGap: positiveInt, neighbour: share }),
  /** `waitWeeks`: cưới xong mà phải tìm phòng thì đợi chủ trọ trả lời bấy nhiêu tuần. */
  marry: z.strictObject({ minAge: positiveInt, afterWeeks: positiveInt, waitWeeks: positiveInt }),
  birth: z.strictObject({ motherAge: range, gapWeeks: positiveInt }),
  /** `rentNearby`: phần con cái muốn thuê phòng khác trong khu trọ thay vì đi nơi khác. */
  leaveHome: z.strictObject({ from: positiveInt, latest: positiveInt, rentNearby: share }),
  study: z.strictObject({ from: positiveInt, chance: share, jobId: z.string(), until: positiveInt, graduateSegments: z.array(z.string()).min(1), workSegments: z.array(z.string()).min(1) }),
  work: z.strictObject({ incomeChange: range, maxIncome: money }),
  retire: z.strictObject({ from: positiveInt, incomeShare: share, job: z.strictObject({ id: z.string(), name: z.string() }) }),
  /** Các mốc [tuổi, xác suất mất trong năm], ở giữa thì nội suy. */
  death: z.array(z.tuple([positiveInt, share])).min(2),
  /** Cộng ngay vào mức hài lòng của người trong nhà. */
  mood: z.strictObject({ love: z.number(), marry: z.number(), birth: z.number(), grief: z.number() }),
  newlywedSegment: z.string(),
  /** Người đã rời đi và không còn liên quan tới ai trong xóm thì sau bấy lâu được xoá khỏi ván. */
  forgetAfterWeeks: positiveInt,
});

const levelNames = z.array(z.string().min(1));

const floorsSchema = z
  .strictObject({
    /** Bề ngang dãy phòng, 1 là 6 ô sàn. */
    slotWidth: positiveInt,
    maxRoomLevel: positiveInt,
    roomSizes: z.record(
      roomSizeSchema,
      z.strictObject({
        name: z.string(),
        /** Bề ngang trên màn hình, 1 là 6 ô sàn. */
        width: z.number().positive(),
        /** Hệ số diện tích để tính giá thuê, giá xây. Phòng ngủ phụ còn để thô nên chưa tính vào đây. */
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
    /** `serves`: ở mỗi cấp, mấy phòng dùng chung thì chưa phải chờ. */
    sharedLaundry: z.strictObject({ name: z.string(), coveredFrom: positiveInt, serves: z.array(positiveInt), levelNames }),
    lounge: z.strictObject({ name: z.string() }),
    start: z.strictObject({ floorType: floorTypeSchema, rooms: positiveInt }),
  })
  .superRefine((floors, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    for (const [id, type] of Object.entries(floors.floorTypes)) {
      const width = type.slots.reduce((sum, size) => sum + floors.roomSizes[size].width, 0);
      if (width !== floors.slotWidth) fail(`Sàn ${id} rộng ${width}, phải là ${floors.slotWidth}`);
    }
    if (floors.sharedLaundry.serves.length !== floors.maxRoomLevel) fail('Khu giặt chung thiếu sức phục vụ theo cấp');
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
  /** Hệ số dùng điện theo tháng, mùa nóng cao hơn. */
  electricityByMonth: byMonth,
  areas: z
    .array(
      z.strictObject({
        id: z.string(),
        name: z.string(),
        maxLivingFloors: positiveInt,
        /** Giá thuê phổ biến của Phòng Nhỏ cấp 1. */
        baseRent: positiveInt,
        /** Tiền thuê đất chủ trọ trả mỗi tháng cho mỗi lô, dù có khách hay không. */
        landRent: money,
        demand: z.number().positive(),
        demandByMonth: byMonth,
        /** `capacity`: càng gần số hộ này thì nhóm đó càng khó kiếm thêm. */
        segments: z.record(z.string(), z.strictObject({ weight: z.number().nonnegative(), capacity: positiveInt })),
      }),
    )
    .min(1),
});
export type Region = z.infer<typeof regionSchema>;
export type Area = Region['areas'][number];

export const economy = economySchema.parse(economyJson);
export const time = timeSchema.parse(timeJson);
export const floors = floorsSchema.parse(floorsJson);
export const ads = z.array(adSchema).min(1).parse(adsJson);
export const segments = z.array(segmentSchema).min(1).parse(jobsJson);
export const traits = z.array(traitSchema).min(1).parse(traitsJson);
export const names = namesSchema.parse(namesJson);
export const life = lifeSchema.parse(lifeJson);
export const looks = z.array(lookSchema).min(1).parse(looksJson);
export const regions: Region[] = [regionSchema.parse(tpHcmJson)];

/** Các kiểu sàn từ rẻ tới đắt. Không dùng thứ tự khoá: khoá dạng số luôn bị đẩy lên trước. */
export const floorTypeList = (Object.keys(floors.floorTypes) as FloorType[]).sort((a, b) => floors.floorTypes[a].buildFactor - floors.floorTypes[b].buildFactor);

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

function byId<T extends { id: string }>(list: readonly T[], what: string): (id: string) => T {
  const map = new Map(list.map((item) => [item.id, item]));
  if (map.size !== list.length) throw new Error(`${what} bị trùng mã`);
  return (id) => {
    const found = map.get(id);
    if (!found) throw new Error(`Không có ${what} ${id}`);
    return found;
  };
}

export const findAd = byId(ads, 'kênh tìm khách');
export const findSegment = byId(segments, 'nhóm khách');
export const findTrait = byId(traits, 'tính cách');
export const findJob = byId<{ id: string; name: string }>([...segments.flatMap((segment) => segment.jobs), life.retire.job], 'nghề');
export const findLook = byId(looks, 'bộ hình');

[life.newlywedSegment, ...life.study.graduateSegments, ...life.study.workSegments].forEach(findSegment);
findJob(life.study.jobId);
// Tuổi nào cũng phải có hình
for (const gender of genderSchema.options) for (let age = 0; age <= 120; age++) if (!looks.some((look) => look.gender === gender && age >= look.ages[0] && age <= look.ages[1])) throw new Error(`Thiếu hình ${gender} ${age} tuổi`);
// Mã nhóm khách nằm ở nhiều file nên phải khớp nhau.
for (const ids of [...ads.map((ad) => ad.segments), ...regions.flatMap((r) => r.areas.map((a) => a.segments))]) Object.keys(ids).forEach(findSegment);
