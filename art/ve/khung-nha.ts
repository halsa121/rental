import { IRON, PAPER, SHADE, UMBER, basin, lift, line, shadow, tap, tee, tubeLight, wash, type Five } from './do-dac';
import { CAP, DEPTH, OLD, PLAIN, ROOM_H, WALL, glazed, openFrame, shell, wetFloor, type Look } from './phong';
import { finePx, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Px } from './px';
import { R } from './ramps';
import { plant } from './noi-that';

/**
 * Khung toà nhà dùng chung cho mọi kiểu sàn: trục cầu thang và ô tiện ích đầu tầng 6 ô, dãy phòng 54 ô, hành lang trước 2 ô.
 * Nhìn chếch từ trên giống các phòng. Kích thước phải khớp `src/game/layout.ts` (có test).
 */
export const BAY_W = 96, ROOMS_W = 864, HOUSE_W = BAY_W + ROOMS_W, LANE_H = 32, SLAB_H = 10;
/** Vế thang rộng 40, đi thẳng từ ô tiện ích lên hành lang tầng trên. */
export const STAIR_W = 40, STAIR_H = 160;

const CEMENT: Five = [0xe4ddd0, 0xd3cabb, 0xbfb5a6, 0x9d9386, 0x776d63];
const STEEL: Five = [0xb9d2d8, 0x8fb2bd, 0x6a919f, 0x4d717f, 0x37535f];
const edge = mixHex(CAP[4], UMBER, 0.4);

/** Thanh sắt tròn, sáng ở nửa trên hoặc nửa trái. */
const bar = (px: Px, x: number, y: number, w: number, h: number, c: Five = STEEL): void => px.slab(x, y, w, h, Math.min(w, h) / 2, (i, j) => ((w < h ? i < x + w * 0.45 : j < y + h * 0.45) ? c[0] : c[2]), undefined, 1, true);

/** Mặt trước của tấm sàn: gờ sáng, dải sơn, vệt nước bẩn. */
function slabFace(px: Px, w: number, y: number): void {
  px.rect(0, y, w, SLAB_H, (x, j) => {
    const v = j - y;
    if (v < 1.5) return CAP[0];
    if (v > SLAB_H - 1.5) return CAP[3];
    const drip = smoothNoise(x / 5, 3, 12) > 0.72 && v < 3 + smoothNoise(x / 2, 7, 4) * 6;
    return drip ? mixHex(CAP[1], 0xa88a58, 0.22) : v < 2 ? CAP[2] : CAP[1];
  });
  px.rect(0, y, w, 0.5, edge); px.rect(0, y + SLAB_H - 0.5, w, 0.5, edge);
  px.rect(0, y, 0.5, SLAB_H, edge); px.rect(w - 0.5, y, 0.5, SLAB_H, edge);
}

/** Hành lang trước (32) và mặt tấm sàn (10), dài hết bề ngang toà nhà. */
export function corridor(): Px {
  const px = finePx(HOUSE_W, LANE_H + SLAB_H);
  px.polyFine([[0, 0], [HOUSE_W, 0], [HOUSE_W, LANE_H], [0, LANE_H]], (x, y) => {
    const col = Math.floor(x / 16), row = Math.floor(y / 16), a = x - col * 16, b = y - row * 16;
    if (a < 0.5 || b < 0.5) return 0xb39a80;
    const c = wash([0xeedcc0, 0xe4cfae, 0xd6bf9c], 0.1 + hash2(col, row, 14) * 0.7);
    return mixHex(a < 1 || b < 1 ? lift(c, 0.35) : c, SHADE, y < 2 ? 0.16 : y < 4 ? 0.07 : 0);
  });
  px.rect(0, 0, 0.5, LANE_H, edge); px.rect(HOUSE_W - 0.5, 0, 0.5, LANE_H, edge);
  slabFace(px, HOUSE_W, LANE_H);
  return px;
}

