// Phòng trọ. Khung trong phòng cao 88 px: tường 74, nền 14. Vách hai bên dày 2 px mỗi phòng.
import { dice, Pic } from './kit.mjs';
import { INK, MAU } from './bang-mau.mjs';

export const ROOM_H = 88;
export const FLOOR_Y = 74;
export const UNIT = 96;

/** Vỏ phòng cấp 1: tường vôi cũ, chân tường sơn xanh, nền gạch đỏ. */
function shellT1(w, seed) {
  const p = new Pic(w, ROOM_H);
  const rnd = dice(seed);
  const [line, dark, mid, light] = MAU.tuong;
  p.rect(0, 0, w, FLOOR_Y, mid);
  // bóng của trần, rồi quầng sáng quanh đèn đổ xuống theo từng bậc
  p.rect(0, 0, w, 3, dark);
  const lx = Math.round(w / 2) - 4;
  for (const [y, half] of [[10, 30], [11, 30], [12, 29], [13, 28], [14, 27], [15, 25], [16, 22], [17, 18], [18, 12]]) p.rect(lx - half, y, half * 2, 1, light);
  // góc tường tối
  p.rect(2, 3, 2, 38, dark).rect(w - 5, 3, 3, 38, dark);

  // chân tường sơn xanh
  const [gl, gd, gm, gh] = MAU.vach;
  p.rect(0, 41, w, 31, gm).rect(0, 41, w, 1, gl).rect(0, 42, w, 1, gh);
  p.rect(w - 5, 43, 3, 29, gd).rect(2, 43, 2, 29, gd).rect(0, 69, w, 3, gd);
  // mảng vôi bong, luôn là mảng liền chứ không rắc chấm
  const flake = (x, y, n, a, b) => {
    p.rect(x, y, n, 1, a).rect(x - 1, y + 1, n + 3, 1, a).rect(x + 1, y + 2, n, 1, a).rect(x + 1, y + 1, n - 1, 1, b);
  };
  for (let i = 0; i < Math.round(w / 30); i++) {
    flake(8 + Math.floor(rnd() * (w - 24)), 58 + Math.floor(rnd() * 8), 4 + Math.floor(rnd() * 4), dark, mid);
    flake(8 + Math.floor(rnd() * (w - 24)), 24 + Math.floor(rnd() * 12), 3 + Math.floor(rnd() * 5), dark, dark);
  }
  // vết nứt từ góc trần
  let cx = w - 14;
  for (let y = 3; y < 17; y++) {
    p.px(cx, y, line);
    if (rnd() < 0.55) cx += rnd() < 0.7 ? -1 : 1;
  }
  // len chân tường và nền gạch
  const [tl, td, tm, th] = MAU.gach;
  p.rect(0, 72, w, 2, tl);
  p.rect(0, FLOOR_Y, w, 14, tm);
  for (const [y0, y1, step, off] of [[74, 76, 10, 3], [77, 81, 12, 8], [82, 87, 14, 2]]) {
    for (let k = 0, x = -off; x < w; x += step, k++) {
      if (k % 2 === 0) p.rect(x, y0, step, y1 - y0 + 1, td);
      else p.rect(x + 1, y0 + 1, step - 2, 1, th);
      p.rect(x, y0, 1, y1 - y0 + 1, tl);
    }
    p.rect(0, y1, w, 1, tl);
  }
  p.rect(0, FLOOR_Y, w, 1, tl);
  // vách ngăn cắt ngang
  for (const x of [0, w - 2]) p.rect(x, 0, 2, ROOM_H, MAU.xiMang[1]);
  p.rect(0, 0, 1, ROOM_H, INK).rect(w - 1, 0, 1, ROOM_H, INK);
  return p;
}

function shadow(p, x, y, w) { // bóng đổ trên nền gạch
  p.rect(x, y, w, 1, MAU.gach[0]).rect(x + 2, y + 1, w - 4, 1, MAU.gach[0]);
}

function tubeLight(p, x, y) {
  const [l, d, m, h] = MAU.nhua;
  p.rect(x + 6, y - 3, 1, 3, l).rect(x + 27, y - 3, 1, 3, l);
  p.rect(x, y, 34, 2, d).rect(x, y, 34, 1, m).rect(x, y + 2, 3, 2, l).rect(x + 31, y + 2, 3, 2, l);
  p.rect(x + 3, y + 2, 28, 2, '#fffbe6').rect(x + 3, y + 4, 28, 1, '#fdf0b8').rect(x + 6, y + 2, 22, 1, h);
}

