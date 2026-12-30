import { CHARCOAL, DENIM, LEATHER, SCHOOL, SHOES_DARK, SHOES_WHITE, WHITE, cloth } from './materials';
import type { Person } from './nguoi';

/** Bốn người mẫu để duyệt phong cách. */
export const SAMPLES: Record<string, Person> = {
  // Đúng theo hình chủ dự án gửi: tóc dài tỉa tầng nâu đậm, mái thưa, sơ mi trắng, quần xanh than.
  coToc: { gender: 'nu', hairStyle: 'nu_dai_tang', fringe: 'mai_thua', hairColor: 'nau_dam', skin: 'vang', accessories: [], outfit: { top: 'so-mi', topColor: WHITE, longSleeve: true, tucked: true, bottom: 'dai', bottomColor: SCHOOL, shoes: SHOES_DARK } },
  namSinh: { gender: 'nam', hairStyle: 'nam_hoc_sinh', fringe: 'mai_nam_tia', hairColor: 'den', skin: 'vang', accessories: [], rise: 1, outfit: { top: 'thun', topColor: cloth(0x4fae9d), accent: 0xffe39a, bottom: 'dai', bottomColor: DENIM, shoes: SHOES_WHITE } },
  anhTho: { gender: 'nam', hairStyle: 'nam_crew', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'ngam', accessories: [], rise: 2, outfit: { top: 'so-mi', topColor: cloth(0x5f8fc4), tucked: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: LEATHER } },
  bacGai: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_lech', hairColor: 'muoi_tieu', skin: 'vang', accessories: ['thun_den'], old: true, rise: -1, outfit: { top: 'do-bo', topColor: cloth(0xb978a8), accent: 0xf9e3ec, bottom: 'dai', bottomColor: cloth(0xb978a8), shoes: { slippers: 0x6da5d9 } } },
};

const TAN = cloth(0xb99a72), CREAM = cloth(0xeadcc0), NAVY = cloth(0x43567f), OLIVE = cloth(0x7c8a57), JEANS_DARK = cloth(0x4d6184), BROWN = cloth(0x8a6248);
const sandal = (slippers: number) => ({ slippers });

