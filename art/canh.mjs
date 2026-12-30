// Cảnh quanh toà nhà. HÌNH TẠM của giai đoạn 1: đúng kích thước và bảng màu, chờ duyệt mẫu phòng rồi vẽ kỹ lại.
import { dice, Pic } from './kit.mjs';
import { INK, MAU } from './bang-mau.mjs';

const [CL, CD, CM, CH] = MAU.xiMang;
const [TL, TD, TM, TH] = MAU.tuong;

export const BUILDING_W = 688;
export const STAIR_W = 64;
export const SHAFT_W = 48;

/** Hành lang trước (12 px) và mép sàn (12 px), dài hết bề ngang toà nhà. */
export function slab() {
  const p = new Pic(BUILDING_W, 24);
  p.rect(0, 0, BUILDING_W, 12, CM).rect(0, 0, BUILDING_W, 1, CL).rect(0, 1, BUILDING_W, 1, CH).rect(0, 10, BUILDING_W, 2, CD);
  for (let x = 23; x < BUILDING_W; x += 24) p.rect(x, 2, 1, 8, CD);
  p.rect(0, 12, BUILDING_W, 12, TM).rect(0, 12, BUILDING_W, 1, CL).rect(0, 13, BUILDING_W, 2, TH).rect(0, 20, BUILDING_W, 2, TD).rect(0, 22, BUILDING_W, 2, CL);
  p.rect(0, 0, 1, 24, INK).rect(BUILDING_W - 1, 0, 1, 24, INK);
  return p;
}

/** Tường sau của buồng cầu thang, có ô thông gió bằng gạch bông. */
export function stairwell() {
  const p = new Pic(STAIR_W, 88);
  p.rect(0, 0, STAIR_W, 88, TD).rect(0, 0, STAIR_W, 3, TL).rect(0, 0, 3, 88, CD).rect(0, 0, 1, 88, INK).rect(STAIR_W - 1, 0, 1, 88, TL);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
    const X = 21 + x * 8, Y = 12 + y * 8;
    p.rect(X, Y, 8, 8, MAU.troi[1]).frame(X, Y, 8, 8, TL).px(X + 1, Y + 1, TL).px(X + 6, Y + 1, TL).px(X + 1, Y + 6, TL).px(X + 6, Y + 6, TL);
    p.rect(X + 3, Y + 1, 2, 6, TM).rect(X + 1, Y + 3, 6, 2, TM);
  }
  return p;
}

/** Hai vế thang nối hành lang tầng này (đáy hình) với tầng trên (đỉnh hình). */
export function stairs() {
  const p = new Pic(STAIR_W, 112);
  const flight = (x0, y0, dir, [l, d, m, h]) => {
    for (let i = 0; i < 8; i++) {
      const x = dir > 0 ? x0 + i * 6 : x0 - i * 6 - 6;
      const y = y0 - (i + 1) * 7;
      p.rect(x, y, 6, 11, d).rect(x, y, 6, 2, h).rect(x, y + 2, 6, 1, m).rect(x, y + 11, 6, 1, l);
      p.rect(dir > 0 ? x : x + 5, y, 1, 7, l);
    }
  };
  const rail = (x0, y0, x1, y1) => {
    p.line(x0, y0, x1, y1, MAU.satXanh[0]).line(x0, y0 + 1, x1, y1 + 1, MAU.satXanh[2]);
    for (let i = 0; i <= 4; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / 4), y = Math.round(y0 + ((y1 - y0) * i) / 4); p.rect(x, y + 2, 1, 14, MAU.satXanh[1]); }
  };
  flight(14, 56, 1, [CL, '#6a6364', CD, CM]);
  rail(16, 34, 60, -14);
  p.rect(1, 56, 14, 5, CD).rect(1, 56, 14, 2, CH).rect(1, 61, 14, 1, CL);
  flight(62, 112, -1, [CL, CD, CM, CH]);
  rail(15, 38, 61, 90);
  return p;
}

