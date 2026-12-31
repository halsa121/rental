import { z } from 'zod';
import adsJson from '../../data/ads.json';
import amenitiesJson from '../../data/amenities.json';
import economyJson from '../../data/economy.json';
import eventsJson from '../../data/events.json';
import floorsJson from '../../data/floors.json';
import goalsJson from '../../data/goals.json';
import jobsJson from '../../data/jobs.json';
import lifeJson from '../../data/life.json';
import looksJson from '../../data/looks.json';
import managersJson from '../../data/managers.json';
import namesJson from '../../data/names.json';
import provincesJson from '../../data/provinces.json';
import seasonsJson from '../../data/seasons.json';
import timeJson from '../../data/time.json';
import traitsJson from '../../data/traits.json';

const positiveInt = z.number().int().positive();

const timeSchema = z.strictObject({
  secondsPerWeek: z.number().positive(),
  speeds: z.array(positiveInt).min(1),
  /** Hai sự kiện cách nhau ít nhất bấy nhiêu giây thật, kể cả khi tua nhanh. */
  eventRestSeconds: z.number().min(0),
  /** Vừa tự dừng xong thì trong bấy nhiêu giây thật, khách tới hỏi phòng chỉ báo tin chứ không dừng nữa. */
  visitorRestSeconds: z.number().min(0),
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
    /** Đắt hơn mặt bằng thì khách ở hạng phòng này thấy đắt gấp mấy lần. */
    dearness: z.record(roomSizeSchema, z.number().min(1)),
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
    /** Mở khu trọ ở khu vực khác: tiền giấy tờ, và mỗi khu sau đắt hơn khu trước mấy lần. */
    newProperty: z.strictObject({ paperwork: money, growth: z.number().min(1) }),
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
    /** Giá cảm nhận vượt `from` thì khách có thể bỏ đi luôn, mỗi phần vượt thêm nhân với `slope`. */
    walkAway: z.strictObject({ from: z.number().min(1), slope: z.number().positive(), max: share }),
  }),
  contract: z.strictObject({
    termMonths: z.array(positiveInt).min(1),
    depositMonths: z.array(money).min(1),
    noticeWeeks: positiveInt,
    /** Nợ từ mấy tháng tiền nhà thì được chấm dứt mà không phải đền. */
    evictDebtMonths: positiveInt,
    payChance: share,
  }),
  /** `friendTrio`: có phòng cho ba người lớn thì bấy nhiêu phần nhóm bạn tới thuê là ba người. */
  applicants: z.strictObject({ maxWaiting: positiveInt, waitWeeks: range, offers: positiveInt, interestWhenFull: share, sureVisitFrom: z.number().min(0), friendTrio: share }),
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
    /** Đồ phơi ở khu giặt chung chưa có mái bị mưa làm ướt. */
    wetLaundry: z.number(),
    /** Khu giặt chung và các tiện ích cộng lại chỉ làm vui thêm tới mức này. */
    amenityMax: z.number(),
    /** Tổng các chuyện vui buồn do sự kiện chỉ được nằm trong khoảng này. */
    eventRange: range,
    /** Có bố mẹ, con cái, người yêu ở phòng khác trong khu trọ. */
    familyNearby: z.number(),
    /** Ở chung phòng với bạn, hoặc có bạn ở phòng khác. Chỉ tính một khoản. */
    friendTogether: z.number(),
    friendNearby: z.number(),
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
  /** Mấy tuần đầu chưa có sự kiện để người chơi làm quen. */
  /** Chưa tới `quietWeeks` thì yên ắng. Hai sự kiện cách nhau ít nhất `gapWeeks` tuần, tính chung mọi khu trọ. */
  events: z.strictObject({ quietWeeks: money, gapWeeks: money }),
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
  yearly: z.strictObject({ love: share, marry: share, birth: share, changeJob: share, leaveHome: share, makeFriend: share, inviteFriend: share }),
  /** `neighbour`: có người hợp trong xóm thì bấy nhiêu phần là yêu người trong xóm. */
  love: z.strictObject({ age: range, maxGap: positiveInt, neighbour: share }),
  /** `waitWeeks`: cưới xong mà phải tìm phòng thì đợi chủ trọ trả lời bấy nhiêu tuần. */
  marry: z.strictObject({ minAge: positiveInt, afterWeeks: positiveInt, waitWeeks: positiveInt }),
  birth: z.strictObject({ motherAge: range, gapWeeks: positiveInt }),
  /** Con từ tuổi này ngủ một mình được, bố mẹ dọn một phòng ngủ phụ cho con. Nhỏ hơn thì nằm nôi trong phòng bố mẹ. */
  ownRoom: z.strictObject({ from: positiveInt }),
  /** `limit`: mỗi người có tối đa bấy nhiêu bạn. `inviteUntil`: quá tuổi này thì không rủ bạn về ở chung nữa. */
  friends: z.strictObject({ maxGap: positiveInt, limit: positiveInt, inviteUntil: positiveInt }),
  /** `rentNearby`: phần con cái muốn thuê phòng khác trong khu trọ thay vì đi nơi khác. */
  leaveHome: z.strictObject({ from: positiveInt, latest: positiveInt, rentNearby: share }),
  study: z.strictObject({ from: positiveInt, chance: share, jobId: z.string(), until: positiveInt, graduateSegments: z.array(z.string()).min(1), workSegments: z.array(z.string()).min(1) }),
  work: z.strictObject({ incomeChange: range, maxIncome: money }),
  retire: z.strictObject({ from: positiveInt, incomeShare: share, job: z.strictObject({ id: z.string(), name: z.string() }) }),
  /** Các mốc [tuổi, xác suất mất trong năm], ở giữa thì nội suy. */
  death: z.array(z.tuple([positiveInt, share])).min(2),
  /** Cộng ngay vào mức hài lòng của người trong nhà. */
  mood: z.strictObject({ love: z.number(), marry: z.number(), birth: z.number(), grief: z.number(), ownRoom: z.number(), invite: z.number() }),
  newlywedSegment: z.string(),
  /** Người đã rời đi và không còn liên quan tới ai trong xóm thì sau bấy lâu được xoá khỏi ván. */
  forgetAfterWeeks: positiveInt,
});

