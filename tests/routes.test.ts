import { describe, expect, it } from 'vitest';
import { withDebugTower } from '../src/debug';
import { GATE_WAY, laneY, STAIR_X, YARD_FEET, slotRect } from '../src/game/layout';
import { planRoute, type Doors, type Place, type Waypoint } from '../src/game/routes';
import { newGame } from '../src/sim/state';

const property = withDebugTower(newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' })).properties[0]!;
const doors: Doors = (level, slot) => {
  const floor = property.floors.find((f) => f.level === level);
  if (!floor?.slots[slot]) return null;
  const { x, w } = slotRect(floor, slot);
  return x + w / 2;
};
const places: Place[] = [
  { at: 'street', x: -200, y: 41 },
  { at: 'yard', x: 700 },
  ...property.floors.flatMap((floor): Place[] => [
    { at: 'lane', level: floor.level, x: 800 },
    ...floor.slots.flatMap((room, slot): Place[] => (room ? [{ at: 'room', level: floor.level, slot, dx: 7 }] : [])),
  ]),
];
const zones = (route: Waypoint[]) => route.map((p) => p.zone).filter((zone, i, all) => zone !== all[i - 1]);

describe('đường đi', () => {
  it('chỗ nào cũng tới được chỗ khác, đi ngược lại thì qua đúng các mốc cũ', () => {
    for (const from of places) {
      for (const to of places) {
        if (from === to) continue;
        const go = planRoute(from, to, doors)!, back = planRoute(to, from, doors)!;
        expect(go.length).toBeGreaterThan(0);
        const trail = [back.at(-1)!, ...go];
        expect([...trail].reverse().slice(1)).toEqual(back);
        // Đổi độ cao chỉ ở cầu thang, cổng hoặc ngay cửa phòng: mỗi đoạn chéo đều phải thẳng đứng
        for (const [i, p] of go.entries()) expect(p.x === trail[i]!.x || p.y === trail[i]!.y || p.zone === 'street').toBe(true);
      }
    }
  });

  it('ra phố phải xuống từng tầng rồi qua cổng', () => {
    const route = planRoute({ at: 'room', level: 3, slot: 0, dx: 0 }, { at: 'street', x: 900, y: 59 }, doors)!;
    expect(zones(route)).toEqual(['lane:3', 'stair:3', 'lane:2', 'stair:2', 'yard', 'street']);
    expect(route).toContainEqual({ x: GATE_WAY, y: YARD_FEET, zone: 'yard' });
    expect(route.filter((p) => p.zone.startsWith('stair')).every((p) => p.x === STAIR_X)).toBe(true);
  });

  it('cùng tầng thì không xuống cầu thang', () => {
    expect(zones(planRoute({ at: 'room', level: 2, slot: 0, dx: 0 }, { at: 'room', level: 2, slot: 1, dx: 0 }, doors)!)).toEqual(['lane:2', 'room:2:1']);
  });

  it('có thang máy thì không ai leo cầu thang, và đổi tầng không phải xuống đất', () => {
    const out = planRoute({ at: 'room', level: 5, slot: 0, dx: 0 }, { at: 'street', x: 900, y: 59 }, doors, true)!;
    expect(zones(out)).toEqual(['lane:5', 'lift', 'yard', 'street']);
    const over = planRoute({ at: 'room', level: 5, slot: 0, dx: 0 }, { at: 'room', level: 3, slot: 0, dx: 0 }, doors, true)!;
    expect(zones(over)).toEqual(['lane:5', 'lift', 'lane:3', 'room:3:0']);
    expect(Math.max(...over.map((p) => p.y))).toBeLessThan(laneY(2));
    for (const route of [out, over]) expect(route.some((p) => p.zone.startsWith('stair'))).toBe(false);
  });

  it('phòng không có thì không có đường', () => {
    expect(planRoute({ at: 'yard', x: 300 }, { at: 'room', level: 99, slot: 0, dx: 0 }, doors)).toBeNull();
  });
});