/** Chỗ chừa cho thang máy: tạm thời là mảng tường có bảng nội quy và bình chữa cháy. */
export function shaft() {
  const p = new Pic(SHAFT_W, 88);
  p.rect(0, 0, SHAFT_W, 88, TM).rect(0, 0, SHAFT_W, 3, TD).rect(0, 41, SHAFT_W, 47, MAU.vach[2]).rect(0, 41, SHAFT_W, 1, MAU.vach[0]).rect(0, 42, SHAFT_W, 1, MAU.vach[3]).rect(0, 85, SHAFT_W, 3, MAU.gach[0]);
  p.rect(0, 0, 1, 88, TL).rect(SHAFT_W - 1, 0, 1, 88, INK);
  p.box(9, 16, 22, 19, MAU.go).rect(11, 18, 18, 15, MAU.vai[3]).rect(14, 20, 12, 2, MAU.do[2]);
  for (const y of [24, 27, 30]) p.rect(13, y, y === 30 ? 9 : 14, 1, MAU.vai[1]);
  p.rect(37, 52, 6, 15, MAU.do[2]).rect(37, 52, 1, 15, MAU.do[3]).rect(42, 52, 1, 15, MAU.do[1]).frame(36, 51, 8, 17, MAU.do[0]).rect(38, 48, 4, 3, MAU.sat[1]).rect(38, 57, 4, 4, MAU.vai[3]);
  return p;
}

/** Tầng 1: gian để xe, cột bê tông, đồng hồ điện. */
export function ground() {
  const w = BUILDING_W - STAIR_W;
  const p = new Pic(w, 88);
  p.rect(0, 0, w, 88, CD).rect(0, 0, w, 5, CL);
  for (let y = 12, r = 0; y < 88; y += 8, r++) {
    p.rect(0, y, w, 1, '#6a6364');
    for (let x = r % 2 ? 10 : 2; x < w; x += 16) p.rect(x, y, 1, 8, '#6a6364');
  }
  p.rect(0, 84, w, 4, CL);
  for (let x = 0; x < w; x += 124) p.box(x, 0, 10, 88, [CL, CD, CM, CH]);
  p.box(w - 10, 0, 10, 88, [CL, CD, CM, CH]);
  p.box(22, 24, 58, 26, MAU.sat);
  for (let i = 0; i < 6; i++) p.oval(31 + (i % 3) * 20, 31 + Math.floor(i / 3) * 12, 4, 4, MAU.vai[3]).ring(31 + (i % 3) * 20, 31 + Math.floor(i / 3) * 12, 4, MAU.sat[0]).rect(31 + (i % 3) * 20, 29 + Math.floor(i / 3) * 12, 1, 3, MAU.do[2]);
  for (let x = 170; x < w - 40; x += 124) p.rect(x, 6, 34, 3, '#fffbe6').rect(x, 5, 34, 1, MAU.nhua[1]);
  return p;
}

/** Mái: lan can sân thượng, bồn nước, giàn mái tôn. */
export function roof() {
  const w = BUILDING_W + 16;
  const p = new Pic(w, 72);
  // bồn nước inox trên chân sắt
  for (const x of [96, 128]) p.rect(x, 36, 3, 26, MAU.sat[1]);
  p.line(97, 60, 129, 40, MAU.sat[1]).rect(92, 12, 44, 24, MAU.sat[2]).rect(92, 14, 44, 4, MAU.sat[3]).rect(92, 30, 44, 4, MAU.sat[1]).frame(91, 11, 46, 26, MAU.sat[0]);
  for (const x of [102, 114, 126]) p.rect(x, 12, 1, 24, MAU.sat[1]);
  // giàn mái tôn
  const x0 = 200, x1 = w - 24;
  for (let x = x0 + 14; x < x1; x += 82) p.rect(x, 26, 3, 34, MAU.sat[1]);
  for (let i = 0; i < 16; i++) p.rect(x0 - Math.floor(i / 3), 10 + i, x1 - x0 + 2 * Math.floor(i / 3), 1, i < 2 ? MAU.ton[3] : i > 13 ? MAU.ton[0] : MAU.ton[2]);
  for (let x = x0; x < x1; x += 6) p.rect(x, 12, 1, 12, MAU.ton[1]).rect(x + 1, 11, 1, 12, MAU.ton[3]);
  // dây phơi đồ
  p.line(222, 36, 300, 39, MAU.sat[0]).line(300, 39, 378, 36, MAU.sat[0]);
  [[232, 'xanhDuong'], [252, 'hong'], [274, 'vai'], [300, 'vang'], [324, 'do'], [348, 'la']].forEach(([x, m], i) => p.box(x, 38, i % 2 ? 12 : 15, i % 2 ? 17 : 13, MAU[m]));
  // lan can
  p.rect(8, 60, w - 16, 12, TM).rect(8, 60, w - 16, 2, TH).rect(8, 68, w - 16, 2, TD).rect(8, 70, w - 16, 2, CL).rect(8, 59, w - 16, 1, CL).rect(8, 59, 1, 13, INK).rect(w - 9, 59, 1, 13, INK);
  p.rect(9, 48, w - 18, 1, MAU.satXanh[1]);
  for (let x = 14; x < w - 12; x += 8) p.rect(x, 49, 1, 10, MAU.satXanh[1]);
  return p;
}

