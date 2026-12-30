import { PAPER, SHADE, UMBER, basin, boxFan, clothWardrobe, doormat, doubleBed, floorMattress, hooks, laundryBasket, line, lowTable, shoeRack, slippers, standFan, stool, diningTable, tap, tubeLight, wallShelf, waterJug, windowBars, dryingBay, type Five } from './do-dac';
import { CREAM, airCon, awning, bookcase, coffeeTable, dryingRack, floorLamp, fridge, glassWindow, kitchenSet, ledPanel, picture, rattanBasket, rug, sideChair, sofa, tallPlant, tvStand, wardrobe, washer, woodBed, workDesk, type KitchenItem } from './noi-that';
import { EDGE, FRESH, LOW, PLAIN, WALL, at, broomAt, compose, floorTone, glazed, own, rentSignAt, sun, wetFloor, type Finish, type Guests, type Item, type Look } from './phong';
import { hash2, mixHex, smoothNoise, type Px } from './px';
import { R } from './ramps';

/**
 * Mẫu căn hộ chia phòng: phòng ngủ, phòng khách, bếp, nhà vệ sinh ngăn bằng tường. Chưa duyệt, chưa dùng trong game.
 * Phòng ngủ là phòng kín: tường trước hạ thấp để nhìn vào, cửa mở ra lối đi ở mép trước dẫn tới phòng khách. Căn nhiều phòng ngủ thì lúc đầu chỉ phòng ngủ chính có đồ.
 */