// ---- Mùa, thời tiết và sự kiện ----------------------------------------------

export const climateSchema = z.enum(['bac', 'trung', 'nam']);
export const weatherSchema = z.enum(['dep', 'am-u', 'nong', 'mua', 'mua-to', 'bao', 'ret', 'nom']);
export type WeatherId = z.infer<typeof weatherSchema>;
const month = z.number().int().min(1).max(12);
const seasonSchema = z.strictObject({ id: z.string(), name: z.string(), news: z.string(), months: z.array(month).min(1), weathers: z.partialRecord(weatherSchema, share.positive()) });
export type Season = z.infer<typeof seasonSchema>;
const seasonsSchema = z.strictObject({
  weathers: z.record(weatherSchema, z.strictObject({
    name: z.string(),
    /** Nhân vào điện, nước dùng trong tuần. */
    electricity: z.number().positive(),
    water: z.number().positive(),
    /** Đồ phơi chưa có mái che bị ướt. */
    wet: z.boolean(),
    /** Chỉ để vẽ: mức mưa 0 đến 3, độ xám của trời 0 đến 1. */
    rain: z.number().int().min(0).max(3),
    cloud: share,
  })),
  /** Xác suất tuần sau giữ nguyên thời tiết. */
  keep: share,
  climates: z.record(climateSchema, z.array(seasonSchema).min(1)),
  /** Tuần trong năm bắt đầu và hết Tết. */
  tet: z.strictObject({ weeks: range }),
}).superRefine(({ climates }, ctx) => {
  for (const [id, list] of Object.entries(climates)) if (list.flatMap(({ months }) => months).sort((a, b) => a - b).join() !== '1,2,3,4,5,6,7,8,9,10,11,12') ctx.addIssue({ code: 'custom', message: `Mùa của miền ${id} không phủ đúng 12 tháng` });
});
export type Weather = z.infer<typeof seasonsSchema>['weathers'][WeatherId];