/** Người trong xóm và khách qua đường. */
export const NEIGHBOURS: Record<string, Person> = {
  nuSinhAoDai: { gender: 'nu', hairStyle: 'nu_dai_ngang_eo', fringe: 'mai_thua', hairColor: 'den', skin: 'sang', accessories: [], worn: ['ba_lo'], outfit: { top: 'ao-dai', topColor: WHITE, longSleeve: true, bottom: 'dai', bottomColor: WHITE, shoes: sandal(0xe0a08a) } },
  chiVanPhong: { gender: 'nu', hairStyle: 'nu_lo_cup_c', fringe: 'mai_bay', hairColor: 'nau_sang', skin: 'sang', accessories: [], worn: [['tui_vai', 0xb0574a]], outfit: { top: 'tron', topColor: cloth(0xf0c0a8), tucked: true, bottom: 'vay', bottomColor: NAVY, shoes: SHOES_DARK } },
  coVayVang: { gender: 'nu', hairStyle: 'nu_duoi_ngua_cao', fringe: 'mai_bay', hairColor: 'nau_dam', skin: 'vang', accessories: ['day_chun_vai'], outfit: { top: 'tron', topColor: cloth(0xf0c257), tucked: true, bottom: 'vay', bottomColor: cloth(0xf0c257), shoes: SHOES_WHITE } },
  nuSoc: { gender: 'nu', hairStyle: 'nu_bob_co_dien', fringe: 'mai_bang', hairColor: 'do_ruou', skin: 'sang', accessories: [], glasses: 0x5a4650, outfit: { top: 'soc', topColor: CREAM, accent: 0xc8574c, bottom: 'ngan', bottomColor: DENIM, shoes: SHOES_WHITE } },
  namCaro: { gender: 'nam', hairStyle: 'nam_two_block', fringe: 'mai_nam_phay', hairColor: 'nau_dam', skin: 'sang', accessories: [], rise: 1, worn: [['ba_lo', 0x5d6b52]], outfit: { top: 'caro', topColor: cloth(0xc9604f), accent: 0x5a2b33, longSleeve: true, bottom: 'dai', bottomColor: JEANS_DARK, shoes: SHOES_WHITE } },
  namHoodie: { gender: 'nam', hairStyle: 'nam_xoan_mem', fringe: 'mai_nam_tia', hairColor: 'den', skin: 'ngam', accessories: [], glasses: 0x3a3a48, outfit: { top: 'hoodie', topColor: cloth(0x8f82b8), longSleeve: true, bottom: 'ngan', bottomColor: TAN, shoes: sandal(0x5f8f7a) } },
  anhKhoac: { gender: 'nam', hairStyle: 'nam_quiff', fringe: 'mai_nam_vuot', hairColor: 'den', skin: 'vang', accessories: [], rise: 1, outfit: { top: 'khoac', topColor: JEANS_DARK, accent: 0xf0e6d0, longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: LEATHER } },
  congNhan: { gender: 'nam', hairStyle: 'nam_cua', fringe: 'mai_nam_khong', hairColor: 'den', skin: 'ngam', accessories: [], rise: 1, worn: [['mu_bao_hiem', 0xf0c257]], outfit: { top: 'gile', topColor: cloth(0xf08a4b), sleeveColor: NAVY, longSleeve: true, bottom: 'dai', bottomColor: NAVY, shoes: LEATHER } },
  chuBaLo: { gender: 'nam', hairStyle: 'gvm_hoi_dinh', fringe: 'mai_nam_khong', hairColor: 'muoi_tieu', skin: 'ngam', accessories: [], outfit: { top: 'ba-lo', topColor: WHITE, bottom: 'ngan', bottomColor: cloth(0x6f8fae), shoes: sandal(0xb0574a) } },
  ongCu: { gender: 'nam', hairStyle: 'gvm_bac_ngan', fringe: 'mai_nam_khong', hairColor: 'bac_trang', skin: 'vang', accessories: [], old: true, rise: -1, glasses: 0x7a5a48, worn: ['mu_vanh'], outfit: { top: 'so-mi', topColor: cloth(0xc9b79a), bottom: 'dai', bottomColor: BROWN, shoes: sandal(0x6b4a3a) } },
  meTre: { gender: 'nu', hairStyle: 'nu_duoi_ngua_thap', fringe: 'ngoi_lech', hairColor: 'nau_dam', skin: 'vang', accessories: ['thun_den'], worn: ['khau_trang'], outfit: { top: 'do-bo', topColor: cloth(0x6fa8a0), accent: 0xfbe9c8, bottom: 'dai', bottomColor: cloth(0x6fa8a0), shoes: sandal(0xe58fb0) } },
  beTrai: { gender: 'nam', hairStyle: 'nam_noi_up', fringe: 'mai_nam_bang', hairColor: 'den', skin: 'vang', accessories: [], child: true, worn: ['khan_quang', ['ba_lo', 0xe0854a]], outfit: { top: 'so-mi', topColor: WHITE, bottom: 'ngan', bottomColor: SCHOOL, shoes: SHOES_WHITE } },
  beGai: { gender: 'nu', hairStyle: 'nu_hai_chum_thap', fringe: 'mai_bang', hairColor: 'nau_dam', skin: 'sang', accessories: [], child: true, outfit: { top: 'tron', topColor: cloth(0xf09aa8), tucked: true, bottom: 'vay', bottomColor: cloth(0xf09aa8), shoes: sandal(0xf0c257) } },
};

