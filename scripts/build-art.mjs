// Xuất hình từ art/ve ra public/assets (PNG + manifest.json). Chạy: npm run art
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { personStrip, sheet, withArt } from './nap-ve.mjs';

const OUT = new URL('../public/assets/', import.meta.url);
mkdirSync(new URL('nguoi/', OUT), { recursive: true });

await withArt(async (load) => {
  const [canh, khung, phong, nguoi, { SAMPLES }] = await Promise.all(['canh', 'khung-nha', 'phong', 'nguoi', 'mau-nguoi'].map(load));

  /** Kích thước ghi trong manifest là đơn vị cảnh, mỗi đơn vị 2 × 2 điểm ảnh. */
  const sprites = {};
  const save = (key, px, extra = {}) => {
    const file = sheet(px.pw, px.ph);
    file.put(px, 0, 0);
    file.save(new URL(`${key}.png`, OUT));
    sprites[key] = { file: `${key}.png`, w: px.w, h: px.h, ...extra };
  };

  // Phòng: phong-<hạng>-<cấp>. Cấp chưa vẽ thì game dùng hình của cấp gần nhất bên dưới.
  save('phong-nho-1', phong.smallLevel1());
  save('phong-nho-5', phong.smallLevel5());
  save('phong-nhoRong-1', phong.widerLevel1());
  save('phong-vua-1', phong.mediumLevel1());
  save('phong-toVua-1', phong.studioLevel1());
  save('phong-lon-1', phong.largeLevel1());
  for (const w of [96, 144, 192, 240, 288]) save(`o-trong-${w}`, khung.emptySlot(w));

  save('giat-phoi-1', khung.laundryLevel1());
  save('sanh', khung.lounge());
  save('dau-tang-tret', khung.groundBay());
  save('tang-tret', khung.garage());
  save('cot-nha', khung.column());
  save('cau-thang', khung.stairs());
  save('hanh-lang', khung.corridor());
  save('lan-can', khung.railing());
  save('mai', khung.roof());

  save('san', canh.yard());
  save('co', canh.lawn());
  save('duong', canh.road());
  save('pho-xa', canh.town());
  save('may', canh.cloud());
  save('tuong-rao', canh.backWall());
  save('hang-rao', canh.fence());
  save('cong', canh.gate(), { sign: canh.GATE_SIGN });
  save('cot-dien', canh.pole(), { lamp: canh.POLE_LAMP });
  save('cot-dien-cuoi', canh.pole(true), { lamp: canh.POLE_LAMP });
  save('cay', canh.streetTree());
  save('cay-phuong', canh.flameTree());
  save('bon-hoa', canh.planter());
  for (const dye of ['do', 'xanh', 'den', 'kem']) save(`xe-may-${dye}`, canh.motorbike(dye));
  save('xe-dap', canh.bicycle());
  save('xe-banh-mi', canh.breadCart());

  // Nhân vật: mỗi người một dải khung hình.
  const people = {}, anims = {};
  let frame = {}, from = 0;
  for (const [pose, { count, fps }] of Object.entries(nguoi.POSES)) { anims[pose] = { from, frames: count, fps }; from += count; }
  for (const [name, person] of Object.entries(SAMPLES)) {
    const { strip, ...size } = personStrip(nguoi, person);
    strip.save(new URL(`nguoi/${name}.png`, OUT));
    people[name] = `nguoi/${name}.png`;
    frame = size;
  }
  writeFileSync(new URL('manifest.json', OUT), JSON.stringify({ density: 2, sprites, character: { ...frame, anims, people } }, null, 1) + '\n');
  // Xoá hình không còn dùng. Không xoá cả thư mục, vì Vite đang chạy sẽ không thấy hình mới nữa.
  const kept = new Set(['manifest.json', ...Object.values(sprites).map((s) => s.file), ...Object.values(people)]);
  for (const entry of readdirSync(OUT, { recursive: true, withFileTypes: true })) {
    const path = `${entry.parentPath.replaceAll('\\', '/').endsWith('/nguoi') ? 'nguoi/' : ''}${entry.name}`;
    if (entry.isFile() && !kept.has(path)) rmSync(new URL(path, OUT));
  }
  console.log(`Đã xuất ${Object.keys(sprites).length} hình và ${Object.keys(people).length} nhân vật.`);
});