/** Đất dưới chân khu trọ, ghép ngang được. Cạnh phải là luỹ thừa của 2, nếu không Phaser làm nhoè khi lặp. */
export function soil() {
  const p = new Pic(128, 64);
  p.rect(0, 0, 128, 24, CM).rect(0, 0, 128, 1, CL).rect(0, 1, 128, 1, CH);
  for (const x of [0, 32, 64, 96]) p.rect(x, 2, 1, 20, CD);
  p.rect(0, 11, 128, 1, CD).rect(0, 22, 128, 2, CL);
  const [l, d, m] = MAU.dat;
  p.rect(0, 24, 128, 40, d).rect(0, 24, 128, 3, l);
  const rnd = dice(5);
  for (let i = 0; i < 12; i++) p.rect(4 + Math.floor(rnd() * 112), 30 + Math.floor(rnd() * 30), 3 + Math.floor(rnd() * 5), 2, rnd() < 0.5 ? m : l);
  return p;
}

export function road() {
  const p = soil();
  const [l, d] = MAU.sat;
  p.rect(0, 0, 128, 24, '#4c4a54').rect(0, 0, 128, 1, l).rect(0, 1, 128, 1, d).rect(12, 11, 48, 2, MAU.vai[2]).rect(0, 22, 128, 2, l);
  return p;
}

export function yardWall() {
  const p = new Pic(184, 60);
  p.rect(0, 6, 184, 54, TM).rect(0, 6, 184, 1, TH).rect(0, 40, 184, 20, MAU.vach[2]).rect(0, 40, 184, 1, MAU.vach[0]);
  p.rect(0, 0, 184, 6, MAU.ton[2]).rect(0, 0, 184, 1, MAU.ton[3]).rect(0, 5, 184, 1, MAU.ton[0]);
  for (let x = 24; x < 170; x += 56) for (let i = 0; i < 4; i++) p.box(x + i * 6, 16, 6, 14, [TL, MAU.la[1], MAU.la[2], TH]);
  p.rect(0, 59, 184, 1, CL);
  return p;
}

/** Cổng sắt mở. Tên khu trọ viết bằng chữ trong game, vùng chữ là GATE_SIGN. */
export const GATE_SIGN = { x: 11, y: 5, w: 178, h: 18 };
export function gate() {
  const p = new Pic(200, 104);
  for (const x of [2, 184]) p.box(x, 26, 14, 78, [TL, TD, TM, TH]).box(x - 2, 22, 18, 6, MAU.ton);
  p.box(5, 1, 190, 26, MAU.goDo).rect(8, 4, 184, 20, '#23413c').frame(8, 4, 184, 20, MAU.vang[2]);
  for (let i = 0; i < 6; i++) for (const x of [17 + i * 5, 156 + i * 5]) p.rect(x, 38, 2, 64, MAU.satXanh[2]).px(x, 37, MAU.satXanh[3]);
  for (const y of [46, 72, 96]) p.rect(16, y, 29, 2, MAU.satXanh[1]).rect(155, y, 29, 2, MAU.satXanh[1]);
  return p;
}

