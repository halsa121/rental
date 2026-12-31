import {
  PAPER, SHADE, UMBER, basin, boxFan, clothWardrobe, deskChair, diningTable, doormat, doubleBed, dryingBay, floorMattress, hooks, laundryBasket, line, lowTable, shoeRack, slippers, standFan, stool, tap,
  tubeLight, wallFan, wallShelf, waterJug, windowBars, type Five,
} from './do-dac';
import {
  BRASS, CREAM, WALNUT, airCon, awning, bookcase, coffeeTable, dryingRack, floorLamp, fridge, glassWindow, hangingPlant, ironCot, kitchenSet, ledPanel, ledStrip, officeChair, pendant, picture, purifier,
  rattanBasket, router, rug, sconce, shoeCabinet, sideChair, slats, sofa, tallPlant, television, tvStand, wardrobe, washer, waterCooler, woodBed, workDesk, type KitchenItem,
} from './noi-that';
import { ALL_IN, CHIN, EDGE, FRESH, LOW, QUILT_CUT, WALL, at, bring, broomAt, compose, loadsIn, floorTone, glazed, marble, own, rentSignAt, sun, wetFloor, type Finish, type Guests, type Item, type Look, type Spot } from './phong';
import { CRIB_RAIL, KID_STYLES, crib, kidBed, kidRug, kidWall, teddy, toyShelf, type KidStyle } from './phong-con';
import { hash2, mixHex, smoothNoise, type Px } from './px';
import { R } from './ramps';

/**
 * Các hạng phòng chia ngăn: phòng ngủ là phòng kín, tường trước hạ thấp để nhìn vào, cửa mở ra lối đi ở mép trước dẫn tới phòng khách.
 * Căn nhiều phòng ngủ thì lúc đầu chỉ phòng ngủ chính có đồ. Phòng ngủ phụ để thô tới khi khách dọn cho con ở (`Extras.kid`).
 * Mọi hạng dùng chung `paintFlat`; chỗ đặt đồ và cấp có đồ của từng hạng nằm trong `FLATS`.
 */
const five = (ramp: readonly number[]): Five => ramp as unknown as Five;
const PINE = five(R.woodPale), OAK = five(R.wood);
const DUSK: Five = [0x9db7cf, 0x7898b6, 0x5b7b9b, 0x43607e, 0x2f4660], MOSS: Five = [0xa9c4a0, 0x86a980, 0x678a66, 0x4b6b4e, 0x34503a];
const TERRA: Five = [0xf0b48c, 0xdd9166, 0xc07349, 0x965435, 0x6b3a26], LINEN: Five = [0xf3e6cd, 0xe2cfae, 0xcbb38d, 0xa38964, 0x746045];
const SAGE: Five = [0xf8f6e2, 0xeef0d4, 0xdfe4c1, 0xb9c098, 0x878f6b], ROSE: Five = [0xfdf2e4, 0xfae6d2, 0xf1d4bb, 0xd0ab90, 0x9f7e68];
const SKY: Five = [0xf6f6ee, 0xe8efea, 0xd6e3e0, 0xabc0c1, 0x788f96], LUX: Five = [0xfdf5e6, 0xf8ebd4, 0xeedcbd, 0xc9ac86, 0x9a7e5d];
/** Chân tường trước của phòng ngủ, phía ngoài là lối đi. */
const AISLE = 64;
const DOOR_H = 43, LEAF = 16;

/** Đồ khách sắm thêm cho con: nôi trong phòng ngủ chính, và một phòng ngủ phụ được trang trí. */
export interface Extras { crib?: boolean; kid?: { room: number; style: number } }