/** `neighbours`: các phòng khác cùng tầng. `high`: những tầng phải leo cao nếu không có thang máy. */
const scopeSchema = z.enum(['room', 'neighbours', 'floor', 'building', 'high', 'all']);
export const sceneSchema = z.enum(['cup-dien', 'ngap', 'lam-duong', 'meo']);
export type SceneId = z.infer<typeof sceneSchema>;
const weeks = positiveInt;
const simpleEffectSchema = z.discriminatedUnion('type', [
  /** Âm là tốn, dương là thu. `per`: nhân với số phòng, số người, số tầng, số toà, hoặc tiền nhà một tháng của phòng gặp chuyện. */
  z.strictObject({ type: z.literal('cash'), value: z.number(), per: z.enum(['once', 'room', 'person', 'floor', 'building', 'rent']).default('once') }),
  /** Cộng ngay vào mức hài lòng, rồi phai dần. */
  z.strictObject({ type: z.literal('joy'), scope: scopeSchema, value: z.number() }),
  /** Kéo dài mấy tuần. */
  z.strictObject({ type: z.literal('mood'), scope: scopeSchema, value: z.number(), weeks }),
  z.strictObject({ type: z.literal('reputation'), value: z.number() }),
  z.strictObject({ type: z.literal('demand'), factor: z.number().positive(), weeks }),
  /** Chỉ để ngắm: cảnh trong game đổi mấy tuần. */
  z.strictObject({ type: z.literal('scene'), id: sceneSchema, weeks }),
  z.strictObject({ type: z.literal('capElectricity'), value: money }),
  z.strictObject({ type: z.literal('collectDebt'), share: share.positive() }),
  z.strictObject({ type: z.literal('leave'), refund: z.boolean() }),
  z.strictObject({ type: z.literal('rentChange'), share: z.number().min(-1) }),
  z.strictObject({ type: z.literal('addTenant') }),
  z.strictObject({ type: z.literal('income'), factor: z.number().positive() }),
  z.strictObject({ type: z.literal('newJob') }),
]);
export type SimpleEffect = z.infer<typeof simpleEffectSchema>;
const outcomeSchema = z.strictObject({ text: z.string().min(1), effects: z.array(simpleEffectSchema) });
const effectSchema = z.union([simpleEffectSchema, z.strictObject({ type: z.literal('gamble'), chance: share, win: outcomeSchema, lose: outcomeSchema })]);
export type Effect = z.infer<typeof effectSchema>;
/** `result` là lời kể sau khi chọn; cách may rủi thì lời kể nằm trong từng kết cục. */
const choiceSchema = z.strictObject({ label: z.string().min(1), result: z.string().optional(), effects: z.array(effectSchema) });
export type EventChoice = z.infer<typeof choiceSchema>;

const eventSchema = z.strictObject({
  id: z.string(),
  group: z.enum(['hu-hong', 'thoi-tiet', 'khach-thue', 'an-ninh', 'chinh-quyen', 'xom-tro']),
  title: z.string(),
  /** Dùng được {phong}, {ten} khi có `room`, và {toa} khi có `building`. */
  text: z.string(),
  weeklyChance: share,
  cooldownWeeks: positiveInt,
  minWeek: money.default(0),
  minPeople: positiveInt.default(1),
  months: z.array(month).optional(),
  weeksOfYear: range.optional(),
  weathers: z.array(weatherSchema).optional(),
  /** Có phòng đang thu tiền điện cao hơn mức này. */
  electricityAbove: money.optional(),
  /** Xảy ra ở một phòng có người, thoả mọi điều kiện ở đây. */
  room: z.strictObject({
    debt: z.boolean().optional(), minAdults: positiveInt.optional(), minNeighbours: positiveInt.optional(), maxAge: positiveInt.optional(), weeksLeft: positiveInt.optional(),
    topFloor: z.boolean().optional(), sharedLaundry: z.boolean().optional(), freeAdult: z.boolean().optional(), single: z.boolean().optional(),
    /** Bỏ trống là người đứng tên hợp đồng. */
    person: z.enum(['worker', 'freshman', 'newlywed']).optional(),
  }).optional(),
  /** Xảy ra ở một toà nhà. */
  building: z.strictObject({ elevator: z.boolean().optional() }).optional(),
  /** Không xảy ra khi khu trọ có tiện ích này từ cấp này. */
  unless: z.strictObject({ amenity: z.string(), level: positiveInt }).optional(),
  /** Ghi vào tiểu sử người gặp chuyện. */
  memory: z.string().optional(),
  choices: z.array(choiceSchema).min(2).max(3),
}).superRefine((event, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message: `Sự kiện ${event.id}: ${message}` });
  const texts = [event.text, ...event.choices.flatMap(({ result, effects }) => [result ?? '', ...effects.flatMap((e) => (e.type === 'gamble' ? [e.win.text, e.lose.text] : []))])].join(' ');
  if (!event.room && /\{(phong|ten)\}/.test(texts)) fail('nhắc tới phòng hoặc người mà không có `room`');
  if (!event.building && !event.room && texts.includes('{toa}')) fail('nhắc tới toà nhà mà không có `building`');
  if (/\{(?!phong\}|ten\}|toa\})/.test(texts)) fail('có chỗ điền chữ lạ');
  // Hết tiền vẫn phải có cách xử lý
  if (!event.choices.some(({ effects }) => !effects.some((e) => e.type === 'cash' && e.value < 0))) fail('cách nào cũng tốn tiền');
  for (const { label, result, effects } of event.choices) {
    const gambles = effects.filter((e) => e.type === 'gamble').length;
    if (gambles > 1 || (gambles === 1) === (result !== undefined)) fail(`"${label}" cần đúng một lời kể`);
    const all = effects.flatMap((e) => (e.type === 'gamble' ? [...e.win.effects, ...e.lose.effects] : [e]));
    if (!event.room && all.some((e) => ('scope' in e && ['room', 'neighbours', 'floor'].includes(e.scope)) || (e.type === 'cash' && e.per === 'rent') || ['collectDebt', 'leave', 'rentChange', 'addTenant', 'income', 'newJob'].includes(e.type))) fail(`"${label}" cần một phòng`);
    if (!event.building && !event.room && all.some((e) => 'scope' in e && ['building', 'high'].includes(e.scope))) fail(`"${label}" cần một toà nhà`);
  }
});
export type GameEvent = z.infer<typeof eventSchema>;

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
        /** Số phòng ngủ phụ, để dành cho con. */
        spareBedrooms: z.number().int().nonnegative(),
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

