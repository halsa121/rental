// Xuất hình từ art/ve ra public/assets (PNG + manifest.json). Chạy: npm run art
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { personStrip, sheet, withArt } from './nap-ve.mjs';

const OUT = new URL('../public/assets/', import.meta.url);
mkdirSync(new URL('nguoi/', OUT), { recursive: true });

// Vẽ người là phần lâu nhất nên chia cho các luồng phụ, luồng chính vẽ mọi thứ còn lại
if (isMainThread) {
  const count = Math.max(1, Math.min(6, availableParallelism() - 1));
  const crew = Array.from({ length: count }, (_, i) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: [i, count] }).on('error', fail).on('exit', (code) => (code ? fail(new Error(`Luồng vẽ người dừng với mã ${code}`)) : done()))));
  await Promise.all([exportAll(), ...crew]);
} else {
  const [part, count] = workerData;
  await withArt(async (load) => {
    const [nguoi, { EVERYONE }] = await Promise.all(['nguoi', 'mau-nguoi'].map(load));
    for (const [i, [name, person]] of Object.entries(EVERYONE).entries()) if (i % count === part) personStrip(nguoi, person).strip.save(new URL(`nguoi/${name}.png`, OUT));
  });
}

function exportAll() { return withArt(async (load) => {
  const [canh, khung, { paintRoom, doorOf, spotsOf, patches, moving }, { DOOR_W }, giat, nguoi, { EVERYONE, ON_THE_MOVE }, rong, troi, tienIch, donNha, { R }] = await Promise.all(['canh', 'khung-nha', 'phong-cap', 'phong', 'khu-giat', 'nguoi', 'mau-nguoi', 'hang-rong', 'thoi-tiet', 'tien-ich', 'don-nha', 'ramps'].map(load));

  const names = Object.keys(EVERYONE);

  /** Kích thước ghi trong manifest là đơn vị cảnh, mỗi đơn vị 2 × 2 điểm ảnh. */
  const sprites = {};
  const save = (key, px, extra = {}) => {
    const file = sheet(px.pw, px.ph);
    file.put(px, 0, 0);
    file.save(new URL(`${key}.png`, OUT));
    sprites[key] = { file: `${key}.png`, w: px.w, h: px.h, ...extra };
  };

  /** Hình gộp nhiều miếng, mỗi miếng khai báo riêng trong `extra`. */
  const saveSheet = (key, file, extra) => {
    file.save(new URL(`${key}.png`, OUT));
    sprites[key] = { file: `${key}.png`, w: file.w / 2, h: file.h / 2, ...extra };
  };

  const SIZES = ['ratNho', 'nho', 'nhoRong', 'vua', 'toVua', 'lon'];
  // Phòng: phong-<hạng>-<cấp> đủ đồ, phong-trong-… chỉ có đồ gắn liền. do-dac-…: bốn đợt đồ khuân vào, xếp chồng dọc trong một hình (`loads`). cho-thue-…: tấm biển.
  // Khu giặt chung: giat-phoi-<cấp>.
  for (let level = 1; level <= 10; level++) {
    for (const size of SIZES) {
      const door = doorOf(size, level) + DOOR_W / 2;
      save(`phong-${size}-${level}`, paintRoom(size, level), { door, spots: spotsOf(size, level) });
      const { bare, sign, loads } = moving(size, level), stack = sheet(Math.max(...loads.map(({ px }) => px.pw)), loads.reduce((sum, { px }) => sum + px.ph, 0));
      save(`phong-trong-${size}-${level}`, bare, { door });
      save(`cho-thue-${size}-${level}`, sign.px, { at: [sign.x, sign.y] });
      let top = 0;
      const parts = loads.map(({ px, x, y }) => { stack.put(px, 0, top); top += px.ph; return { at: [x, y], frame: [0, top - px.ph, px.pw, px.ph] }; });
      saveSheet(`do-dac-${size}-${level}`, stack, { loads: parts });
    }
    save(`giat-phoi-${level}`, giat.paintLaundry(level), { spots: giat.laundrySpots(level) });
  }
  // Đồ của con đặt chồng lên hình phòng: noi-<hạng>-<cấp>, phong-con-<phòng phụ>-<kiểu>-<hạng>-<cấp>. Giống hệt cấp dưới thì bỏ, game tự lấy cấp gần nhất.
  for (const size of SIZES) {
    const last = {};
    for (let level = 1; level <= 10; level++) for (const [name, { px, x, y, spots }] of Object.entries(patches(size, level))) {
      const look = `${x},${y},${px.pw},${Buffer.from(px.data.buffer).toString('latin1')}`;
      if (last[name] !== look) save(`${name}-${size}-${level}`, px, { at: [x, y], spots });
      last[name] = look;
    }
  }
  for (const w of [96, 144, 216, 288, 360, 432]) save(`o-trong-${w}`, khung.emptySlot(w));

  save('gio-do', giat.clothesBasket());
  save('thung-do', giat.movingBox());
  for (const [name, paint] of Object.entries(donNha.CARRIED)) save(name, paint());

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
  save('tuong-hong', canh.sideWall());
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

  // Tiện ích: tien-ich-<mã>-<cấp>, cấp 0 là mặt bằng chưa mở quán
  for (const [id, paint] of Object.entries(tienIch.AMENITIES)) for (const level of [1, 2, 3]) save(`tien-ich-${id}-${level}`, paint(level), { shop: tienIch.shopSpots(id, level) });
  for (const [id, paint] of Object.entries(tienIch.PLOTS)) save(`tien-ich-${id}-0`, paint());

  for (const kind of tienIch.ALLEYS) save(`hem-${kind}`, tienIch.alley(kind));

  // Thời tiết, Tết, sự kiện
  for (const [dye, ramp] of [['do', R.red], ['xanh', R.blue], ['vang', R.gold]]) save(`o-${dye}`, troi.umbrella(ramp));
  save('rao-chan', troi.barrier());
  save('coc-tieu', troi.cone());
  save('ho-dao', troi.roadwork());
  for (const kind of ['mai', 'dao', 'quat']) save(`chau-${kind}`, troi.tetPot(kind));
  save('long-den', troi.lantern());
  save('cham-than', troi.alertMark());

  // Nhân vật: mỗi người một dải khung hình.
  const people = Object.fromEntries(names.map((name) => [name, `nguoi/${name}.png`])), anims = {};
  let from = 0;
  for (const [pose, { count, fps }] of nguoi.STRIP_POSES.map((pose) => [pose, nguoi.POSES[pose]])) { anims[pose] = { from, frames: count, fps }; from += count; }
  const { strip: _, ...frame } = personStrip(nguoi, EVERYONE[names[0]], 1);

  // Người đi xe, gánh hàng, mèo: mỗi loại một dải, các tư thế nối tiếp nhau.
  const movers = {};
  for (const [name, poses] of Object.entries({ ...rong.movers(ON_THE_MOVE), 'xe-tai': donNha.TRUCK, meo: troi.cat() })) {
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
}); }