function barredWindow(p, x, y) {
  const w = 30, h = 25;
  p.box(x, y, w, h, MAU.goDo);
  const [sd, sm, sl, sh] = MAU.troi;
  p.rect(x + 3, y + 3, w - 6, h - 6, sl).rect(x + 3, y + 3, w - 6, 6, sm).rect(x + 3, y + 14, w - 6, 5, sh);
  // mái nhà và ngọn cây bên ngoài
  p.rect(x + 3, y + 17, w - 6, 5, MAU.ton[2]).rect(x + 3, y + 17, w - 6, 1, MAU.ton[3]);
  p.rect(x + 3, y + 16, 9, 1, MAU.ton[2]).rect(x + 5, y + 15, 5, 1, MAU.ton[2]);
  for (let i = x + 5; i < x + w - 3; i += 4) p.rect(i, y + 18, 1, 4, MAU.ton[1]);
  p.oval(x + 22, y + 14, 4, 4, MAU.la[2]).oval(x + 21, y + 13, 2, 2, MAU.la[3]).rect(x + 19, y + 16, 7, 2, MAU.la[1]);
  p.rect(x + 3, y + 3, w - 6, 1, sd).rect(x + 3, y + 3, 1, h - 6, sd);
  // song sắt
  for (let i = x + 6; i < x + w - 4; i += 4) p.rect(i, y + 3, 1, h - 6, MAU.sat[1]);
  p.rect(x + 3, y + 9, w - 6, 1, MAU.sat[1]).rect(x + 3, y + 16, w - 6, 1, MAU.sat[1]);
  // bệ cửa
  p.rect(x - 2, y + h - 1, w + 4, 3, MAU.goDo[2]).rect(x - 2, y + h - 1, w + 4, 1, MAU.goDo[3]).rect(x - 2, y + h + 1, w + 4, 1, MAU.goDo[0]);
}

/** Giường sắt trải chiếu, gối ở bên phải. Mặt nằm ở y = 60. */
export function ironBed(p, x) {
  const [l, d, m, h] = MAU.satXanh;
  const w = 50;
  shadow(p, x + 1, 82, w - 1);
  // gầm giường tối, có vali
  p.rect(x + 3, 68, w - 6, 9, '#38564f').rect(x + 3, 72, w - 6, 2, '#33302f').rect(x + 3, 74, w - 6, 4, MAU.gach[0]);
  p.box(x + 11, 69, 19, 11, MAU.go).rect(x + 18, 68, 5, 1, MAU.go[0]).rect(x + 15, 69, 1, 11, MAU.go[0]).rect(x + 25, 69, 1, 11, MAU.go[0]);
  // chân và thành giường
  for (const px of [x, x + w - 3]) p.rect(px, 50, 3, 32, m).rect(px, 50, 1, 32, h).rect(px + 2, 50, 1, 32, d).frame(px - 1, 49, 5, 34, l);
  p.rect(x + w - 3, 43, 3, 8, m).rect(x + w - 3, 43, 1, 8, h).frame(x + w - 4, 42, 5, 8, l).rect(x + w - 3, 49, 3, 2, m);
  p.rect(x + 3, 65, w - 6, 3, m).rect(x + 3, 65, w - 6, 1, h).rect(x + 3, 67, w - 6, 1, l);
  // chiếu cói sọc đỏ
  const [cl, cd, cm, ch] = MAU.chieu;
  p.rect(x + 3, 60, w - 6, 5, cm).rect(x + 3, 60, w - 6, 1, ch).rect(x + 3, 64, w - 6, 1, cd).rect(x + 3, 59, w - 6, 1, cl);
  for (const i of [6, 9, 34, 37]) p.rect(x + i, 60, 1, 5, MAU.do[2]);
  // gối và chăn gấp
  const [vl, vd, vm, vh] = MAU.vai;
  p.rect(x + 33, 54, 13, 6, vm).rect(x + 34, 53, 11, 1, vl).rect(x + 32, 54, 1, 5, vl).rect(x + 46, 54, 1, 5, vl);
  p.rect(x + 34, 54, 10, 2, vh).rect(x + 33, 58, 13, 1, vd).rect(x + 33, 59, 13, 1, vl);
  const [bl, bd, bm, bh] = MAU.hong;
  p.rect(x + 5, 53, 14, 6, bm).rect(x + 5, 53, 14, 1, bh).rect(x + 5, 56, 14, 1, bd).rect(x + 5, 57, 14, 1, bh).frame(x + 4, 52, 16, 8, bl);
  p.rect(x + 8, 54, 2, 1, vh).rect(x + 14, 54, 2, 1, vh).rect(x + 11, 58, 2, 1, vh);
}

