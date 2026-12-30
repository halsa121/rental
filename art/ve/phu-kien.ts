import { cloth, tone } from './materials';
import { mixHex, type Hex, type Px } from './px';

/** Đồ đội, đeo thêm trên người. Nét vẽ nón mũ lấy từ repo halsa121/school. */
export type WornId = 'non_la' | 'mu_luoi_trai' | 'mu_vanh' | 'mu_bao_hiem' | 'khau_trang' | 'ba_lo' | 'tui_vai' | 'tui_bao_tu' | 'tap_de' | 'khan_quang';
/** Món đồ, kèm màu nếu muốn khác màu mặc định. */
export type Worn = WornId | readonly [WornId, Hex];
export interface Anchor { headX: number; headY: number; hx: number; neckY: number; hipY: number; back: boolean }
const split = (w: Worn): readonly [WornId, Hex | undefined] => (typeof w === 'string' ? [w, undefined] : w);

/** Phần nằm sau thân người khi nhìn từ phía trước. */
export function wearBehind(px: Px, worn: Worn, { hx, neckY, hipY }: Anchor): void {
  const [id, dye] = split(worn);
  if (id !== 'ba_lo') return;
  const c = cloth(dye ?? 0x4f76a6);
  px.part(c[0] as Hex, (p) => p.poly([[hx - 9, neckY + 1], [hx - 3, neckY], [hx - 3, hipY], [hx - 10, hipY], [hx - 12, hipY - 3], [hx - 12, neckY + 5]], (x, y) => tone(c, x < hx - 10 ? 3 : y < neckY + 4 ? 5 : 4)));
}