export type FlatSize = 'nho' | 'nhoRong' | 'vua' | 'toVua' | 'lon';
type Span = readonly [x: number, w: number];
interface Flat {
  w: number;
  /** Mép trái cửa ra hành lang. */
  door: number;
  /** Mép phải phòng ngủ chính, cũng là mép trái tường ngăn dày 4. */
  main: number;
  /** Mép trái cửa phòng ngủ chính. */
  mainDoor: number;
  bed: Span;
  closet: Span;
  /** Các phòng ngủ phụ: mép trái, mép phải, mép trái cửa. */
  spares: readonly (readonly [number, number, number])[];
  /** Mép trái góc giặt phơi riêng; bỏ trống là giặt ở khu chung. */
  wash?: number;
  bath: { x0: number; gap: number; depth: number };
  kitchen: Span;
  sofa: Span;
  tv: Span;
  fridge: Span;
  /** Bàn ăn lúc chưa có sofa. */
  table: Span;
  /** Bàn ăn ở mép trước, cho căn đủ rộng. */
  dining?: Span;
  /** Từ cấp nào thì có món này. */
  from: { desk: number; rack: number; fridge: number; air: number; bed: number; sofa: number; tv: number; cabinet: number; cozy: number; stone: number };
}

const FLATS: Record<FlatSize, Flat> = {
  nho: {
    w: 144, door: 72, main: 57, mainDoor: 38, bed: [5, 30], closet: [37, 18], spares: [], bath: { x0: 104, gap: 126, depth: 40 }, kitchen: [101, 25],
    sofa: [64, 34], tv: [64, 20], fridge: [85, 14], table: [68, 26], from: { desk: 99, rack: 3, fridge: 7, air: 6, bed: 5, sofa: 7, tv: 8, cabinet: 9, cozy: 8, stone: 9 },
  },
  nhoRong: {
    w: 216, door: 108, main: 84, mainDoor: 62, bed: [6, 38], closet: [51, 27], spares: [], bath: { x0: 164, gap: 194, depth: 48 }, kitchen: [155, 39],
    sofa: [98, 42], tv: [92, 38], fridge: [142, 16], table: [102, 34], from: { desk: 3, rack: 3, fridge: 6, air: 5, bed: 4, sofa: 6, tv: 7, cabinet: 9, cozy: 8, stone: 9 },
  },
  vua: {
    w: 288, door: 158, main: 80, mainDoor: 58, bed: [7, 38], closet: [50, 26], spares: [[84, 141, 112]], wash: 206, bath: { x0: 243, gap: 268, depth: 48 }, kitchen: [225, 43],
    sofa: [150, 38], tv: [148, 36], fridge: [186, 17], table: [156, 36], from: { desk: 3, rack: 3, fridge: 4, air: 5, bed: 6, sofa: 6, tv: 7, cabinet: 7, cozy: 8, stone: 9 },
  },
  toVua: {
    w: 360, door: 196, main: 100, mainDoor: 76, bed: [8, 42], closet: [57, 32], spares: [[104, 170, 136]], wash: 262, bath: { x0: 310, gap: 340, depth: 48 }, kitchen: [293, 47],
    sofa: [182, 50], tv: [178, 44], fridge: [238, 18], table: [194, 40], dining: [268, 40], from: { desk: 1, rack: 2, fridge: 3, air: 4, bed: 5, sofa: 5, tv: 5, cabinet: 6, cozy: 8, stone: 9 },
  },
  lon: {
    w: 432, door: 244, main: 98, mainDoor: 74, bed: [8, 42], closet: [55, 33], spares: [[102, 161, 130], [165, 224, 193]], wash: 322, bath: { x0: 374, gap: 412, depth: 48 }, kitchen: [358, 54],
    sofa: [236, 54], tv: [231, 46], fridge: [300, 18], table: [250, 42], dining: [332, 42], from: { desk: 1, rack: 1, fridge: 2, air: 3, bed: 4, sofa: 4, tv: 4, cabinet: 6, cozy: 7, stone: 8 },
  },
};

