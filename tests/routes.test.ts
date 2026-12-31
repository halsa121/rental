import { describe, expect, it } from 'vitest';
import { withDebugTower } from '../src/debug';
import { GATE_WAY, laneY, stairX, YARD_FEET, slotRect } from '../src/game/layout';
import { planRoute, type Doors, type Place, type Waypoint } from '../src/game/routes';
import { newGame } from '../src/sim/state';

const property = withDebugTower(newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }), 2).properties[0]!;
const doors: Doors = (side, level, slot) => {
  if (slot === 'bay') return stairX(side) + 50;
  const floor = property.buildings.find((b) => b.side === side)?.floors.find((f) => f.level === level);
  if (!floor?.slots[slot]) return null;
  const { x, w } = slotRect(side, floor, slot);
  return x + w / 2;
};
const places: Place[] = [
  { at: 'street', x: -200, y: 41 },
  { at: 'yard', x: 700 },
  { at: 'shop', x: -150, y: 14 },
  { at: 'shop', x: -400, y: 10 },
  ...property.buildings.flatMap(({ side, floors }) => floors.map((floor) => ({ side, floor }))).flatMap(({ side, floor }): Place[] => [
    { at: 'lane', side, level: floor.level, x: stairX(side) + 440 },
    ...floor.slots.flatMap((room, slot): Place[] => (room && slot % 3 === 0 ? [{ at: 'room', side, level: floor.level, slot, dx: 7 }] : [])),
    { at: 'room', side, level: floor.level, slot: 0, dx: 0, spot: { id: '1', path: [[stairX(side) + 130, -11], [stairX(side) + 130, -60]] } },
    { at: 'room', side, level: floor.level, slot: 'bay', dx: 0, spot: { id: '0', path: [[stairX(side) + 45, -11], [stairX(side) + 45, -65]] } },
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
    const route = planRoute({ at: 'room', side: 'giua', level: 3, slot: 0, dx: 0 }, { at: 'street', x: 900, y: 59 }, doors)!;
    expect(zones(route)).toEqual(['lane:giua:3', 'stair:giua:3', 'lane:giua:2', 'stair:giua:2', 'yard', 'street']);
    expect(route).toContainEqual({ x: GATE_WAY, y: YARD_FEET, zone: 'yard' });
    expect(route.filter((p) => p.zone.startsWith('stair')).every((p) => p.x === stairX('giua'))).toBe(true);
  });

  it('cùng tầng thì không xuống cầu thang', () => {
    expect(zones(planRoute({ at: 'room', side: 'giua', level: 2, slot: 0, dx: 0 }, { at: 'room', side: 'giua', level: 2, slot: 1, dx: 0 }, doors)!)).toEqual(['lane:giua:2', 'room:giua:2:1']);
  });

  it('có thang máy thì không ai leo cầu thang, và đổi tầng không phải xuống đất', () => {
    const out = planRoute({ at: 'room', side: 'giua', level: 5, slot: 0, dx: 0 }, { at: 'street', x: 900, y: 59 }, doors, () => true)!;
    expect(zones(out)).toEqual(['lane:giua:5', 'lift:giua', 'yard', 'street']);
    const over = planRoute({ at: 'room', side: 'giua', level: 5, slot: 0, dx: 0 }, { at: 'room', side: 'giua', level: 3, slot: 0, dx: 0 }, doors, () => true)!;
    expect(zones(over)).toEqual(['lane:giua:5', 'lift:giua', 'lane:giua:3', 'room:giua:3:0']);
    expect(Math.max(...over.map((p) => p.y))).toBeLessThan(laneY(2));
    for (const route of [out, over]) expect(route.some((p) => p.zone.startsWith('stair'))).toBe(false);
  });

  it('sang toà bên trái đi qua sân, toà nào có thang máy thì dùng thang máy của toà đó', () => {
    const over = planRoute({ at: 'room', side: 'giua', level: 3, slot: 0, dx: 0 }, { at: 'room', side: 'trai', level: 3, slot: 0, dx: 0 }, doors, (side) => side === 'trai')!;
    expect(zones(over)).toEqual(['lane:giua:3', 'stair:giua:3', 'lane:giua:2', 'stair:giua:2', 'yard', 'lift:trai', 'lane:trai:3', 'room:trai:3:0']);
  });

  it('phòng không có thì không có đường', () => {
    expect(planRoute({ at: 'yard', x: 300 }, { at: 'room', side: 'giua', level: 99, slot: 0, dx: 0 }, doors)).toBeNull();
  });
});
