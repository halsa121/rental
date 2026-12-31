import { floors, hasSharedLaundry, type FloorType } from '../data';
import { SIDES, type Building, type Floor, type Property, type Side } from '../sim/state';

/**
 * Toạ độ thế giới, 16 đơn vị là một ô sàn. Nhìn chếch từ trên: y tăng là đi lại gần người xem.
 * y = 0 là chân mặt trước toà nhà ở tầng trệt, lên cao là số âm.
 * Mỗi tầng cao 208: phòng 166 (tường sau 70, sàn sâu 96), hành lang trước 32, mặt tấm sàn 10.
 */
export const UNIT_W = 96;
export const ROOM_H = 166;
/** Đồ khuân vào theo bốn đợt, khớp với `bring` trong art/ve/phong.ts: giường nệm, tủ, bàn ghế, đồ lặt vặt. */
export const ALL_IN = 4;
export const LANE_H = 32;
/** Sàn phòng sâu bấy nhiêu, từ chân tường sau tới mép hành lang. */
export const FLOOR_DEPTH = 96;
export const SLAB_H = 10;
export const FLOOR_H = ROOM_H + LANE_H + SLAB_H;
/** Mép trái của từng toà. Cổng và sân chung nằm giữa toà bên trái và toà giữa. */
export const BUILDING_X: Record<Side, number> = { trai: -984, giua: 360, phai: 1468 };
/** Ô đầu tầng: cầu thang bên trái, khu giặt phơi chung hoặc sảnh ban công bên phải. */
export const BAY_W = 96;
export const STAIR_W = 40;
export const ROOMS_W = UNIT_W * floors.slotWidth;
export const BUILDING_W = BAY_W + ROOMS_W;
/** Tháp thang máy đứng sát hồi trái. */
export const ELEVATOR_W = 48;
export const liftX = (side: Side): number => BUILDING_X[side] - ELEVATOR_W / 2;
/** Hình mái cao bấy nhiêu, đã gồm mặt tấm sàn ở đáy. */
export const ROOF_H = 146;
/** Sân sâu 96 sau mặt nhà và 32 trước mặt nhà, rồi tới vỉa hè và đường. */
export const YARD_BACK = -96;
export const YARD_FRONT = 32;
export const ROAD_BOTTOM = 160;
/** Mép trước vỉa hè, sát lòng đường. */
export const CURB_Y = 68;
/** Bàn chân người đi giữa hành lang, tính từ mép trên hành lang. */
export const LANE_FEET = 19;

/** Cổng ở mép trước sân; lối đi giữa hai cánh cổng. */
export const GATE_X = 84;
export const GATE_WAY = GATE_X + 88;
/** Lối đi trong sân, chạy trước mặt nhà. */
export const YARD_FEET = 14;
/** Lòng cầu thang, và chỗ chân bậc đầu, bậc cuối tính từ mép trên hành lang của tầng mà thang dẫn lên. */
export const stairX = (side: Side): number => BUILDING_X[side] + 2 + STAIR_W / 2;
export const STAIR_FOOT = LANE_H - 2 + 160;
export const STAIR_TOP = LANE_H - 2;

/** Mọi thứ đứng trên mặt đất xếp lớp theo chân: `ground + y`. Toà nhà có chân ở y = 0, các lớp trong nhà cách nhau phần lẻ. */
export const DEPTH = { sky: 0, far: 1, land: 2, ground: 200, night: 1000, light: 1001, select: 1002 };
export const IN_HOUSE = { room: 0, stairs: 0.1, people: 0.2, rail: 0.3, label: 0.4 };
/** Lớp của người có chân ở (x, y). Ai ở sau vạch mặt nhà là đang ở trong nhà. */
export function depthAt(x: number, y: number): number {
  const indoors = y <= 0 && SIDES.some((side) => x >= BUILDING_X[side] - ELEVATOR_W && x <= BUILDING_X[side] + BUILDING_W);
  return DEPTH.ground + (indoors ? IN_HOUSE.people + y * 1e-5 : y);
}

