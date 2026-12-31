import { bow } from './hair';
import { CHARCOAL, DENIM, SHOES_DARK, SHOES_WHITE, WHITE, cloth, shades, tone, weave, type Skin } from './materials';
import type { Outfit } from './nguoi';
import { mixHex, type Hex, type Px, type Ramp } from './px';

/**
 * Trang phục theo bảng mẫu nhân vật chủ dự án gửi. Cách may lấy từ repo halsa121/school.
 * `wear` trả về bộ đồ để mặc cho một người; `details` vẽ cổ áo, cúc, viền, hình in của từng bộ lên thân áo.
 */
/** Xanh của quần tây, váy xếp ly trong bảng mẫu. */
export const SCHOOL_BLUE = shades(0x5f7cb3, 0x3f5a92, 0x2b3f6b, 0x182238);
const NAVY_KNIT = cloth(0x3f5688), BEIGE_KNIT = cloth(0xd8b88e), NAVY_WOOL = shades(0x4f628a, 0x334163, 0x222b47, 0x151a2e), WINE = shades(0xa84752, 0x7a2a37, 0x521b29, 0x330f1a), GREY_WOOL = cloth(0x8d93a3);
const SKY = cloth(0xa9cdee), PURPLE = cloth(0x9a74bd), WIND_BLUE = shades(0x6da5d9, 0x3e73ae, 0x2a4d80, 0x192f52), BOMBER = cloth(0x3a5a4e), CREAM = cloth(0xf0e4cc), OLIVE = shades(0x919c6d, 0x657249, 0x444f33, 0x27301e);
const UNION = shades(0x5b9bd5, 0x2e6da8, 0x1d4978, 0x112a4a), GREY_VEST = cloth(0x55617d), PUFFER = cloth(0x34507f), TURTLENECK = cloth(0xeadfc8), TIGHTS = cloth(0x3b3a49), NAVY_SOCKS = cloth(0x3a4a70);
const PLAID = { xanh: [cloth(0x5b6d86), 0x2f4365, 0xd98a7a], do: [cloth(0x9c4350), 0x4a2438, 0xe8c79a], xam: [cloth(0x7a8296), 0x3f4c6e, 0xe6e9ee], thu: [cloth(0x5b6d86), 0x36456a, 0xd9c7a0], nau: [cloth(0x7d4a4a), 0x4a2a38, 0xe2b98a] } as const;

/** Phần may của một bộ, không kể tên bộ. */
type Cut = Partial<Omit<Outfit, 'costume'>>;
const trousers = (color: Ramp): Cut => ({ bottom: 'dai', bottomColor: color });
const skirt = (color: Ramp, socks: Ramp = WHITE): Cut => ({ bottom: 'vay', bottomColor: color, socks });
const plaid = (name: keyof typeof PLAID, more: Cut = {}): Cut => { const [color, dark, bright] = PLAID[name]; return { ...skirt(color), plaid: [dark, bright], ...more }; };
const coat = (color: Ramp, cuff: Hex, loose = 1): Cut => ({ topColor: color, longSleeve: true, loose, cuff });

