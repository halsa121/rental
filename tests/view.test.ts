import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { floors, type FloorType, type RoomSize } from '../src/data';
import { withDebugTower } from '../src/debug';
import type { Manifest } from '../src/game/assets';
import { daylightAt } from '../src/game/daylight';
import {
  BAY_W, BUILDING_W, clampScroll, defaultZoom, ELEVATOR_W, LANE_H, laneY, nextZoom, refRect, ROOF_H, ROOM_H, ROOMS_X, SLAB_H, slotAt, slotRect, STAIR_W, UNIT_W,
} from '../src/game/layout';
import { formatDate, formatMoney } from '../src/ui/format';
import { findProblems } from '../src/sim/invariants';
import { newGame } from '../src/sim/state';

const manifest = JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')) as Manifest;
const start = () => newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });

describe('bố cục', () => {
  it('bấm vào giữa ô nào thì ra đúng ô đó, với mọi loại sàn', () => {
    const state = withDebugTower(start());
    const property = state.properties[0]!;
    expect(findProblems(state)).toEqual([]);
    expect(property.floors.map((floor) => floor.laundryLevel)).toEqual([1, 1, 1, 1, null]);
    for (const floor of property.floors) {
      for (const slotIndex of ['bay', ...floor.slots.keys()] as const) {
        const r = refRect(floor, slotIndex);
        expect(Number.isInteger(r.x) && Number.isInteger(r.w)).toBe(true);
        expect(slotAt(property, r.x + r.w / 2, r.y + r.h / 2)).toMatchObject({ floorLevel: floor.level, slotIndex });
      }
      const last = slotRect(floor, floor.slots.length - 1);
      expect(last.x + last.w).toBe(ROOMS_X + UNIT_W * floors.slotUnits);
    }
    expect(slotAt(property, 100, -150)).toBeNull();
    expect(slotAt(property, ROOMS_X + 10, laneY(1) - 10)).toBeNull();
  });

  it('camera không ra khỏi cảnh', () => {
    expect(clampScroll(-999, 100, -50, 500)).toBe(-50);
    expect(clampScroll(999, 100, -50, 500)).toBe(350);
    expect(clampScroll(0, 600, 0, 500)).toBe(-50);
    expect(defaultZoom(1920)).toBe(2);
    expect(defaultZoom(390)).toBe(1);
    expect([nextZoom(1, 1), nextZoom(2, 1), nextZoom(4, 1), nextZoom(4, -1), nextZoom(1, -1)]).toEqual([2, 4, 4, 2, 1]);
  });
});

it('trời sáng đầu tháng, tối cuối tháng, nối liền tháng sau', () => {
  expect(daylightAt(0).lamp).toBe(0);
  expect(daylightAt(0.8).lamp).toBe(1);
  expect(daylightAt(1)).toEqual(daylightAt(0));
});

it('tiền và ngày viết kiểu Việt Nam', () => {
  expect(formatMoney(50_000_000)).toBe('50.000.000đ');
  expect(formatMoney(-1_500_000)).toBe('-1.500.000đ');
  expect(formatDate(5)).toBe('Tuần 2, tháng 2, năm 1');
});

describe('hình đã xuất', () => {
  const size = (key: string) => [manifest.sprites[key]?.w, manifest.sprites[key]?.h];

  it('manifest khớp file, cỡ file đúng mật độ đã ghi', () => {
    for (const info of Object.values(manifest.sprites)) {
      const png = readFileSync(`public/assets/${info.file}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], info.file).toEqual([info.w * manifest.density, info.h * manifest.density]);
    }
    const { frameW, frameH, anims, people } = manifest.character;
    const frames = Math.max(...Object.values(anims).map((a) => a.from + a.frames));
    for (const file of Object.values(people)) {
      const png = readFileSync(`public/assets/${file}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([frameW * frames, frameH]);
    }
    for (const { file, anims: moves, ...m } of Object.values(manifest.movers)) {
      const png = readFileSync(`public/assets/${file}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([m.frameW * Math.max(...Object.values(moves).map((a) => a.from + a.frames)), m.frameH]);
    }
  });

  it('khung nhà khớp bố cục', () => {
    expect(size('hanh-lang')).toEqual([BUILDING_W, LANE_H + SLAB_H]);
    expect(size('tang-tret')).toEqual([BUILDING_W - BAY_W, ROOM_H]);
    for (const key of ['sanh', 'dau-tang-tret', ...Array.from({ length: floors.maxRoomLevel }, (_, i) => `giat-phoi-${i + 1}`)]) expect(size(key)).toEqual([BAY_W, ROOM_H]);
    expect(size('thang-may')).toEqual([ELEVATOR_W, ROOM_H + LANE_H + SLAB_H]);
    expect(size('thang-may-tret')).toEqual([ELEVATOR_W, ROOM_H]);
    expect(manifest.sprites['cau-thang']?.w).toBe(STAIR_W);
    expect(manifest.sprites['mai']?.h).toBe(ROOF_H);
  });

  it('phòng nào cũng ghi chỗ cửa để người đi vào đúng lối', () => {
    for (const [key, info] of Object.entries(manifest.sprites)) {
      if (!key.startsWith('phong-')) continue;
      expect(info.door, key).toBeGreaterThan(12);
      expect(info.door, key).toBeLessThan(info.w - 12);
    }
  });

  it('ô nào của kiểu sàn nào cũng có hình đúng cỡ, dù đã xây hay chưa, ở mọi cấp', () => {
    for (const [type, { slots }] of Object.entries(floors.floorTypes)) {
      slots.forEach((id: RoomSize, i) => {
        const { w, h } = slotRect({ level: 2, type: type as FloorType }, i);
        expect(size(`o-trong-${w}`)).toEqual([w, h]);
        for (let level = 1; level <= floors.maxRoomLevel; level++) for (const prefix of ['phong', 'phong-trong']) expect(size(`${prefix}-${id}-${level}`)).toEqual([w, h]);
      });
    }
  });
});
