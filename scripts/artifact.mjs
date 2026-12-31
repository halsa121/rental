// Đóng gói game thành vài file để đăng làm trang claude.ai: `npm run artifact`, kết quả ở dist-artifact/.
// Trang đó giới hạn số file mỗi lần đăng, nên hơn 270 hình được gộp vào các file hinh-*.json (tên hình, PNG dạng base64).
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'vite';

const OUT = 'dist-artifact', ART = 'public/assets', PER_PACK = 60;
const ABOUT = 'Khu Trọ là game quản lý nhà trọ pixel art bằng tiếng Việt, chơi ngay trên trang. Người chơi đăng tin tìm khách, ký hợp đồng, đặt giá thuê, xây phòng, thêm tầng và xử lý chuyện trong xóm. Thể loại: tycoon, simulation, quản lý, giống các game xây toà nhà nhìn cắt ngang.';

const files = (await readdir(ART, { recursive: true })).filter((file) => file.endsWith('.png')).sort();
const packs = Array.from({ length: Math.ceil(files.length / PER_PACK) }, (_, i) => files.slice(i * PER_PACK, (i + 1) * PER_PACK));
await build({
  configFile: false, mode: 'artifact', base: './', publicDir: false, logLevel: 'warn',
  define: { __ART_PACKS__: String(packs.length) },
  build: {
    outDir: OUT, emptyOutDir: true, assetsInlineLimit: 200_000, chunkSizeWarningLimit: 2000,
    rolldownOptions: { output: { entryFileNames: 'game.js', assetFileNames: '[name][extname]' } },
  },
});
await Promise.all(packs.map(async (names, i) => {
  const lines = await Promise.all(names.map(async (name) => JSON.stringify([name.replaceAll('\\', '/'), (await readFile(join(ART, name))).toString('base64')])));
  await writeFile(join(OUT, `hinh-${i + 1}.json`), `[\n${lines.join(',\n')}\n]\n`);
}));
await writeFile(join(OUT, 'manifest.json'), await readFile(join(ART, 'manifest.json')));
const page = join(OUT, 'index.html'), html = await readFile(page, 'utf8');
await writeFile(page, html.replace('</title>', `</title>\n    <meta name="claude:search" content="${ABOUT}" />`));
console.log(`${OUT}: ${(await readdir(OUT)).join(', ')}`);
