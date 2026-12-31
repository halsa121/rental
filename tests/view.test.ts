import { PNG } from 'pngjs';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { amenities, floors, looks, type FloorType, type RoomSize } from '../src/data';
import { withDebugTower } from '../src/debug';
import type { Manifest } from '../src/game/assets';
import { daylightAt } from '../src/game/daylight';
import {
  ALL_IN, ALLEY_W, alleys, amenitySpots, BAY_W, BUILDING_W, BUILDING_X, clampScroll, defaultZoom, ELEVATOR_W, FLOOR_DEPTH, LANE_H, laneY, lotAt, lotSigns, nextZoom, refRect, ROOF_H, ROOM_H, SIDE_WALL_W, SLAB_H, slotAt, slotRect, STAIR_W, streetEnds, UNIT_W, worldBounds, yardEnds,
} from '../src/game/layout';
import { formatDate, formatMoney } from '../src/ui/format';
import { findProblems } from '../src/sim/invariants';
import { newGame } from '../src/sim/state';

const manifest = JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')) as Manifest;
const start = () => newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });

describe('bố cục', () => {
  it('bấm vào giữa ô nào thì ra đúng ô đó, với mọi loại sàn', () => {
    const state = withDebugTower(start(), 3);
    const property = state.properties[0]!;
    expect(findProblems(state)).toEqual([]);
    expect(property.buildings[0]!.floors.map((floor) => floor.laundryLevel)).toEqual([1, 1, 1, 1, 1, null]);
    for (const { side, floors: list } of property.buildings) for (const floor of list) {
      for (const slotIndex of ['bay', ...floor.slots.keys()] as const) {
        const r = refRect(side, floor, slotIndex);
        expect(Number.isInteger(r.x) && Number.isInteger(r.w)).toBe(true);
        expect(slotAt(property, r.x + r.w / 2, r.y + r.h / 2)).toMatchObject({ side, floorLevel: floor.level, slotIndex });
      }
      const last = slotRect(side, floor, floor.slots.length - 1);
      expect(last.x + last.w).toBe(BUILDING_X[side] + BUILDING_W);
    }
    expect(slotAt(property, 100, -150)).toBeNull();
    expect(slotAt(property, BUILDING_X.giua + BAY_W + 10, laneY(1) - 10)).toBeNull();
  });

  it('lô nào chưa mua thì có biển bấm được, nằm trong vùng nhìn và ngoài các toà nhà', () => {
    const property = start().properties[0]!, bounds = worldBounds(property), signs = lotSigns(property);
    expect(signs.map(({ side }) => side)).toEqual(['trai', 'phai']);
    for (const { side, x, y, w, h } of signs) {
      expect(lotAt(property, x + w / 2, y + h / 2)).toBe(side);
      expect(slotAt(property, x + w / 2, y + h / 2)).toBeNull();
      expect(x).toBeGreaterThan(bounds.x);
      expect(x + w).toBeLessThan(bounds.x + bounds.w);
    }
    const full = withDebugTower(start(), 3).properties[0]!;
    expect(lotSigns(full)).toEqual([]);
    expect(worldBounds(full).w).toBeGreaterThan(bounds.w);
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
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([frameW * 17, frameH * Math.ceil(frames / 17)]);
    }
    for (const { id } of looks) expect(people[id], id).toBeDefined();
    for (const { file, anims: moves, ...m } of Object.values(manifest.movers)) {
      const png = readFileSync(`public/assets/${file}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([m.frameW * Math.max(...Object.values(moves).map((a) => a.from + a.frames)), m.frameH]);
    }
  });

  it('phòng cấp nào cũng có chỗ ngủ, chỗ học và chỗ giặt, nằm gọn trong phòng', () => {
    for (const [size, { width, hasPrivateLaundry }] of Object.entries(floors.roomSizes)) for (let level = 1; level <= floors.maxRoomLevel; level++) {
      const { w, spots = [] } = manifest.sprites[`phong-${size}-${level}`]!, kinds = new Set(spots.map((spot) => spot.do)), name = `${size} cấp ${level}`;
      expect(w, name).toBe(width * UNIT_W);
      for (const kind of ['sleep', 'baby', 'study', ...(hasPrivateLaundry ? ['wash', 'hang'] : [])]) expect(kinds.has(kind as never), `${name} thiếu ${kind}`).toBe(true);
      for (const { at: [x, y], via } of spots) for (const [i, j] of [[x, y], via ?? [x, y]] as const) expect(i > 6 && i < w && j < FLOOR_DEPTH && (j > 20 || via !== undefined), `${name}: ${i}, ${j}`).toBe(true);
      expect(manifest.sprites[`phong-trong-${size}-${level}`]!.spots).toBeUndefined();
    }
  });

  it('đồ khuân vào phòng đủ bốn đợt, đặt gọn trong phòng, hình gộp vừa khít', () => {
    for (const [id, { width }] of Object.entries(floors.roomSizes)) for (let level = 1; level <= floors.maxRoomLevel; level++) {
      const name = `do-dac-${id}-${level}`, { w, h, loads = [] } = manifest.sprites[name]!;
      expect(loads.length, name).toBe(ALL_IN);
      expect(loads.at(-1)!.frame[1] + loads.at(-1)!.frame[3], name).toBe(h * manifest.density);
      for (const { at: [x, y], frame: [, , fw, fh] } of loads) {
        expect(fw, name).toBeGreaterThan(0);
        expect(fw, name).toBeLessThanOrEqual(w * manifest.density);
        expect(x >= 0 && y >= 0 && x + fw / manifest.density <= width * UNIT_W && y + fh / manifest.density <= ROOM_H, name).toBe(true);
      }
      expect(manifest.sprites[`cho-thue-${id}-${level}`]!.at, name).toBeDefined();
    }
  });

  it('người càng lớn tuổi càng cao, em bé chỉ bằng một phần ba người lớn', () => {
    const { frameW, frameH, people } = manifest.character;
    const tall = (id: string) => {
      const { data, width } = PNG.sync.read(readFileSync(`public/assets/${people[id]}`)), rows = Array.from({ length: frameH }, (_, y) => y).filter((y) => Array.from({ length: frameW }, (_, x) => data[(y * width + x) * 4 + 3]).some(Boolean));
      return rows.at(-1)! - rows[0]! + 1;
    };
    // Lứa tuổi theo tuổi bắt đầu trong data/looks.json
    const mean = (from: number, to: number) => { const all = looks.filter(({ ages }) => ages[0] >= from && ages[0] <= to).map(({ id }) => tall(id)); return all.reduce((a, b) => a + b, 0) / all.length; };
    const ages = [mean(0, 1), mean(2, 3), mean(4, 6), mean(7, 12), mean(13, 17), mean(18, 50)];
    ages.slice(1).forEach((height, i) => expect(height, `lứa ${i + 1}`).toBeGreaterThan(ages[i]!));
    expect(ages[0]! / ages[5]!).toBeLessThan(0.45);
    expect(ages[1]! / ages[5]!).toBeLessThan(0.55);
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

  it('tiện ích nào cũng có chỗ riêng, đủ hình các cấp; hàng quán ở ngoài hàng rào, tầng trệt chỉ có bãi xe', () => {
    const { buildings } = withDebugTower(newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }), 3).properties[0]!;
    for (const property of [{ buildings }, { buildings: buildings.slice(0, 1) }]) {
      const all = amenitySpots(property), spots = Object.values(all), yard = yardEnds(property), garage = BUILDING_X.giua + BAY_W;
      expect(Object.keys(all).sort()).toEqual(amenities.map(({ id }) => id).sort());
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(a.x + a.w <= b.x || b.x + b.w <= a.x, `${a.x} đè ${b.x}`).toBe(true)));
      for (const { id, place, levels } of amenities) {
        const spot = all[id]!, outside = spot.x + spot.w <= yard.left;
        expect(outside ? 'ngoai' : spot.x >= garage && spot.x + spot.w <= BUILDING_X.giua + BUILDING_W ? 'tret' : 'san', id).toBe(place);
        if (outside) expect(size(`tien-ich-${id}-0`), id).toEqual([spot.w, spot.h]);
        else expect(spot.x >= yard.left && spot.x + spot.w <= yard.right, id).toBe(true);
        levels.forEach((_, i) => {
          const name = `tien-ich-${id}-${i + 1}`, { seller, seats = [] } = manifest.sprites[name]?.shop ?? {};
          expect(size(name), name).toEqual([spot.w, spot.h]);
          expect(seller !== undefined, name).toBe(place !== 'san');
          // Chân người phải ở trên sàn trong nhà
          for (const [x, y] of [...(seller ? [seller] : []), ...seats]) expect(x > 14 && x < spot.w - 14 && spot.y + y > -96 && spot.y + y < 0, `${name}: ${x}, ${y}`).toBe(true);
        });
      }
    }
  });

  it('hẻm lấp kín mọi khe giữa các quán và tường hông', () => {
    const property = newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }).properties[0]!, { left: far } = streetEnds(property), { left } = yardEnds(property);
    expect(size('tuong-hong')[0]).toBe(SIDE_WALL_W);
    const parts = [...alleys(property).map(({ key, x }) => ({ x, w: size(key)[0]! })), ...Object.values(amenitySpots(property)).filter(({ x }) => x < left)].sort((a, b) => a.x - b.x);
    let end = far;
    for (const { x, w } of parts) { expect(x, `hở trước ${x}`).toBeLessThanOrEqual(end); end = Math.max(end, x + w); }
    expect(end).toBeGreaterThanOrEqual(left);
    for (const { key } of alleys(property)) expect(size(key)[0], key).toBe(ALLEY_W);
  });

  it('phòng nào cũng ghi chỗ cửa để người đi vào đúng lối', () => {
    for (const [key, info] of Object.entries(manifest.sprites)) {
      if (!key.startsWith('phong-') || key.startsWith('phong-con-')) continue;
      expect(info.door, key).toBeGreaterThan(12);
      expect(info.door, key).toBeLessThan(info.w - 12);
    }
  });

  it('hạng phòng nào cũng có nôi, phòng ngủ phụ nào cũng có ba kiểu trang trí, nằm gọn trong phòng', () => {
    for (const [id, { width, spareBedrooms }] of Object.entries(floors.roomSizes)) {
      const names = ['noi', ...Array.from({ length: spareBedrooms }, (_, i) => [0, 1, 2].map((style) => `phong-con-${i}-${style}`)).flat()];
      for (const name of names) {
        const { at, w, h, spots } = manifest.sprites[`${name}-${id}-1`]!, [x, y] = at!;
        expect(Math.min(x, y), name).toBeGreaterThanOrEqual(0);
        expect(x + w, name).toBeLessThanOrEqual(width * UNIT_W);
        expect(y + h, name).toBeLessThanOrEqual(ROOM_H);
        expect(spots!.map((spot) => spot.do), name).toEqual(name === 'noi' ? ['baby', 'crib'] : ['sleep', 'play']);
        for (const spot of spots!) expect(spot.via, name).toBeDefined();
      }
    }
  });

  it('ô nào của kiểu sàn nào cũng có hình đúng cỡ, dù đã xây hay chưa, ở mọi cấp', () => {
    for (const [type, { slots }] of Object.entries(floors.floorTypes)) {
      slots.forEach((id: RoomSize, i) => {
        const { w, h } = slotRect('giua', { level: 2, type: type as FloorType }, i);
        expect(size(`o-trong-${w}`)).toEqual([w, h]);
        for (let level = 1; level <= floors.maxRoomLevel; level++) for (const prefix of ['phong', 'phong-trong']) expect(size(`${prefix}-${id}-${level}`)).toEqual([w, h]);
      });
    }
  });
});
