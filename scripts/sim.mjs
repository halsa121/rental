// Mô phỏng nhanh không giao diện: npm run sim -- --years 3 --runs 50 --seed 1 [--toa | --xay | --khu-vuc]
// Các kiểu người chơi chia cho nhiều luồng nên chạy nhanh hơn, kết quả không đổi.
import { readdirSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createServer } from 'vite';

const { values } = parseArgs({ args: isMainThread ? process.argv.slice(2) : workerData.args, options: { years: { type: 'string', default: '3' }, runs: { type: 'string', default: '50' }, seed: { type: 'string', default: '1' }, toa: { type: 'boolean', default: false }, xay: { type: 'boolean', default: false }, 'khu-vuc': { type: 'boolean', default: false } } });
const years = Number(values.years), runs = Number(values.runs), seed = Number(values.seed);
if (![years, runs, seed].every((n) => Number.isInteger(n) && n > 0)) throw new Error('--years, --runs, --seed phải là số nguyên dương');

const folder = new URL('../data/regions/', import.meta.url);
const areas = readdirSync(folder).filter((f) => f.endsWith('.json')).reduce((sum, file) => sum + JSON.parse(readFileSync(new URL(file, folder), 'utf8')).areas.length, 0);
const kinds = values.xay ? 11 : values['khu-vuc'] ? areas : 6;

if (isMainThread) {
  console.log(`${years} năm, ${runs} ván mỗi kiểu, seed từ ${seed}, ${values.toa ? 'toà 6 tầng đủ phòng' : 'khởi đầu 2 phòng'}. Tiền tính bằng triệu đồng.`);
  const rows = [], next = [...Array(kinds).keys()];
  await Promise.all(Array.from({ length: Math.min(kinds, availableParallelism()) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { args: process.argv.slice(2) } });
    const give = () => worker.postMessage(next.shift() ?? null);
    worker.on('message', (done) => { if (done) rows[done.index] = [done.name, done.row]; give(); });
    worker.on('error', reject);
    worker.on('exit', (code) => (code ? reject(new Error(`Luồng mô phỏng dừng với mã ${code}`)) : resolve()));
  })));
  console.table(Object.fromEntries(rows));
} else {
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' });
try {
  const [{ BOTS, BUILDERS, play }, { newGame }, { findProblems }, { withDebugTower }, { WEEKS_PER_YEAR }, { regions }, { pack }] = await Promise.all(
    ['/scripts/bot.ts', '/src/sim/state.ts', '/src/sim/invariants.ts', '/src/debug.ts', '/src/sim/clock.ts', '/src/data/index.ts', '/src/sim/save.ts'].map((file) => server.ssrLoadModule(file)));
  const million = (n) => (n / 1e6).toFixed(1);
  const mean = (list, key) => list.reduce((sum, item) => sum + item[key], 0) / list.length;
  const years1 = (list, key) => { const got = list.filter((r) => r[key] !== null); return got.length < list.length / 2 ? '' : (mean(got, key) / WEEKS_PER_YEAR).toFixed(1); };
  const home = { regionId: 'tp-hcm', areaId: 'lang-dai-hoc-thu-duc' };
  /** `--khu-vuc`: cùng một cách chơi đúng giá, mỗi hàng một khu vực. */
  const bots = values.xay ? BUILDERS : values['khu-vuc'] ? regions.flatMap((r) => r.areas.map((a) => ({ ...BOTS[1], name: a.name, home: { regionId: r.id, areaId: a.id } }))) : BOTS;
  if (bots.length !== kinds) throw new Error('Sửa lại số kiểu người chơi trong scripts/sim.mjs');
  const run = (bot) => {
    const reports = Array.from({ length: runs }, (_, i) => {
      const fresh = newGame({ seed: seed + i, ...(bot.home ?? home) });
      const state = values.toa ? withDebugTower(fresh) : fresh;
      const report = play(state, bot, years * WEEKS_PER_YEAR, (state) => {
        const problems = findProblems(state);
        if (problems.length) throw new Error(`${bot.name}, seed ${seed + i}, tuần ${state.week}: ${problems.join('; ')}`);
      });
      return values.xay ? { ...report, size: pack(state).length } : report;
    });
    const cash = reports.map((r) => r.cash).sort((a, b) => a - b), broke = reports.filter((r) => r.bankruptWeek !== null);
    if (values.xay) {
      return {
        'Phá sản': `${Math.round((broke.length / runs) * 100)}%`, 'Tầng 3 (năm)': years1(reports, 'second'), 'Toà 2 (năm)': years1(reports, 'annex'), 'Đủ tầng (năm)': years1(reports, 'tallest'), 'Cấp 10 hết (năm)': years1(reports, 'finished'),
        'Số khu': mean(reports, 'properties').toFixed(1), 'Số toà': mean(reports, 'buildings').toFixed(1), 'Số tầng': mean(reports, 'floors').toFixed(1), 'Lãi/tháng năm cuối': million(mean(reports, 'lastYear')), 'Tiền cuối': million(cash[Math.floor(runs / 2)]),
        'Kín phòng': `${Math.round(mean(reports, 'occupancy') * 100)}%`, 'Hài lòng': Math.round(mean(reports, 'mood')), 'File lưu (nghìn chữ)': Math.round(mean(reports, 'size') / 1000),
      };
    }
    return {
      'Giá thuê': `${Math.round(bot.rent * 100)}%`,
      'Phá sản': `${Math.round((broke.length / runs) * 100)}%`,
      'Năm phá sản': broke.length ? (mean(broke, 'bankruptWeek') / WEEKS_PER_YEAR).toFixed(1) : '',
      'Lãi/tháng': million(mean(reports, 'monthly')),
      'Tiền cuối (thấp)': million(cash[Math.floor(runs * 0.1)]),
      'Tiền cuối (giữa)': million(cash[Math.floor(runs / 2)]),
      'Kín phòng': `${Math.round(mean(reports, 'occupancy') * 100)}%`,
      'Hài lòng': Math.round(mean(reports, 'mood')),
    };
  };
  // Xin việc cho tới khi hết
  parentPort.postMessage(null);
  await new Promise((resolve, reject) => parentPort.on('message', (index) => {
    try {
      if (index === null) { parentPort.close(); resolve(); } else parentPort.postMessage({ index, name: bots[index].name, row: run(bots[index]) });
    } catch (error) { reject(error); }
  }));
} finally {
  await server.close();
}
}
