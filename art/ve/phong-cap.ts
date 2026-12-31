import type { RoomSize } from '../../src/data';
import {
  SHADE, boxFan, calendar, clothWardrobe, deskChair, doormat, floorMattress, hooks, ladder, laundryBasket, loft, lowTable, shoeRack, slippers, studyDesk, tubeLight, wallFan, wallShelf, waterJug, windowBars, type Five,
} from './do-dac';
import {
  CREAM, WALNUT, airCon, foldTable, fridge, glassWindow, ironCot, kitchenSet, ledPanel, ledStrip, loftCurtain, officeChair, pegboard, plant, rattanBasket, router, rug, slats, stringLights, trashBin, wardrobe, workDesk,
} from './noi-that';
import { cribSpots, flatCribSpots, flatDoor, flatSpots, kidSpots, paintFlat, spareCount, type Extras } from './can-ho';
import { KID_STYLES } from './phong-con';
import { ALL_IN, CHIN, DOORS, FRESH, QUILT_CUT, WALL, at, bring, broomAt, compose, cribItem, loadsIn, own, rentSignAt, smallLevel1, smallLevel5, sun, tinyCrib, type Finish, type Guests, type Item, type Look, type Spot } from './phong';
import { Px } from './px';
import { R } from './ramps';

/**
 * Hình phòng ở mọi cấp. Phòng Rất Nhỏ là một phòng liền, vẽ ở đây; các hạng còn lại chia ngăn, vẽ ở can-ho.ts.
 * Vị trí nhà vệ sinh, bếp và cửa giữ nguyên qua các cấp; mỗi cấp thêm hoặc thay đồ. Mẫu cấp 1 và 5 nằm ở phong.ts, giữ đúng bản đã duyệt.
 *
 * Phòng trống chỉ còn đồ gắn liền (`at`). Giường, tủ, bàn ghế khuân vào theo đợt (`bring`), đồ lặt vặt vào sau cùng (`own` hoặc cờ `full`).
 */
const five = (ramp: readonly number[]): Five => ramp as unknown as Five;
const PINE = five(R.woodPale), OAK = five(R.wood);
const ROSE: Five = [0xfdf2e4, 0xfae6d2, 0xf1d4bb, 0xd0ab90, 0x9f7e68];
const LUX: Five = [0xfdf5e6, 0xf8ebd4, 0xeedcbd, 0xc9ac86, 0x9a7e5d];
const DUSK: Five = [0x9db7cf, 0x7898b6, 0x5b7b9b, 0x43607e, 0x2f4660];
const LINEN: Five = [0xf3e6cd, 0xe2cfae, 0xcbb38d, 0xa38964, 0x746045];
const TERRA: Five = [0xf0b48c, 0xdd9166, 0xc07349, 0x965435, 0x6b3a26];

const look = (upper: Five, floor: Finish, lower: Five | null = null): Look => ({ floor, upper, lower, worn: false });
const mat = (x: number, color: readonly number[], shoes: number | null = null): Item => own(84, (px, y) => { doormat(px, x, y + 1, 20, color as never); if (shoes !== null) slippers(px, x + 24, y + 1, shoes); });

