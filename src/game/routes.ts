import { GATE_WAY, LANE_FEET, laneY, LIFT_X, STAIR_FOOT, STAIR_TOP, STAIR_X, YARD_FEET, YARD_FRONT } from './layout';

/** Chỗ một người có thể đứng lại. */
export type Place =
  | { at: 'street'; x: number; y: number }
  | { at: 'yard'; x: number }
  | { at: 'lane'; level: number; x: number }
  | { at: 'room'; level: number; slot: number; dx: number };

/** Điểm mốc trên đường đi. Hai mốc cùng `zone` thì đi thẳng tới nhau được. */
export interface Waypoint {
  x: number;
  y: number;
  zone: string;
}

/** Hoành độ giữa cửa phòng; null nếu ô đó chưa xây hoặc không còn. */
export type Doors = (level: number, slot: number) => number | null;

/** Vùng trong buồng thang máy, ai đang ở trong thì không nhìn thấy. */
export const LIFT = 'lift';
/** Chân người đứng trong phòng, ngay sau ngưỡng cửa. */
const INDOOR_FEET = -11;
/** Người đi ngang qua cổng ở mép trong vỉa hè. */
const GATE_STREET_Y = YARD_FRONT + 9;

/** Các mốc từ một chỗ ra tới vỉa hè. Khu trọ chỉ có một cổng, và chỉ dùng cầu thang hoặc thang máy, nên đường ra là duy nhất. */
function wayOut(place: Place, doors: Doors, lift: boolean): Waypoint[] | null {
  if (place.at === 'street') return [{ x: place.x, y: place.y, zone: 'street' }];
  const out: Waypoint[] = [];
  if (place.at === 'yard') out.push({ x: place.x, y: YARD_FEET, zone: 'yard' });
  else {
    const { level } = place;
    let { x } = place.at === 'lane' ? place : { x: 0 };
    if (place.at === 'room') {
      const door = doors(level, place.slot);
      if (door === null) return null;
      x = door;
      out.push({ x: door + place.dx, y: laneY(level) + INDOOR_FEET, zone: `room:${level}:${place.slot}` });
      if (place.dx) out.push({ x: door, y: laneY(level) + INDOOR_FEET, zone: `room:${level}:${place.slot}` });
    }
    out.push({ x, y: laneY(level) + LANE_FEET, zone: `lane:${level}` });
    if (lift && level >= 2) {
      // Cả buồng thang là một vùng, nên từ tầng này sang tầng kia thì đi thẳng, không xuống đất
      const lane = laneY(level);
      out.push({ x: LIFT_X, y: lane + LANE_FEET, zone: `lane:${level}` }, { x: LIFT_X, y: lane + INDOOR_FEET, zone: LIFT }, { x: LIFT_X, y: INDOOR_FEET, zone: LIFT }, { x: LIFT_X, y: YARD_FEET, zone: 'yard' });
    } else for (let l = level; l >= 2; l--) {
      const lane = laneY(l);
      if (l < level) out.push({ x: STAIR_X, y: lane + LANE_FEET, zone: `lane:${l}` });
      out.push({ x: STAIR_X, y: lane + LANE_FEET, zone: `lane:${l}` }, { x: STAIR_X, y: lane + STAIR_TOP, zone: `stair:${l}` }, { x: STAIR_X, y: lane + STAIR_FOOT, zone: `stair:${l}` });
    }
    if (!lift) out.push({ x: STAIR_X, y: YARD_FEET, zone: 'yard' });
  }
  out.push({ x: GATE_WAY, y: YARD_FEET, zone: 'yard' }, { x: GATE_WAY, y: GATE_STREET_Y, zone: 'street' });
  return out;
}

/** Đường đi giữa hai chỗ, không gồm điểm xuất phát. Trả về null khi một trong hai chỗ không tới được. */
export function planRoute(from: Place, to: Place, doors: Doors, lift = false): Waypoint[] | null {
  const a = wayOut(from, doors, lift), b = wayOut(to, doors, lift);
  if (!a || !b) return null;
  const meetA = a.findIndex((p) => b.some((q) => q.zone === p.zone));
  const meetB = b.findIndex((q) => q.zone === a[meetA]!.zone);
  const route = [...a.slice(1, meetA + 1), ...b.slice(0, meetB + 1).reverse()];
  return route.filter((p, i) => { const last = i ? route[i - 1]! : a[0]!; return p.x !== last.x || p.y !== last.y; });
}