/** Lan can hành lang, vẽ đè lên người đi phía sau. Chừa lối cho cầu thang từ tầng dưới lên. */
export const RAIL_H = 17;
export function railing(from = STAIR_W + 4, w = HOUSE_W): Px {
  const px = finePx(w, RAIL_H);
  for (const [a, b] of [[0, 3], [from, w]] as const) {
    px.part(line(STEEL), (p) => { for (let x = a + 4; x < b - 1; x += 12) bar(p, x, 2, 1, RAIL_H - 5); if (b - a > 8) { bar(p, a, RAIL_H - 4, b - a, 1.4); } });
    if (b - a > 8) for (let x = a; x < b; x += 96) px.part(line(STEEL), (p) => bar(p, Math.min(x, b - 2.5), 0.5, 2.5, RAIL_H - 1));
    px.part(line(STEEL), (p) => bar(p, a, 0.5, b - a, 2.2));
  }
  return px;
}

/** Vế thang nhìn thẳng: mặt bậc sáng, cổ bậc sẫm, tay vịn hai bên. Đỉnh hình là hành lang tầng trên. */
export function stairs(): Px {
  const px = finePx(STAIR_W, STAIR_H), left = 3, right = STAIR_W - 3, step = 8, n = Math.floor((STAIR_H - 4) / step);
  px.tintPoly([[left - 2, STAIR_H - 4], [right + 2, STAIR_H - 4], [right + 2, STAIR_H], [left + 1, STAIR_H]], SHADE, 0.3);
  px.part(edge, (p) => {
    for (let i = 0; i < n; i++) {
      const y = STAIR_H - 3 - (i + 1) * step, far = i / n;
      p.rect(left, y, right - left, step, (x, j) => {
        const v = j - y, side = Math.min(x - left, right - x);
        const c: Hex = v < 0.5 ? CEMENT[0] : v < 4 ? CEMENT[1] : v < 4.5 ? CEMENT[4] : hash2(Math.floor(x / 3), i, 7) > 0.86 ? CEMENT[2] : mixHex(CEMENT[2], CEMENT[3], 0.55);
        return mixHex(c, SHADE, (side < 2.5 ? 0.12 : 0) + (x > right - 5 ? 0.06 : 0) + far * 0.06);
      });
    }
  });
  for (const x of [left - 1.5, right - 1]) {
    px.part(line(STEEL), (p) => { for (let i = 0; i <= 4; i++) bar(p, x + 0.4, 1 + (i * (STAIR_H - 22)) / 4, 1.6, 17); });
    px.part(line(STEEL), (p) => bar(p, x, 0.5, 2.5, STAIR_H - 20));
  }
  return px;
}

/** Ô đầu tầng để trống: ba mặt tường, bóng của cầu thang đổ bên trái. */
export function bay(look: Look): Px {
  const px = finePx(BAY_W, ROOM_H);
  shell(px, BAY_W, look);
  px.tintPoly([[3, 3], [STAIR_W + 8, 3], [STAIR_W + 8, WALL + 74], [3, WALL + 74]], SHADE, 0.16);
  return px;
}

/** Khoảng mở ra trời sau lô gia, có lan can thấp. */
export function opening(px: Px, x: number, y: number, w: number, h: number): void {
  px.part(edge, (p) => p.slab(x, y, w, h, 1, (i, j) => {
    const rim = Math.min(i - x, x + w - i, j - y, y + h - j);
    if (rim < 2) return i < x + 2 || j < y + 2 ? CAP[3] : CAP[0];
    const far = y + h * 0.62 - smoothNoise(i / 7, 2, 5) * 9;
    if (j > far + 5) return R.leafCool[smoothNoise(i / 3, j / 3, 6) > 0.55 ? 1 : 2] as Hex;
    if (j > far) return R.leafCool[0];
    return j < y + h * 0.35 ? 0xa9d8ea : 0xc9e8ee;
  }, undefined, 1, true));
  for (let i = x + 4; i < x + w - 2; i += 4) px.rect(i, y + h - 12, 0.8, 10, IRON[2]);
  bar(px, x + 2, y + h - 13, w - 4, 1.4, IRON);
}

/** Bệ giặt tay xây xi măng ốp gạch, hai hộc nước. */
export function washBlock(px: Px, x: number, base: number, w: number): void {
  const h = 13, d = 11, top = base - h, mid = x + w / 2;
  shadow(px, mid, base - 0.5, w / 2 + 1, 2.4, 0.4);
  px.part(line(CEMENT), (p) => p.slab(x, top - d, w, h + d, 1.4, (i, j) => (j < top ? (j < top - d + 1 ? PAPER : CEMENT[0]) : j < top + 1.4 ? CEMENT[1] : j > base - 2 ? CEMENT[3] : glazed(i - x + 1, base - j)), undefined, 1, true));
  for (const a of [x + 2.5, mid + 1]) {
    const e = a + w / 2 - 3.5;
    px.part(CEMENT[3], (p) => p.slab(a, top - d + 2.4, e - a, d - 4.4, 1.4, (_, j) => (j < top - d + 4 ? 0x6d97a8 : j < top - 5 ? 0x8fc0cf : 0xb4dbe3), undefined, 1, true));
    px.rect(a + 2, top - 5.4, 4, 0.5, PAPER);
  }
}