/** Những nơi đáng kể gần khu trọ. */
export const nearbySchema = z.enum(['truong', 'cho', 'sieu-thi', 'benh-vien', 'ben-xe', 'kcn']);
export type NearbyId = z.infer<typeof nearbySchema>;

/** 34 đơn vị cấp tỉnh. `at` là hàng và cột trên bản đồ ô vuông ở màn chọn khu vực. */
const provinceSchema = z.strictObject({ id: z.string(), name: z.string(), city: z.boolean(), area: climateSchema, at: z.tuple([positiveInt, positiveInt]) });
export type Province = z.infer<typeof provinceSchema>;

/** Tiện ích của khu trọ. `place`: `ngoai` là dãy quán ngoài hàng rào, `tret` là tầng trệt toà A, `san` là trong sân. */
const amenitySchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  place: z.enum(['ngoai', 'tret', 'san']),
  note: z.string(),
  /** Ai vui nhờ tiện ích này: mọi phòng, phòng có trẻ em, hay phòng giặt ở khu chung. */
  audience: z.enum(['all', 'children', 'sharedLaundry']),
  /** Gần nơi nào thì khách ngoài đông lên hay vắng đi mấy lần. */
  near: z.partialRecord(nearbySchema, z.number().positive()),
  levels: z.array(z.strictObject({
    name: z.string(), cost: positiveInt,
    /** Tiền hàng, tiền công mỗi tháng. */
    upkeep: money,
    /** Thu mỗi tháng từ mỗi người ở trọ, và từ khách ngoài. */
    perPerson: money, passers: money,
    mood: z.number().nonnegative(),
    /** Cộng vào giá thuê hợp lý của mọi phòng. */
    rentBonus: share,
  })).min(1),
});
export type Amenity = z.infer<typeof amenitySchema>;

/** Người quản lý thuê về trông một khu trọ. */
const managerSchema = z.strictObject({
  id: z.string(), name: z.string(), note: z.string(), look: z.string(),
  wage: money,
  /** Phần tiền phòng thu được phải chia. */
  revenueShare: share,
  /** Mỗi tuần mời được mấy nhóm khách. */
  perWeek: positiveInt,
  /** Trừ vào tỉ lệ giá khi khách cân nhắc. */
  charm: share,
  /** Có biết xử lý sự kiện không. */
  events: z.boolean(),
});
export type ManagerKind = z.infer<typeof managerSchema>;

/** Mục tiêu dài hạn. Cách đo từng `kind` nằm ở sim/goals.ts. */
const goalSchema = z.strictObject({
  id: z.string(),
  stage: z.enum(['dau', 'giua', 'dai', 'ky-niem']),
  name: z.string(), note: z.string(),
  reward: money,
  kind: z.enum(['rented', 'profit', 'floors', 'elevator', 'roomLevel', 'happyWeeks', 'amenities', 'fullTower', 'regions', 'wealth', 'reputation', 'births', 'returned', 'generations', 'stayYears']),
  target: positiveInt,
  /** Riêng `happyWeeks`: mức hài lòng trung bình phải vượt qua. */
  above: z.number().min(0).max(100).optional(),
}).refine(({ kind, above }) => (kind === 'happyWeeks') === (above !== undefined), 'Chỉ mục tiêu happyWeeks có above');
export type Goal = z.infer<typeof goalSchema>;

