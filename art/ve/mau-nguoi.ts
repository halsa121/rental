import { CHARCOAL, DENIM, LEATHER, SHOES_DARK, SHOES_WHITE, WHITE, cloth } from './materials';
import type { Person, Stature } from './nguoi';
import { wear, type CostumeId } from './trang-phuc';

const TAN = cloth(0xb99a72), CREAM = cloth(0xeadcc0), NAVY = cloth(0x43567f), OLIVE = cloth(0x7c8a57), JEANS_DARK = cloth(0x4d6184), BROWN = cloth(0x8a6248);
const baby = (gender: 'nam' | 'nu', skin: Person['skin'], color: number): Person => ({ gender, skin, baby: color, hairStyle: 'nam_cua', fringe: 'mai_nam_khong', hairColor: 'nau_dam', accessories: [], child: true, outfit: { top: 'tron', topColor: WHITE, bottom: 'dai', bottomColor: WHITE, shoes: SHOES_WHITE } });
const sandal = (slippers: number) => ({ slippers });
/** Người mặc một bộ trong bảng mẫu. `more` thêm phụ kiện, chiều cao; `cut` đổi màu, đổi giày. */
const styled = (gender: 'nam' | 'nu', hairStyle: Person['hairStyle'], fringe: Person['fringe'], skin: Person['skin'], costume: CostumeId, more: Partial<Person> = {}, cut: Partial<Person['outfit']> = {}): Person =>
  ({ gender, hairStyle, fringe, hairColor: 'nau_dam', skin, accessories: [], ...more, outfit: wear(costume, gender, cut) });
const kid = (size: Stature, more: Partial<Person> = {}): Partial<Person> => ({ child: true, size, ...(size === 'be' || size === 'mau-giao' ? { rise: -2 } : {}), ...more });
const teen = (more: Partial<Person> = {}): Partial<Person> => ({ size: 'thieu-nien', rise: -2, ...more });

/** Bốn người mẫu để duyệt phong cách. */
export const SAMPLES: Record<string, Person> = {
  // Đúng theo hình chủ dự án gửi: tóc dài tỉa tầng nâu đậm, mái thưa, sơ mi trắng, quần xanh than.
  coToc: styled('nu', 'nu_dai_tang', 'mai_thua', 'vang', 'so-mi-trang', {}, { longSleeve: true }),
  namSinh: styled('nam', 'nam_hoc_sinh', 'mai_nam_tia', 'vang', 'ao-lop', { rise: 1 }),
  anhTho: { gender: 'nam', hairStyle: 'nam_crew', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'ngam', accessories: [], rise: 2, outfit: { top: 'so-mi', topColor: cloth(0x5f8fc4), tucked: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: LEATHER } },
  bacGai: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_lech', hairColor: 'muoi_tieu', skin: 'vang', accessories: ['thun_den'], old: true, rise: -1, outfit: { top: 'do-bo', topColor: cloth(0xb978a8), accent: 0xf9e3ec, bottom: 'dai', bottomColor: cloth(0xb978a8), shoes: { slippers: 0x6da5d9 } } },
};