/** Khu giặt phơi chung cấp 1: nền xi măng ướt, bệ giặt tay hai vòi, chậu nhựa, dây kẽm phơi lộ thiên. */
export function laundryLevel1(): Px {
  const px = bay(OLD), x0 = STAIR_W + 10, x1 = BAY_W - 3;
  opening(px, x0 + 1, 9, x1 - x0 - 5, 36);
  px.polyFine([[x0, WALL], [x1, WALL], [x1, ROOM_H - 14], [x0, ROOM_H - 14]], (x, y) => mixHex(wetFloor(x - x0, y - WALL), SHADE, y < WALL + 3 ? 0.2 : 0));
  px.part(0x7d6a58, (p) => p.rect(x0, ROOM_H - 14, x1 - x0, 2.5, (_, y) => (y < ROOM_H - 13 ? PAPER : 0xdcc9a8)));
  // Rãnh thoát nước.
  px.part(CEMENT[4], (p) => p.slab(x0 + 6, ROOM_H - 21, 26, 4, 0.8, (i) => ((i - x0) % 3 < 1.2 ? 0x5f6a70 : CEMENT[2]), undefined, 1, true));
  px.tintEllipse(x0 + 26, WALL + 52, 11, 4, PAPER, 0.22);
  // Hai dây kẽm căng ngang ô trống.
  for (const [y, sag] of [[15, 2.2], [31, 1.6]] as const) px.curve([[x0 - 1, y], [(x0 + x1) / 2, y + sag * 1.6], [x1, y]], 0x6f7f87, 0.5);
  tee(px, x0 + 11, 16.5, R.blue, 0.8);
  px.part(line(R.pinkCloth), (p) => p.polyFine(roundCorners([[x0 + 20, 17], [x0 + 30, 16.6], [x0 + 30.4, 30], [x0 + 20.2, 30.4]], 0.8), (i, j) => (j > 26 && j < 27.4 ? PAPER : i < x0 + 21.4 ? lift(R.pinkCloth[0], 0.3) : i > x0 + 28.6 ? R.pinkCloth[2] : R.pinkCloth[0])));
  for (const x of [x0 + 8, x0 + 13.6, x0 + 21, x0 + 29]) px.slab(x, 15.6, 1.1, 2.6, 0.5, R.gold[1]);
  tap(px, x0 + 12, WALL - 20); tap(px, x0 + 31, WALL - 20);
  washBlock(px, x0 + 2, WALL + 19, x1 - x0 - 4);
  basin(px, x0 + 13, WALL + 38, R.red, true); basin(px, x0 + 29, WALL + 58, R.blue, false);
  openFrame(px, BAY_W);
  return px;
}

