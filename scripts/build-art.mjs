// Xuất hình từ art/ ra public/assets (PNG + manifest.json) và art/xuat/*.lua cho pixelart.studio.
// Chạy: npm run art
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import * as canh from '../art/canh.mjs';
import { strip, toPng } from '../art/kit.mjs';
import * as nv from '../art/nhan-vat.mjs';
import * as phong from '../art/phong.mjs';
import { characterLua, roomLua } from '../art/lua.mjs';

const OUT = new URL('../public/assets/', import.meta.url);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(new URL('nhan-vat/', OUT), { recursive: true });

const sprites = {};
function save(key, pic, extra = {}) {
  const file = `${key}.png`;
  writeFileSync(new URL(file, OUT), toPng(pic));
  sprites[key] = { file, w: pic.w, h: pic.h, ...extra };
}

save('phong-nho-1', phong.smallRoomT1());
save('o-trong-1', phong.emptySlot(), { temp: true });
const temp = { temp: true };
save('hanh-lang', canh.slab(), temp);
save('buong-thang', canh.stairwell(), temp);
save('cau-thang', canh.stairs(), temp);
save('ho-thang-may', canh.shaft(), temp);
save('tang-tret', canh.ground(), temp);
save('mai', canh.roof(), temp);
save('dat', canh.soil(), temp);
save('duong', canh.road(), temp);
save('tuong-rao', canh.yardWall(), temp);
save('cong', canh.gate(), { ...temp, sign: canh.GATE_SIGN });
save('cay', canh.tree(), temp);
save('xe-may-do', canh.motorbike('do'), temp);
save('xe-may-xanh', canh.motorbike('xanhDuong'), temp);
save('xe-may-den', canh.motorbike('sat'), temp);
save('xe-banh-mi', canh.foodCart(), temp);
save('chau-cay', canh.pots(), temp);
save('cot-dien', canh.pole(), temp);
save('nha-xa', canh.skyline(), temp);
save('may', canh.cloud(), temp);

const layers = {};
for (const [layer, styles] of Object.entries(nv.LAYERS)) {
  layers[layer] = {};
  for (const [style, frames] of Object.entries(styles)) {
    const file = `nhan-vat/${layer}-${style}.png`;
    writeFileSync(new URL(file, OUT), toPng(strip(frames.map((g) => nv.paint(g)))));
    layers[layer][style] = file;
  }
}
const baseRamps = Object.fromEntries(Object.entries(nv.MATERIALS).map(([m, letters]) => [m, [...letters].map((l) => nv.BASE_PAL[l])]));
const manifest = {
  sprites,
  character: { frameW: nv.W, frameH: nv.H, anchor: nv.ANCHOR, anims: nv.ANIMS, order: nv.ORDER, layers, baseRamps, ramps: nv.RAMPS, samples: nv.SAMPLES },
};
writeFileSync(new URL('manifest.json', OUT), JSON.stringify(manifest, null, 1) + '\n');

mkdirSync(new URL('../art/xuat/', import.meta.url), { recursive: true });
writeFileSync(new URL('../art/xuat/phong.lua', import.meta.url), roomLua('phong_nho_cap1', phong.smallRoomT1()));
writeFileSync(new URL('../art/xuat/nhan-vat.lua', import.meta.url), characterLua());
console.log(`Đã xuất ${Object.keys(sprites).length} hình và ${Object.values(layers).flatMap(Object.keys).length} lớp nhân vật.`);