/** Người trong xóm và khách qua đường. */
export const NEIGHBOURS: Record<string, Person> = {
  nuSinhAoDai: styled('nu', 'nu_dai_ngang_eo', 'mai_thua', 'sang', 'ao-dai-trang', { worn: ['ba_lo'] }),
  chiVanPhong: styled('nu', 'nu_lo_cup_c', 'mai_bay', 'sang', 'vet-xanh', { worn: [['tui_vai', 0xb0574a]] }),
  coVayVang: { gender: 'nu', hairStyle: 'nu_duoi_ngua_cao', fringe: 'mai_bay', hairColor: 'nau_dam', skin: 'vang', accessories: ['day_chun_vai'], outfit: { top: 'tron', topColor: cloth(0xf0c257), tucked: true, bottom: 'vay', bottomColor: cloth(0xf0c257), shoes: SHOES_WHITE } },
  nuSoc: styled('nu', 'nu_bob_co_dien', 'mai_bang', 'sang', 'thuy-thu', { glasses: 0x5a4650 }),
  namCaro: styled('nam', 'nam_two_block', 'mai_nam_phay', 'sang', 'cardigan', { rise: 1, worn: [['ba_lo', 0x5d6b52]] }),
  namHoodie: styled('nam', 'nam_xoan_mem', 'mai_nam_tia', 'ngam', 'ao-gio', { glasses: 0x3a3a48, worn: ['tai_nghe'] }, { bottomColor: CHARCOAL, shoes: SHOES_WHITE }),
  anhKhoac: styled('nam', 'nam_quiff', 'mai_nam_vuot', 'vang', 'phi-cong', { rise: 1 }, { shoes: LEATHER }),
  congNhan: { gender: 'nam', hairStyle: 'nam_cua', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'ngam', accessories: [], rise: 1, worn: [['mu_bao_hiem', 0xf0c257]], outfit: { top: 'gile', topColor: cloth(0xf08a4b), sleeveColor: NAVY, longSleeve: true, bottom: 'dai', bottomColor: NAVY, shoes: LEATHER } },
  chuBaLo: { gender: 'nam', hairStyle: 'gvm_hoi_dinh', fringe: 'mai_nam_khong', hairColor: 'muoi_tieu', skin: 'ngam', accessories: [], outfit: { top: 'ba-lo', topColor: WHITE, bottom: 'ngan', bottomColor: cloth(0x6f8fae), shoes: sandal(0xb0574a) } },
  ongCu: { gender: 'nam', hairStyle: 'gvm_bac_ngan', fringe: 'mai_nam_khong', hairColor: 'bac_trang', skin: 'vang', accessories: [], old: true, rise: -1, glasses: 0x7a5a48, worn: ['mu_vanh'], outfit: { top: 'so-mi', topColor: cloth(0xc9b79a), bottom: 'dai', bottomColor: BROWN, shoes: sandal(0x6b4a3a) } },
  meTre: { gender: 'nu', hairStyle: 'nu_duoi_ngua_thap', fringe: 'ngoi_lech', hairColor: 'nau_dam', skin: 'vang', accessories: ['thun_den'], worn: ['khau_trang'], outfit: { top: 'do-bo', topColor: cloth(0x6fa8a0), accent: 0xfbe9c8, bottom: 'dai', bottomColor: cloth(0x6fa8a0), shoes: sandal(0xe58fb0) } },
  beTrai: styled('nam', 'nam_noi_up', 'mai_nam_bang', 'vang', 'so-mi-trang', kid('tieu-hoc', { worn: ['khan_quang', ['ba_lo', 0xe0854a]] }), { bottom: 'ngan', socks: WHITE, shoes: SHOES_WHITE }),
  beGai: styled('nu', 'nu_hai_chum_thap', 'mai_bang', 'sang', 'thuy-thu', kid('tieu-hoc')),
};