/** Sảnh ban công thư giãn của sàn 2 phòng: ghế gỗ, cây xanh, kệ nhận bưu kiện. */
export function lounge(): Px {
  const px = bay({ ...PLAIN, floor: 'gach-tau', lower: null }), x0 = STAIR_W + 10, x1 = BAY_W - 3, wood = R.wood;
  opening(px, x0 + 1, 9, x1 - x0 - 5, 42);
  tubeLight(px, 14, 6, 22);
  // Kệ bưu kiện áp tường phải.
  const sx = x1 - 15, foot = WALL + 20;
  shadow(px, sx + 7, foot, 9, 2, 0.4);
  px.part(line(wood), (p) => p.slab(sx, foot - 34, 14, 34, 1, (i, j) => { const v = (j - foot + 34) % 11; return i < sx + 1.4 || i > sx + 12.6 || v < 1.6 ? wood[i < sx + 1.4 ? 0 : 1] : v < 3 ? wood[4] : 0x9a6a44; }, undefined, 1, true));
  for (const [dx, dy, w, h, c] of [[2, -24, 6, 6, R.woodPale], [8.6, -24, 3.6, 4.4, R.blue], [3, -13, 8, 6.6, R.woodPale], [2.4, -2, 5, 5, R.red], [8, -2, 4.4, 6.6, R.woodPale]] as const) px.part(line(c), (p) => p.slab(sx + dx, foot + dy - h, w, h, 0.6, (i) => (i < sx + dx + 1.2 ? c[0] : Math.abs(i - sx - dx - w / 2) < 0.8 ? c[2] : c[1]), undefined, 1, true));
  plant(px, x0 + 8, WALL + 17, 1.15, 0xf9b6c4); plant(px, x0 + 22, WALL + 10, 0.8);
  // Ghế băng gỗ.
  const bx = x0 + 6, by = WALL + 56, w = 32;
  shadow(px, bx + w / 2, by, w / 2 + 2, 3, 0.42);
  px.part(line(wood), (p) => { for (const x of [bx + 1.5, bx + w - 4]) p.slab(x, by - 9, 2.5, 9, 0.6, wood[3]); for (let k = 0; k < 2; k++) p.slab(bx, by - 25 + k * 5, w, 4, 1, (_, j) => (j < by - 24 + k * 5 ? wood[0] : wood[1]), undefined, 1, true); p.slab(bx - 1, by - 14, w + 2, 7, 1.2, (_, j) => (j < by - 13 ? lift(wood[0], 0.3) : j < by - 9.4 ? wood[0] : wood[2]), undefined, 1, true); });
  px.part(line(R.flame), (p) => p.slab(bx + 3, by - 20, 9, 8, 2, (i, j) => (i < bx + 5 || j < by - 18.6 ? R.flame[0] : R.flame[1]), undefined, 1, true));
  plant(px, x1 - 9, WALL + 82, 0.95, 0xfbd98a);
  openFrame(px, BAY_W);
  return px;
}

const GARAGE: Look = { floor: 'xi-mang', upper: [0xf3ead6, 0xe9dcc1, 0xd9c9aa, 0xb8a585, 0x8e7c61], lower: [0xb9d3dc, 0x9fc1cd, 0x86acba, 0x668d9c, 0x4a6c7a], worn: true };

/** Chân cầu thang ở tầng trệt: bàn bảo vệ, bảng nội quy, bình chữa cháy. */
export function groundBay(): Px {
  const px = bay(GARAGE), x0 = STAIR_W + 12, wood = R.wood;
  tubeLight(px, x0 + 4, 7, 26);
  px.part(line(wood), (p) => p.slab(x0, 16, 26, 20, 1, (i, j) => (Math.min(i - x0, x0 + 26 - i, j - 16, 36 - j) < 1.6 ? wood[j < 18 ? 0 : 2] : 0xfaf1dd), undefined, 1, true));
  px.rect(x0 + 6, 19, 14, 1.5, R.red[1]); for (let i = 0; i < 4; i++) px.rect(x0 + 4, 22.6 + i * 2.8, 18 - ((i * 5) % 7), 0.8, 0xa9a196);
  px.part(line(R.red), (p) => { p.slab(x0 + 32, 44, 5, 13, 2, (i) => (i < x0 + 33.4 ? R.red[0] : i > x0 + 35.4 ? R.red[2] : R.red[1]), undefined, 1, true); p.slab(x0 + 33.4, 41, 2.4, 3, 0.6, R.metal[3]); }); px.slab(x0 + 33, 48, 3, 3.6, 0.4, PAPER);
  // Bàn và ghế nhựa của bác bảo vệ.
  const bx = x0 + 3, by = WALL + 40;
  shadow(px, bx + 15, by, 18, 3, 0.42);
  px.part(line(wood), (p) => { for (const x of [bx + 1, bx + 26]) p.slab(x, by - 12, 2.4, 12, 0.6, wood[2]); p.slab(bx, by - 22, 30, 12, 1.2, (_, j) => (j < by - 21 ? lift(wood[0], 0.3) : j < by - 13 ? wood[0] : wood[2]), undefined, 1, true); });
  px.part(line(R.blue), (p) => p.slab(bx + 4, by - 21, 9, 6.4, 0.6, (i) => (Math.abs(i - bx - 8.5) < 0.4 ? R.blue[3] : PAPER), undefined, 1, true)); px.part(line(R.leafCool), (p) => { p.slab(bx + 19, by - 25.5, 5, 7, 1.6, R.leafCool[1]); p.slab(bx + 20.4, by - 27, 2.2, 2, 0.6, R.leafCool[3]); });
  openFrame(px, BAY_W);
  return px;
}

