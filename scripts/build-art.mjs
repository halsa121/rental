// Xuất hình từ art/ve ra public/assets (PNG + manifest.json). Chạy: npm run art
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { personStrip, sheet, withArt } from './nap-ve.mjs';

const OUT = new URL('../public/assets/', import.meta.url);
mkdirSync(new URL('nguoi/', OUT), { recursive: true });

await withArt(async (load) => {
  const [canh, khung, { paintRoom, doorOf }, { DOOR_W }, { paintLaundry }, nguoi, { EVERYONE, ON_THE_MOVE }, rong] = await Promise.all(['canh', 'khung-nha', 'phong-cap', 'phong', 'khu-giat', 'nguoi', 'mau-nguoi', 'hang-rong'].map(load));

  /** Kích thước ghi trong manifest là đơn vị cảnh, mỗi đơn vị 2 × 2 điểm ảnh. */
  const sprites = {};
  const save = (key, px, extra = {}) => {
    const file = sheet(px.pw, px.ph);
    file.put(px, 0, 0);
    file.save(new URL(`${key}.png`, OUT));
    sprites[key] = { file: `${key}.png`, w: px.w, h: px.h, ...extra };
  };

  // Phòng: phong-<hạng>-<cấp>, thêm bản phong-trong-… khi chưa có người thuê. Khu giặt chung: giat-phoi-<cấp>.
  for (let level = 1; level <= 10; level++) {
    for (const size of ['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon']) {
      const door = doorOf(size, level) + DOOR_W / 2;
      save(`phong-${size}-${level}`, paintRoom(size, level), { door });
      save(`phong-trong-${size}-${level}`, paintRoom(size, level, null), { door });
    }
    save(`giat-phoi-${level}`, paintLaundry(level));
  }
  for (const w of [96, 144, 216, 288, 360, 432]) save(`o-trong-${w}`, khung.emptySlot(w));

  save('sanh', khung.lounge());
  save('dau-tang-tret', khung.groundBay());
  save('tang-tret', khung.garage());
  save('cot-nha', khung.column());
  save('cau-thang', khung.stairs());
  save('hanh-lang', khung.corridor());
  save('lan-can', khung.railing());
  save('mai', khung.roof());
  save('thang-may', khung.liftFloor());
  save('thang-may-tret', khung.liftGround());
  save('thang-may-lan-can', khung.liftRail());
  save('thang-may-noc', khung.liftTop());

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
  save('bien-dat', canh.landSign());
  for (const dye of ['do', 'xanh', 'den', 'kem']) save(`xe-may-${dye}`, canh.motorbike(dye));
  save('xe-dap', canh.bicycle());
  save('xe-banh-mi', canh.breadCart());
  save('xe-nuoc-mia', canh.juiceCart());
  save('quan-tra-da', rong.teaStall(), { seats: rong.TEA_SEATS });

  // Nhân vật: mỗi người một dải khung hình.
  const people = {}, anims = {};
  let frame = {}, from = 0;
  for (const [pose, { count, fps }] of nguoi.STRIP_POSES.map((pose) => [pose, nguoi.POSES[pose]])) { anims[pose] = { from, frames: count, fps }; from += count; }
  for (const [name, person] of Object.entries(EVERYONE)) {
    const { strip, ...size } = personStrip(nguoi, person);
    strip.save(new URL(`nguoi/${name}.png`, OUT));
    people[name] = `nguoi/${name}.png`;
    frame = size;
  }

  // Người đi xe, gánh hàng: mỗi loại một dải, các tư thế nối tiếp nhau.
  const movers = {};
  for (const [name, poses] of Object.entries(rong.movers(ON_THE_MOVE))) {
    const all = Object.values(poses), { w, h, foot } = all[0], anims = {}, strip = sheet(w * 2 * all.reduce((sum, m) => sum + m.frames, 0), h * 2);
    let at = 0;
    for (const [pose, m] of Object.entries(poses)) {
      anims[pose] = { from: at, frames: m.frames, fps: m.fps };
      for (let f = 0; f < m.frames; f++) strip.put(m.paint(f), at++ * w * 2, 0);
    }
    strip.save(new URL(`nguoi/${name}.png`, OUT));
    movers[name] = { file: `nguoi/${name}.png`, frameW: w * 2, frameH: h * 2, anchor: foot.map((v) => v * 2), anims };
  }
  writeFileSync(new URL('manifest.json', OUT), JSON.stringify({ density: 2, sprites, character: { ...frame, anims, people }, movers }, null, 1) + '\n');
  // Xoá hình không còn dùng. Không xoá cả thư mục, vì Vite đang chạy sẽ không thấy hình mới nữa.
  const kept = new Set(['manifest.json', ...Object.values(sprites).map((s) => s.file), ...Object.values(people), ...Object.values(movers).map((m) => m.file)]);
  for (const entry of readdirSync(OUT, { recursive: true, withFileTypes: true })) {
    const path = `${entry.parentPath.replaceAll('\\', '/').endsWith('/nguoi') ? 'nguoi/' : ''}${entry.name}`;
    if (entry.isFile() && !kept.has(path)) rmSync(new URL(path, OUT));
  }
  console.log(`Đã xuất ${Object.keys(sprites).length} hình, ${Object.keys(people).length} người, ${Object.keys(movers).length} xe và gánh hàng.`);
});