/** Các nhân vật còn lại của khách thuê, đủ mọi lứa tuổi và ba màu da. Tuổi dùng được ghi ở data/looks.json. */
export const TENANTS: Record<string, Person> = {
  // Em bé quấn khăn
  beGaiHong: baby('nu', 'sang', 0xf2b6c2), beGaiVang: baby('nu', 'vang', 0xf6d98a), beGaiTim: baby('nu', 'ngam', 0xc9b3e0),
  beTraiXanh: baby('nam', 'sang', 0xa9cfe6), beTraiLa: baby('nam', 'vang', 0xa8d3b0), beTraiCam: baby('nam', 'ngam', 0xf2bf94),
  // Bé 2-3 tuổi, lẫm chẫm
  beBong: styled('nu', 'nu_hai_chum_cao', 'mai_bang', 'sang', 'ao-lop', kid('be'), { topColor: cloth(0xf09aa8), bottomColor: cloth(0xf7e3c8) }),
  beDau: { gender: 'nu', hairStyle: 'nu_nam', fringe: 'mai_bang', hairColor: 'nau_dam', skin: 'vang', accessories: [], ...kid('be'), outfit: { top: 'do-bo', topColor: cloth(0x8fc7a0), accent: 0xfff0c0, bottom: 'dai', bottomColor: cloth(0x8fc7a0), shoes: sandal(0xe58fb0) } },
  beMam: styled('nu', 'nu_bob_co_dien', 'mai_bang', 'ngam', 'len-co-lo', kid('be'), { topColor: cloth(0xf0c257), cuff: 0xcf9a3a }),
  beTom: styled('nam', 'nam_noi_up', 'mai_nam_bang', 'sang', 'ao-gio', kid('be'), { shoes: SHOES_WHITE }),
  beBi: { gender: 'nam', hairStyle: 'nam_cua', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'vang', accessories: [], ...kid('be'), outfit: { top: 'soc', topColor: cloth(0xf6efe0), accent: 0x4f8fc4, bottom: 'ngan', bottomColor: cloth(0xe0854a), shoes: sandal(0x4f76a6) } },
  beSoi: styled('nam', 'nam_crop', 'mai_nam_bang', 'ngam', 'ao-lop', kid('be'), { topColor: cloth(0x5b95d6), bottomColor: cloth(0x8a6248) }),
  // Mẫu giáo
  beHoa: { gender: 'nu', hairStyle: 'nu_hai_chum_cao', fringe: 'mai_bang', hairColor: 'nau_dam', skin: 'vang', accessories: ['day_chun_vai'], ...kid('mau-giao'), outfit: { top: 'do-bo', topColor: cloth(0xf4c86a), accent: 0xe0705a, bottom: 'ngan', bottomColor: cloth(0xf4c86a), shoes: sandal(0xe0705a) } },
  beMit: styled('nu', 'nu_bob_co_dien', 'mai_bang', 'ngam', 'gi-le-len', kid('mau-giao', { worn: ['kep_toc'] }), { topColor: cloth(0x5f9f83) }),
  beNa: styled('nu', 'nu_nua_dau', 'mai_bang', 'sang', 'len-co-lo', kid('mau-giao', { accessories: ['no_toc'] }), { topColor: cloth(0xf0b9c2), cuff: 0xd98fa0 }),
  beTeo: styled('nam', 'nam_noi_up', 'mai_nam_bang', 'vang', 'polo-vien', kid('mau-giao'), { bottom: 'ngan', socks: WHITE, shoes: SHOES_WHITE }),
  beBon: styled('nam', 'nam_cua', 'mai_nam_khong', 'ngam', 'ao-lop', kid('mau-giao'), { topColor: cloth(0xe89a4c), bottom: 'ngan', shoes: sandal(0xc8574c) }),
  beKem: styled('nam', 'nam_xoan_mem', 'mai_nam_bang', 'sang', 'ao-gio', kid('mau-giao'), { shoes: SHOES_WHITE }),
  // Tiểu học
  beLan: styled('nu', 'nu_hai_bim_toc', 'mai_bang', 'vang', 'so-mi-vay-xanh', kid('tieu-hoc', { worn: ['khan_quang', ['ba_lo', 0xe58fb0]] })),
  beMo: styled('nu', 'nu_duoi_ngua_cao', 'mai_thua', 'ngam', 'the-duc', kid('tieu-hoc', { accessories: ['day_chun_vai'] })),
  beTi: styled('nam', 'nam_cua', 'mai_nam_khong', 'ngam', 'dau-clb', kid('tieu-hoc')),
  beMinh: styled('nam', 'nam_hoc_sinh', 'mai_nam_cheo', 'sang', 'gi-le-tram', kid('tieu-hoc', { glasses: 0x4a5f86 })),
  // Thiếu niên: dáng người lớn nhưng thấp hơn
  nuCap3: styled('nu', 'nu_dai_chu_u', 'mai_thua', 'vang', 'ao-dai-trang', teen({ worn: [['ba_lo', 0x86b6d6], 'bang_ten'] })),
  nuTeenHong: styled('nu', 'nu_dai_thang', 'mai_bay', 'sang', 'so-mi-vay-caro', teen({ worn: ['no_co', 'bom'] })),
  nuTeenBong: styled('nu', 'nu_duoi_ngua_vua', 'mai_cheo', 'ngam', 'the-duc-dai', teen({ accessories: ['thun_den'], worn: ['bang_do'] })),
  namCap3: styled('nam', 'nam_two_block', 'mai_nam_phay', 'vang', 'so-mi-trang', teen({ worn: [['ba_lo', 0x3f4a66], 'huy_hieu'] })),
  namTeenGame: styled('nam', 'nam_mullet', 'mai_nam_tia', 'sang', 'thuy-thu', teen({ worn: ['tai_nghe'] })),
  namTeenBong: styled('nam', 'nam_cua', 'mai_nam_khong', 'ngam', 'dau-clb', teen()),
  // Người trẻ
  coHoodieXanh: styled('nu', 'nu_ngang_vai_thang', 'mai_cheo', 'ngam', 'ao-gio', {}, { topColor: cloth(0x4f8f74), sleeveColor: cloth(0x4f8f74), bottomColor: JEANS_DARK, shoes: SHOES_WHITE }),
  coTapThe: styled('nu', 'nu_duoi_ngua_cao', 'mai_thua', 'ngam', 'the-duc-dai', { accessories: ['thun_den'] }, { topColor: cloth(0xb0413f), sleeveColor: cloth(0xb0413f), bottomColor: CHARCOAL }),
  coJean: styled('nu', 'nu_bui_cang_cua', 'mai_bay', 'vang', 'cardigan', { accessories: ['kep_cang_cua'] }),
  chiCongNhan: { gender: 'nu', hairStyle: 'nu_duoi_ngua_thap', fringe: 'mai_cheo', hairColor: 'nau_dam', skin: 'ngam', accessories: ['thun_den'], worn: ['khau_trang'], outfit: { top: 'so-mi', topColor: cloth(0x6f9fcb), longSleeve: true, bottom: 'dai', bottomColor: NAVY, shoes: SHOES_DARK } },
  namTocNhuom: styled('nam', 'nam_wolf', 'mai_nam_hai_ben', 'sang', 'phi-cong', { rise: 1, hairColor: 'xanh_than' }, { topColor: CHARCOAL, bottomColor: cloth(0x7a7f8c), shoes: SHOES_WHITE }),
  anhVanPhong: styled('nam', 'nam_re_gon', 'mai_nam_cheo', 'sang', 'so-mi-trang', { rise: 2, glasses: 0x3a3a48, worn: ['ca_vat', ['tui_vai', 0x4a3a34]] }, { longSleeve: true, bottomColor: CHARCOAL }),
  anhXeOm: { gender: 'nam', hairStyle: 'nam_crew', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'vang', accessories: [], rise: 1, worn: [['mu_bao_hiem', 0x5fae7f]], outfit: { top: 'khoac', topColor: cloth(0x5fae7f), accent: 0x3c4a44, longSleeve: true, bottom: 'dai', bottomColor: JEANS_DARK, shoes: SHOES_DARK } },
  anhThun: styled('nam', 'nam_undercut', 'mai_nam_vuot', 'ngam', 'polo-vien', { rise: 1 }, { cuff: 0xc8574c, bottom: 'ngan', bottomColor: OLIVE, shoes: sandal(0x4f76a6) }),
  coThuyThu: styled('nu', 'nu_nua_dau_no', 'mai_thua', 'vang', 'gi-le-tram'),
  coVetDo: styled('nu', 'nu_gon_nhe', 'mai_bay', 'sang', 'vet-do'),
  coAoXanh: styled('nu', 'nu_tet_phap', 'ngoi_giua', 'ngam', 'thanh-nien', { worn: ['the_deo'] }),
  coLenCo: styled('nu', 'nu_ngang_vai_tang', 'mai_cheo', 'vang', 'len-co-lo', { worn: ['khan_len'] }),
  coChongNang: styled('nu', 'nu_bim_lech', 'mai_thua', 'ngam', 'so-mi-xanh', { worn: [['ao_chong_nang', 0xc9b3e0]] }, { longSleeve: true, sleeveColor: cloth(0xc9b3e0), shoes: SHOES_WHITE }),
  namVetXanh: styled('nam', 'nam_dandy', 'mai_nam_cheo', 'vang', 'vet-xanh', { rise: 2 }),
  namDoan: styled('nam', 'nam_ngoi_6_4', 'mai_nam_cheo', 'ngam', 'thanh-nien', { rise: 1, worn: ['the_deo'] }),
  namGiLe: styled('nam', 'nam_rem', 'mai_nam_hai_ben', 'sang', 'gi-le-len', { rise: 1 }),
  namPhao: styled('nam', 'nam_mai_roi', 'mai_nam_tia', 'vang', 'ao-phao', { worn: [['mu_len', 0xc8463f]] }),
  // Trung niên
  coGiao: styled('nu', 'gvn_uon_phong', 'ngoi_lech', 'sang', 'ao-dai-tim', { hairColor: 'hat_de', glasses: 0x7a4a48 }),
  coHangXen: { gender: 'nu', hairStyle: 'gvn_bui_gay', fringe: 'ngoi_giua', hairColor: 'diem_bac', skin: 'ngam', accessories: [], outfit: { top: 'do-bo', topColor: cloth(0x5f7fa8), accent: 0xf6d98a, bottom: 'dai', bottomColor: cloth(0x5f7fa8), shoes: sandal(0xb0574a) } },
  coBaVang: { gender: 'nu', hairStyle: 'gvn_xoan_ngan', fringe: 'ngoi_lech', hairColor: 'nau_dam', skin: 'vang', accessories: [], outfit: { top: 'do-bo', topColor: cloth(0xd9806a), accent: 0xfff0d8, bottom: 'dai', bottomColor: cloth(0xd9806a), shoes: sandal(0x5f8f7a) } },
  chuPolo: styled('nam', 'gvm_re_chuan', 'mai_nam_khong', 'vang', 'polo-vien', { rise: 1, hairColor: 'diem_bac' }, { topColor: cloth(0x4f8f8a), cuff: 0x2f5f5c, bottomColor: TAN, shoes: LEATHER }),
  chuKySu: styled('nam', 'gvm_muoi_tieu', 'mai_nam_khong', 'sang', 'vet-mong', { rise: 1, hairColor: 'muoi_tieu', glasses: 0x4a4a55 }, { shoes: LEATHER }),
  // Người già
  baNgoai: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_giua', hairColor: 'bac_trang', skin: 'vang', accessories: ['thun_den'], old: true, rise: -2, outfit: { top: 'do-bo', topColor: cloth(0x7f9f7a), accent: 0xfbe9c8, longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: sandal(0x6b4a3a) } },
  baGiao: styled('nu', 'gvn_xoan_ngan', 'ngoi_lech', 'sang', 'cardigan', { hairColor: 'bac_trang', old: true, rise: -2, glasses: 0x8a5a5a }, { topColor: cloth(0xb96f7f), cuff: 0x8f4f60, bottom: 'dai', bottomColor: cloth(0x6a5a6e) }),
  baNamBo: { gender: 'nu', hairStyle: 'gvn_bui_gay', fringe: 'ngoi_giua', hairColor: 'muoi_tieu', skin: 'ngam', accessories: [], old: true, rise: -2, worn: [['khan_quang', 0x5a4a50]], outfit: { top: 'so-mi', topColor: cloth(0x9a6a50), longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: sandal(0x8a5a3a) } },
  ongNgoai: styled('nam', 'gvm_hoi_tran', 'mai_nam_khong', 'sang', 'gi-le-tram', { hairColor: 'bac_trang', old: true, rise: -1, glasses: 0x5a5a66 }, { topColor: cloth(0x7a8a6a), bottomColor: CHARCOAL, shoes: LEATHER }),
  ongLaoNong: { gender: 'nam', hairStyle: 'gvm_dau_troc', fringe: 'mai_nam_khong', hairColor: 'bac_trang', skin: 'ngam', accessories: [], old: true, rise: -1, outfit: { top: 'ba-lo', topColor: WHITE, bottom: 'dai', bottomColor: cloth(0x6f7f94), shoes: sandal(0x4a3a34) } },
};