export function tree() {
  const p = new Pic(96, 128);
  const [l, d, m, h] = MAU.go;
  p.rect(43, 66, 11, 62, m).rect(43, 66, 3, 62, h).rect(51, 66, 3, 62, d).rect(42, 66, 1, 62, l).rect(54, 66, 1, 62, l).rect(38, 124, 21, 4, d);
  p.line(47, 76, 28, 56, l).line(48, 76, 29, 56, d).line(50, 74, 68, 54, l).line(49, 74, 67, 54, d);
  const [gl, gd, gm, gh] = MAU.la;
  const puffs = [[48, 28, 25, 20], [25, 44, 21, 16], [70, 46, 22, 17], [48, 50, 24, 16]];
  for (const [x, y, rx, ry] of puffs) p.oval(x, y, rx + 1, ry + 1, gl);
  for (const [x, y, rx, ry] of puffs) p.oval(x, y, rx, ry, gd);
  for (const [x, y, rx, ry] of puffs) p.oval(x - 2, y - 3, rx - 4, ry - 4, gm);
  for (const [x, y, rx, ry] of puffs) for (const [ox, oy] of [[-0.45, -0.5], [0.05, -0.6], [-0.2, -0.1], [0.4, -0.2]]) {
    const X = Math.round(x + ox * rx), Y = Math.round(y + oy * ry);
    p.rect(X, Y, 6, 2, gh).rect(X + 1, Y - 1, 3, 1, gh).rect(X + 1, Y + 2, 6, 1, gd);
  }
  return p;
}

export function motorbike(paint = 'do') {
  const p = new Pic(56, 38);
  const [l, d, m, h] = MAU[paint];
  const [sl, sd, sm, sh] = MAU.sat;
  for (const x of [11, 44]) p.oval(x, 28, 8.4, 8.4, INK).oval(x, 28, 5.6, 5.6, sm).oval(x, 28, 4, 4, sd).rect(x - 5, 28, 11, 1, sh).rect(x, 23, 1, 11, sh).oval(x, 28, 1.5, 1.5, sl);
  p.line(44, 28, 38, 8, sl).line(45, 28, 39, 8, sm); // càng trước
  p.rect(18, 24, 18, 6, sd).rect(20, 25, 8, 4, sm).rect(16, 30, 18, 1, sl).rect(4, 30, 16, 3, sh).rect(4, 33, 16, 1, sl); // máy, ống xả
  p.rect(7, 16, 28, 8, m).rect(7, 16, 28, 1, h).rect(10, 22, 24, 2, d).rect(6, 17, 1, 5, l).rect(8, 24, 24, 1, l); // thân
  p.grid(31, 8, ['...mmmmk', '..khmmmk', '..khmmmk', '..khmmdk', '..khmmdk', '..khmmdk', '..khmmdk', '..khmmdk', '..khmmdk', '.khmmddk', '.khmmddk', '.khmmdk.', '.kmmddk.', '.kkkkk..'], { k: l, m, d, h });
  p.rect(38, 17, 13, 3, m).rect(38, 17, 13, 1, h).rect(38, 20, 13, 1, l).rect(51, 18, 1, 3, l); // chắn bùn
  p.rect(6, 12, 24, 4, '#2c2830').rect(7, 11, 22, 1, '#4a4450').rect(5, 13, 1, 3, INK).rect(3, 17, 3, 3, MAU.do[2]); // yên, đèn hậu
  p.rect(35, 4, 7, 5, m).frame(34, 3, 9, 7, l).rect(41, 5, 2, 3, MAU.vang[3]).rect(29, 4, 6, 2, sl).rect(33, 0, 1, 4, sl).rect(31, -1, 4, 3, sm); // đầu xe
  p.rect(24, 31, 1, 5, sl).rect(22, 36, 5, 1, sl);
  return p;
}

/** Xe bánh mì rong. */
export function foodCart() {
  const p = new Pic(64, 84);
  p.rect(31, 14, 2, 26, MAU.sat[1]);
  for (let i = 0; i < 12; i++) {
    const half = 8 + i * 2;
    for (let x = 32 - half; x < 32 + half; x++) p.px(x, 3 + i, Math.floor((x - 32 + 100) / 9) % 2 ? MAU.do[2] : MAU.vai[3]);
  }
  p.rect(2, 15, 60, 2, MAU.do[1]).rect(30, 1, 4, 2, MAU.do[0]);
  p.rect(10, 34, 44, 20, MAU.troi[3]).rect(10, 34, 44, 1, MAU.vai[3]).frame(9, 33, 46, 22, MAU.sat[1]);
  for (let i = 0; i < 5; i++) p.rect(13 + i * 8, 47, 7, 4, MAU.vang[2]).rect(13 + i * 8, 47, 7, 1, MAU.vang[3]).rect(13 + i * 8, 51, 7, 1, MAU.vang[0]);
  p.rect(13, 42, 38, 1, MAU.sat[2]).rect(15, 38, 6, 4, MAU.la[2]).rect(24, 38, 6, 4, MAU.do[3]).rect(33, 38, 6, 4, MAU.hong[3]);
  p.box(6, 55, 52, 16, MAU.xanhDuong).rect(12, 60, 40, 6, MAU.vang[3]);
  for (const x of [16, 48]) p.oval(x, 75, 7.4, 7.4, INK).oval(x, 75, 5, 5, MAU.sat[2]).rect(x - 4, 75, 9, 1, MAU.sat[0]).rect(x, 71, 1, 9, MAU.sat[0]);
  return p;
}