/** Tầng trệt: gian để xe có cột, vạch ô xe, bảng đồng hồ điện và máy bơm. */
export function garage(): Px {
  const px = finePx(ROOMS_W, ROOM_H);
  shell(px, ROOMS_W, GARAGE);
  for (let x = 40; x < ROOMS_W - 40; x += 116) tubeLight(px, x + 26, 7, 38);
  // Bảng đồng hồ điện, mỗi phòng một cái.
  px.part(line(R.metal), (p) => p.slab(18, 16, 58, 30, 1.4, (i, j) => (Math.min(i - 18, 76 - i, j - 16, 46 - j) < 1.4 ? R.metal[i < 20 || j < 18 ? 0 : 2] : R.metal[1]), undefined, 1, true));
  for (let k = 0; k < 8; k++) { const x = 26 + (k % 4) * 14, y = 24 + Math.floor(k / 4) * 13; px.part(R.metal[4], (p) => p.ellipse(x, y, 4.4, 4.4, PAPER)); px.ellipse(x, y + 1.8, 2, 1, R.red[1]); px.line(x, y, x + 1.6, y - 2, UMBER, 0.5); px.curve([[x, y + 4.6], [x, y + 6.4]], 0x5a6470, 0.5); }
  // Bồn nước ngầm và máy bơm.
  const mx = ROOMS_W - 44, my = WALL + 16;
  shadow(px, mx + 14, my, 19, 3, 0.42);
  px.part(line(R.leafCool), (p) => { p.slab(mx, my - 12, 20, 11, 3.6, (i, j) => (j < my - 9.6 ? R.leafCool[0] : (i - mx) % 3 < 0.8 ? R.leafCool[3] : R.leafCool[1]), undefined, 1, true); p.slab(mx + 19, my - 10, 7, 9, 1.6, R.steelBlue[1]); p.slab(mx + 3, my - 2, 20, 2.4, 0.6, R.metal[3]); });
  px.part(line(R.metal), (p) => { bar(p, mx + 22, 8, 2.2, 53); bar(p, mx + 22, 22, 22, 2.2); });
  // Vạch chia ô xe.
  for (let x = 116; x < ROOMS_W - 60; x += 58) px.tintPoly([[x, WALL + 30], [x + 2, WALL + 30], [x + 2, WALL + 88], [x, WALL + 88]], PAPER, 0.55);
  px.tintPoly([[116, WALL + 29], [ROOMS_W - 60, WALL + 29], [ROOMS_W - 60, WALL + 31], [116, WALL + 31]], PAPER, 0.55);
  // Cột nhà, chân ở mép trước.
  openFrame(px, ROOMS_W);
  return px;
}
/** Cột bê tông đứng trước gian để xe. */
export function column(): Px {
  const px = finePx(14, ROOM_H);
  px.part(edge, (p) => { p.rect(2, 0.5, 10, ROOM_H - 1, (x) => (x < 3.5 ? CAP[0] : x > 9.6 ? CAP[3] : x > 8 ? CAP[2] : CAP[1])); p.rect(1, ROOM_H - 16, 12, 15.5, (x, y) => (Math.floor((x + y) / 5) % 2 ? R.gold[1] : 0x5b5450)); });
  return px;
}