/** `nu` là phần chỉ dành cho nữ, thường là váy thay cho quần. */
const COSTUMES = {
  'ao-dai-trang': { all: { topColor: WHITE, longSleeve: true, gown: true, ...trousers(WHITE) } },
  'ao-dai-tim': { all: { topColor: PURPLE, longSleeve: true, gown: true, ...trousers(WHITE) } },
  'so-mi-trang': { all: { tucked: true } },
  'so-mi-vay-xanh': { all: { tucked: true, ...skirt(SCHOOL_BLUE) } },
  'so-mi-vay-caro': { all: { tucked: true, ...plaid('xanh') } },
  'vet-xanh': { all: { ...coat(NAVY_WOOL, 0xe0e3e9, 0), ...trousers(GREY_WOOL) }, nu: skirt(GREY_WOOL, NAVY_SOCKS) },
  'vet-do': { all: { ...coat(WINE, 0xe0e3e9, 0) }, nu: plaid('do', { socks: NAVY_SOCKS }) },
  'gi-le-len': { all: { topColor: NAVY_KNIT, sleeveColor: WHITE, knit: true }, nu: plaid('xam') },
  'polo-vien': { all: { cuff: 0x3f7cc0, ...trousers(DENIM) } },
  'so-mi-xanh': { all: { topColor: SKY, tucked: true }, nu: skirt(SCHOOL_BLUE) },
  'thuy-thu': { all: { cuff: 0x3f5688 }, nu: { ...skirt(NAVY_WOOL, NAVY_SOCKS), tucked: true } },
  'ao-gio': { all: coat(WIND_BLUE, 0xe0e3e9) },
  'cardigan': { all: { ...coat(BEIGE_KNIT, 0xb08a60, 0), knit: true }, nu: skirt(SCHOOL_BLUE) },
  'phi-cong': { all: { ...coat(BOMBER, 0x3a5a4e), sleeveColor: CREAM } },
  'the-duc': { all: { sleeveColor: WIND_BLUE, cuff: 0xe0e3e9, stripe: 0xe4e7eb, shoes: SHOES_WHITE } },
  'the-duc-dai': { all: { ...coat(NAVY_WOOL, 0xe0e3e9), sleeveColor: WIND_BLUE, stripe: 0xe4e7eb, shoes: SHOES_WHITE, ...trousers(NAVY_WOOL) } },
  'quoc-phong': { all: { topColor: OLIVE, longSleeve: true, ...trousers(OLIVE) } },
  'thanh-nien': { all: { topColor: UNION, longSleeve: true, tucked: true, ...trousers(CHARCOAL) } },
  'ao-lop': { all: { topColor: cloth(0x4fae9d), loose: 1, shoes: SHOES_WHITE, ...trousers(DENIM) } },
  'dau-clb': { all: { topColor: cloth(0xd9534a), cuff: 0xfcfcfb, socks: cloth(0xd9534a), bottom: 'ngan', bottomColor: WHITE, shoes: SHOES_WHITE } },
  'gio-lot-ni': { all: { ...coat(WIND_BLUE, 0x24406e), knit: true } },
  'gi-le-tram': { all: { topColor: WINE, sleeveColor: WHITE, longSleeve: true, knit: true }, nu: { ...skirt(cloth(0x4a5670)), tights: TIGHTS } },
  'vet-mong': { all: { ...coat(GREY_VEST, 0xe0e3e9, 0), ...trousers(CHARCOAL) }, nu: plaid('thu', { tights: TIGHTS }) },
  'ao-phao': { all: { ...coat(PUFFER, 0x24304e, 1.6), knit: true } },
  'len-co-lo': { all: { ...coat(TURTLENECK, 0xc9b68f, 0.6), knit: true }, nu: plaid('nau', { tights: TIGHTS }) },
} satisfies Record<string, { all: Cut; nu?: Cut }>;
export type CostumeId = keyof typeof COSTUMES;

/** Một bộ trong bảng mẫu; `more` là đổi màu hoặc đổi quần, giày. */
export function wear(costume: CostumeId, gender: 'nam' | 'nu', more: Cut = {}): Outfit {
  const { all, nu } = COSTUMES[costume] as { all: Cut; nu?: Cut };
  return { top: 'bo', costume, topColor: WHITE, bottom: 'dai', bottomColor: SCHOOL_BLUE, shoes: SHOES_DARK, ...all, ...(gender === 'nu' ? nu : {}), ...more };
}

interface Bust { o: Outfit; skin: Skin; girl: boolean; hx: number; neckY: number; hipY: number; x0: number; x1: number; back: boolean }