const five = (ramp: readonly number[]): Five => ramp as unknown as Five;
const PINE = five(R.woodPale), OAK = five(R.wood), DUSK: Five = [0x9db7cf, 0x7898b6, 0x5b7b9b, 0x43607e, 0x2f4660], MOSS: Five = [0xa9c4a0, 0x86a980, 0x678a66, 0x4b6b4e, 0x34503a], TERRA: Five = [0xf0b48c, 0xdd9166, 0xc07349, 0x965435, 0x6b3a26];
const SAGE: Five = [0xf8f6e2, 0xeef0d4, 0xdfe4c1, 0xb9c098, 0x878f6b], ROSE: Five = [0xfdf2e4, 0xfae6d2, 0xf1d4bb, 0xd0ab90, 0x9f7e68], SKY: Five = [0xf6f6ee, 0xe8efea, 0xd6e3e0, 0xabc0c1, 0x788f96];
/** Chân tường trước của phòng ngủ, phía ngoài là lối đi. */
const AISLE = 64;
const DOOR_H = 43, LEAF = 16;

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
const bedroomFront = (x0: number, x1: number, door: number, open: boolean): Item => at(AISLE, (px, y) => {
  const edge = mixHex(CREAM[4], UMBER, 0.4), top = y - LOW, z = door + LEAF, head = y - DOOR_H, wood = PINE, frame = OAK;
  px.tintPoly([[x0, y], [x1, y], [x1, y + 3.4], [x0 + 2, y + 3.4]], SHADE, 0.2);
  px.part(edge, (p) => {
    for (const [a, b] of [[x0, door], [z, x1]] as const) if (b - a > 1) p.rect(a, top - 3, b - a, LOW + 3, (_, j) => (j < top - 2 ? PAPER : j < top ? 0xfff1d6 : j > y - 3.4 ? OAK[1] : j > y - 4 ? OAK[3] : j < top + 1 ? CREAM[2] : CREAM[1]));
  });
  const panel = (a: number, b: number, up: number) => px.part(line(wood), (p) => p.polyFine([[a, head + 1], [b, head + 1], [b, y - up], [a, y]], (i, j) => {
    if (j < head + 1) return null;
    const u = (i - a) / (b - a), v = y - up * u - j;
    return u > 0.2 && u < 0.8 && ((v > 5 && v < 18) || (v > 22 && v < 37)) ? (u < 0.28 || (v > 35.6 || (v > 16.6 && v < 18)) ? wood[3] : wood[0]) : wood[1];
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
/** Góc giặt phơi riêng cạnh nhà vệ sinh. */
function washCorner(px: Px, a: number, b: number, L: number, empty: boolean): void {
  px.rect(a, WALL - 22, b - a, 22, (x, y) => (y < WALL - 20.6 ? R.blue[0] : glazed(x - a, WALL - y)));
  px.rect(a, WALL, b - a, 46, (x, y) => mixHex(wetFloor(x - a, y - WALL), SHADE, y < WALL + 3 ? 0.2 : 0));
  px.part(0x7d6a58, (p) => { p.rect(a - 2.5, WALL, 2.5, 48, (x) => (x < a - 1.5 ? 0xfdf8ee : 0xe6d6b8)); p.rect(a - 2.5, WALL + 45, b - a + 3, 3, (_, y) => (y < WALL + 46 ? 0xfdf8ee : 0xdcc9a8)); });
  dryingBay(px, a + 2, 11, b - a - 4, 35, false); dryingRack(px, a + 1, 16, b - a - 2, L >= 6 ? 2 : 1, !empty, a); if (L >= 5) awning(px, a + 1, 6, b - a - 2, true);
  if (L >= 4) { washer(px, a + 2, WALL + 21, L >= 6 ? 'front' : 'top', { w: 15 }); tap(px, a + 24, WALL + 2); } else { tap(px, a + 8, WALL - 13); if (!empty) { basin(px, a + 11, WALL + 14, R.red, true); basin(px, a + 20, WALL + 32, R.blue, false); } }
}
const cook = (L: number, wide: boolean): KitchenItem[] => (L >= 6 ? (wide ? ['sink', 'double', 'microwave'] : ['sink', 'hob']) : wide ? ['sink', 'gas', 'cooker'] : ['sink', 'gas']);
const styleOf = (L: number, base: Look): Look => (L >= 7 ? { floor: 'san-go', upper: ROSE, lower: null, worn: false } : base);

/** 1 ngủ 1 khách, rộng 144: thay cho Phòng Nhỏ. Vẫn giặt phơi ở khu chung. */
export function oneBed(L: number, guests: Guests = []): Px {
  const w = 144, wood = L >= 7, look = styleOf(L, FRESH), split = 57;
  return compose(w, look, 72, { x0: 104, x1: w - EDGE, depth: 40, gap: 126, tiled: 34, fresh: wood, mirror: true, towel: wood, heater: wood }, (px, empty) => {
    paint(px, EDGE, split, wood ? SKY : SAGE, look.floor);
    if (wood) { glassWindow(px, 10, 10, 26, 22, DUSK, 3); airCon(px, 38, 4, 18); ledPanel(px, 76, 6, 14); picture(px, 66, 16, 22, 14, PINE); } else { windowBars(px, 10, 13, 24, 25, R.blue); tubeLight(px, 68, 7, 26); if (!empty) { hooks(px, 66, 22); } }
    sun(px, 6, 22, 40);
  }, [
    broomAt(97), partition(split), bedroomFront(EDGE, split + 4, 38, true),
    wood ? at(48, (px, y) => woodBed(px, 5, y, 30, 38, { quilt: MOSS })) : own(50, (px, y) => floorMattress(px, 5, y, 45, 29)),
    wood ? at(14, (px, y) => wardrobe(px, 37, y, 19, 38, { mirror: true })) : at(14, (px, y) => clothWardrobe(px, 37, y, 18, 36, guests ? R.purple : R.floorGrey)),
    ...(wood ? [own(88, (px: Px, y: number) => shoeRack(px, 8, y)), at(16, (px: Px, y: number) => fridge(px, 85, y, 14, 32)), at(36, (px: Px, y: number) => sofa(px, 64, y, 34, TERRA)), at(53, (px: Px, y: number) => coffeeTable(px, 71, y, 19, PINE, guests !== null)), own(66, (px, y) => rattanBasket(px, 134, y, 0.8))]
      : [own(82, (px: Px, y: number) => boxFan(px, 8, y)), own(38, (px: Px, y: number) => lowTable(px, 68, y, 26, 14)), own(20, (px: Px, y: number) => stool(px, 80, y, R.blue)), own(66, (px: Px, y: number) => laundryBasket(px, 134, y))]),
    at(56, (px, y) => kitchenSet(px, 101, y, wood ? 25 : 25, cook(L, false), { front: wood ? 'cream' : 'tile' })),
    own(88, (px, y) => shoeRack(px, 122, y)), own(84, (px, y) => { doormat(px, 74, y + 1, 20, R.flame); if (!wood) slippers(px, 98, y + 1, R.blue[1]); }),
  ], guests, rentSignAt(102));
}

/** 2 ngủ nhỏ 1 khách, rộng 288: thay cho Phòng Vừa. */
export function twoBed(L: number, guests: Guests = []): Px {
  const w = 288, wood = L >= 7, look = styleOf(L, { ...PLAIN, floor: 'gach-men', lower: null }), a = 80, b = 141, bay = 206, wc = 243;
  return compose(w, look, 158, { x0: wc, x1: w - EDGE, depth: 48, gap: 268, tiled: 34, fresh: wood, mirror: true, towel: wood, heater: wood }, (px, empty) => {
    paint(px, EDGE, a, wood ? SKY : SAGE, look.floor); bareRoom(px, a + 4, b);
    if (wood) { glassWindow(px, 10, 10, 30, 24, DUSK, 3); airCon(px, 47, 6, 26); ledPanel(px, 166, 5, 16); picture(px, 150, 13, 20, 14, PINE); } else { windowBars(px, 10, 11, 30, 26, R.blue); tubeLight(px, 46, 6, 28); tubeLight(px, 162, 6, 30); if (!empty) wallShelf(px, 152, 28, 18); }
    sun(px, 30, 26, 46);
    washCorner(px, bay, wc - EDGE, L, empty);
  }, [
    broomAt(198), partition(a), partition(b), bedroomFront(EDGE, a + 4, 58, true), bedroomFront(a + 4, b + 4, 112, false),
    wood ? at(52, (px, y) => woodBed(px, 7, y, 40, 40, { quilt: MOSS })) : at(52, (px, y) => doubleBed(px, 7, y, 38, 40)),
    wood ? at(16, (px, y) => wardrobe(px, 50, y, 28, 42, { mirror: true })) : at(16, (px, y) => wardrobe(px, 50, y, 26, 40)),
    at(84, (px, y) => (wood ? bookcase(px, 10, y, 30, 24) : lowTable(px, 12, y, 26, 14))), own(20, (px, y) => { if (!wood) standFan(px, 196, y); }),
    ...(wood ? [at(16, (px: Px, y: number) => fridge(px, 186, y, 17, 38)), at(16, (px: Px, y: number) => tvStand(px, 148, y, 36, 28)), at(0.5, (px: Px) => rug(px, 147, WALL + 34, 50, 24, TERRA)), at(46, (px: Px, y: number) => sofa(px, 154, y, 38, DUSK)), at(60, (px: Px, y: number) => coffeeTable(px, 162, y, 22, PINE, guests !== null)), at(88, (px: Px, y: number) => tallPlant(px, 150, y, 0.7))]
      : [own(44, (px: Px, y: number) => diningTable(px, 158, y, 36, 16)), own(24, (px: Px, y: number) => stool(px, 170, y, R.red)), own(24, (px: Px, y: number) => stool(px, 184, y, R.blue))]),
    at(62, (px, y) => kitchenSet(px, wood ? 224 : 230, y, wood ? 43 : 37, cook(L, true), wood ? { front: 'cream', rack: 'cabinet', hood: true } : { front: 'tile' })),
    own(86, (px, y) => waterJug(px, 278, y)), own(88, (px, y) => shoeRack(px, 192, y)), own(84, (px, y) => doormat(px, 160, y + 1, 20, R.flame)),
  ], guests, rentSignAt(188));
}

/** 3 ngủ 1 khách, rộng 432: căn của Sàn 2 phòng, thay cho Phòng Lớn. */
export function threeBed(L: number, guests: Guests = []): Px {
  const w = 432, wood = L >= 7, look = styleOf(L, { ...FRESH, lower: null }), a = 98, b = 161, c = 224, bay = 322, wc = 374;
  return compose(w, look, 244, { x0: wc, x1: w - EDGE, depth: 48, gap: 412, tiled: 36, fresh: true, towel: true, heater: wood, stone: L >= 8, glass: L >= 8 }, (px, empty) => {
    paint(px, EDGE, a, wood ? SKY : SAGE, look.floor); bareRoom(px, a + 4, b); bareRoom(px, b + 4, c);
    if (wood) { glassWindow(px, 12, 10, 34, 23, DUSK, 4); airCon(px, 58, 6, 30); ledPanel(px, 262, 5, 18); picture(px, 288, 13, 20, 14, PINE); glassWindow(px, 236, 9, 32, 21, DUSK, 3); } else { windowBars(px, 12, 10, 34, 27, R.blue); tubeLight(px, 56, 6, 34); windowBars(px, 238, 11, 30, 24, R.leafCool); tubeLight(px, 276, 6, 34); if (!empty) wallShelf(px, 278, 27, 20); }
    sun(px, 40, 32, 46); sun(px, 240, 28, 30);
    washCorner(px, bay, wc - EDGE, L, empty);
  }, [
    broomAt(316), partition(a), partition(b), partition(c), bedroomFront(EDGE, a + 4, 74, true), bedroomFront(a + 4, b + 4, 130, false), bedroomFront(b + 4, c + 4, 193, false),
    wood ? at(54, (px, y) => woodBed(px, 8, y, 42, 42, { quilt: TERRA, padded: true })) : at(54, (px, y) => doubleBed(px, 8, y, 40, 42)),
    at(17, (px, y) => wardrobe(px, 55, y, 33, 43, { mirror: wood })), at(87, (px, y) => workDesk(px, 10, y, 44, { full: guests !== null, wood: OAK, monitor: wood })), own(wood ? 82 : 40, (px, y) => (wood ? floorLamp(px, 63, y) : standFan(px, 312, y))),
    ...(wood ? [at(17, (px: Px, y: number) => tvStand(px, 231, y, 46, 34)), at(17, (px: Px, y: number) => fridge(px, 300, y, 18, 42)), at(0.5, (px: Px) => rug(px, 232, WALL + 33, 66, 27, TERRA)), at(47, (px: Px, y: number) => sofa(px, 236, y, 54, MOSS)), at(61, (px: Px, y: number) => coffeeTable(px, 250, y, 26, PINE, guests !== null)), at(60, (px: Px, y: number) => tallPlant(px, 307, y, 0.85)), at(92, (px: Px, y: number) => bookcase(px, 286, y, 22, 28)), at(90, (px: Px, y: number) => diningTable(px, 332, y, 42, 17, guests !== null)), at(82, (px: Px, y: number) => sideChair(px, 325, y, 1, R.leafCool)), at(86, (px: Px, y: number) => sideChair(px, 382, y, -1, R.leafCool))]
      : [own(46, (px: Px, y: number) => diningTable(px, 250, y, 42, 18)), own(40, (px: Px, y: number) => stool(px, 244, y, R.red)), own(40, (px: Px, y: number) => stool(px, 299, y, R.blue)), own(88, (px: Px, y: number) => shoeRack(px, 290, y))]),
    at(62, (px, y) => kitchenSet(px, 358, y, 52, cook(L, true).concat('dishes'), wood ? { front: 'cream', rack: 'cabinet', hood: true } : { front: 'tile', rack: 'shelf' })),
    own(86, (px, y) => waterJug(px, 420, y)), own(84, (px, y) => doormat(px, 246, y + 1, 20, R.leafCool)),
  ], guests, rentSignAt(276));
}
