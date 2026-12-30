import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { floors } from '../src/data';
import type { LookSpec, Manifest } from '../src/game/assets';
import { daylightAt } from '../src/game/daylight';
import { BUILDING_W, clampScroll, defaultZoom, laneY, ROOMS_X, slotAt, slotRect } from '../src/game/layout';
import { formatDate, formatMoney } from '../src/ui/format';
import { createFloor, newGame } from '../src/sim/state';

const manifest = JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')) as Manifest;
const start = () => newGame({ seed: 1, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });

describe('bố cục', () => {
  it('bấm vào giữa ô nào thì ra đúng ô đó, với mọi loại sàn', () => {
    const state = start();
    const property = state.properties[0]!;
    property.floors = (['6', '4', '3', '2'] as const).map((type, i) => createFloor(state, i + 2, type, 2));
    for (const floor of property.floors) {
      floor.slots.forEach((_, i) => {
        const r = slotRect(floor, i);
        expect(Number.isInteger(r.x) && Number.isInteger(r.w)).toBe(true);
        expect(r.x + r.w).toBeLessThanOrEqual(ROOMS_X + 96 * floors.slotUnits);
        expect(slotAt(property, r.x + r.w / 2, r.y + r.h / 2)).toMatchObject({ floorLevel: floor.level, slotIndex: i });
      });
    }
    expect(slotAt(property, 100, -150)).toBeNull();
    expect(slotAt(property, ROOMS_X + 10, laneY(1) - 10)).toBeNull();
  });

  it('camera không ra khỏi cảnh', () => {
    expect(clampScroll(-999, 100, -50, 500)).toBe(-50);
    expect(clampScroll(999, 100, -50, 500)).toBe(350);
    expect(clampScroll(0, 600, 0, 500)).toBe(-50);
    expect(defaultZoom(1920, 1080)).toBe(2);
    expect(defaultZoom(390, 844)).toBe(1);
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
  it('manifest khớp file, hình phủ hết bề ngang toà nhà', () => {
    for (const info of Object.values(manifest.sprites)) expect(existsSync(`public/assets/${info.file}`), info.file).toBe(true);
    for (const styles of Object.values(manifest.character.layers)) {
      for (const file of Object.values(styles)) expect(existsSync(`public/assets/${file}`), file).toBe(true);
    }
    expect(manifest.sprites['hanh-lang']?.w).toBe(BUILDING_W);
  });

  it('hình lặp có cạnh là luỹ thừa của 2, nếu không Phaser làm nhoè', () => {
    for (const key of ['dat', 'duong', 'nha-xa']) {
      const { w, h } = manifest.sprites[key]!;
      expect([Math.log2(w) % 1, Math.log2(h) % 1], key).toEqual([0, 0]);
    }
  });

  it('dải màu dài bằng nhau, màu gốc không trùng để đổi màu không lẫn', () => {
    const { baseRamps, ramps, layers, samples } = manifest.character;
    const base = Object.values(baseRamps).flat();
    expect(new Set(base).size).toBe(base.length);
    for (const [material, named] of Object.entries(ramps)) {
      for (const ramp of Object.values(named)) expect(ramp).toHaveLength(baseRamps[material as keyof typeof baseRamps].length);
    }
    for (const look of Object.values(samples) as LookSpec[]) {
      for (const layer of ['toc', 'ao', 'quan', 'giay'] as const) {
        expect(layers[layer][look[layer][0]]).toBeDefined();
        expect(ramps[layer][look[layer][1]]).toBeDefined();
      }
      expect(ramps.da[look.da]).toBeDefined();
      expect(ramps.tay[look.tay]).toBeDefined();
    }
  });
});