/** Cổ áo, cúc, viền, hình in: phần nhận diện của từng bộ. Thân áo đã vẽ xong từ (x0, neckY) tới hông. */
export function details(px: Px, { o, skin, girl, hx, neckY, hipY, x0, x1, back }: Bust): void {
  const c = o.topColor, dark = tone(c, 1.6), wide = x1 - x0 + 1, id = o.costume, sleeve = o.sleeveColor ?? c;
  const band = (y: number, h: number, color: Hex) => px.rect(x0, y, wide, h, color);
  const vNeck = (depth: number, trim?: Hex) => {
    px.poly([[hx - 2, neckY], [hx + 4.6, neckY], [hx + 1.4, neckY + depth]], (x, y) => tone(WHITE, 5.4 - ((x + y) % 3 === 0 ? 1 : 0)));
    if (trim !== undefined) px.path([[hx - 3, neckY], [hx + 1, neckY + depth], [hx + 5, neckY]], trim);
  };
  /** Ve áo vét và hàng cúc vàng. */
  const lapels = () => {
    vNeck(7);
    for (const line of [[[hx - 3, neckY], [hx - 2, neckY + 4], [hx + 1, neckY + 8]], [[hx + 5, neckY], [hx + 4, neckY + 4], [hx + 1, neckY + 8]]] as const) px.path(line, tone(c, 5.2));
    px.path([[hx + 1, neckY + 9], [hx + 1, hipY + 1]], dark);
    for (const y of [9, 12]) px.dot(hx + 2, neckY + y, 0xf2cf7a);
  };
  const zip = (color: Hex) => px.path([[hx + 1, neckY + 1], [hx + 1, hipY + 1]], color);

  // Mảng phối màu và sọc chạy quanh thân, thấy cả từ sau lưng
  switch (id) {
    case 'ao-gio': px.rect(x0, neckY + 7, wide, hipY - neckY - 4, weave(WHITE, hx, neckY, 3, (x) => 4.4 + (x - hx) * 0.1)); band(neckY + 6, 1, 0xdc5a4c); break;
    case 'gio-lot-ni': px.rect(x0, neckY + 1, wide, 5, weave(cloth(0x8fc0e6), hx, neckY, 3, () => 4.2)); band(neckY + 6, 1, 0xf4f6f8); band(hipY + 1, 1, 0x24406e); break;
    case 'the-duc-dai': band(neckY + 5, 2, 0xe4e7eb); band(neckY + 7, 1, 0xdc5a4c); break;
    case 'the-duc':
      px.poly([[x0, neckY], [x0 + 4, neckY], [x0 + 1, neckY + 11], [x0, neckY + 11]], tone(sleeve, 4)); px.poly([[x1 - 3, neckY], [x1 + 1, neckY], [x1 + 1, neckY + 11], [x1, neckY + 11]], tone(sleeve, 3));
      break;
    // Đường trần chia áo phao thành từng khúc phồng
    case 'ao-phao': for (let y = neckY + 4; y <= hipY + 1; y += 4) { band(y, 1, tone(c, 1.6)); px.rect(x0 + 1, y + 1, wide - 3, 1, tone(c, 5.4)); } break;
    case 'len-co-lo': for (let x = x0 + 1; x <= x1 - 1; x += 3) for (let y = neckY + 3; y < hipY; y += 2) px.dot(x + ((y >> 1) % 2), y, tone(c, 2.8)); band(hipY + 1, 1, tone(c, 2.4)); break;
    case 'phi-cong': band(hipY + 1, 1, 0xd9a24a); break;
    case 'cardigan': band(hipY + 1, 1, tone(c, 2)); break;
    case 'gi-le-len': band(hipY + 1, 1, 0xf0e4cc); break;
    case 'gi-le-tram': band(hipY + 1, 1, tone(c, 2)); break;
    case 'quoc-phong': band(hipY - 1, 2, 0x6d4a30); if (!back) px.rect(hx, hipY - 1, 3, 2, 0xe2b95c); break;
  }
  if (back) {
    if (id === 'thuy-thu') { px.poly([[hx - 5, neckY], [hx + 6, neckY], [hx + 5, neckY + 6], [hx - 4, neckY + 6]], tone(NAVY_KNIT, 4)); px.path([[hx - 4, neckY + 1], [hx - 3, neckY + 5], [hx + 4, neckY + 5], [hx + 5, neckY + 1]], 0xf2f4f6); }
    else if (id === 'dau-clb') { px.rect(hx - 2, neckY + 4, 1, 6, 0xfcfcfb); px.box(hx, neckY + 4, 4, 6, tone(c, 4), 0xfcfcfb); }
    else if (id === 'ao-lop' || id === 'ao-gio' || id === 'gio-lot-ni') px.rect(hx - 3, neckY + 4, 7, 1, 0xf4f1ea);
    else px.path([[hx, neckY + 4], [hx, neckY + 11]], tone(c, 2.6));
    return;
  }

  const collar = (color: Hex) => {
    px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], skin.shade);
    // Hai cánh cổ gập xuống, viền dưới sẫm để tách khỏi thân áo
    const under = tone(c, c === WHITE ? 2 : 1.6);
    for (const [d, from] of [[-1, 3], [0, 2], [1, 1], [2, 0]] as const) {
      const w = d === -1 || d === 2 ? 2 : 3, e = d === 2 ? 1 : 0;
      px.rect(hx - from - e, neckY + d, w, 1, color); px.rect(hx + 3 + from - (e || w - 1), neckY + d, w, 1, color);
      if (d >= 0) { px.dot(hx - from - 1 - e, neckY + d, under); px.dot(hx + 4 + from, neckY + d, under); }
    }
    px.dot(hx - 1, neckY + 3, under); px.dot(hx + 3, neckY + 3, under);
  };
  const placket = () => { px.rect(hx + 1, neckY + 4, 1, hipY - neckY - 4, tone(c, c === WHITE ? 4 : 3)); for (let y = neckY + 5; y < hipY; y += 3) px.dot(hx + 1, y, tone(c, 1.4)); };
  switch (id) {
    // Cổ đứng, hàng cúc bấm chéo sang nách
    case 'ao-dai-trang': case 'ao-dai-tim':
      px.path([[hx + 2, neckY + 2], [hx + 3, neckY + 3], [hx + 4, neckY + 5], [hx + 5, neckY + 7]], tone(c, 1.8));
      px.rect(hx - 1, neckY - 1, 5, 2, tone(c, 4.8)); px.rect(hx - 1, neckY + 1, 5, 1, tone(c, 2)); px.dot(hx + 1, neckY, tone(c, 2));
      break;
    case 'so-mi-trang': case 'so-mi-vay-xanh': case 'so-mi-vay-caro': case 'so-mi-xanh': placket(); collar(tone(c, 6)); break;
    case 'vet-xanh': case 'vet-do': lapels(); px.rect(hx + 4, neckY + 6, 2, 2, 0xe9c46a); px.dot(hx + 4, neckY + 7, 0xb4483e); break;
    case 'vet-mong': lapels(); px.rect(hx - 4, neckY + 10, 3, 1, dark); px.rect(hx + 4, neckY + 10, 2, 1, dark); break;
    case 'gi-le-len': vNeck(6, 0xf0e4cc); break;
    case 'gi-le-tram':
      vNeck(6, 0xe8c98f); px.rect(hx + 1, neckY + 1, 1, 5, 0x34456a);
      for (const x of [hx - 3, hx + 4]) for (const [d, w] of [[0, 1], [1, 3], [2, 1]] as const) px.rect(x - (w >> 1), neckY + 8 + d, w, 1, 0xe8c98f);
      break;
    case 'polo-vien': {
      const trim = o.cuff ?? dark;
      px.poly([[hx - 3, neckY], [hx + 5, neckY], [hx + 1, neckY + 4]], trim); px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], skin.shade);
      px.rect(hx + 1, neckY + 3, 1, 3, trim); px.rect(hx + 3, neckY + 5, 2, 1, 0xdc5a4c);
      break;
    }
    case 'thuy-thu': {
      const navy = tone(NAVY_KNIT, 4);
      px.poly([[hx - 5, neckY], [hx - 1, neckY], [hx + 1, neckY + 6], [hx - 4, neckY + 5]], navy); px.poly([[hx + 7, neckY], [hx + 3, neckY], [hx + 1, neckY + 6], [hx + 6, neckY + 5]], navy);
      px.path([[hx - 4, neckY + 1], [hx - 3, neckY + 4], [hx, neckY + 5]], 0xf2f4f6); px.path([[hx + 6, neckY + 1], [hx + 5, neckY + 4], [hx + 2, neckY + 5]], 0xf2f4f6);
      if (girl) bow(px, hx + 1, neckY + 7, 0xd9584a); else px.rect(hx + 1, neckY + 6, 1, 5, 0xd9584a);
      break;
    }
    case 'cardigan':
      px.poly([[hx - 1, neckY], [hx + 4, neckY], [hx + 3, hipY + 2], [hx, hipY + 2]], (x, y) => tone(WHITE, 5.4 - ((x + y) % 4 === 0 ? 1 : 0)));
      px.path([[hx - 2, neckY], [hx - 1, hipY + 2]], tone(c, 2)); px.path([[hx + 5, neckY], [hx + 4, hipY + 2]], tone(c, 2));
      for (let i = 0; i < 3; i++) px.dot(hx - 2, neckY + 4 + i * 4, 0x7a5638);
      px.rect(hx - 4, hipY - 3, 2, 1, tone(c, 2));
      break;
    case 'ao-gio': zip(0x9ea5b4); px.rect(hx - 2, neckY, 7, 1, tone(c, 2)); px.rect(hx + 3, neckY + 3, 2, 1, 0xf4f1ea); break;
    case 'phi-cong':
      px.rect(hx - 3, neckY, 8, 1, 0xd9a24a); px.path([[hx + 1, neckY + 1], [hx + 1, hipY]], tone(c, 1));
      px.path([[hx - 2, neckY + 7], [hx - 3, neckY + 4], [hx - 1, neckY + 4]], 0xf6d488); px.dot(hx - 2, neckY + 5, 0xf6d488);
      for (const y of [4, 8, 12]) px.dot(hx + 2, neckY + y, 0xf0e4cc);
      break;
    case 'the-duc': collar(0x4a83c4); px.rect(hx - 1, neckY + 5, 4, 1, 0x6f9bd0); px.rect(hx, neckY + 7, 3, 1, 0x9dbbe0); break;
    case 'the-duc-dai': px.rect(hx - 2, neckY - 1, 7, 2, tone(WIND_BLUE, 4)); zip(0xe4e7eb); break;
    case 'quoc-phong':
      collar(tone(c, 6)); for (const y of [5, 8]) px.dot(hx + 1, neckY + y, dark);
      for (const x of [hx - 3, hx + 3]) { px.rect(x, neckY + 5, 3, 3, tone(c, 2.6)); px.rect(x, neckY + 5, 3, 1, tone(c, 5.4)); }
      px.dot(hx - 3, neckY, 0xd9483e); px.dot(hx + 5, neckY, 0xd9483e);
      break;
    case 'thanh-nien':
      collar(tone(c, 6)); for (const y of [5, 8, 11]) px.dot(hx + 1, neckY + y, 0xcfe0f6);
      px.rect(hx - 3, neckY + 5, 3, 1, tone(c, 6)); px.rect(hx + 3, neckY + 5, 3, 1, tone(c, 6)); px.rect(hx + 4, neckY + 3, 2, 2, 0xf2cf5c); px.dot(hx + 4, neckY + 3, 0xd9483e);
      break;
    // Hình in ngôi sao cười
    case 'ao-lop':
      px.rect(hx - 1, neckY, 4, 1, skin.shade); px.path([[hx - 2, neckY + 1], [hx + 1, neckY + 2], [hx + 4, neckY + 1]], tone(c, 6));
      px.poly([[hx + 1, neckY + 3], [hx + 5, neckY + 7], [hx + 1, neckY + 11], [hx - 2, neckY + 7]], 0xffd96a); px.dot(hx, neckY + 6, 0x7a4a2c); px.dot(hx + 3, neckY + 6, 0x7a4a2c); px.rect(hx + 1, neckY + 8, 2, 1, 0xd9584a);
      break;
    case 'dau-clb': collar(0xfcfcfb); px.rect(hx - 2, neckY + 5, 1, 5, 0xfcfcfb); px.box(hx, neckY + 5, 4, 5, tone(c, 4), 0xfcfcfb); break;
    case 'gio-lot-ni':
      px.rect(hx - 3, neckY - 1, 9, 2, tone(c, 3)); px.rect(hx - 2, neckY - 1, 7, 1, 0xf0e9da); zip(0xe6ebf0);
      for (const x of [hx - 3, hx + 4]) px.rect(x, neckY + 9, 1, 3, dark);
      break;
    case 'ao-phao': px.rect(hx - 4, neckY - 1, 11, 3, tone(c, 5)); px.rect(hx - 4, neckY + 1, 11, 1, tone(c, 2)); zip(0xe9e4d8); break;
    case 'len-co-lo': px.rect(hx - 3, neckY - 2, 8, 3, (x) => tone(c, x % 2 ? 5 : 3.4)); px.rect(hx - 3, neckY + 1, 8, 1, tone(c, 2.4)); break;
  }
}

/** Ô ca rô trên váy, bám theo hông để không trôi khi bước. */
export const plaidFill = (color: Ramp, [dark, bright]: readonly [Hex, Hex], x0: number, y0: number) => (x: number, y: number): Hex => {
  const u = ((Math.round(x - x0) % 4) + 4) % 4, v = ((Math.round(y - y0) % 4) + 4) % 4;
  if (u === 0 && v === 0) return dark;
  if ((u === 2) !== (v === 2)) return bright;
  return u === 0 || v === 0 ? (color[2] as Hex) : (color[4] as Hex);
};
/** Màu tất ở viền cổ tất, để tất trắng không lẫn vào da. */
export const sockEdge = (socks: Ramp, skin: Skin): Hex => (socks === WHITE ? mixHex(WHITE[1] as Hex, skin.shade, 0.25) : (socks[0] as Hex));