/** Sơn tường và lát nền riêng cho một phòng trong căn. */
function paint(px: Px, x0: number, x1: number, wall: Five, floor: Finish): void {
  px.rect(x0, EDGE, x1 - x0, WALL - EDGE, (x, y) => mixHex(y > WALL - 3 ? wall[3] : smoothNoise(x / 15, y / 12, 9) > 0.6 ? wall[1] : wall[0], SHADE, x < x0 + 5 ? 0.08 : y < 7 ? 0.08 : 0));
  px.rect(x0, WALL, x1 - x0, AISLE, (x, y) => mixHex(floorTone(floor, x, y - WALL), SHADE, y < WALL + 3 ? 0.2 : x < x0 + 6 ? 0.12 : 0));
}
/** Tường ngăn nhìn từ trên: cao tới trần ở tường sau, trên sàn chỉ thấy đầu tường. */
const partition = (x: number): Item => at(AISLE - 1, (px, y) => {
  px.tintPoly([[x + 4, WALL], [x + 9, WALL], [x + 9, y - LOW], [x + 4, y - LOW]], SHADE, 0.14);
  px.part(mixHex(CREAM[4], UMBER, 0.4), (p) => p.rect(x, EDGE, 4, y - LOW - EDGE + 1, (i) => (i < x + 1.2 ? PAPER : i > x + 3 ? CREAM[2] : CREAM[0])));
});
/**
 * Tường trước của phòng ngủ, từ `x0` tới `x1`, cửa bắt đầu ở `door`. Tường cắt thấp ngang ngực như nhà vệ sinh, khung cửa giữ nguyên chiều cao.
 * Cửa mở thì cánh áp vào trong phòng, cửa đóng là phòng chưa dùng.
 */
const bedroomFront = (x0: number, x1: number, door: number, open: boolean, wood: Five, frame: Five): Item => at(AISLE, (px, y) => {
  const edge = mixHex(CREAM[4], UMBER, 0.4), top = y - LOW, z = door + LEAF, head = y - DOOR_H;
  px.tintPoly([[x0, y], [x1, y], [x1, y + 3.4], [x0 + 2, y + 3.4]], SHADE, 0.2);
  px.part(edge, (p) => {
    for (const [a, b] of [[x0, door], [z, x1]] as const) if (b - a > 1) p.rect(a, top - 3, b - a, LOW + 3, (_, j) => (j < top - 2 ? PAPER : j < top ? 0xfff1d6 : j > y - 3.4 ? frame[1] : j > y - 4 ? frame[3] : j < top + 1 ? CREAM[2] : CREAM[1]));
  });
  const panel = (a: number, b: number, up: number) => px.part(line(wood), (p) => p.polyFine([[a, head + 1], [b, head + 1], [b, y - up], [a, y]], (i, j) => {
    const u = (i - a) / (b - a), v = y - up * u - j;
    return u > 0.2 && u < 0.8 && ((v > 5 && v < 18) || (v > 22 && v < 37)) ? (u < 0.28 || v > 35.6 || (v > 16.6 && v < 18) ? wood[3] : wood[0]) : wood[1];
  }));
  if (open) { px.tintPoly([[door, y - 9], [z, y - 9], [z, y], [door, y]], SHADE, 0.1); panel(door + 1, door + 6, 7); } else { panel(door, z, 0); px.part(line(R.gold), (p) => p.ellipse(z - 2.8, y - 19.6, 1, 1, R.gold[0])); }
  // Khung cửa và ngưỡng cửa.
  px.part(line(frame), (p) => { for (const x of [door - 2, z]) p.rect(x, head, 2, DOOR_H, (i) => (i < x + 0.8 ? frame[0] : frame[2])); p.rect(door - 2, head - 1, LEAF + 4, 3, (_, j) => (j < head ? frame[0] : frame[1])); });
  if (open) px.rect(door, y - 1, LEAF, 1, frame[2]);
});
/** Phòng ngủ phụ chưa có nội thất: tường quét vôi, nền xi măng, bóng đèn trần. */
function bareRoom(px: Px, x0: number, x1: number): void {
  paint(px, x0, x1, [0xeee6d8, 0xe3d9c9, 0xd3c7b5, 0xb3a693, 0x887b6b], 'xi-mang');
  for (let k = 0; k < 3; k++) { const x = x0 + 8 + hash2(k, x0, 3) * (x1 - x0 - 28), y = 40 + hash2(k, x0, 5) * 18; px.tintEllipse(x + 6, y, 8, 3.4, 0xb9a78d, 0.25); }
  const mid = (x0 + x1) / 2;
  windowBars(px, mid - 13, 14, 26, 24);
  px.rect(mid + 19, 3, 0.5, 9, 0x5b5450); px.part(line(R.gold), (p) => p.ellipse(mid + 19.2, 14, 2, 2.4, 0xfff0b8));
}
/** Phòng của con: giường kê đầu vào tường bên trái, kệ đồ chơi dưới cửa sổ, thảm ở giữa. */
const KID_BED = { x: 4, w: 22, base: 51, d: 38 };
function kidItems([a, b]: readonly [number, number, number], style: KidStyle, wood: Five): Item[] {
  const right = a + KID_BED.x + KID_BED.w + 3;
  return [
    at(0.5, (px) => kidRug(px, right - 1, WALL + 12, b - right - 1, 30, style)),
    at(11, (px, y) => toyShelf(px, right + 1, y, Math.min(25, b - right - 4), wood, style.toy)),
    at(KID_BED.base, (px, y) => { kidBed(px, a + KID_BED.x, y, KID_BED.w, KID_BED.d, wood, style); teddy(px, a + KID_BED.x + KID_BED.w - 5, y - 15, 0.8); }),
  ];
}
/** Nôi kê giữa giường và tủ, sát tường sau. Tủ thu hẹp và dịch sang phải; phòng Nhỏ thì tủ nhường hẳn chỗ. */
const CRIBS: Record<FlatSize, { x: number; closet: Span | null }> = { nho: { x: 36.5, closet: null }, nhoRong: { x: 47, closet: [64, 19] }, vua: { x: 46.5, closet: [62.5, 16.5] }, toVua: { x: 52, closet: [71.5, 27] }, lon: { x: 52, closet: [71, 26] } };
const CRIB = { w: 18, base: 23 };