/** Sân thượng: mặt sàn, tường chắn sau, bồn nước, giàn mái tôn. Đáy hình là trần của tầng ở trên cùng. */
export const ROOF_W = HOUSE_W + 12, ROOF_TOP = 96, ROOF_H = ROOF_TOP + 40 + SLAB_H;
export function roof(): Px {
  const px = finePx(ROOF_W, ROOF_H), y0 = ROOF_TOP, floor = 40, tin = R.roofTile;
  // Tường chắn phía sau.
  px.part(edge, (p) => p.rect(0.5, y0 - 18, ROOF_W - 1, 18, (x, y) => (y < y0 - 16.5 ? CAP[0] : y < y0 - 15 ? CAP[2] : y > y0 - 2 ? CAP[3] : wash([CAP[1], CAP[2]], 0.1 + smoothNoise(x / 14, y / 8, 3) * 0.7))));
  px.rect(0.5, y0, ROOF_W - 1, floor, (x, y) => {
    const v = y - y0, seam = Math.abs(((x + 0.25) % 48) - 47.5) < 0.5 || Math.abs(v - 20) < 0.3;
    return mixHex(seam ? CEMENT[3] : wash([CEMENT[0], CEMENT[1], CEMENT[2]], smoothNoise(x / 19, v / 9, 21)), SHADE, v < 3 ? 0.16 : 0);
  });
  for (const x of [0, ROOF_W - 5]) px.part(edge, (p) => p.rect(x + 0.5, y0 - 18, 4, 18 + floor, (i) => (i < x + 2 ? CAP[0] : CAP[2])));
  const at = (dx: number, draw: () => void) => px.at(dx, 0, draw);
  // Bồn nước inox trên chân sắt.
  at(70, () => {
    const foot = y0 + 16;
    shadow(px, 30, foot, 34, 5, 0.4);
    px.part(line(STEEL), (p) => { for (const x of [4, 28, 53]) bar(p, x, foot - 26, 2.4, 26); for (const [a, b] of [[5, 29], [29, 54]] as const) { p.line(a, foot - 24, b, foot - 3, STEEL[2], 1); p.line(b, foot - 24, a, foot - 3, STEEL[2], 1); } bar(p, 0, foot - 28, 60, 3); });
    px.part(line(R.metal), (p) => { p.slab(0, foot - 60, 60, 33, 8, (i, j) => { const u = (j - foot + 60) / 33, rib = Math.abs(((i + 1) % 14) - 1) < 0.7; return rib ? R.metal[2] : u < 0.1 ? R.metal[0] : u < 0.3 ? PAPER : u < 0.62 ? R.metal[0] : u < 0.84 ? R.metal[1] : R.metal[2]; }, undefined, 1, true); p.slab(25, foot - 65, 11, 6, 1.6, R.metal[1]); });
  });
  // Ăng ten.
  at(168, () => { px.part(line(R.metal), (p) => { bar(p, 0, y0 - 62, 1.6, 62 + 6); for (const [k, w] of [[0, 22], [6, 18], [12, 14]] as const) bar(p, 0.8 - w / 2, y0 - 60 + k, w, 1); }); });
  // Dây phơi trên sân thượng.
  at(190, () => {
    const foot = y0 + 24;
    px.part(line(STEEL), (p) => { for (const x of [0, 96]) { bar(p, x, foot - 38, 2, 38); bar(p, x - 5, foot - 36, 12, 1.6); } });
    px.curve([[1, foot - 34], [48, foot - 29], [97, foot - 34]], 0x6f7f87, 0.5);
    for (const [x, c, w, h] of [[10, R.red, 11, 13], [27, R.wallWhite, 15, 18], [48, R.leafCool, 11, 13], [66, R.gold, 13, 17]] as const) { px.part(line(c), (p) => p.polyFine(roundCorners([[x, foot - 31.4], [x + w, foot - 31], [x + w + 0.6, foot - 31 + h], [x - 0.4, foot - 31.4 + h]], 0.8), (i, j) => (i < x + 1.6 ? lift(c[0], 0.4) : i > x + w - 1.6 ? c[2] : j > foot - 34 + h ? c[1] : c[0]))); }
  });
  // Giàn mái tôn che nửa phải.
  const gx = 330, gw = ROOF_W - 372, foot = y0 + 32;
  px.tintPoly([[gx, y0 + 4], [gx + gw, y0 + 4], [gx + gw + 8, foot + 4], [gx + 8, foot + 4]], SHADE, 0.2);
  px.part(line(STEEL), (p) => { for (let k = 0; k <= 8; k++) bar(p, gx + 8 + (k * (gw - 18)) / 8, y0 - 44, 2.6, foot - y0 + 44); });
  for (let k = 0; k * 50 < gw - 30; k++) plant(px, gx + 26 + k * 50, y0 + 14, 1, [0xf9b6c4, 0xfbd98a, 0xf28a6a][k % 3]);
  px.part(line(tin), (p) => p.polyFine([[gx + 6, y0 - 88], [gx + gw - 6, y0 - 88], [gx + gw + 4, y0 - 40], [gx - 4, y0 - 40]], (x, y) => { const u = (y - y0 + 88) / 48, w = (((x - gx) % 6) + 6) % 6; return y > y0 - 42 ? tin[3] : w < 1 ? tin[0] : w > 4.4 ? tin[2] : mixHex(tin[1], smoothNoise(x / 17, y / 9, 8) > 0.62 ? 0xa86a4a : tin[1], 0.5 - u * 0.2); }));
  slabFace(px, ROOF_W, y0 + floor);
  return px;
}