/** Mép trên của hành lang ở một tầng, cũng là đáy của phòng. */
export function laneY(level: number): number {
  return -(level - 1) * FLOOR_H;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function slotRect(side: Side, floor: { level: number; type: FloorType }, index: number): Rect {
  const sizes = floors.floorTypes[floor.type].slots;
  const before = sizes.slice(0, index).reduce((sum, size) => sum + floors.roomSizes[size].width, 0);
  const size = sizes[index];
  if (!size) throw new Error(`Tầng ${floor.level} không có ô ${index}`);
  return {
    x: BUILDING_X[side] + BAY_W + before * UNIT_W,
    y: laneY(floor.level) - ROOM_H,
    w: floors.roomSizes[size].width * UNIT_W,
    h: ROOM_H,
  };
}

/** Phần chọn được của ô đầu tầng: khu giặt phơi chung hoặc sảnh, không gồm cầu thang. */
export function bayRect(side: Side, floor: { level: number }): Rect {
  const inset = STAIR_W + 6;
  return { x: BUILDING_X[side] + inset, y: laneY(floor.level) - ROOM_H, w: BAY_W - inset, h: ROOM_H };
}

export interface SlotRef {
  propertyId: number;
  side: Side;
  floorLevel: number;
  /** Số thứ tự ô phòng, hoặc `bay` là ô đầu tầng. */
  slotIndex: number | 'bay';
}

export function refRect(side: Side, floor: Floor, slotIndex: SlotRef['slotIndex']): Rect {
  return slotIndex === 'bay' ? bayRect(side, floor) : slotRect(side, floor, slotIndex);
}

const inside = (r: Rect, x: number, y: number, below = 0): boolean => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h + below;

export function slotAt(property: Property, x: number, y: number): SlotRef | null {
  for (const { side, floors: list } of property.buildings) {
    for (const floor of list) {
      for (const slotIndex of ['bay', ...floor.slots.keys()] as const) {
        if (inside(refRect(side, floor, slotIndex), x, y, LANE_H)) return { propertyId: property.id, side, floorLevel: floor.level, slotIndex };
      }
    }
  }
  return null;
}

/** Gian để xe ở tầng trệt chia làm 7 nhịp cột. */
export const COLUMN_W = 14, SPANS = 7, SPAN = (ROOMS_W - COLUMN_W) / SPANS;
const spans = (from: number, count: number): Rect => ({ x: BUILDING_X.giua + BAY_W + Math.round(from * SPAN) + COLUMN_W / 2, y: -ROOM_H, w: Math.round(count * SPAN), h: ROOM_H });
/** Chân sân chơi, ngay sau lối đi trong sân. */
const PLAY_FOOT = 7;
/** Nhà của một quán: mái và biển cao 54 trên trần, hiên sâu 32 tới sát vỉa hè. */
const HOUSE = { y: -ROOM_H - 54, h: 54 + ROOM_H + YARD_FRONT };
/** Dãy hàng quán ngoài hàng rào, từ cổng ra xa: bề ngang từng căn, hẻm giữa hai căn, và khoảng giáp tường hông ở hai đầu dãy. */
const SHOPS = [['quan-an', 259], ['tap-hoa', 259], ['giat-ui', 137]] as const, SHOP_GAP = 28, END_GAP = 36;
/** Hình hẻm rộng hơn khe hở để hai mép khuất dưới mái nhà bên cạnh. */
export const ALLEY_W = 44;
const EAVES = (ALLEY_W - SHOP_GAP) / 2;
/** Tường hông ở đầu sân và đầu dãy quán. */
export const SIDE_WALL_W = 14;
/** Cả dãy quán dài bấy nhiêu, tính từ hàng rào. */
export const SHOPS_W = 2 * END_GAP + SHOPS.reduce((sum, [, w]) => sum + w, 0) + (SHOPS.length - 1) * SHOP_GAP;
/** Quán nằm ngoài khu trọ, có lối vào từ vỉa hè. */
export const isShop = (id: string): boolean => SHOPS.some(([shop]) => shop === id);

/** Chỗ của từng tiện ích. Hàng quán ở ngoài hàng rào bên trái cổng, bãi xe ở tầng trệt toà A, sân chơi trong sân. */
export function amenitySpots(property: Pick<Property, 'buildings'>): Record<string, Rect> {
  const spots: Record<string, Rect> = {
    'bai-xe': spans(5, 2),
    'san-choi': { x: BUILDING_X.giua + BUILDING_W + 10, y: PLAY_FOOT - 104, w: 86, h: 104 },
  };
  let x = yardEnds(property).left - END_GAP;
  for (const [id, w] of SHOPS) { spots[id] = { ...HOUSE, x: x - w, w }; x -= w + SHOP_GAP; }
  return spots;
}
/** Mép trái của các hẻm quanh dãy quán, từ hàng rào ra xa. */
export function alleys(property: Pick<Property, 'buildings'>): { key: string; x: number }[] {
  const spots = amenitySpots(property), ids = SHOPS.map(([id]) => id);
  const right = (id: string) => spots[id]!.x + spots[id]!.w - EAVES;
  const { left } = streetEnds(property);
  return [{ key: 'hem-rao', x: right(ids[0]!) }, { key: 'hem-giua', x: right(ids[1]!) }, { key: 'hem-giat', x: right(ids[2]!) }, { key: 'hem-cuoi', x: left }];
}
/** Bấm vào quán hoặc mặt bằng trống, vào tầng trệt toà A, hoặc sân chơi đã xây. */
export function amenityAt(property: Property, x: number, y: number): boolean {
  if (inside({ ...spans(0, SPANS), x: BUILDING_X.giua + BAY_W }, x, y)) return true;
  return Object.entries(amenitySpots(property)).some(([id, r]) => (isShop(id) || property.amenities[id]) && inside(r, x, y));
}

/** Trần của tầng ở trên cùng khi toà có `count` tầng ở, cũng là đáy mái. */
export const topOf = (count: number): number => laneY(count + 1) - ROOM_H;

/** Hai đầu sân có hàng rào. Mở thêm toà thì sân dài ra bên đó. */
export function yardEnds({ buildings }: { buildings: readonly Pick<Building, 'side'>[] }): { left: number; right: number } {
  const has = (side: Side) => buildings.some((building) => building.side === side);
  return { left: has('trai') ? BUILDING_X.trai - ELEVATOR_W - 40 : 0, right: BUILDING_X[has('phai') ? 'phai' : 'giua'] + BUILDING_W + 144 };
}

/** Hai đầu phần phố còn đi lại được: hàng rào bên phải, và đầu dãy quán bên trái. */
export function streetEnds(property: Pick<Property, 'buildings'>): { left: number; right: number } {
  const { left, right } = yardEnds(property);
  return { left: left - SHOPS_W, right };
}

/** Phần đất ngoài hàng rào và dãy quán còn nhìn thấy, đủ chỗ cho biển đất trống. */
const LOT_VIEW = 230;
const SIGN_W = 78, SIGN_H = 54;
/** Chân biển đất trống. */
export const LOT_SIGN_Y = -34;
/** Biển trên những lô chưa mua, đứng ngoài hàng rào. Bên trái thì sau dãy quán, lệch ra khỏi cột điện. */
export function lotSigns(property: Property): (Rect & { side: Side })[] {
  const { left, right } = streetEnds(property), box = { y: LOT_SIGN_Y - SIGN_H + 3, w: SIGN_W, h: SIGN_H };
  return SIDES.filter((side) => !property.buildings.some((building) => building.side === side)).map((side) => ({ side, ...box, x: side === 'trai' ? left - 82 - SIGN_W : right + 46 }));
}
export const lotAt = (property: Property, x: number, y: number): Side | null => lotSigns(property).find((r) => inside(r, x, y))?.side ?? null;

export const bayName = (type: FloorType): string => (hasSharedLaundry(type) ? floors.sharedLaundry : floors.lounge).name;

/** Vùng camera được phép nhìn tới. */
export function worldBounds(property: Property): Rect {
  const top = topOf(Math.max(...property.buildings.map((building) => building.floors.length))) - ROOF_H - 40, { left, right } = streetEnds(property);
  return { x: left - LOT_VIEW, y: top, w: right - left + 2 * LOT_VIEW, h: ROAD_BOTTOM - top };
}

/** Giữ khung nhìn dài `view` trong [min, min + size]. Khung lớn hơn vùng thì đặt vùng ở giữa. */
export function clampScroll(scroll: number, view: number, min: number, size: number): number {
  if (view >= size) return min + (size - view) / 2;
  return Math.min(Math.max(scroll, min), min + size - view);
}

/** Hình có 2 điểm ảnh mỗi đơn vị, nên x2 là nét nguyên gốc và x3 sẽ méo điểm ảnh. */
export const ZOOMS = [1, 2, 4] as const;

export function defaultZoom(viewW: number): number {
  return viewW >= 1000 ? 2 : 1;
}

/** Mức zoom kế tiếp theo hướng `step`, đứng yên ở hai đầu. */
export function nextZoom(zoom: number, step: number): number {
  const i = ZOOMS.findIndex((z) => z >= zoom) + Math.sign(step);
  return ZOOMS[Math.min(Math.max(i, 0), ZOOMS.length - 1)]!;
}