export function pots() {
  const p = new Pic(48, 30);
  [[2, 'do'], [18, 'vang'], [34, 'hong']].forEach(([x, m], i) => {
    p.box(x, 18, 12, 12, MAU.gach).rect(x - 1, 17, 14, 3, MAU.gach[2]).rect(x - 1, 20, 14, 1, MAU.gach[0]);
    p.oval(x + 6, 11, 7, 6, MAU.la[0]).oval(x + 6, 11, 6, 5, MAU.la[2]).rect(x + 2, 8, 4, 2, MAU.la[3]);
    for (const [ox, oy] of [[2, 7], [8, 6], [5, 11], [10, 11]]) if (i !== 1 || oy < 11) p.rect(x + ox, oy, 2, 2, MAU[m][2]).px(x + ox, oy, MAU[m][3]);
  });
  return p;
}

/** Cột điện với mớ dây quen thuộc. Dây chạy sang trái, đặt các cột cách nhau 240 px là nối liền. */
export function pole() {
  const p = new Pic(240, 176);
  const X = 120;
  p.rect(X - 4, 8, 8, 168, CM).rect(X - 4, 8, 2, 168, CH).rect(X + 2, 8, 2, 168, CD).rect(X - 5, 8, 1, 168, CL).rect(X + 4, 8, 1, 168, CL);
  p.box(X - 20, 18, 40, 5, MAU.go).box(X + 6, 36, 13, 18, MAU.sat);
  for (const x of [-17, -6, 4, 14]) p.rect(X + x, 13, 3, 5, MAU.vai[2]).rect(X + x, 13, 3, 1, MAU.sat[0]);
  for (let k = 0; k < 6; k++) for (let x = 0; x < 240; x++) {
    const t = Math.abs(x - X) / 120; // 0 ở cột, 1 ở giữa hai cột
    if (x > X) continue;
    p.px(x, 14 + k * 4 + Math.round((5 + k * 3) * t * (2 - t)), k % 2 ? INK : '#2c2830');
  }
  for (let r = 5; r < 10; r += 2) p.ring(X - 2, 44, r, INK);
  p.rect(X + 4, 60, 26, 2, MAU.sat[1]).rect(X + 24, 62, 10, 4, MAU.sat[2]).rect(X + 25, 66, 8, 2, MAU.vang[3]);
  return p;
}

/** Dãy nhà xa, ghép ngang được. */
export function skyline() {
  const p = new Pic(512, 128);
  const rnd = dice(21);
  for (const [base, c, win] of [[36, '#8fa9b8', '#a9c0c9'], [66, '#6f8da0', '#93adb8']]) {
    for (let x = 0; x < 512;) {
      const w = Math.min(22 + Math.floor(rnd() * 26), 512 - x);
      const y = base + Math.floor(rnd() * 34);
      p.rect(x, y, w, 128 - y, c);
      if (rnd() < 0.5) p.rect(x + 3, y - 6, 8, 6, c); else p.rect(x + w - 6, y - 10, 1, 10, c);
      for (let j = y + 6; j < 124; j += 10) for (let i = x + 4; i < x + w - 5; i += 8) if (rnd() < 0.6) p.rect(i, j, 3, 4, win);
      x += w;
    }
  }
  return p;
}

export function cloud() {
  const p = new Pic(80, 26);
  for (const [x, y, rx, ry] of [[22, 17, 18, 7], [40, 12, 17, 10], [58, 17, 17, 7]]) p.oval(x, y, rx, ry, '#e4eef0');
  for (const [x, y, rx, ry] of [[22, 15, 15, 5], [40, 10, 14, 8], [58, 15, 14, 5]]) p.oval(x - 1, y, rx, ry, '#fbfaf2');
  return p;
}