/** Phòng Rất Nhỏ (6 × 6 ô), một phòng liền. */
function tiny(level: number, guests: Guests, baby: boolean): Px {
  const L = level, loads = loadsIn(guests), full = loads === ALL_IN, cozy = L >= 8, lux = L === 10;
  const bath = { x0: 55, x1: 93, depth: 40, gap: 78, tiled: L >= 9 ? 52 : L >= 4 ? 36 : 30, fresh: L >= 3, mirror: true, towel: L >= 2, heater: L >= 6, led: L >= 9, stone: L >= 9 };
  if (L < 5) {
    return compose(96, look(L === 2 ? ROSE : FRESH.upper, 'gach-men'), DOORS.smallLevel1, bath, (px, empty) => {
      tubeLight(px, 36, 7, 28); windowBars(px, 7, 13, 23, 25, R.pinkCloth);
      if (L === 4) { wallFan(px, 85, 21); if (!empty) wallShelf(px, 58, 29, 18); else wallShelf(px, 58, 29, 4); } else if (!empty) calendar(px, 70, 20);
      if (!empty) hooks(px, 34, 24);
      sun(px, 4, 24, 34);
    }, [
      broomAt(48),
      L === 4 ? bring(1, 32, (px, y) => ironCot(px, 5, y, 45, 29)) : bring(1, 32, (px, y) => floorMattress(px, 5, y, 45, 29)),
      ...(L < 4 ? [own(48, (px, y) => boxFan(px, 6, y))] : []),
      bring(2, 91, (px, y) => clothWardrobe(px, 5, y, 17, 28, R.blue)),
      ...(baby ? cribItem(true, L) : [bring(3, 71, (px, y) => lowTable(px, 25, y, 26, 14))]),
      ...(L >= 3 ? [at(54, (px, y) => kitchenSet(px, 52, y, 25, ['sink', full ? 'gas' : 'gap'], {})), own(68, (px, y) => waterJug(px, 59, y))] : []),
      own(L >= 3 ? 66 : 54, (px, y) => laundryBasket(px, L >= 3 ? 84 : 64, y)),
      own(90, (px, y) => shoeRack(px, 77, y)),
      own(88, (px, y) => trashBin(px, 66, y, R.leafCool)),
      mat(32, R.flame),
    ], guests);
  }
  const wood = lux ? WALNUT : PINE, back = WALL - 47, front = WALL - 6;
  return compose(96, look(lux ? LUX : cozy ? ROSE : FRESH.upper, cozy ? 'san-go' : 'gach-men'), DOORS.smallLevel5, bath, (px, empty) => {
    if (lux) { slats(px, 55, 3.5, 38.5, 15); ledStrip(px, 55, 18.5, 38, 10); ledStrip(px, 4, 4, 48, 12); }
    if (L >= 9) ledPanel(px, 58, 6, 14); else tubeLight(px, 60, 6, 26);
    if (cozy) glassWindow(px, 21, 5, 25, 17, lux ? LINEN : five(R.pinkCloth)); else windowBars(px, 20, 5, 26, 18, R.pinkCloth);
    airCon(px, 66, lux ? 7 : 12, 25);
    if (L < 9) { if (empty) wallShelf(px, 57, 33, 4); else wallShelf(px, 57, 33, 17); } 
    if (L >= 7 && L < 9) router(px, 80, 31);
    if (L === 8 && !empty) pegboard(px, 76, 24, 16, 11);
    sun(px, 24, 24, 52);
  }, [
    bring(2, 28, (px, y) => { px.tintPoly([[3, WALL - 4], [53, WALL - 4], [53, WALL + 34], [3, WALL + 34]], SHADE, 0.13); if (lux) ledStrip(px, 16, WALL - 5, 34, 20); if (full) studyDesk(px, 18, y, 32); else workDesk(px, 18, y, 32, { full, wood: OAK }); }),
    ...cribItem(baby, L),
    bring(2, 42, (px, y) => (cozy ? officeChair(px, 34, y, false) : deskChair(px, 33, y - 2, R.leafCool))),
    { base: WALL + 41, draw: (px) => { loft(px, 3, 53, WALL, 41, 47, [], loads > 0); if (L >= 9) loftCurtain(px, 3, 53, back, front, lux ? LINEN : DUSK); if (lux) stringLights(px, 15, back - 6, 36); } },
    at(66, (px, y) => ladder(px, 5, y, WALL + 41 - 47)),
    at(54, (px, y) => kitchenSet(px, 52, y, L >= 9 ? 27 : 25, L >= 9 ? ['sink', 'microwave'] : ['sink', 'hob'], { front: L >= 9 ? (lux ? 'wood' : 'cream') : 'tile', ...(L >= 9 ? { rack: 'cabinet' as const } : {}) })),
    ...(L >= 7 ? [bring(3, 91, (px, y) => wardrobe(px, 5, y, 18, lux ? 46 : 33, { wood, mirror: L === 8 || L === 9, trim: lux }))] : [bring(3, 91, (px, y) => clothWardrobe(px, 5, y, 16, 27, R.purple))]),
    ...(L >= 7 ? [at(92, (px, y) => fridge(px, 77.5, y, 14, 24, lux ? CREAM : five(R.floorTeal), false)), own(68, (px, y) => rattanBasket(px, 69, y, 0.8)), own(92, (px, y) => shoeRack(px, 62, y))]
      : [own(90, (px, y) => shoeRack(px, 77, y)), own(66, (px, y) => laundryBasket(px, 85, y, R.blue)), own(54, (px, y) => waterJug(px, 46, y))]),
    ...(cozy ? [bring(3, 0.5, (px) => rug(px, 25, WALL + 62, 30, 17, lux ? LINEN : TERRA))] : []),
    ...(L >= 9 && !baby ? [bring(3, 76, (px, y) => foldTable(px, 28, y, 22, full, wood))] : []),
    ...(L >= 8 ? [own(L >= 9 ? 54.5 : 54.5, (px, y) => plant(px, 48, y + 4, 0.55))] : []),
    mat(40, R.leafCool),
  ], guests, rentSignAt(26, L >= 9 ? 90 : 80));
}

