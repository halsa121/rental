import { IRON, PAPER, PLASTIC, SHADE, UMBER, block, lift, line, shadow, type Five } from './do-dac';
import { plant } from './noi-that';
import { movingBox } from './khu-giat';
import { crib } from './phong-con';
import { finePx, mixHex, roundCorners, type Hex, type Px, type Ramp } from './px';
import { R } from './ramps';
import type { Mover } from './hang-rong';

/** Xe tải nhỏ chở đồ thuê, quay đầu sang phải, và những món đồ thợ khuân trên tay. */

const PAINT: Five = [0x9fd0dd, 0x6fb0c4, 0x4f90a8, 0x3b7087, 0x2b5163];
const W = 118, H = 70, BASE = 65;
/** Mặt sàn thùng xe. */
const BED = BASE - 15;

function wheel(px: Px, x: number, turn: number): void {
  const y = BASE - 7;
  px.part(0x2b2830, (p) => p.ellipse(x, y, 7, 7, 0x4a4751));
  px.ellipse(x, y, 4, 4, R.metal[1]);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + (turn * Math.PI) / 8; px.ellipse(x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5, 0.8, 0.8, R.metal[3]); }
  px.ellipse(x, y, 1.1, 1.1, R.metal[0]);
}
/** Đồ chất trên thùng: tủ, nệm cuộn, thùng các tông, ghế, chậu cây. */
function cargo(px: Px): void {
  const w = R.woodPale as unknown as Five;
  block(px, 9, BED + 1, 17, 4, 28, w, undefined, (i, j) => (Math.abs(i - 17.5) < 0.5 ? w[3] : j > BED - 1 ? w[3] : i < 10.5 ? w[0] : w[1]), 1.2);
  for (const i of [15.6, 18.6]) px.slab(i, BED - 15, 0.9, 4, 0.4, R.gold[2]);
  rolled(px, 27, BED - 24, 11, 25);
  px.blit(movingBox(), 39, BED - 15); px.blit(movingBox(), 54, BED - 15); px.blit(movingBox(), 45, BED - 29);
  plant(px, 66, BED - 14, 0.7);
}
function truck(px: Px, frame: number, loaded: boolean): void {
  const bob = loaded && frame % 2 ? 0.5 : 0, c = PAINT, x1 = 74;
  shadow(px, W / 2 - 1, BASE, 54, 3.6, 0.36);
  px.at(0, 0, () => {
    // Khung gầm
    px.part(0x2f2b33, (p) => p.slab(6, BED + 3, 104, 5, 1, 0x55505c, undefined, 1, true));
    if (loaded) cargo(px);
    // Thành thùng thấp, nhìn thấy đồ bên trên
    px.part(line(c), (p) => p.slab(4, BED - 7 + bob, x1 - 4, 12, 1, (i, j) => (j < BED - 5.6 + bob ? c[0] : j > BED + 2.6 ? c[3] : Math.abs(((i - 4) % 17.5) - 17) < 0.6 ? c[3] : c[1]), undefined, 1, true));
    px.part(line(R.gold), (p) => p.slab(16, BED - 3.4 + bob, 46, 5.4, 0.8, R.gold[0], undefined, 1, true));
    // Ca bin
    px.part(line(c), (p) => p.polyFine(roundCorners([[x1 + 1, BED - 28], [x1 + 24, BED - 28], [x1 + 33, BED - 12], [x1 + 38, BED - 9], [x1 + 38, BED + 6], [x1 + 1, BED + 6]], 2.4), (i, j) => (j < BED - 26 ? lift(c[0], 0.4) : j > BED + 2 ? c[3] : j > BED - 7 && j < BED - 5.6 ? PAPER : i > x1 + 35 ? c[2] : i < x1 + 3 ? c[0] : c[1])));
    px.part(line(c), (p) => p.polyFine(roundCorners([[x1 + 5, BED - 24], [x1 + 22, BED - 24], [x1 + 29, BED - 11.4], [x1 + 5, BED - 11.4]], 1.2), (i, j) => { const u = i + (j - BED) * 0.8 - x1; return u > -1 && u < 4 ? 0xf3fbfd : u > 7 && u < 8.6 ? 0xf3fbfd : 0xb7dbe6; }));
    px.rect(x1 + 17, BED - 24, 1, 13, c[2]); px.rect(x1 + 17.4, BED - 10, 0.5, 13, c[3]);
    px.slab(x1 + 12, BED - 3.6, 4, 1.2, 0.5, c[4]);
    // Đèn, cản trước, gương
    px.part(line(R.gold), (p) => p.ellipse(x1 + 36, BED - 3, 1.7, 2.2, 0xfff3c4)); px.rect(5, BED - 2, 2, 3, R.red[1]);
    px.part(0x3a3640, (p) => { p.slab(x1 + 30, BED + 4.6, 10, 3.6, 1, 0x6d6a78, undefined, 1, true); p.slab(x1 + 28.6, BED - 17, 2, 5, 0.6, 0x55505c); });
  });
  for (const x of [19, 95]) { px.part(0x2f2b33, (p) => p.ellipse(x, BASE - 8, 8.6, 7.6, (_, j) => (j < BASE - 7 ? 0x3d3944 : null))); wheel(px, x, frame); }
}
export const TRUCK: Record<'go' | 'idle' | 'goEmpty' | 'idleEmpty', Mover> = Object.fromEntries(([['go', 4, true], ['idle', 1, true], ['goEmpty', 4, false], ['idleEmpty', 1, false]] as const).map(([pose, frames, loaded]) => [pose, {
  w: W, h: H, foot: [W / 2, BASE], frames, fps: 10, paint: (frame: number) => { const px = finePx(W, H); truck(px, frame, loaded); return px; },
}])) as unknown as Record<'go' | 'idle' | 'goEmpty' | 'idleEmpty', Mover>;

