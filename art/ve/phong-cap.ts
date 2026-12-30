import type { RoomSize } from '../../src/data';
import {
  SHADE, basin, boxFan, calendar, clothWardrobe, deskChair, diningTable, doormat, doubleBed, dryingBay, floorMattress, hooks, ladder, laundryBasket, loft, lowTable, shoeRack, slippers, standFan,
  stool, studyDesk, tap, tubeLight, wallFan, wallShelf, waterJug, windowBars, type Five,
} from './do-dac';
import {
  BRASS, CREAM, WALNUT, airCon, awning, beanBag, bookcase, coffeeCorner, coffeeTable, dryingRack, floorLamp, foldTable, fridge, glassWindow, hangingPlant, ironCot, kitchenSet, ledPanel, ledStrip,
  loftCurtain, officeChair, parcels, pegboard, pendant, picture, plant, purifier, rattanBasket, router, rug, sconce, shoeCabinet, sideChair, slatScreen, slats, soapShelf, sofa, standMirror, stringLights, tallPlant,
  television, trashBin, tvStand, wardrobe, washer, waterCooler, woodBed, workDesk, type KitchenItem, type KitchenOpts,
} from './noi-that';
import { DOORS, EDGE, FRESH, WALL, at, broomAt, compose, glazed, largeLevel1, marble, mediumLevel1, own, rentSignAt, smallLevel1, smallLevel5, studioLevel1, sun, wetFloor, widerLevel1, type Finish, type Guests, type Item, type Look } from './phong';
import { mixHex, type Px } from './px';
import { R } from './ramps';

/**
 * Hình phòng ở mọi cấp, theo lộ trình trong PLAN.md mục 9.3. Vị trí nhà vệ sinh, góc giặt, bếp và cửa giữ nguyên
 * qua các cấp; mỗi cấp thêm hoặc thay đồ. Mẫu cấp 1 (và Phòng Nhỏ cấp 5) nằm ở phong.ts, giữ đúng bản đã duyệt.
 *
 * Khi phòng trống chỉ còn đồ chủ trọ sắm (`at`), đồ khách mang tới thì dùng `own` hoặc cờ `full`.
 */
const five = (ramp: readonly number[]): Five => ramp as unknown as Five;
const PINE = five(R.woodPale), OAK = five(R.wood);
const SAGE: Five = [0xf8f6e2, 0xeef0d4, 0xdfe4c1, 0xb9c098, 0x878f6b];
const SKY: Five = [0xf6f6ee, 0xe8efea, 0xd6e3e0, 0xabc0c1, 0x788f96];
const ROSE: Five = [0xfdf2e4, 0xfae6d2, 0xf1d4bb, 0xd0ab90, 0x9f7e68];
const LUX: Five = [0xfdf5e6, 0xf8ebd4, 0xeedcbd, 0xc9ac86, 0x9a7e5d];
/** Vải sofa, rèm: xanh rêu xám, be hồng, xanh dương xám. */
const MOSS: Five = [0xa9c4a0, 0x86a980, 0x678a66, 0x4b6b4e, 0x34503a];
const DUSK: Five = [0x9db7cf, 0x7898b6, 0x5b7b9b, 0x43607e, 0x2f4660];
const LINEN: Five = [0xf3e6cd, 0xe2cfae, 0xcbb38d, 0xa38964, 0x746045];
const TERRA: Five = [0xf0b48c, 0xdd9166, 0xc07349, 0x965435, 0x6b3a26];

const look = (upper: Five, floor: Finish, lower: Five | null = null): Look => ({ floor, upper, lower, worn: false });
const mat = (x: number, color: readonly number[], shoes: number | null = null): Item => own(84, (px, y) => { doormat(px, x, y + 1, 20, color as never); if (shoes !== null) slippers(px, x + 24, y + 1, shoes); });
/** Chuỗi món bếp theo cấp thiết bị. */
type Hob = 'gas' | 'hob' | 'double';