/** Góc giặt phơi riêng cạnh nhà vệ sinh. */
function washCorner(px: Px, a: number, b: number, L: number, { from }: Flat, empty: boolean): void {
  const lux = L === 10, stone = L >= from.stone, front = L >= from.sofa, machine = L >= from.fridge, w = b - a;
  px.rect(a, WALL - 22, w, 22, (x, y) => (y < WALL - 20.6 ? (lux ? BRASS[1] : stone ? CREAM[0] : R.blue[0]) : stone ? marble(x - a, WALL - y) : glazed(x - a, WALL - y)));
  px.rect(a, WALL, w, 46, (x, y) => mixHex(stone ? mixHex(marble(x - a, y - WALL), 0xa9b4b4, 0.35) : wetFloor(x - a, y - WALL), SHADE, y < WALL + 3 ? 0.2 : 0));
  px.part(0x7d6a58, (p) => { p.rect(a - 2.5, WALL, 2.5, 48, (x) => (x < a - 1.5 ? 0xfdf8ee : 0xe6d6b8)); p.rect(a - 2.5, WALL + 45, w + 3, 3, (_, y) => (y < WALL + 46 ? 0xfdf8ee : 0xdcc9a8)); });
  dryingBay(px, a + 2, 11, w - 4, 35, false);
  dryingRack(px, a + 1, 16, w - 2, front ? 2 : 1, !empty, a);
  if (L >= from.air) awning(px, a + 1, 6, w - 2, front);
  if (L >= from.cozy) for (let i = 0; i < (w > 40 ? 2 : 1); i++) hangingPlant(px, a + 7 + i * (w - 13), 13, 13);
  if (machine) {
    washer(px, a + 2, WALL + 21, front ? 'front' : 'top', { w: w > 40 ? 16 : 15, dryer: L >= 9, ...(lux ? { c: CREAM } : {}) }); tap(px, a + 24, WALL + 2);
    if (!empty && !stone) basin(px, a + 12, WALL + 40, R.blue, false);
  } else { tap(px, a + 8, WALL - 13); if (!empty) { basin(px, a + 11, WALL + 14, R.red, true); basin(px, a + 20, WALL + 32, R.blue, false); } }
}

