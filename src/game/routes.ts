import type { Side } from '../sim/state';
import { GATE_WAY, LANE_FEET, laneY, liftX, STAIR_FOOT, STAIR_TOP, stairX, YARD_FEET, YARD_FRONT } from './layout';

/** Chỗ một người có thể đứng lại. */
export type Place =
  | { at: 'street'; x: number; y: number }
  | { at: 'yard'; x: number }
  | /** Dưới hiên một quán ngoài hàng rào. */ { at: 'shop'; x: number; y: number }
  | { at: 'lane'; side: Side; level: number; x: number }
  | { at: 'room'; side: Side; level: number; slot: number | 'bay'; dx: number; /** Chỗ làm việc ở sâu trong phòng. */ spot?: Inner };

/** Các mốc đi từ cửa vào tới chỗ: hoành độ, và độ cao so với mép trên hành lang. `id` để biết hai người có tranh nhau một chỗ không. */
export interface Inner {
  id: string;
  path: readonly (readonly [number, number])[];
}

/** Điểm mốc trên đường đi. Hai mốc cùng `zone` thì đi thẳng tới nhau được. */
export interface Waypoint {
  x: number;
  y: number;
  zone: string;
}

/** Hoành độ giữa cửa phòng, hoặc giữa lối vào khu giặt chung (`bay`); null nếu ô đó chưa xây hoặc không còn. */
export type Doors = (side: Side, level: number, slot: number | 'bay') => number | null;
/** Toà nào có thang máy. */
export type Lifts = (side: Side) => boolean;

/** Tên vùng trong buồng thang máy bắt đầu bằng chữ này, ai đang ở trong thì không nhìn thấy. */
export const LIFT = 'lift:';
/** Chân người đứng trong phòng, ngay sau ngưỡng cửa. */
export const INDOOR_FEET = -11;
/** Người đi ngang qua cổng ở mép trong vỉa hè. */
const GATE_STREET_Y = YARD_FRONT + 9;

/** Các mốc từ một chỗ ra tới vỉa hè. Khu trọ chỉ có một cổng, mỗi toà chỉ dùng cầu thang hoặc thang máy, nên đường ra là duy nhất. */
function wayOut(place: Place, doors: Doors, lifts: Lifts): Waypoint[] | null {
  if (place.at === 'street') return [{ x: place.x, y: place.y, zone: 'street' }];
  if (place.at === 'shop') return [{ x: place.x, y: place.y, zone: `shop:${place.x}` }, { x: place.x, y: GATE_STREET_Y, zone: 'street' }];
  const out: Waypoint[] = [];
  if (place.at === 'yard') out.push({ x: place.x, y: YARD_FEET, zone: 'yard' });
  else {
    const { side, level } = place, lift = lifts(side), stair = stairX(side), shaft = liftX(side), here = `${side}:${level}`;
    let { x } = place.at === 'lane' ? place : { x: 0 };
    if (place.at === 'room') {
      const door = doors(side, level, place.slot);
      if (door === null) return null;
      x = door;
      const inner = place.spot?.path ?? [];
      for (let i = inner.length - 1; i >= 0; i--) out.push({ x: inner[i]![0], y: laneY(level) + inner[i]![1], zone: `spot:${here}:${place.slot}:${place.spot!.id}:${i}` });
      out.push({ x: door + place.dx, y: laneY(level) + INDOOR_FEET, zone: `room:${here}:${place.slot}` });
      if (place.dx) out.push({ x: door, y: laneY(level) + INDOOR_FEET, zone: `room:${here}:${place.slot}` });
    }
    out.push({ x, y: laneY(level) + LANE_FEET, zone: `lane:${here}` });
    if (lift && level >= 2) {
      // Cả buồng thang là một vùng, nên từ tầng này sang tầng kia thì đi thẳng, không xuống đất
      const lane = laneY(level);
      out.push({ x: shaft, y: lane + LANE_FEET, zone: `lane:${here}` }, { x: shaft, y: lane + INDOOR_FEET, zone: LIFT + side }, { x: shaft, y: INDOOR_FEET, zone: LIFT + side }, { x: shaft, y: YARD_FEET, zone: 'yard' });
    } else for (let l = level; l >= 2; l--) {
      const lane = laneY(l);
      if (l < level) out.push({ x: stair, y: lane + LANE_FEET, zone: `lane:${side}:${l}` });
      out.push({ x: stair, y: lane + LANE_FEET, zone: `lane:${side}:${l}` }, { x: stair, y: lane + STAIR_TOP, zone: `stair:${side}:${l}` }, { x: stair, y: lane + STAIR_FOOT, zone: `stair:${side}:${l}` });
    }
    if (!lift) out.push({ x: stair, y: YARD_FEET, zone: 'yard' });
  }
  out.push({ x: GATE_WAY, y: YARD_FEET, zone: 'yard' }, { x: GATE_WAY, y: GATE_STREET_Y, zone: 'street' });
  return out;
}

/** Đường đi giữa hai chỗ, không gồm điểm xuất phát. Trả về null khi một trong hai chỗ không tới được. */
export function planRoute(from: Place, to: Place, doors: Doors, lifts: Lifts = () => false): Waypoint[] | null {
  const a = wayOut(from, doors, lifts), b = wayOut(to, doors, lifts);
  if (!a || !b) return null;
  const meetA = a.findIndex((p) => b.some((q) => q.zone === p.zone));
  const meetB = b.findIndex((q) => q.zone === a[meetA]!.zone);
  const route = [...a.slice(1, meetA + 1), ...b.slice(0, meetB + 1).reverse()];
  return route.filter((p, i) => { const last = i ? route[i - 1]! : a[0]!; return p.x !== last.x || p.y !== last.y; });
}