/** Phòng Nhỏ (6 × 6 ô). */
function small(level: number, guests: Guests): Px {
  const L = level, full = guests !== null, cozy = L >= 8, lux = L === 10;
  const bath = { x0: 55, x1: 93, depth: 40, gap: 78, tiled: L >= 9 ? 52 : L >= 4 ? 36 : 30, fresh: L >= 3, mirror: true, towel: L >= 2, heater: L >= 6, led: L >= 9, stone: L >= 9 };
  if (L < 5) {
    return compose(96, look(L === 2 ? ROSE : FRESH.upper, 'gach-men'), DOORS.smallLevel1, bath, (px, empty) => {
      tubeLight(px, 36, 7, 28); windowBars(px, 7, 13, 23, 25, R.pinkCloth);
      if (L === 4) { wallFan(px, 85, 21); if (!empty) wallShelf(px, 58, 29, 18); else wallShelf(px, 58, 29, 4); } else if (!empty) calendar(px, 70, 20);
      if (!empty) hooks(px, 34, 24);
      sun(px, 4, 24, 34);
    }, [
      broomAt(48),
      L === 4 ? at(32, (px, y) => ironCot(px, 5, y, 45, 29)) : own(32, (px, y) => floorMattress(px, 5, y, 45, 29)),
      ...(L < 4 ? [own(48, (px, y) => boxFan(px, 6, y))] : []),
      at(91, (px, y) => clothWardrobe(px, 5, y, 17, 28, full ? R.blue : R.floorGrey)),
      own(71, (px, y) => lowTable(px, 25, y, 26, 14)),
      ...(L >= 3 ? [at(54, (px, y) => kitchenSet(px, 52, y, 25, ['sink', full ? 'gas' : 'gap'], {})), own(68, (px, y) => waterJug(px, 59, y))] : []),
      own(L >= 3 ? 66 : 54, (px, y) => laundryBasket(px, L >= 3 ? 84 : 64, y)),
      at(90, (px, y) => shoeRackOr(px, 77, y, full)),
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
    at(28, (px, y) => { px.tintPoly([[3, WALL - 4], [53, WALL - 4], [53, WALL + 34], [3, WALL + 34]], SHADE, 0.13); if (lux) ledStrip(px, 16, WALL - 5, 34, 20); if (full) studyDesk(px, 18, y, 32); else workDesk(px, 18, y, 32, { full, wood: OAK }); }),
    at(42, (px, y) => (cozy ? officeChair(px, 34, y, false) : deskChair(px, 33, y - 2, R.leafCool))),
    { base: WALL + 41, draw: (px) => { loft(px, 3, 53, WALL, 41, 47); if (L >= 9) loftCurtain(px, 3, 53, back, front, lux ? LINEN : DUSK); if (lux) stringLights(px, 15, back - 6, 36); } },
    at(66, (px, y) => ladder(px, 5, y, WALL + 41 - 47)),
    at(54, (px, y) => kitchenSet(px, 52, y, L >= 9 ? 27 : 25, L >= 9 ? ['sink', 'microwave'] : ['sink', 'hob'], { front: L >= 9 ? (lux ? 'wood' : 'cream') : 'tile', ...(L >= 9 ? { rack: 'cabinet' as const } : {}) })),
    ...(L >= 7 ? [at(91, (px, y) => wardrobe(px, 5, y, 18, lux ? 46 : 33, { wood, mirror: L === 8 || L === 9, trim: lux }))] : [at(91, (px, y) => clothWardrobe(px, 5, y, 16, 27, full ? R.purple : R.floorGrey))]),
    ...(L >= 7 ? [at(92, (px, y) => fridge(px, 77.5, y, 14, 24, lux ? CREAM : five(R.floorTeal), false)), own(68, (px, y) => rattanBasket(px, 69, y, 0.8)), own(92, (px, y) => shoeRack(px, 62, y))]
      : [at(90, (px, y) => shoeRackOr(px, 77, y, full)), own(66, (px, y) => laundryBasket(px, 85, y, R.blue)), own(54, (px, y) => waterJug(px, 46, y))]),
    ...(cozy ? [at(0.5, (px) => rug(px, 25, WALL + 62, 30, 17, lux ? LINEN : TERRA))] : []),
    ...(L >= 9 ? [at(76, (px, y) => foldTable(px, 28, y, 22, full, wood))] : []),
    ...(L >= 8 ? [own(L >= 9 ? 54.5 : 54.5, (px, y) => plant(px, 48, y + 4, 0.55))] : []),
    mat(40, R.leafCool),
  ], guests, rentSignAt(26, L >= 9 ? 90 : 80));
}
/** Kệ giày trống vẫn để lại trong phòng chưa có khách. */
const shoeRackOr = (px: Px, x: number, y: number, full: boolean): void => { if (full) shoeRack(px, x, y); };

/** Phòng Nhỏ+ (9 × 6 ô). */
function wider(level: number, guests: Guests): Px {
  const L = level, full = guests !== null, w = 144, cozy = L >= 8, lux = L === 10, high = L >= 4;
  const bath = { x0: 96, x1: w - EDGE, depth: 48, gap: 124, tiled: L >= 8 ? 50 : 34, fresh: L >= 3, mirror: true, towel: L >= 2, heater: L >= 5, led: L >= 9, glass: L >= 8, stone: L >= 8 };
  const items = (hob: Hob): KitchenItem[] => (L >= 9 ? ['sink', 'hob', 'microwave'] : L >= 6 ? ['sink', hob, 'kettle'] : ['sink', hob, 'cooker']);
  if (!high) {
    return compose(w, look(SAGE, 'gach-men'), DOORS.widerLevel1, bath, (px, empty) => {
      tubeLight(px, 52, 7, 34); windowBars(px, 10, 13, 30, 25, R.leafCool); tubeLight(px, 106, 8, 24); if (!empty) hooks(px, 48, 20);
      sun(px, 8, 30, 34);
    }, [
      broomAt(89),
      own(32, (px, y) => floorMattress(px, 5, y, 52, 29)),
      at(16, (px, y) => clothWardrobe(px, 62, y, 27, 42, full ? R.blue : R.floorGrey)),
      own(46, (px, y) => boxFan(px, 62, y)),
      ...(L === 3 ? [at(76, (px, y) => { if (full) studyDesk(px, 10, y, 38); else workDesk(px, 10, y, 38, { full, wood: OAK }); }), at(91, (px, y) => deskChair(px, 28, y, R.blue)), at(62, (px, y) => kitchenSet(px, 86, y, 37, full ? ['sink', 'gas', 'cooker'] : ['sink', 'gas'], {})), own(66, (px, y) => waterJug(px, 78, y))]
        : [own(80, (px, y) => diningTable(px, 12, y, 34, 16)), own(74, (px, y) => stool(px, 52, y, R.blue)), at(62, (px, y) => kitchenSet(px, 91, y, 32, ['gas', full ? 'cooker' : 'gap', ...(full ? ['dishes' as const] : [])], {}))]),
      own(L === 3 ? 72 : 70, (px, y) => laundryBasket(px, L === 3 ? 134 : 80, y)),
      own(90, (px, y) => shoeRack(px, 122, y)), own(89, (px, y) => trashBin(px, 112, y, R.leafCool)),
      mat(64, R.leafCool, R.flame[1]),
    ], guests);
  }
  const wood = lux ? WALNUT : PINE, x1 = 72;
  return compose(w, look(lux ? LUX : cozy ? ROSE : SAGE, cozy ? 'san-go' : 'gach-men'), DOORS.widerLevel1, bath, (px, empty) => {
    if (lux) { slats(px, 73, 3.5, 20, WALL - 6); slats(px, 96, 3.5, 44.5, 15); ledStrip(px, 96, 18.5, 44, 10); ledStrip(px, 4, 4, 68, 12); }
    if (L >= 9) { ledPanel(px, 78, 7, 12); ledPanel(px, 124, 6, 12); } else { tubeLight(px, 74, 6, 28); if (L < 5) tubeLight(px, 108, 6, 26); }
    if (cozy) glassWindow(px, 28, 5, 30, 17, lux ? LINEN : five(R.leafCool)); else windowBars(px, 27, 5, 32, 18, R.leafCool);
    if (L >= 5) airCon(px, 98, lux ? 7 : L >= 8 ? 5 : 11, 28);
    if (L < 8 && !empty) wallShelf(px, 118, 31, 18);
    if (L >= 6 && L < 8) router(px, 102, 30);
    if (L >= 7 && L < 10 && !empty) pegboard(px, 75, 14, 17, 14);
    sun(px, 30, 30, 52);
  }, [
    at(28, (px, y) => { px.tintPoly([[3, WALL - 4], [x1, WALL - 4], [x1, WALL + 34], [3, WALL + 34]], SHADE, 0.13); if (lux) ledStrip(px, 16, WALL - 5, 52, 20); workDesk(px, 18, y, 40, { full, wood: lux ? WALNUT : OAK, monitor: cozy }); }),
    at(42, (px, y) => (cozy ? officeChair(px, 36, y, false) : deskChair(px, 35, y - 2, R.leafCool))),
    ...(L < 6 ? [own(30, (px, y) => parcels(px, 57, y + 4))] : []),
    { base: WALL + 41, draw: (px) => { loft(px, 3, x1, WALL, 41, 47); if (L >= 9) loftCurtain(px, 3, x1, WALL - 47, WALL - 6, lux ? LINEN : MOSS); if (lux) stringLights(px, 15, WALL - 53, 54); } },
    at(66, (px, y) => ladder(px, 5, y, WALL + 41 - 47)),
    ...(L >= 6 ? [at(17, (px, y) => fridge(px, 76, y, 15, 34, lux ? CREAM : undefined))] : [own(20, (px, y) => standFan(px, 83, y))]),
    L >= 6 ? at(91, (px, y) => wardrobe(px, 5, y, 22, 36, { wood, mirror: L >= 7, trim: lux })) : at(91, (px, y) => clothWardrobe(px, 5, y, 20, 29, full ? R.purple : R.floorGrey)),
    L >= 9 ? at(84, (px, y) => foldTable(px, 33, y, 24, full, wood)) : own(84, (px, y) => lowTable(px, 32, y, 26, 14)),
    ...(L >= 9 ? [at(74, (px, y) => stool(px, 38, y - 2, R.wood)), at(88, (px, y) => stool(px, 60.5, y - 6, R.wood))] : []),
    at(62, (px, y) => kitchenSet(px, 82, y, 40, items(L >= 5 ? 'hob' : 'gas'), { front: L >= 9 ? (lux ? 'wood' : 'cream') : 'tile', ...(L >= 9 ? { rack: 'cabinet' as const } : L >= 7 ? { rack: 'shelf' as const } : {}) })),
    ...(L < 7 ? [own(68, (px, y) => waterJug(px, 77, y)), own(90, (px, y) => shoeRack(px, 122, y)), own(72, (px, y) => laundryBasket(px, 134, y)), own(89, (px, y) => trashBin(px, 112, y, R.leafCool))]
      : [at(0.5, (px) => rug(px, 98, WALL + 68, 40, 20, lux ? LINEN : TERRA)), at(85, (px, y) => beanBag(px, 118, y, lux ? TERRA : MOSS)), own(74, (px, y) => rattanBasket(px, 134, y, lux ? 1 : 0.85)), at(91, (px, y) => tallPlant(px, 96, y, 0.66))]),
    mat(64, R.leafCool),
  ], guests, rentSignAt(L >= 7 ? 62 : 90, L >= 7 ? 92 : 88));
}

/** Trang bị của góc giặt phơi riêng. */
interface Wash { washer: 'top' | 'front' | null; dryer?: boolean; tiers: 1 | 2; cover?: 'mai' | 'kinh'; shelf?: boolean; stone?: boolean; plants?: number; fold?: boolean; trim?: boolean }
function washCorner(px: Px, bay: number, end: number, empty: boolean, o: Wash): void {
  const w = end - bay, high = 22;
  px.polyFine([[bay, WALL - high], [end, WALL - high], [end, WALL], [bay, WALL]], (x, y) => (WALL - y > high - 1.4 ? (o.trim ? BRASS[1] : o.stone ? CREAM[0] : R.blue[0]) : o.stone ? marble(x - bay, WALL - y) : glazed(x - bay, WALL - y)));
  px.polyFine([[bay, WALL], [end, WALL], [end, WALL + 46], [bay, WALL + 46]], (x, y) => mixHex(o.stone ? mixHex(marble(x - bay, y - WALL), 0xa9b4b4, 0.35) : wetFloor(x - bay, y - WALL), SHADE, y < WALL + 3 ? 0.2 : x > end - 6 ? 0.1 : 0));
  px.part(0x7d6a58, (p) => { p.rect(bay - 2.5, WALL, 2.5, 48, (x) => (x < bay - 1.5 ? 0xfdf8ee : 0xe6d6b8)); p.rect(bay - 2.5, WALL + 45, w + 3, 3, (_, y) => (y < WALL + 46 ? 0xfdf8ee : 0xdcc9a8)); });
  const bw = w - 4;
  dryingBay(px, bay + 2, 11, bw, 35, false);
  if (o.cover === 'kinh') { px.tintPoly([[bay + 4, 14], [bay + bw, 14], [bay + bw, 44], [bay + 4, 44]], 0xe4f4f8, 0.22); px.rect(bay + 1.6 + bw / 2, 13, 0.8, 31, o.trim ? BRASS[1] : 0x81939c); }
  dryingRack(px, bay + 1, 16, bw + 2, o.tiers, !empty, Math.round(bay));
  if (o.cover) awning(px, bay + 1, 6, bw + 2, o.cover === 'kinh');
  if (o.plants) for (let i = 0; i < o.plants; i++) hangingPlant(px, bay + 7 + i * (w - 13), 13, 13);
  const kind = o.washer;
  if (kind) washer(px, bay + 2, WALL + 21, kind, { dryer: o.dryer ?? false, w: 16, ...(o.trim ? { c: CREAM } : {}) }); else tap(px, bay + 7, WALL - 13);
  if (o.shelf) soapShelf(px, bay + 20, WALL - 8, Math.min(14, w - 22));
  if (kind) { tap(px, bay + 24, WALL + 2); if (!empty && w > 40) basin(px, bay + 12, WALL + 40, R.blue, false); }
  else if (!empty) { basin(px, bay + 10, WALL + 14, R.red, true); basin(px, bay + 18, WALL + 32, R.blue, false); }
  if (o.fold && w > 40) foldTable(px, end - 22, WALL + 28, 19, false, PINE);
}

/** Phòng Vừa (12 × 6 ô). */
function medium(level: number, guests: Guests): Px {
  const L = level, full = guests !== null, w = 192, bay = 107, wash0 = 141, cozy = L >= 8, lux = L === 10, wood = lux ? WALNUT : PINE;
  const bath = { x0: wash0, x1: w - EDGE, depth: 48, gap: 172, tiled: L >= 9 ? 50 : 34, fresh: L >= 3, mirror: true, towel: true, heater: L >= 5, led: L >= 9, glass: L >= 9, stone: L >= 9 };
  const kitchen: KitchenItem[] = L >= 9 ? ['sink', 'hob', 'microwave'] : L >= 4 ? ['sink', 'hob', 'kettle'] : ['sink', 'gas', 'kettle'], drape = lux ? LINEN : L >= 7 ? DUSK : five(R.blue);
  const kit: KitchenOpts = L >= 9 ? { front: lux ? 'wood' : 'cream', rack: 'cabinet', hood: true } : { front: 'tile', rack: 'shelf' };
  return compose(w, look(lux ? LUX : cozy ? ROSE : SAGE, lux ? 'go-xuong-ca' : cozy ? 'san-go' : 'gach-men'), DOORS.mediumLevel1, bath, (px, empty) => {
    if (cozy) slats(px, 5, 40, 44, WALL - 43, lux);
    if (lux) { ledStrip(px, 4, 4, 100, 12); ledStrip(px, 142, 4, 46, 12); }
    if (L >= 8) { ledPanel(px, 58, 5, 16); ledPanel(px, 156, 7, 16); } else { tubeLight(px, 54, 6, 28); tubeLight(px, 152, 8, 24); }
    if (L >= 7) glassWindow(px, 12, 10, 30, 24, drape, 3); else windowBars(px, 12, 11, 30, 26, drape);
    if (L >= 5) airCon(px, L >= 7 ? 82 : 58, L >= 7 ? 7 : 12, 23);
    if (L >= 7) television(px, 50, 11, 30, 16);
    if (L >= 8) picture(px, 86, 20, 16, 9, wood); else if (!empty && L < 7) wallShelf(px, 86, 28, 17);
    sun(px, 40, 30, 50);
    washCorner(px, bay, wash0 - EDGE, empty, { washer: L >= 7 ? 'front' : L >= 4 ? 'top' : null, tiers: L >= 6 ? 2 : 1, shelf: L >= 9, stone: L >= 9, trim: lux, ...(L >= 5 ? { cover: L >= 7 ? 'kinh' : 'mai' } : {}) });
  }, [
    broomAt(L >= 4 ? 82 : 96),
    L >= 6 ? at(52, (px, y) => woodBed(px, 8, y, 38, 40, { wood, quilt: lux ? LINEN : L >= 8 ? TERRA : MOSS, thick: lux ? 2 : 0, padded: lux, trim: lux })) : at(52, (px, y) => doubleBed(px, 8, y, 38, 40)),
    L >= 3 ? at(17, (px, y) => wardrobe(px, 52, y, 29, 43, { wood, mirror: true, trim: lux })) : at(17, (px, y) => clothWardrobe(px, 52, y, 27, 42, full ? R.blue : R.floorGrey)),
    ...(L < 5 ? [own(L >= 3 ? 44 : 24, (px, y) => standFan(px, L >= 3 ? 56 : 92, y))] : []),
    ...(L >= 4 ? [at(17, (px, y) => fridge(px, 85, y, 18, 38, lux ? CREAM : undefined))] : []),
    // Nửa trái phía trước: bàn ăn, rồi bàn làm việc đôi, rồi góc sofa.
    ...(L === 2 ? [own(87, (px, y) => diningTable(px, 18, y)), own(82, (px, y) => stool(px, 11, y, R.red)), own(83, (px, y) => stool(px, 64, y, R.blue))] : []),
    ...(L >= 3 && L < 6 ? [at(78, (px, y) => workDesk(px, 10, y, 52, { full, seats: 2, wood: OAK })), at(92, (px, y) => deskChair(px, 24, y, R.leafCool)), at(92, (px, y) => deskChair(px, 48, y, R.blue))] : []),
    ...(L >= 6 ? [
      at(0.5, (px) => rug(px, 8, WALL + 70, 54, 24, lux ? LINEN : L >= 8 ? TERRA : five(R.pinkCloth))),
      at(78, (px, y) => sofa(px, 10, y, 42, lux ? MOSS : DUSK)), at(92, (px, y) => coffeeTable(px, 20, y, 24, wood, full, lux)),
      at(47, (px, y) => workDesk(px, 54, y, 36, { full, wood: lux ? WALNUT : OAK, monitor: true, trim: lux })), at(62, (px, y) => (L >= 8 ? officeChair(px, 72, y, lux) : deskChair(px, 72, y, R.leafCool))),
    ] : []),
    ...(L >= 9 ? [at(56, (px, y) => slatScreen(px, 6, y, 43, 18, wood, lux))] : []),
    ...(L >= 8 ? [at(80, (px, y) => floorLamp(px, 60, y))] : []),
    ...(L >= 8 ? [at(93, (px, y) => bookcase(px, 65, y, 16, 25, wood))] : L >= 7 ? [at(90, (px, y) => tallPlant(px, 72, y, 0.8))] : []),
    ...(L >= 7 ? [at(64, (px, y) => tallPlant(px, 98, y, 0.7))] : []),
    ...(lux ? [at(34, (px, y) => purifier(px, 97, y))] : []),
    ...(L >= 4 ? [at(89, (px, y) => diningTable(px, 120, y, 34, 16, full)), at(86, (px, y) => (L >= 6 ? sideChair(px, 160, y, -1, R.leafCool, wood) : stool(px, 161, y, R.red))), at(80, (px, y) => (L >= 6 ? sideChair(px, 113, y, 1, R.leafCool, wood) : stool(px, 114, y, R.blue)))]
      : [own(88, (px, y) => shoeRack(px, 122, y))]),
    at(62, (px, y) => kitchenSet(px, L >= 9 ? 130 : 133, y, L >= 9 ? 41 : 37, kitchen, kit)),
    own(L >= 4 ? 90 : 80, (px, y) => (L >= 9 ? plant(px, 181, y, 0.9, 0xfbd98a) : waterJug(px, 181, y))),
    ...(L >= 4 ? [own(74, (px, y) => trashBin(px, 180, y, R.floorGrey))] : []),
    mat(86, R.flame, L >= 4 ? null : R.pinkCloth[1]),
  ], guests, rentSignAt(L >= 4 ? 90 : 113, L >= 4 ? 74 : 88));
}

/** Phòng To Vừa (15 × 6 ô). */
function studio(level: number, guests: Guests): Px {
  const L = level, full = guests !== null, w = 240, wash0 = 181, bay = 138, cozy = L >= 7, lux = L === 10, wood = lux ? WALNUT : PINE;
  const bath = { x0: wash0, x1: w - EDGE, depth: 48, gap: 220, tiled: L >= 8 ? 50 : 34, fresh: true, towel: true, heater: L >= 4, led: L >= 9, glass: L >= 8, stone: L >= 8, trim: lux };
  const drape = lux ? LINEN : L >= 6 ? MOSS : five(R.leafCool);
  const kitchen: KitchenItem[] = L >= 6 ? ['sink', 'double', 'microwave'] : L >= 3 ? ['sink', 'double', 'kettle'] : ['sink', 'hob', 'kettle', 'cooker'];
  return compose(w, look(lux ? LUX : cozy ? ROSE : SKY, lux ? 'go-xuong-ca' : cozy ? 'san-go' : 'gach-men'), DOORS.studioLevel1, bath, (px, empty) => {
    if (L >= 9) { slats(px, 5, 40, 44, WALL - 43, lux); slats(px, 50, 4, 38, 24, lux); }
    if (L >= 9) { ledStrip(px, 4, 4, 46, 12); ledStrip(px, 90, 4, 46, 12); ledStrip(px, 182, 4, 54, 12); }
    if (L >= 7) { ledPanel(px, 114, 5, 16); ledPanel(px, 200, 7, 18); } else { tubeLight(px, L >= 5 ? 96 : 60, 5, 32); tubeLight(px, 196, 8, 28); }
    if (L >= 6) glassWindow(px, 12, 10, 34, 24, drape, 3); else windowBars(px, 12, 11, 34, 26, drape);
    if (L >= 4) airCon(px, L >= 5 ? 92 : 56, L >= 5 ? 11 : 12, 28);
    if (L >= 5) television(px, 53, 8, 32, 18);
    if (L >= 7) picture(px, 124, 13, 12, 14, wood); else if (!empty) wallShelf(px, 110, 31, 22);
    if (L >= 9) router(px, 110, 26);
    sun(px, 44, 34, 46);
    washCorner(px, bay, wash0 - EDGE, empty, { washer: L >= 6 ? 'front' : L >= 3 ? 'top' : null, dryer: L >= 9, tiers: L >= 6 ? 2 : 1, shelf: L >= 3, stone: L >= 8, trim: lux, ...(L >= 4 ? { cover: L >= 6 ? 'kinh' : 'mai' } : {}), plants: lux ? 2 : L >= 8 ? 1 : 0 });
  }, [
    broomAt(L >= 3 ? 82 : 86),
    L >= 5 ? at(52, (px, y) => woodBed(px, 8, y, 40, 40, { wood, quilt: lux ? TERRA : L >= 7 ? MOSS : DUSK, thick: lux ? 2 : 0, padded: lux, trim: lux })) : at(52, (px, y) => doubleBed(px, 8, y, 38, 40)),
    at(17, (px, y) => wardrobe(px, 53, y, 32, 43, { wood, mirror: L >= 3, trim: lux })),
    ...(L === 2 ? [at(16, (px, y) => standMirror(px, 88, y, 11, 34))] : [at(17, (px, y) => fridge(px, 88, y, 18, 40, lux ? CREAM : undefined))]),
    at(26, (px, y) => workDesk(px, L >= 3 ? 108 : 101, y, L >= 3 ? 28 : 34, { full, wood: lux ? WALNUT : OAK, monitor: L >= 4, trim: lux, ...(L >= 8 ? { ell: 16 } : {}) })),
    at(40, (px, y) => (L >= 8 ? officeChair(px, 116, y + 1) : deskChair(px, 118, y, R.blue))),
    ...(L < 4 ? [own(56, (px, y) => standFan(px, 62, y))] : []),
    ...(L < 5 ? [at(87, (px, y) => diningTable(px, 22, y, 38, 17, full)), at(82, (px, y) => stool(px, 14, y, R.red)), at(83, (px, y) => stool(px, 68, y, R.blue))]
      : [
          at(0.5, (px) => rug(px, 8, WALL + 69, 66, 25, lux ? LINEN : L >= 7 ? TERRA : five(R.blue))),
          at(78, (px, y) => sofa(px, 10, y, 56, lux ? MOSS : L >= 7 ? DUSK : TERRA)), at(92, (px, y) => coffeeTable(px, 26, y, 28, wood, full, lux)),
          at(89, (px, y) => diningTable(px, 156, y, 38, 17, full)), at(80, (px, y) => sideChair(px, 149, y, 1, R.leafCool, wood)), at(86, (px, y) => sideChair(px, 201, y, -1, R.leafCool, wood)),
        ]),
    ...(L >= 7 ? [at(57, (px, y) => (L >= 9 ? slatScreen(px, 6, y, 46, 19, wood, lux) : slatScreen(px, 6, y, 46, 19, wood))), at(lux ? 70 : 76, (px, y) => floorLamp(px, lux ? 90 : 76, y)), at(66, (px, y) => tallPlant(px, 128, y, 0.8)), at(90, (px, y) => tallPlant(px, 230, y, 0.9))] : []),
    ...(L >= 9 ? [at(44, (px, y) => purifier(px, 96, y))] : []),
    ...(lux ? [at(60, (px, y) => coffeeCorner(px, 60, y, wood))] : []),
    ...(L < 5 ? [at(90, (px, y) => shoeCabinet(px, 146, y, 20, wood))] : [at(92, (px, y) => shoeCabinet(px, 84, y, 18, wood))]),
    at(62, (px, y) => kitchenSet(px, 174, y, 45, kitchen, L >= 6 ? { front: lux ? 'wood' : 'cream', rack: 'cabinet', hood: true, trim: lux } : { front: 'tile', ...(L >= 3 ? { rack: 'shelf' as const } : {}) })),
    ...(L >= 8 ? [at(66, (px, y) => waterCooler(px, 167, y))] : [own(L >= 5 ? 90 : 84, (px, y) => waterJug(px, L >= 7 ? 216 : 228, y))]),
    ...(L < 7 ? [own(76, (px, y) => trashBin(px, 229, y - 2, R.floorGrey))] : []),
    mat(110, R.flame),
  ], guests, rentSignAt(L >= 5 ? 208 : 172, L >= 5 ? 92 : 88));
}

/** Phòng Lớn (18 × 6 ô). */
function large(level: number, guests: Guests): Px {
  const L = level, full = guests !== null, w = 288, wash0 = 221, bay = 170, cozy = L >= 7, lux = L === 10, wood = lux ? WALNUT : PINE;
  const bath = { x0: wash0, x1: w - EDGE, depth: 48, gap: 268, tiled: L >= 8 ? 52 : 36, fresh: true, towel: true, heater: L >= 3, led: L >= 8, glass: L >= 8, stone: L >= 8, trim: lux };
  const drape = lux ? LINEN : L >= 7 ? DUSK : five(R.blue), living = L >= 4;
  const kitchen: KitchenItem[] = L >= 6 ? ['sink', 'double', 'microwave', 'kettle'] : ['sink', 'double', 'cooker', 'kettle'];
  return compose(w, look(lux ? LUX : cozy ? ROSE : L >= 4 ? SKY : FRESH.upper, lux ? 'go-xuong-ca' : cozy ? 'san-go' : 'gach-men'), DOORS.largeLevel1, bath, (px, empty) => {
    if (L >= 7) { slats(px, 5, 40, 46, WALL - 43, lux); slats(px, 90, 39, 50, WALL - 41, lux); }
    if (L >= 9) { ledStrip(px, 4, 4, 164, 12); ledStrip(px, 222, 4, 62, 12); }
    if (L >= 7) { ledPanel(px, 64, 5, 18); ledPanel(px, 142, 5, 16); } else { tubeLight(px, 60, 6, 34); tubeLight(px, 138, 5, 28); }
    if (L < 7) tubeLight(px, 240, 8, 30);
    if (L >= 7) { glassWindow(px, 12, 10, 38, 23, drape, 4); glassWindow(px, 101, 10, 30, 21, drape, 3); } else { windowBars(px, 12, 9, 38, 27, drape); windowBars(px, 102, 11, 30, 23, L >= 2 ? drape : undefined); }
    if (L >= 3) airCon(px, 56, 12, 32);
    if (L >= 7) { sconce(px, 10, 50); sconce(px, 47, 50); pendant(px, 238, 3, 9); pendant(px, 256, 3, 12); picture(px, 146, 10, 18, 13, wood); } else if (!empty) wallShelf(px, 144, 24, 20);
    sun(px, 48, 38, 44); sun(px, 112, 30, 40);
    washCorner(px, bay, wash0 - EDGE, empty, { washer: L >= 5 ? 'front' : 'top', dryer: L >= 8, tiers: L >= 4 ? 2 : 1, shelf: true, stone: L >= 8, trim: lux, fold: L >= 5, ...(L >= 4 ? { cover: 'kinh' } : {}), plants: L >= 8 ? 2 : 0 });
  }, [
    broomAt(L >= 4 ? 142 : 92),
    L >= 4 ? at(54, (px, y) => woodBed(px, 8, y, 42, 42, { wood, quilt: lux ? DUSK : L >= 7 ? TERRA : MOSS, thick: L >= 9 ? 2 : 0, padded: L >= 7, trim: lux })) : at(54, (px, y) => woodBed(px, 8, y, 42, 42, { quilt: five(R.leafCool), weave: 'check' })),
    at(18, (px, y) => wardrobe(px, 55, y, 33, 44, { wood, mirror: !(L >= 9), glass: L >= 9, trim: lux })),
    at(18, (px, y) => fridge(px, 148, y, 19, 43, lux ? CREAM : undefined)),
    ...(living
      ? [
          at(17, (px, y) => tvStand(px, 92, y, 46, L >= 9 ? 38 : 32, wood, L >= 9, lux)),
          at(0.5, (px) => rug(px, 8, WALL + 70, 72, 25, lux ? LINEN : cozy ? TERRA : five(R.pinkCloth))),
          at(80, (px, y) => sofa(px, 10, y, 60, lux ? MOSS : L >= 7 ? DUSK : TERRA, 13)), at(93, (px, y) => coffeeTable(px, 20, y, 26, wood, full, lux)),
          at(66, (px, y) => workDesk(px, 86, y, 42, { full, wood: lux ? WALNUT : OAK, monitor: true, trim: lux, ...(L >= 5 ? { ell: 18 } : {}) })), at(82, (px, y) => (L >= 5 ? officeChair(px, 101, y, L >= 9) : deskChair(px, 104, y, R.red))),
        ]
      : [
          at(26, (px, y) => workDesk(px, 98, y, 36, { full, wood: OAK, monitor: L >= 3 })), at(40, (px, y) => deskChair(px, 114, y, R.red)),
          ...(L < 3 ? [own(26, (px, y) => standFan(px, 141, y))] : []),
          own(88, (px, y) => tallPlant(px, 14, y, 0.8)),
          ...(L === 2 ? [at(88, (px, y) => diningTable(px, 66, y, 42, 18, full)), at(70, (px, y) => stool(px, 76, y, R.blue)), at(70, (px, y) => stool(px, 98, y, R.red)), at(84, (px, y) => stool(px, 57, y, R.red)), at(84, (px, y) => stool(px, 117, y, R.blue))]
            : [at(84, (px, y) => coffeeTable(px, 62, y, 30, PINE, full)), at(78, (px, y) => beanBag(px, 48, y, MOSS))]),
        ]),
    ...(L >= 3 ? [at(90, (px, y) => diningTable(px, 208, y, 46, 18, full)), at(73, (px, y) => stool(px, 220, y, R.wood)), at(73, (px, y) => stool(px, 242, y, R.wood)), at(83, (px, y) => sideChair(px, 200, y, 1, R.leafCool, wood)), at(87, (px, y) => sideChair(px, 262, y, -1, R.leafCool, wood))] : []),
    ...(L >= 6 ? [at(59, (px, y) => (L >= 7 ? slatScreen(px, 6, y, 50, 20, wood, lux) : bookcase(px, 6, y, 50, 21, wood, true)))] : []),
    ...(L >= 5 ? [at(92, (px, y) => bookcase(px, 164, y, 22, 30, wood))] : [at(90, (px, y) => shoeCabinet(px, 166, y, 22, wood))]),
    ...(L >= 7 ? [at(78, (px, y) => floorLamp(px, 81, y)), at(90, (px, y) => tallPlant(px, 277, y, 1))] : [own(86, (px, y) => trashBin(px, 278, y, R.floorGrey))]),
    ...(L >= 6 ? [at(67, (px, y) => waterCooler(px, 200, y))] : [own(68, (px, y) => waterJug(px, 206, y))]),
    ...(L >= 9 ? [at(46, (px, y) => purifier(px, 158, y))] : []),
    ...(lux ? [at(44, (px, y) => coffeeCorner(px, 54, y, wood))] : []),
    at(62, (px, y) => kitchenSet(px, 214, y, L >= 6 ? 54 : 52, kitchen, L >= 3 ? { front: lux ? 'wood' : 'cream', rack: 'cabinet', hood: L >= 6, trim: lux, dishwasher: lux } : { front: 'tile', rack: 'shelf' })),
    mat(138, R.leafCool),
  ], guests, rentSignAt(L >= 3 ? 108 : 190, L >= 4 ? 93 : L === 3 ? 90 : 90));
}

const PAINT: Record<RoomSize, (level: number, guests: Guests) => Px> = { nho: small, nhoRong: wider, vua: medium, toVua: studio, lon: large };
/** Mẫu đã được duyệt, không vẽ lại. */
const APPROVED: Partial<Record<string, (guests: Guests) => Px>> = {
  'nho-1': (g) => smallLevel1(g), 'nho-5': (g) => smallLevel5(g), 'nhoRong-1': (g) => widerLevel1(g), 'vua-1': (g) => mediumLevel1(g), 'toVua-1': (g) => studioLevel1(g), 'lon-1': (g) => largeLevel1(g),
};
export const paintRoom = (size: RoomSize, level: number, guests: Guests = []): Px => (APPROVED[`${size}-${level}`] ?? ((g: Guests) => PAINT[size](level, g)))(guests);
/** Mép trái lối cửa. */
export function doorOf(size: RoomSize, level: number): number {
  if (size === 'nho') return level < 5 ? DOORS.smallLevel1 : DOORS.smallLevel5;
  return DOORS[({ nhoRong: 'widerLevel1', vua: 'mediumLevel1', toVua: 'studioLevel1', lon: 'largeLevel1' } as const)[size]];
}