/** Vẽ một căn ở cấp `L`. Đồ gắn liền dùng `at`, đồ khuân vào khi có khách dùng `bring`, đồ lặt vặt dùng `own`. */
export function paintFlat(size: FlatSize, L: number, guests: Guests, { crib: baby = false, kid }: Extras = {}): Px {
  const flat = FLATS[size], { w, from, main, bath, spares, wash } = flat, full = loadsIn(guests) === ALL_IN, small = size === 'nho', wide = flat.dining;
  const has = (what: keyof Flat['from']) => L >= from[what];
  const wood = L >= 7, lux = L === 10, stone = has('stone'), cozy = has('cozy'), timber = lux ? WALNUT : PINE, desk = lux ? WALNUT : OAK;
  const look: Look = { floor: lux ? 'go-xuong-ca' : wood ? 'san-go' : 'gach-men', upper: lux ? LUX : wood ? ROSE : FRESH.upper, lower: null, worn: false };
  /** Phòng khách nằm giữa tường ngăn cuối và góc giặt hoặc nhà vệ sinh. */
  const left = (spares.at(-1)?.[1] ?? main) + 4, right = (wash ?? bath.x0) - 3, mid = (left + right) / 2, wetTop = bath.x0 + 14;
  const drape = lux ? LINEN : wood ? DUSK : L >= 2 ? five(size === 'lon' ? R.blue : R.leafCool) : five(R.blue);
  const [bx, bw] = flat.bed, [cx, cw] = (baby && CRIBS[size].closet) || flat.closet, [sx, sw] = flat.sofa, [tx, tw] = flat.table, [kx, kw] = flat.kitchen, [fx, fw] = flat.fridge, [vx, vw] = flat.tv;
  const food: KitchenItem[] = !has('rack') ? (kw < 36 ? ['sink', 'gas'] : ['sink', 'gas', 'cooker'])
    : kw < 36 ? (has('cabinet') ? ['sink', 'microwave'] : ['sink', 'hob'])
    : has('cabinet') ? ['sink', kw < 42 ? 'hob' : 'double', 'microwave'] : ['sink', 'hob', kw < 42 ? 'kettle' : 'cooker', ...(kw > 50 ? ['dishes' as const] : [])];
  const inMain = main - EDGE;
  return compose(w, look, flat.door, {
    x0: bath.x0, x1: w - EDGE, depth: bath.depth, gap: bath.gap, tiled: stone ? 50 : 34, fresh: L >= 3 || size === 'lon', mirror: true, towel: L >= 2, heater: has('air'), led: stone, glass: stone && w > 200, stone, trim: lux,
  }, (px, empty, loads) => {
    paint(px, EDGE, main, lux ? LUX : wood ? SKY : SAGE, look.floor);
    for (const [i, [a, b]] of spares.entries()) {
      if (i !== kid?.room) { bareRoom(px, a, b); continue; }
      const style = KID_STYLES[kid.style]!;
      paint(px, a, b, style.wall, look.floor);
      kidWall(px, a, b, style);
    }
    // Phòng ngủ chính
    const winW = Math.min(34, bw - 4);
    if (cozy) slats(px, EDGE + 1, 40, bx + bw, WALL - 43, lux);
    if (lux) { ledStrip(px, EDGE + 1, 4, inMain - 2, 12); ledStrip(px, left, 4, right - left, 12); }
    if (wood) glassWindow(px, bx + 4, 10, winW, small ? 20 : 24, drape, 3); else windowBars(px, bx + 4, small ? 13 : 11, winW, 25, drape);
    if (has('air')) airCon(px, main - (small ? 20 : 34), 5, small ? 18 : 28); else if (small && L >= 4) wallFan(px, main - 10, 14); else tubeLight(px, main - (small ? 21 : 34), 6, small ? 16 : 28);
    if (cozy && !small) { sconce(px, bx + 4, 50); sconce(px, bx + bw - 4, 50); }
    sun(px, bx + bw * 0.55, winW, 46);
    // Phòng khách
    const broad = right - left > 80;
    if (wood) ledPanel(px, mid - (broad ? 34 : 9), 5, 16); else tubeLight(px, mid - 15, 6, 30);
    if (broad) { if (wood) glassWindow(px, left + 8, 12, 32, 21, drape, 3); else windowBars(px, left + 8, 12, 30, 24, drape); }
    if (small && has('tv') && loads > 2) television(px, left + 6, 22, 26, 15);
    else if (wood) picture(px, broad ? left + 47 : left + 6, 14, 22, 14, timber);
    else if (!empty) { if (small && L < 3) hooks(px, left + 6, 22); else wallShelf(px, broad ? left + 52 : left + 8, 28, 20); }
    if (wood && !small) router(px, right - 14, 27);
    if (cozy && broad) for (const x of [0, 18]) pendant(px, (wide?.[0] ?? mid) + 12 + x, 3, 9);
    if (wash) washCorner(px, wash, bath.x0 - EDGE, L, flat, empty); else if (L >= 3 && !stone) tubeLight(px, wetTop, 8, 22);
  }, [
    ...(has('fridge') ? [] : [broomAt(right - 5)]),
    ...[main, ...spares.map(([, b]) => b)].map((x) => partition(x)),
    bedroomFront(EDGE, main + 4, flat.mainDoor, true, timber, desk),
    ...spares.map(([a, b, door], i) => bedroomFront(a, b + 4, door, i === kid?.room, timber, desk)),
    ...(kid ? kidItems(spares[kid.room]!, KID_STYLES[kid.style]!, timber) : []),
    ...(baby ? [at(CRIB.base, (px, y) => crib(px, CRIBS[size].x, y, CRIB.w, timber))] : []),
    // Phòng ngủ chính: nệm hoặc giường sắt, rồi giường gỗ
    has('bed') ? bring(1, 52, (px, y) => woodBed(px, bx, y, bw, small ? 38 : 40, { wood: timber, quilt: lux ? LINEN : cozy ? TERRA : wood ? MOSS : DUSK, thick: lux ? 2 : 0, padded: stone, trim: lux }))
      : spares.length ? bring(1, 52, (px, y) => doubleBed(px, bx, y, bw, 40))
      : L >= 4 ? bring(1, 48, (px, y) => ironCot(px, 5, y, 45, 29)) : bring(1, 48, (px, y) => floorMattress(px, 5, y, small || baby ? 45 : 52, 29)),
    ...(baby && !CRIBS[size].closet ? [bring(2, 91, (px, y) => shoeCabinet(px, 24, y, 12, timber))] : [has('bed') || spares.length ? bring(2, 15, (px, y) => wardrobe(px, cx, y, cw, small ? 38 : 42, { wood: timber, mirror: L >= 3, glass: lux && !small, trim: lux })) : bring(2, 15, (px, y) => clothWardrobe(px, cx, y, cw, small ? 36 : 40, full ? (L >= 2 ? R.blue : R.purple) : R.floorGrey))]),
    // Lối đi trước phòng ngủ: bàn làm việc, hoặc đồ lặt vặt
    ...(has('desk') ? [bring(2, 80, (px, y) => workDesk(px, 10, y, size === 'nhoRong' ? 36 : Math.min(44, flat.mainDoor - 22), { full, wood: desk, monitor: wood, trim: lux })), bring(2, 91, (px, y) => (wood ? officeChair(px, 28, y, stone) : deskChair(px, 26, y, R.leafCool)))]
      : small ? [L >= 6 ? own(88, (px, y) => shoeRack(px, 8, y)) : own(84, (px, y) => boxFan(px, 8, y))] : [own(84, (px, y) => boxFan(px, 12, y))]),
    ...(!small && !has('air') ? [own(spares.length ? 82 : 34, (px, y) => standFan(px, spares.length ? flat.door - 14 : right - 8, y))] : []),
    ...(cozy && !small ? [own(84, (px, y) => floorLamp(px, main + 6, y))] : []),
    ...(spares.length > 0 && L >= 2 ? [own(90, (px, y) => shoeCabinet(px, main + (cozy ? 18 : 10), y, 22, timber))] : []),
    ...(spares.length > 1 && L >= 5 ? [bring(2, 91, (px, y) => bookcase(px, main + 60, y, 26, 26, timber))] : []),
    ...(size === 'nhoRong' && cozy ? [bring(2, 91, (px, y) => bookcase(px, 162, y, 18, 26, timber))] : []),
    // Phòng khách: bàn ăn, rồi sofa và tivi
    ...(has('fridge') ? [at(16, (px, y) => fridge(px, fx, y, fw, small ? 32 : 40, lux ? CREAM : undefined))] : []),
    ...(has('sofa') ? [
      ...(wood || L >= from.tv ? [bring(3, 0.5, (px) => rug(px, sx - 5, WALL + (small ? 20 : 26), Math.min(sw + 11, right - sx + 4), small ? 40 : 42, lux ? LINEN : wood ? TERRA : five(R.pinkCloth)))] : []),
      bring(3, small ? 32 : 36, (px, y) => coffeeTable(px, sx + sw / 2 - (small ? 10 : 12), y, small ? 19 : 24, timber, full, lux)), bring(3, small ? 55 : 62, (px, y) => sofa(px, sx, y, sw, lux ? MOSS : cozy ? MOSS : wood ? DUSK : TERRA)),
    ] : small ? [bring(3, 38, (px, y) => lowTable(px, tx, y, tw, 14)), bring(3, 20, (px, y) => stool(px, tx + 12, y, R.blue))]
      : [bring(3, 44, (px, y) => diningTable(px, tx, y, tw, 16, full)), bring(3, 24, (px, y) => stool(px, tx + 9, y, R.red)), bring(3, 24, (px, y) => stool(px, tx + tw - 9, y, R.blue))]),
    ...(has('tv') && !small ? [bring(3, 16, (px, y) => tvStand(px, vx, y, vw, Math.min(34, vw - 6), timber, stone, lux))] : []),
    ...(wide && has('sofa') ? [bring(3, 88, (px, y) => diningTable(px, wide[0], y, wide[1], 17, full)), bring(3, 82, (px, y) => sideChair(px, wide[0] - 7, y, 1, R.leafCool, timber)), bring(3, 85, (px, y) => sideChair(px, wide[0] + wide[1] + 6, y, -1, R.leafCool, timber))] : []),
    ...(cozy ? [own(wash ? 62 : 91, (px, y) => tallPlant(px, wash ? right - 5 : small ? 116 : 191, y, small || size === 'vua' ? 0.62 : 0.75))] : []),
    ...(wash && L >= 9 ? [own(40, (px, y) => purifier(px, right - 4, y))] : []),
    // Bếp và cửa ra vào
    at(bath.depth + (small ? 16 : 14), (px, y) => kitchenSet(px, kx, y, kw, full || L >= 3 ? food : kw < 36 ? ['sink', 'gap'] : ['sink', 'gap', 'gap'], has('cabinet') ? { front: lux ? 'wood' : 'cream', rack: 'cabinet', hood: kw > 38, trim: lux } : has('rack') ? { front: 'tile', rack: 'shelf' } : { front: 'tile' })),
    ...(wash && wood ? [own(wide ? 16 : 88, (px, y) => waterCooler(px, wide ? fx - 8 : wash + 10, y))] : small ? [] : [own(86, (px, y) => waterJug(px, w - 11, y))]),
    ...(wash ? [] : [own(68, (px, y) => (wood ? rattanBasket(px, w - 10, y, 0.8) : laundryBasket(px, w - 11, y)))]),
    ...((wide && has('sofa')) || (small && L >= 6) ? [] : [own(89, (px, y) => shoeRack(px, small ? 116 : flat.door + 34, y))]),
    own(84, (px, y) => { doormat(px, flat.door + 2, y + 1, 20, size === 'lon' || size === 'nhoRong' ? R.leafCool : R.flame); if (L === 1) slippers(px, flat.door + 26, y + 1, R.blue[1]); }),
  ], guests, rentSignAt(small ? 14 : flat.door + 30));
}
export const flatDoor = (size: FlatSize): number => FLATS[size].door;