export function wearOver(px: Px, worn: Worn, { headX: x, headY: head, hx, neckY, hipY, back }: Anchor): void {
  const [id, dye] = split(worn);
  switch (id) {
    case 'non_la': {
      const c = cloth(dye ?? 0xecd9a6), tip = head - 17;
      px.part(c[0] as Hex, (p) => p.poly([[x, tip], [x + 1, tip], [x + 15, head - 4], [x + 9, head - 2], [x - 9, head - 2], [x - 15, head - 4]], (i, j) => tone(c, 4.8 - ((j - tip) % 3 === 0 ? 1.2 : 0) - (j > head - 4 ? 1.6 : 0) + (i > x + 2 ? 0.4 : 0))));
      if (!back) px.path([[x - 7, head - 1], [x - 6, head + 5], [x, head + 7]], 0xd98aa6);
      break;
    }
    case 'mu_luoi_trai': {
      const c = cloth(dye ?? 0x4a5f86);
      px.part(c[0] as Hex, (p) => {
        p.ellipse(x, head - 5, 9.6, 7, (i, j) => (j > head - 5 ? null : tone(c, 4.4 + (i < x - 3 ? 1 : 0))));
        if (!back) p.rect(x + 1, head - 5, 13, 2, tone(c, 2.6));
      });
      if (!back) px.rect(x + 2, head - 9, 3, 2, 0xf2d98a);
      break;
    }
    case 'mu_vanh': {
      const c = cloth(dye ?? 0xb8a27a);
      px.part(c[0] as Hex, (p) => {
        p.ellipse(x, head - 6, 8.6, 6.4, (i, j) => (j > head - 5 ? null : tone(c, 4.4 + (i < x - 2 ? 0.8 : 0))));
        p.ellipse(x, head - 4, 14, 2.6, (_, j) => tone(c, j > head - 4 ? 2.6 : 5));
      });
      px.rect(x - 8, head - 7, 17, 1, mixHex(c[2] as Hex, 0x7a4a2e, 0.5));
      break;
    }
    case 'mu_bao_hiem': {
      const c = cloth(dye ?? 0xd9584a);
      px.part(c[0] as Hex, (p) => { p.ellipse(x - 0.5, head - 5, 9.4, 7.4, (i, j) => (j > head - 3 ? null : tone(c, 4.6 - (j - head + 12) * 0.22 + (i < x ? 0.7 : 0)))); p.rect(x - 9, head - 3, 19, 2, tone(c, 2.2)); });
      px.rect(x - 4, head - 10, 3, 1, tone(c, 6));
      if (!back) px.path([[x - 6, head], [x - 5, head + 5]], 0x5a4a50);
      break;
    }
    case 'khau_trang':
      if (back) break;
      px.part(0x6d8fae, (p) => p.poly([[x - 3, head + 2], [x + 6, head + 2], [x + 6, head + 5], [x + 3, head + 7], [x - 1, head + 7], [x - 4, head + 4]], dye ?? 0xd6e6f2));
      px.rect(x - 1, head + 4, 6, 1, 0xb4cde0); px.line(x - 7, head + 1, x - 4, head + 3, 0xc2d6e6);
      break;
    case 'ba_lo': {
      const c = cloth(dye ?? 0x4f76a6);
      if (!back) { for (const d of [-4, 4]) px.path([[hx + d, neckY + 1], [hx + d, neckY + 6]], c[2] as Hex, 1); break; }
      px.part(c[0] as Hex, (p) => p.poly([[hx - 3, neckY + 1], [hx + 4, neckY + 1], [hx + 6, neckY + 4], [hx + 6, hipY], [hx - 5, hipY], [hx - 5, neckY + 4]], (i, j) => tone(c, i > hx + 3 ? 3 : j < neckY + 5 ? 5 : 4)));
      px.rect(hx - 3, hipY - 5, 8, 1, c[2] as Hex); px.rect(hx, hipY - 4, 2, 1, 0xe9c46a);
      break;
    }
    case 'tui_vai': {
      const c = cloth(dye ?? 0xa8653f);
      px.path([[hx + (back ? -4 : 4), neckY + 1], [hx - (back ? -6 : 6), hipY]], c[2] as Hex);
      const at = back ? hx + 4 : hx - 10;
      px.part(c[0] as Hex, (p) => p.poly([[at, hipY - 2], [at + 7, hipY - 2], [at + 7, hipY + 4], [at, hipY + 4]], (_, j) => tone(c, j < hipY ? 5 : 4))); px.dot(at + 3, hipY + 1, 0xe9c46a);
      break;
    }
    case 'tui_bao_tu': {
      const c = cloth(dye ?? 0x3a3f5a);
      px.path([[hx - 5, hipY - 2], [hx + 6, hipY - 1]], c[1] as Hex, 2);
      if (back) break;
      px.part(c[0] as Hex, (p) => p.poly([[hx - 3, hipY - 2], [hx + 5, hipY - 2], [hx + 4, hipY + 3], [hx - 2, hipY + 3]], (_, j) => tone(c, j < hipY ? 5 : 4))); px.rect(hx - 1, hipY, 4, 1, 0xd8b36a);
      break;
    }
    case 'tap_de': {
      const c = cloth(dye ?? 0xf0e6d0);
      if (back) { px.path([[hx - 2, neckY], [hx + 3, neckY]], c[3] as Hex); px.path([[hx - 5, hipY - 3], [hx + 6, hipY - 3]], c[3] as Hex); break; }
      px.path([[hx - 3, neckY + 5], [hx - 2, neckY]], c[3] as Hex); px.path([[hx + 5, neckY + 5], [hx + 4, neckY]], c[3] as Hex);
      px.part(c[1] as Hex, (p) => p.poly([[hx - 3, neckY + 4], [hx + 5, neckY + 4], [hx + 6, hipY - 2], [hx + 6, hipY + 5], [hx - 4, hipY + 5], [hx - 4, hipY - 2]], (i) => tone(c, i > hx + 3 ? 4 : 5)));
      px.rect(hx - 2, hipY - 1, 6, 1, c[2] as Hex);
      break;
    }
    case 'khan_quang': {
      const c = cloth(dye ?? 0xd8453c);
      if (back) { px.poly([[hx - 4, neckY], [hx + 5, neckY], [hx, neckY + 4]], c[4] as Hex); break; }
      px.poly([[hx - 2, neckY], [hx + 4, neckY], [hx + 1, neckY + 3]], c[4] as Hex); px.path([[hx, neckY + 3], [hx - 1, neckY + 7]], c[4] as Hex, 2); px.path([[hx + 2, neckY + 3], [hx + 3, neckY + 6]], c[2] as Hex, 1);
      break;
    }
  }
}