/** Ô chưa xây: gạch trần, giàn giáo tre, đống cát và bao xi măng. */
export function emptySlot(w: number): Px {
  const px = finePx(w, ROOM_H), brick = R.brick;
  px.rect(0, 0, w, WALL, (x, y) => { const row = Math.floor(y / 5), u = (((x + (row % 2) * 5) % 10) + 10) % 10, v = y - row * 5; return mixHex(u < 0.8 || v < 0.8 ? 0xcfb79c : mixHex(brick[0], brick[1], hash2(Math.floor((x + (row % 2) * 5) / 10), row, 5)), SHADE, y < 6 ? 0.14 : 0.04); });
  px.rect(0, WALL, w, DEPTH, (x, y) => mixHex(wash([0xcdc2b2, 0xbcb0a0, 0xa99d8e], smoothNoise(x / 13, y / 8, 33)), SHADE, y < WALL + 4 ? 0.2 : 0));
  // Khung bê tông chờ và thanh giàn giáo.
  for (const x of [8, w - 12]) px.part(line(CEMENT), (p) => p.rect(x, 3, 5, WALL - 3, (i) => (i < x + 1.5 ? CEMENT[0] : i > x + 3.6 ? CEMENT[3] : CEMENT[1])));
  const pole = (x: number, y: number, a: number, b: number) => px.part(line(R.woodPale), (p) => bar(p, x, y, a, b, R.woodPale as unknown as Five));
  pole(24, 12, 2.2, WALL + 24); pole(w - 30, 12, 2.2, WALL + 24); pole(16, 28, w - 36, 2.2); pole(16, 56, w - 36, 2.2);
  // Đống cát, xẻng, bao xi măng.
  const base = WALL + 78;
  shadow(px, 34, base, 25, 4, 0.36);
  px.part(line(R.pave), (p) => p.polyFine(roundCorners([[12, base], [24, base - 14], [38, base - 19], [48, base - 10], [58, base]], 3), (x, y) => (smoothNoise(x / 3, y / 2, 6) > 0.62 ? R.pave[2] : x + y < base + 14 ? R.pave[0] : R.pave[1])));
  const bags = w - 30;
  shadow(px, bags + 9, base + 2, 14, 3, 0.38);
  for (const [dx, dy] of [[0, 0], [2, -7], [0, -14]] as const) px.part(line(CEMENT), (p) => p.slab(bags + dx - 2, base + dy - 6, 22, 7.6, 2.4, (x, y) => (y < base + dy - 4.6 ? lift(CEMENT[0], 0.4) : x > bags + dx + 5 && x < bags + dx + 13 && y > base + dy - 4 ? R.blue[0] : CEMENT[0]), undefined, 1, true));
  openFrame(px, w);
  px.rect(0, ROOM_H - 3, w, 3, (_, y) => (y < ROOM_H - 2 ? CEMENT[0] : CEMENT[3]));
  return px;
}


/** Tháp thang máy sát hồi trái: mỗi tầng một đốt, đốt tầng trệt không có hành lang ở đáy. */
export const LIFT_W = 48;
const TOWER: Five = [0xfaf0dc, 0xf0e1c4, 0xdfcba6, 0xb79f7c, 0x8d7758];

