import { describe, expect, it } from 'vitest';
import { BOTS, BUILDERS, play } from '../scripts/bot';
import { WEEKS_PER_YEAR } from '../src/sim/clock';
import { findProblems } from '../src/sim/invariants';
import { residents } from '../src/sim/people';
import { fromJson, pack, toJson } from '../src/sim/save';
import { newGame } from '../src/sim/state';
import { tick } from '../src/sim/tick';

// Để riêng một file cho chạy song song với các test khác
describe('50 năm', () => {
  it.each([['Pha trộn', 1], ['Pha trộn, một toà', 2], ['Tự tính', 3], ['Đúng giá', 4]] as const)('%s: quan hệ không hỏng, file lưu dưới 2 MB, tải lại chơi tiếp giống hệt', (name, seed) => {
    const state = newGame({ seed, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' }), bot = [...BOTS, ...BUILDERS].find((b) => b.name === name)!;
    let i = 0;
    play(state, bot, 50 * WEEKS_PER_YEAR, () => { if (i++ % 4 === 0) expect(findProblems(state)).toEqual([]); });
    expect(state.week).toBe(50 * WEEKS_PER_YEAR);
    expect(residents(state).length).toBeGreaterThan(0);
    expect(pack(state).length * 2).toBeLessThan(2 * 1024 * 1024);
    const loaded = fromJson(toJson(state));
    if (!loaded.ok) throw new Error(loaded.reason);
    for (let week = 0; week < 12; week++) { tick(state); tick(loaded.state); }
    expect(loaded.state).toEqual(state);
  }, 60_000);
});