// ───── Đồ bê tay ─────

function rolled(px: Px, x: number, y: number, w: number, h: number): void {
  const c: Ramp = [0xf4ecd8, 0xe4d7bd, 0xc9b798];
  px.part(line([...c, 0xa08d70, 0x75654f]), (p) => p.slab(x, y, w, h, 2.4, (i, j) => (i < x + 1.6 ? 0xfdf8ee : i > x + w - 2 ? c[2]! : Math.floor((j - y) / 5) % 2 ? c[0]! : mixHex(c[1]!, 0x9ccbe8, 0.4)), undefined, 1, true));
  px.part(line(R.blue), (p) => p.ellipse(x + w / 2, y + 1.6, w / 2, 1.9, (i, j) => { const r = Math.hypot((i - x - w / 2) / (w / 2), (j - y - 1.6) / 1.9); return r < 0.3 || (r > 0.55 && r < 0.75) ? 0xc9b798 : 0xfdf8ee; }));
  for (const j of [0.32, 0.72]) px.rect(x + 0.3, y + h * j, w - 0.6, 1, R.red[1]);
}
const small = (w: number, h: number, draw: (px: Px) => void) => (): Px => { const px = finePx(w, h); draw(px); return px; };
/** Tên hình của từng món, khớp với `Load` trong src/game/Walker.ts. */
export const CARRIED: Record<string, () => Px> = {
  'do-nem': small(14, 28, (px) => rolled(px, 1, 1, 12, 26)),
  'do-noi': small(22, 37, (px) => crib(px, 2, 36, 18)),
  // Giường tháo rời: đầu giường và thanh dát buộc lại
  'do-giuong': small(26, 26, (px) => {
    const c = R.woodPale as unknown as Five;
    px.part(line(c), (p) => { p.polyFine(roundCorners([[4, 25], [4, 7], [8, 1.5], [21, 1.5], [25, 7], [25, 25]], 2.4), (i, j) => (j < 4 ? lift(c[0], 0.3) : i > 22 ? c[2] : (i + j * 0.4) % 6 < 1 ? c[1] : c[0])); });
    for (const i of [0, 1, 2]) px.part(line(c), (p) => p.slab(1 + i * 2.2, 9 + i, 2, 16 - i, 0.5, i % 2 ? c[1] : c[0], undefined, 1, true));
    px.rect(1, 17, 24, 1.2, R.red[1]);
  }),
  'do-tu': small(20, 26, (px) => {
    const c = R.woodPale as unknown as Five;
    px.part(line(c), (p) => p.slab(1, 1, 18, 24, 1, (i, j) => (j < 3 ? lift(c[0], 0.35) : (j - 3) % 7.3 < 0.9 ? c[3] : i < 3 ? c[0] : i > 16.5 ? c[2] : c[1]), undefined, 1, true));
    for (const j of [6.4, 13.7, 21]) px.slab(8.4, j, 3.2, 1.2, 0.5, R.gold[2]);
  }),
  // Bàn gấp chân, hai ghế đẩu xếp trên mặt bàn
  'do-ban': small(28, 25, (px) => {
    const c = R.wood as unknown as Five;
    for (const [x, tint] of [[5, R.blue], [15, R.red]] as const) {
      px.part(line(IRON), (p) => { for (const i of [x + 1, x + 6]) p.slab(i, 1, 1.4, 6, 0.4, IRON[1]); });
      px.part(line(tint), (p) => p.slab(x, 6, 8.4, 3, 1, (i) => (i < x + 2 ? lift(tint[0]!, 0.3) : tint[0]!), undefined, 1, true));
    }
    px.part(line(IRON), (p) => { for (const i of [4, 21.6]) p.slab(i, 14, 2.2, 10, 0.6, (u) => (u < i + 1 ? IRON[0] : IRON[2])); });
    px.part(line(c), (p) => p.slab(1, 9.5, 26, 5, 1, (i, j) => (j < 11 ? lift(c[0], 0.3) : j > 13.2 ? c[3] : (i + j) % 7 < 0.8 ? c[2] : c[1]), undefined, 1, true));
  }),
  'do-quat': small(16, 28, (px) => {
    const c = PLASTIC;
    px.part(line(IRON), (p) => { p.slab(7, 13, 2, 11, 0.6, c[1]); p.ellipse(8, 25.4, 5.6, 1.8, IRON[1]); });
    px.part(line(IRON), (p) => p.ellipse(8, 8, 6.8, 6.8, 0xdff0f3)); 
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; px.poly([[8, 8], [8 + Math.cos(a) * 5.4, 8 + Math.sin(a) * 5.4], [8 + Math.cos(a + 0.8) * 5.4, 8 + Math.sin(a + 0.8) * 5.4]], 0x8cc3d4); }
    px.ring(8, 8, 4, 4, 0.5, c[2]); px.ellipse(8, 8, 1.2, 1.2, R.red[1]);
  }),
  // Túi giấy quà và gấu bông, tranh treo cho phòng con
  'do-trang-tri': small(20, 22, (px) => {
    const c: Hex = R.gold[1];
    px.part(line(R.clay), (p) => { p.ellipse(7, 5.6, 3.4, 3.2, (i) => (i < 6 ? R.clay[0] : R.clay[1])); for (const k of [4.4, 9.6]) p.ellipse(k, 3, 1.4, 1.4, R.clay[1]); });
    px.part(line(R.blue), (p) => p.slab(11, 1.5, 6, 10, 0.6, (i) => (i < 12.4 ? lift(R.blue[0], 0.3) : R.blue[0]), undefined, 1, true));
    px.part(mixHex(c, UMBER, 0.55), (p) => p.polyFine([[1.5, 7.5], [18.5, 7.5], [17.5, 21], [2.5, 21]], (i, j) => (j < 9 ? lift(c, 0.5) : i > 15.5 ? mixHex(c, SHADE, 0.2) : Math.hypot(i - 10, j - 14.5) < 2.6 ? PAPER : c)));
  }),
};