/** Chỗ sinh hoạt trong căn, xem `Spot`. */
export function flatSpots(size: FlatSize, L: number): Spot[] {
  const { from, main, mainDoor, bed: [bx, bw], sofa: [sx, sw], kitchen: [kx, kw], bath, wash, door, spares } = FLATS[size], small = size === 'nho';
  const via = [mainDoor + LEAF / 2, AISLE + 2] as const, spots: Spot[] = [];
  if (L >= from.bed || spares.length) {
    // Mép chăn của giường gỗ và giường sắt đôi, tính như trong woodBed và doubleBed
    const chin = 52 - (small && L >= from.bed ? 38 : 40) - 9 - (L >= from.bed && L === 10 ? 2 : 0) + 14.5;
    for (const k of [0.27, 0.74]) spots.push({ do: 'sleep', at: [bx + bw * k, chin + CHIN], via, crop: [Math.min(9, bw * 0.24), QUILT_CUT] });
    spots.push({ do: 'baby', at: [bx + bw / 2, chin + 15], via });
  } else // Phòng Nhỏ: phần chăn vướng khung cửa thì cắt đi, như đang nằm khuất sau cửa
    spots.push({ do: 'sleep', at: [43.5, 29.5], via, turn: true, ...(small ? { crop: [18, 94] as const } : {}) }, { do: 'baby', at: [30, 36], via });
  for (const x of [door - 2, door + 44, main + 42]) spots.push({ do: 'sleep', at: [Math.max(46, x), 78], turn: true, spare: true });
  spots.push({ do: 'cook', at: [kx + kw * (kw < 36 ? 0.62 : 0.5), bath.depth + (small ? 25 : 23)] });
  if (L >= from.desk) spots.push({ do: 'desk', at: [L >= 7 ? 28 : 26, 92] });
  spots.push({ do: 'study', at: [{ nho: 62, nhoRong: 150, vua: 138, toVua: 166, lon: 226 }[size], small ? 79 : 78] });
  if (L >= from.sofa) for (const k of [0.3, 0.7]) spots.push({ do: 'sofa', at: [sx + sw * k, (small ? 55 : 62) - 4], via: [sx + sw / 2, small ? 64 : 72], crop: [18, 82] });
  if (wash) spots.push({ do: 'wash', at: [wash + 11, 32] }, { do: 'hang', at: [(wash + bath.x0) / 2, 27] });
  return spots;
}