/** Bàn gỗ thấp với nồi cơm điện, phích nước. */
function cookingTable(p, x) {
  const [l, d, m, h] = MAU.go;
  shadow(p, x, 82, 28);
  p.rect(x + 2, 68, 24, 10, '#3f665a').rect(x + 2, 72, 24, 2, MAU.gach[0]).rect(x + 2, 74, 24, 6, MAU.gach[1]);
  for (const px of [x + 1, x + 24]) p.rect(px, 66, 3, 16, m).rect(px, 66, 1, 16, h).rect(px + 2, 66, 1, 16, d).rect(px, 82, 3, 1, l).rect(px - 1, 66, 1, 16, l).rect(px + 3, 66, 1, 16, l);
  p.rect(x + 4, 74, 20, 2, m).rect(x + 4, 74, 20, 1, h).rect(x + 4, 76, 20, 1, l);
  // chậu nhựa ở ngăn dưới
  p.rect(x + 8, 69, 12, 4, MAU.xanhDuong[2]).rect(x + 7, 68, 14, 1, MAU.xanhDuong[3]).rect(x + 9, 73, 10, 1, MAU.xanhDuong[0]).rect(x + 17, 69, 2, 4, MAU.xanhDuong[1]);
  p.box(x - 1, 63, 30, 5, MAU.go);
  // nồi cơm điện
  const [rl, rd, rm, rh] = MAU.do;
  const [nl, nd, nm, nh] = MAU.nhua;
  p.rect(x + 3, 54, 13, 8, rm).rect(x + 3, 54, 2, 8, rh).rect(x + 14, 54, 2, 8, rd).rect(x + 2, 55, 1, 6, rl).rect(x + 16, 55, 1, 6, rl).rect(x + 3, 62, 13, 1, rl);
  p.rect(x + 3, 51, 13, 3, nm).rect(x + 4, 50, 11, 1, nh).rect(x + 4, 51, 4, 1, nh).rect(x + 4, 49, 11, 1, nl).rect(x + 2, 51, 1, 3, nl).rect(x + 16, 51, 1, 3, nl).rect(x + 3, 53, 13, 1, nd);
  p.rect(x + 8, 47, 3, 2, nl).rect(x + 7, 57, 5, 4, nm).rect(x + 7, 60, 5, 1, nd).rect(x + 9, 58, 1, 1, '#f08a3a');
  // phích nước
  const [bl, bd, bm, bh] = MAU.vang;
  p.rect(x + 20, 50, 6, 12, bm).rect(x + 20, 50, 1, 12, bh).rect(x + 25, 50, 1, 12, bd).rect(x + 19, 50, 1, 12, bl).rect(x + 26, 50, 1, 12, bl).rect(x + 20, 62, 6, 1, bl);
  p.rect(x + 21, 47, 4, 3, nm).rect(x + 21, 46, 4, 1, nl).rect(x + 20, 47, 1, 3, nl).rect(x + 25, 47, 1, 3, nl);
  p.rect(x + 20, 52, 6, 1, rm).rect(x + 20, 59, 6, 1, rm).rect(x + 21, 54, 1, 3, nh).rect(x + 23, 55, 1, 2, nh);
}

function calendar(p, x, y) {
  p.px(x + 5, y - 2, MAU.sat[0]).px(x + 5, y - 1, MAU.sat[0]);
  p.rect(x, y, 11, 15, MAU.vai[3]).rect(x, y, 11, 4, MAU.do[2]).rect(x, y, 11, 1, MAU.do[3]).frame(x - 1, y - 1, 13, 17, MAU.do[0]);
  p.rect(x + 3, y + 6, 2, 1, MAU.do[1]).rect(x + 4, y + 6, 1, 5, MAU.do[1]).rect(x + 6, y + 6, 2, 5, MAU.do[1]).px(x + 6, y + 8, MAU.vai[3]);
  p.rect(x + 2, y + 13, 7, 1, MAU.vai[1]);
}