/** Người bán đứng cạnh xe đẩy, quán nước. */
export const SELLERS: Record<string, Person> = {
  coBanhMi: { gender: 'nu', hairStyle: 'gvn_duoi_thap', fringe: 'ngoi_giua', hairColor: 'nau_dam', skin: 'vang', accessories: [], worn: ['tap_de', 'non_la'], outfit: { top: 'caro', topColor: cloth(0x7fa7c9), accent: 0xf3ead6, longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: sandal(0xd98a5a) } },
  chuNuocMia: { gender: 'nam', hairStyle: 'nam_crew', fringe: 'mai_nam_khong', hairColor: 'den', skin: 'ngam', accessories: [], worn: [['tap_de', 0x6fae7a], ['mu_luoi_trai', 0xc8574c]], outfit: { top: 'thun', topColor: CREAM, accent: 0xc8574c, bottom: 'dai', bottomColor: OLIVE, shoes: sandal(0x4f76a6) } },
  baTraDa: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_giua', hairColor: 'bac_trang', skin: 'vang', accessories: ['thun_den'], old: true, rise: -1, worn: ['tui_bao_tu'], outfit: { top: 'do-bo', topColor: cloth(0x8c6fa8), accent: 0xf6d3a0, bottom: 'dai', bottomColor: cloth(0x8c6fa8), shoes: sandal(0x5f8f7a) } },
};
/** Chỉ xuất hiện cùng xe hoặc gánh hàng, xem `hang-rong.ts`. */
export const ON_THE_MOVE: Record<string, Person> = {
  shipper: { gender: 'nam', hairStyle: 'nam_hoc_sinh', fringe: 'mai_nam_tia', hairColor: 'den', skin: 'vang', accessories: [], worn: [['mu_bao_hiem', 0x5fae7f]], outfit: { top: 'khoac', topColor: cloth(0x5fae7f), accent: 0x3c4a44, longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: SHOES_DARK } },
  coGanh: { gender: 'nu', hairStyle: 'gvn_bui_gay', fringe: 'ngoi_giua', hairColor: 'den', skin: 'ngam', accessories: [], worn: ['non_la'], outfit: { top: 'so-mi', topColor: cloth(0x9a6a50), longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: sandal(0x8a5a3a) } },
  chiTraiCay: { gender: 'nu', hairStyle: 'nu_duoi_ngua_thap', fringe: 'mai_cheo', hairColor: 'nau_dam', skin: 'ngam', accessories: ['thun_den'], worn: ['mu_vanh', 'khau_trang'], outfit: { top: 'khoac', topColor: cloth(0xe39bb0), accent: 0xf6efe0, longSleeve: true, bottom: 'dai', bottomColor: NAVY, shoes: sandal(0x7a5a9a) } },
  boTre: { gender: 'nam', hairStyle: 'nam_re_gon', fringe: 'mai_nam_cheo', hairColor: 'den', skin: 'vang', accessories: [], outfit: { top: 'so-mi', topColor: cloth(0xb8cfe0), bottom: 'dai', bottomColor: CHARCOAL, shoes: SHOES_DARK } },
  beNho: { gender: 'nu', hairStyle: 'nu_hai_bim_toc', fringe: 'mai_bang', hairColor: 'den', skin: 'vang', accessories: [], child: true, worn: ['khan_quang', ['ba_lo', 0xe58fb0]], outfit: { top: 'so-mi', topColor: WHITE, bottom: 'dai', bottomColor: SCHOOL, shoes: SHOES_WHITE } },
  chiAoXanh: { gender: 'nu', hairStyle: 'nu_ngang_vai_thang', fringe: 'mai_cheo', hairColor: 'nau_dam', skin: 'vang', accessories: [], worn: ['khau_trang'], outfit: { top: 'khoac', topColor: cloth(0x86b6d6), accent: 0xf6efe0, longSleeve: true, bottom: 'dai', bottomColor: JEANS_DARK, shoes: SHOES_WHITE } },
  anhAoCam: { gender: 'nam', hairStyle: 'nam_undercut', fringe: 'mai_nam_vuot', hairColor: 'den', skin: 'ngam', accessories: [], outfit: { top: 'soc', topColor: cloth(0xe89a5c), accent: 0xf6e3c0, bottom: 'dai', bottomColor: DENIM, shoes: SHOES_WHITE } },
  coAoHong: { gender: 'nu', hairStyle: 'nu_dai_thang', fringe: 'mai_bay', hairColor: 'nau_sang', skin: 'sang', accessories: [], outfit: { top: 'hoodie', topColor: cloth(0xf0b4c0), longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: SHOES_WHITE } },
  nuSinhXeDap: { gender: 'nu', hairStyle: 'nu_dai_chu_u', fringe: 'mai_thua', hairColor: 'den', skin: 'vang', accessories: [], worn: [['ba_lo', 0x9a80c4]], outfit: { top: 'ao-dai', topColor: WHITE, longSleeve: true, bottom: 'dai', bottomColor: WHITE, shoes: sandal(0xe0a08a) } },
};
/** Những người có dải hình đứng, đi, ngủ, lên, xuống, ngồi. */
export const EVERYONE: Record<string, Person> = { ...SAMPLES, ...NEIGHBOURS, ...SELLERS };