/** Chỗ ngủ và chơi của con khi đã sắm đồ, xem `Spot`. `CRIB_TOP`: đỉnh đầu người nằm nôi cao hơn chân nôi bấy nhiêu. */
const CRIB_TOP = 24, BABY = { top: 39, tall: 15.4 }, CHILD = { top: 25, tall: 29.4 };
/** `x` là mép trái nôi, `base` là độ sâu của chân nôi. */
export function cribSpots(x: number, base: number, via: readonly [number, number]): Spot[] {
  const mid = x + CRIB.w / 2, seen = CRIB_TOP - CRIB_RAIL;
  return [
    { do: 'baby', at: [mid, base - CRIB_TOP + BABY.tall], via, crop: [9, (BABY.top + seen) * 2] },
    { do: 'crib', at: [mid, base - CRIB_TOP + CHILD.tall], via, crop: [9, (CHILD.top + seen) * 2] },
  ];
}
export const flatCribSpots = (size: FlatSize): Spot[] => cribSpots(CRIBS[size].x, CRIB.base, [FLATS[size].mainDoor + LEAF / 2, AISLE + 2]);
export function kidSpots(size: FlatSize, room: number): Spot[] {
  const [a, b, door] = FLATS[size].spares[room]!, via = [door + LEAF / 2, AISLE + 2] as const, { x, w, base, d } = KID_BED;
  return [
    { do: 'sleep', at: [a + x + w / 2, base - d - 9 + 14.5 + CHIN], via, crop: [9.5, QUILT_CUT] },
    { do: 'play', at: [(a + x + w + b) / 2 + 1, 21], via },
  ];
}
/** Số phòng ngủ phụ của từng hạng. */
export const spareCount = (size: FlatSize): number => FLATS[size].spares.length;