/** Người bán đứng cạnh xe đẩy, quán nước. */
export const SELLERS: Record<string, Person> = {
  coBanhMi: { gender: 'nu', hairStyle: 'gvn_duoi_thap', fringe: 'ngoi_giua', hairColor: 'nau_dam', skin: 'vang', accessories: [], worn: ['tap_de', 'non_la'], outfit: { top: 'caro', topColor: cloth(0x7fa7c9), accent: 0xf3ead6, longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: sandal(0xd98a5a) } },
  chuNuocMia: { gender: 'nam', hairStyle: 'nam_crew', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'ngam', accessories: [], worn: [['tap_de', 0x6fae7a], ['mu_luoi_trai', 0xc8574c]], outfit: { top: 'thun', topColor: CREAM, accent: 0xc8574c, bottom: 'dai', bottomColor: OLIVE, shoes: sandal(0x4f76a6) } },
  baTraDa: { gender: 'nu', hairStyle: 'nu_bui_thap', fringe: 'ngoi_giua', hairColor: 'bac_trang', skin: 'vang', accessories: ['thun_den'], old: true, rise: -1, worn: ['tui_bao_tu'], outfit: { top: 'do-bo', topColor: cloth(0x8c6fa8), accent: 0xf6d3a0, bottom: 'dai', bottomColor: cloth(0x8c6fa8), shoes: sandal(0x5f8f7a) } },
};
/** Chỉ xuất hiện cùng xe hoặc gánh hàng, xem `hang-rong.ts`. */
export const ON_THE_MOVE: Record<string, Person> = {
  shipper: { gender: 'nam', hairStyle: 'nam_hoc_sinh', fringe: 'mai_nam_tia', hairColor: 'nau_dam', skin: 'vang', accessories: [], worn: [['mu_bao_hiem', 0x5fae7f]], outfit: { top: 'khoac', topColor: cloth(0x5fae7f), accent: 0x3c4a44, longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: SHOES_DARK } },
  coGanh: { gender: 'nu', hairStyle: 'gvn_bui_gay', fringe: 'ngoi_giua', hairColor: 'nau_dam', skin: 'ngam', accessories: [], worn: ['non_la'], outfit: { top: 'so-mi', topColor: cloth(0x9a6a50), longSleeve: true, bottom: 'dai', bottomColor: CHARCOAL, shoes: sandal(0x8a5a3a) } },
  chiTraiCay: { gender: 'nu', hairStyle: 'nu_duoi_ngua_thap', fringe: 'mai_cheo', hairColor: 'nau_dam', skin: 'ngam', accessories: ['thun_den'], worn: ['mu_vanh', 'khau_trang'], outfit: { top: 'khoac', topColor: cloth(0xe39bb0), accent: 0xf6efe0, longSleeve: true, bottom: 'dai', bottomColor: NAVY, shoes: sandal(0x7a5a9a) } },
  boTre: styled('nam', 'nam_re_gon', 'mai_nam_cheo', 'vang', 'so-mi-xanh', {}, { bottomColor: CHARCOAL }),
  beNho: styled('nu', 'nu_hai_bim_toc', 'mai_bang', 'vang', 'so-mi-trang', kid('tieu-hoc', { worn: ['khan_quang', ['ba_lo', 0xe58fb0]] })),
  chiAoXanh: { gender: 'nu', hairStyle: 'nu_ngang_vai_thang', fringe: 'mai_cheo', hairColor: 'nau_dam', skin: 'vang', accessories: [], worn: ['khau_trang'], outfit: { top: 'khoac', topColor: cloth(0x86b6d6), accent: 0xf6efe0, longSleeve: true, bottom: 'dai', bottomColor: JEANS_DARK, shoes: SHOES_WHITE } },
  anhAoCam: { gender: 'nam', hairStyle: 'nam_undercut', fringe: 'mai_nam_vuot', hairColor: 'nau_dam', skin: 'ngam', accessories: [], outfit: { top: 'soc', topColor: cloth(0xe89a5c), accent: 0xf6e3c0, bottom: 'dai', bottomColor: DENIM, shoes: SHOES_WHITE } },
  coAoHong: styled('nu', 'nu_dai_thang', 'mai_bay', 'sang', 'ao-phao', {}, { topColor: cloth(0xf0b4c0), cuff: 0xd98fa0, bottomColor: CHARCOAL, shoes: SHOES_WHITE }),
  nuSinhXeDap: styled('nu', 'nu_dai_chu_u', 'mai_thua', 'vang', 'ao-dai-trang', { worn: [['ba_lo', 0x9a80c4]] }),
};
/** Thợ dọn nhà, mặc đồng phục cam của đội xe. */
export const PORTERS: Record<string, Person> = {
  anhKhuan: { gender: 'nam', hairStyle: 'nam_crew', fringe: 'mai_nam_khong', hairColor: 'nau_dam', skin: 'ngam', accessories: [], rise: 2, worn: [['mu_luoi_trai', 0x3f6f9f]], outfit: { top: 'thun', topColor: cloth(0xf08a4b), accent: 0xfff0d0, bottom: 'dai', bottomColor: NAVY, shoes: LEATHER } },
  chuKhuan: { gender: 'nam', hairStyle: 'gvm_re_chuan', fringe: 'mai_nam_khong', hairColor: 'muoi_tieu', skin: 'vang', accessories: [], rise: 0, worn: [['mu_luoi_trai', 0x3f6f9f]], outfit: { top: 'thun', topColor: cloth(0xf08a4b), accent: 0xfff0d0, bottom: 'dai', bottomColor: CHARCOAL, shoes: LEATHER } },
};
/** Những người có dải hình đủ mọi tư thế trong `STRIP_POSES`. */
export const EVERYONE: Record<string, Person> = { ...SAMPLES, ...NEIGHBOURS, ...TENANTS, ...SELLERS, ...PORTERS };
