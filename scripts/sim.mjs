// Mô phỏng nhanh không giao diện: npm run sim -- --years 3 --runs 50 --seed 1 [--toa]
import { parseArgs } from 'node:util';
import { createServer } from 'vite';

const { values } = parseArgs({ options: { years: { type: 'string', default: '3' }, runs: { type: 'string', default: '50' }, seed: { type: 'string', default: '1' }, toa: { type: 'boolean', default: false } } });
const years = Number(values.years), runs = Number(values.runs), seed = Number(values.seed);
if (![years, runs, seed].every((n) => Number.isInteger(n) && n > 0)) throw new Error('--years, --runs, --seed phải là số nguyên dương');

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
try {
  const [{ BOTS, play }, { newGame }, { findProblems }, { withDebugTower }, { WEEKS_PER_YEAR }] = await Promise.all(
    ['/scripts/bot.ts', '/src/sim/state.ts', '/src/sim/invariants.ts', '/src/debug.ts', '/src/sim/clock.ts'].map((file) => server.ssrLoadModule(file)));
  const million = (n) => (n / 1e6).toFixed(1);
  const mean = (list, key) => list.reduce((sum, item) => sum + item[key], 0) / list.length;
  console.log(`${years} năm, ${runs} ván mỗi kiểu, seed từ ${seed}, ${values.toa ? 'toà 5 tầng đủ phòng' : 'khởi đầu 2 phòng'}. Tiền tính bằng triệu đồng.`);
  const table = {};
  for (const bot of BOTS) {
    const reports = Array.from({ length: runs }, (_, i) => {
      const fresh = newGame({ seed: seed + i, regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' });
      return play(values.toa ? withDebugTower(fresh) : fresh, bot, years * WEEKS_PER_YEAR, (state) => {
        const problems = findProblems(state);
        if (problems.length) throw new Error(`${bot.name}, seed ${seed + i}, tuần ${state.week}: ${problems.join('; ')}`);
      });
    });
    const cash = reports.map((r) => r.cash).sort((a, b) => a - b), broke = reports.filter((r) => r.bankruptWeek !== null);
    table[bot.name] = {
      'Giá thuê': `${Math.round(bot.rent * 100)}%`,
      'Phá sản': `${Math.round((broke.length / runs) * 100)}%`,
      'Năm phá sản': broke.length ? (mean(broke, 'bankruptWeek') / WEEKS_PER_YEAR).toFixed(1) : '',
      'Lãi/tháng': million(mean(reports, 'monthly')),
      'Tiền cuối (thấp)': million(cash[Math.floor(runs * 0.1)]),
      'Tiền cuối (giữa)': million(cash[Math.floor(runs / 2)]),
      'Kín phòng': `${Math.round(mean(reports, 'occupancy') * 100)}%`,
      'Hài lòng': Math.round(mean(reports, 'mood')),
    };
  }
  console.table(table);
} finally {
  await server.close();
}