/** Mẫu đã được duyệt, không vẽ lại. */
const APPROVED: Partial<Record<number, (guests: Guests, baby: boolean) => Px>> = { 1: (g, baby) => smallLevel1(g, [], baby), 5: (g, baby) => smallLevel5(g, [], baby) };

export function paintRoom(size: RoomSize, level: number, guests: Guests = [], extras: Extras = {}): Px {
  return size === 'ratNho' ? (APPROVED[level] ?? ((g: Guests, baby: boolean) => tiny(level, g, baby)))(guests, !!extras.crib) : paintFlat(size, level, guests, extras);
}
/** Mép trái lối cửa. */
export function doorOf(size: RoomSize, level: number): number {
  return size === 'ratNho' ? (level < 5 ? DOORS.smallLevel1 : DOORS.smallLevel5) : flatDoor(size);
}

/** Phòng Rất Nhỏ: nệm hoặc giường đơn ở cấp thấp, gác lửng và bàn học từ cấp 5. */
function tinySpots(L: number): Spot[] {
  if (L < 5) {
    return [
      { do: 'sleep', at: [43.5, 14], via: [38, 42], turn: true }, { do: 'baby', at: [30, 20], via: [38, 42] },
      { do: 'sleep', at: [88, 60], turn: true, spare: true },
      { do: 'study', at: [60, 80] }, ...(L >= 3 ? [{ do: 'cook', at: [66, 64] } as const] : []),
    ];
  }
  const ladder = [10, 68] as const;
  return [
    ...[24.5, 41.9].map((x): Spot => ({ do: 'sleep', at: [x, -32.4 + CHIN], via: ladder, crop: [8.6, QUILT_CUT] })), { do: 'baby', at: [33, -14], via: ladder },
    { do: 'sleep', at: [78, 78], turn: true, spare: true },
    { do: 'desk', at: [34, 43] }, { do: 'cook', at: [66, 64] }, { do: 'study', at: [48, 82] },
  ];
}
export const spotsOf = (size: RoomSize, level: number): Spot[] => (size === 'ratNho' ? tinySpots(level) : flatSpots(size, level));

/** Phần hình khác đi khi sắm thêm đồ, cắt vừa khít để đặt chồng lên hình phòng ở (x, y). */
export interface Patch { px: Px; x: number; y: number; spots: Spot[] }
function patchOf(base: Px, full: Px, spots: Spot[] = []): Patch {
  let x0 = base.pw, y0 = base.ph, x1 = 0, y1 = 0;
  for (let i = 0; i < base.data.length; i++) if (base.data[i] !== full.data[i]) { const x = i % base.pw, y = Math.floor(i / base.pw); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const { k } = base, x = Math.floor(x0 / k), y = Math.floor(y0 / k), px = new Px(Math.ceil((x1 + 1) / k) - x, Math.ceil((y1 + 1) / k) - y, k);
  for (let j = 0; j < px.ph; j++) for (let i = 0; i < px.pw; i++) { const from = (j + y * k) * base.pw + i + x * k; if (base.data[from] !== full.data[from]) px.data[j * px.pw + i] = full.data[from]!; }
  return { px, x, y, spots };
}
/** Phòng trống không biển, miếng biển cho thuê, và bốn đợt đồ khuân vào: chồng đủ bốn miếng lên phòng trống thì ra đúng phòng đủ đồ. */
export function moving(size: RoomSize, level: number): { bare: Px; sign: Patch; loads: Patch[] } {
  const stages = Array.from({ length: ALL_IN + 1 }, (_, n) => paintRoom(size, level, n)), bare = stages[0]!;
  return { bare, sign: patchOf(bare, paintRoom(size, level, null)), loads: stages.slice(1).map((next, n) => patchOf(stages[n]!, next)) };
}
/** Mọi miếng hình đồ của con ở một hạng, một cấp: `noi` là nôi, `phong-con-<phòng phụ>-<kiểu>` là phòng riêng. */
export function patches(size: RoomSize, level: number): Record<string, Patch> {
  const base = paintRoom(size, level), out: Record<string, Patch> = {};
  out['noi'] = patchOf(base, paintRoom(size, level, [], { crib: true }), size === 'ratNho' ? cribSpots(...tinyCrib(level), [tinyCrib(level)[0] + 9, tinyCrib(level)[1] + 8]) : flatCribSpots(size));
  if (size !== 'ratNho') for (let room = 0; room < spareCount(size); room++) for (const style of KID_STYLES.keys()) out[`phong-con-${room}-${style}`] = patchOf(base, paintRoom(size, level, [], { kid: { room, style } }), kidSpots(size, room));
  return out;
}