/** Dây phơi trong phòng với áo thun và khăn. */
function clothesLine(p, x, y) {
  p.line(x, y, x + 14, y + 2, MAU.sat[1]).line(x + 14, y + 2, x + 29, y, MAU.sat[1]);
  const [l, d, m, h] = MAU.xanhDuong;
  p.grid(x + 1, y + 1, [
    '..kkkk.kkkk..',
    '.khmmkkkmmdk.',
    'khhmmmmmmmddk',
    'khmmmmmmmmddk',
    'kkkhmmmmmdkkk',
    '..khmmmmmdk..',
    '..khmmmmmdk..',
    '..khmmmmmdk..',
    '..khmmmmmdk..',
    '..kmmmmmddk..',
    '..kdddddddk..',
    '...kkkkkkk...',
  ], { k: l, d, m, h });
  const [vl, vd, vm, vh] = MAU.vang;
  p.rect(x + 17, y + 2, 8, 14, vm).rect(x + 17, y + 2, 2, 14, vh).rect(x + 24, y + 2, 1, 14, vd).frame(x + 16, y + 1, 10, 16, vl);
  p.rect(x + 17, y + 12, 8, 1, MAU.vai[3]).rect(x + 17, y + 14, 8, 1, MAU.vai[3]);
}

function stool(p, x, y) {
  const [l, d, m, h] = MAU.do;
  shadow(p, x - 1, y + 12, 13);
  p.rect(x + 1, y + 3, 2, 9, m).rect(x + 8, y + 3, 2, 9, d).rect(x, y + 3, 1, 9, l).rect(x + 3, y + 5, 1, 7, l).rect(x + 7, y + 5, 1, 7, l).rect(x + 10, y + 3, 1, 9, l);
  p.rect(x + 3, y + 7, 5, 1, d).rect(x + 1, y + 12, 2, 1, l).rect(x + 8, y + 12, 2, 1, l);
  p.rect(x, y, 11, 3, m).rect(x, y, 11, 1, h).rect(x, y + 3, 11, 1, l).rect(x, y - 1, 11, 1, l).rect(x - 1, y, 1, 3, l).rect(x + 11, y, 1, 3, l).rect(x + 4, y + 1, 3, 1, d);
}

export function smallRoomT1() {
  const p = shellT1(UNIT, 11);
  tubeLight(p, 27, 6);
  clothesLine(p, 4, 17);
  calendar(p, 40, 21);
  barredWindow(p, 59, 14);
  cookingTable(p, 5);
  ironBed(p, 43);
  stool(p, 34, 71);
  return p;
}

/** Ô chưa xây: khung bê tông thô, gạch chờ, vài bao xi măng. */
export function emptySlot() {
  const p = new Pic(UNIT, ROOM_H);
  const [l, d, m, h] = MAU.xiMang;
  p.rect(0, 0, UNIT, ROOM_H, d).rect(0, 0, UNIT, 4, l);
  for (let y = 4, r = 0; y < FLOOR_Y; y += 7, r++) {
    p.rect(0, y, UNIT, 1, l);
    for (let x = r % 2 ? 9 : 2; x < UNIT; x += 14) p.rect(x, y, 1, 7, l);
  }
  p.rect(0, FLOOR_Y, UNIT, 14, m).rect(0, FLOOR_Y, UNIT, 1, l).rect(4, 80, 30, 1, d).rect(52, 84, 26, 1, d);
  p.rect(0, 0, 2, ROOM_H, l).rect(UNIT - 2, 0, 2, ROOM_H, l);
  for (const [x, y] of [[62, 74], [74, 74], [68, 68]]) {
    p.box(x, y, 14, 7, MAU.nhua).rect(x + 4, y + 2, 6, 2, MAU.xanhDuong[2]);
  }
  for (const [x, y] of [[14, 76], [22, 76], [18, 72], [30, 76]]) p.box(x, y, 9, 5, MAU.gach);
  return p;
}