/** Thân tháp cao `h`: tường kem, dải kính ở giữa thấy cáp và ray. */
function shaft(px: Px, h: number): void {
  px.rect(0, 0, LIFT_W, h, (x, y) => (x < 1.5 ? TOWER[0] : x > LIFT_W - 4 ? TOWER[2] : smoothNoise(x / 9, y / 12, 21) > 0.7 ? mixHex(TOWER[1], TOWER[2], 0.4) : TOWER[1]));
  px.rect(0, 0, 0.5, h, edge); px.rect(LIFT_W - 0.5, 0, 0.5, h, edge);
}
function shaftGlass(px: Px, y: number, h: number): void {
  px.part(line(STEEL), (p) => p.slab(11, y, 26, h, 1, (i, j) => {
    if (Math.min(i - 11, 37 - i, j - y, y + h - j) < 1.5) return i < 12.5 || j < y + 1.5 ? STEEL[0] : STEEL[2];
    if (Math.abs(i - 24) < 0.4 || (j - y) % 34 < 1) return STEEL[2];
    const u = i + (j - y) * 0.6;
    return u % 46 < 6 ? 0xd9eef2 : u % 46 > 40 ? 0xb5dbe4 : 0x9ccad6;
  }, undefined, 1, true));
}
/** Cửa lùa inox, bảng số tầng và nút gọi; `base` là chân cửa. */
function liftDoor(px: Px, base: number): void {
  const x = 10, w = 28, h = 46, y = base - h;
  px.part(line(STEEL), (p) => p.slab(x - 2.5, y - 2.5, w + 5, h + 2.5, 1, (i, j) => (i < x || j < y ? STEEL[0] : STEEL[2]), undefined, 1, true));
  px.rect(x, y, w, h, (i, j) => (j < y + 2 ? 0x7d8f98 : Math.abs(i - x - w / 2) < 0.5 ? 0x5a6a73 : ((i - x) % (w / 2)) < 1.5 ? 0xf0f4f4 : (i + j * 0.5) % 19 < 3 ? 0xdfe7e9 : 0xbccacf));
  px.part(0x3b444e, (p) => p.slab(x + 7, y - 11, 14, 6.4, 1, 0x4b5560, undefined, 1, true));
  px.polyFine([[x + 10, y - 6.4], [x + 14, y - 6.4], [x + 12, y - 9.4]], () => 0xffb04a); px.rect(x + 16, y - 9, 2, 3, 0xffb04a);
  px.part(line(STEEL), (p) => p.slab(x + w + 3.4, base - 26, 4, 8, 0.8, STEEL[0], undefined, 1, true)); px.speck(x + w + 5.2, base - 23.4, R.red[1]); px.speck(x + w + 5.2, base - 20.6, R.leaf[1]);
  px.tintPoly([[2, base], [LIFT_W - 2, base], [LIFT_W - 2, base + 2.4], [2, base + 2.4]], SHADE, 0.2);
}
export function liftFloor(): Px {
  const px = finePx(LIFT_W, ROOM_H + LANE_H + SLAB_H);
  shaft(px, ROOM_H); shaftGlass(px, 8, ROOM_H - 78); liftDoor(px, ROOM_H);
  // Chiếu nghỉ nối liền hành lang, có lan can phía trước.
  const deck = corridor();
  for (let y = 0; y < deck.ph; y++) for (let x = 0; x < LIFT_W * 2; x++) { const c = deck.data[y * deck.pw + x]; if (c !== undefined) px.data[(y + ROOM_H * 2) * px.pw + x] = c; }
  return px;
}
export function liftGround(): Px {
  const px = finePx(LIFT_W, ROOM_H);
  shaft(px, ROOM_H); shaftGlass(px, 8, ROOM_H - 78); liftDoor(px, ROOM_H);
  return px;
}
/** Lan can chiếu nghỉ. */
export const liftRail = (): Px => railing(0, LIFT_W);
/** Phòng máy trên nóc tháp. */
export function liftTop(): Px {
  const w = LIFT_W + 8, h = 44, px = finePx(w, h);
  px.rect(4, 12, LIFT_W, h - 12, (x, y) => (x < 5.5 ? TOWER[0] : x > w - 8 ? TOWER[2] : y < 15 ? TOWER[2] : TOWER[1]));
  px.rect(4, 12, 0.5, h - 12, edge); px.rect(w - 4.5, 12, 0.5, h - 12, edge);
  px.part(line(CAP), (p) => p.slab(0, 2, w, 11, 1.4, (_, y) => (y < 4 ? PAPER : y < 9 ? CAP[1] : CAP[3]), undefined, 1, true));
  for (let k = 0; k < 4; k++) px.part(line(STEEL), (p) => p.slab(14, 20 + k * 4, 28, 2.6, 0.6, (_, y) => (y < 21.2 + k * 4 ? STEEL[0] : STEEL[2]), undefined, 1, true));
  px.rect(4, h - 1, LIFT_W, 1, TOWER[3]);
  return px;
}