/** Một tỉnh/thành đã mở. Tên lấy ở provinces.json. */
const regionSchema = z.strictObject({
  id: z.string(),
  climate: climateSchema,
  /** Hệ số dùng điện theo tháng, mùa nóng cao hơn. */
  electricityByMonth: byMonth,
  areas: z
    .array(
      z.strictObject({
        id: z.string(),
        name: z.string(),
        note: z.string(),
        maxLivingFloors: positiveInt,
        /** Giá thuê phổ biến của Phòng Nhỏ cấp 1. */
        baseRent: positiveInt,
        /** Tiền thuê đất chủ trọ trả mỗi tháng cho mỗi lô, dù có khách hay không. */
        landRent: money,
        /** Giá một lô đất. */
        landCost: positiveInt,
        /** Nhân vào mọi khoản xây dựng, nâng cấp. */
        buildCost: z.number().positive(),
        /** 0,5 là bình thường. Càng cao thì khách càng dễ bỏ đi khi giá hơn mặt bằng. */
        competition: share,
        /** Nhân vào thu nhập của khách trong vùng. */
        wage: z.number().positive(),
        nearby: z.array(nearbySchema),
        demand: z.number().positive(),
        demandByMonth: byMonth,
        /** `capacity`: càng gần số hộ này thì nhóm đó càng khó kiếm thêm. */
        segments: z.record(z.string(), z.strictObject({ weight: z.number().nonnegative(), capacity: positiveInt })),
      }),
    )
    .min(1),
});
export type Region = z.infer<typeof regionSchema> & { name: string };
export type Area = Region['areas'][number];

export const economy = economySchema.parse(economyJson);
export const time = timeSchema.parse(timeJson);
export const floors = floorsSchema.parse(floorsJson);
export const ads = z.array(adSchema).min(1).parse(adsJson);
export const segments = z.array(segmentSchema).min(1).parse(jobsJson);
export const traits = z.array(traitSchema).min(1).parse(traitsJson);
export const names = namesSchema.parse(namesJson);
export const life = lifeSchema.parse(lifeJson);
export const seasons = seasonsSchema.parse(seasonsJson);
export const events = z.array(eventSchema).min(1).parse(eventsJson);
export const looks = z.array(lookSchema).min(1).parse(looksJson);
export const provinces = z.array(provinceSchema).length(34).parse(provincesJson);
export const amenities = z.array(amenitySchema).min(1).parse(amenitiesJson);
export const goals = z.array(goalSchema).min(1).parse(goalsJson);
export const managers = z.array(managerSchema).min(1).parse(managersJson);
/** Thêm một file vào data/regions là mở thêm một tỉnh, thêm một mục vào `areas` là mở thêm một khu vực. */
export const regions: Region[] = Object.values(import.meta.glob<unknown>('../../data/regions/*.json', { eager: true, import: 'default' })).map((json) => {
  const region = regionSchema.parse(json), province = provinces.find(({ id }) => id === region.id);
  if (!province) throw new Error(`Không có tỉnh ${region.id}`);
  return { ...region, name: province.name };
}).sort((a, b) => provinces.findIndex(({ id }) => id === a.id) - provinces.findIndex(({ id }) => id === b.id));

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
export const findEvent = byId(events, 'sự kiện');
export const findAmenity = byId(amenities, 'tiện ích');
export const findGoal = byId(goals, 'mục tiêu');
export const findManager = byId(managers, 'kiểu quản lý');

[life.newlywedSegment, ...life.study.graduateSegments, ...life.study.workSegments].forEach(findSegment);
findJob(life.study.jobId);
// Tuổi nào cũng phải có hình
for (const gender of genderSchema.options) for (let age = 0; age <= 120; age++) if (!looks.some((look) => look.gender === gender && age >= look.ages[0] && age <= look.ages[1])) throw new Error(`Thiếu hình ${gender} ${age} tuổi`);
for (const { look } of managers) findLook(look);
for (const { unless } of events) if (unless && unless.level > findAmenity(unless.amenity).levels.length) throw new Error(`Tiện ích ${unless.amenity} không có cấp ${unless.level}`);
for (const { areas } of regions) byId(areas, 'khu vực');
if (new Set(provinces.map(({ at }) => at.join())).size !== provinces.length) throw new Error('Hai tỉnh nằm chung một ô trên bản đồ');
// Mã nhóm khách nằm ở nhiều file nên phải khớp nhau.
for (const ids of [...ads.map((ad) => ad.segments), ...regions.flatMap((r) => r.areas.map((a) => a.segments))]) Object.keys(ids).forEach(findSegment);
