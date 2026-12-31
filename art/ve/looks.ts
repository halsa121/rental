import type { AdultHair, AdultHairColor } from './looksAdult';

/** Danh mục kiểu tóc và mái. Cách vẽ nằm ở `hair.ts`. */

export const FRINGES = {
  // Nữ
  mai_thua: { label: 'mái thưa', gender: 'nu' },
  mai_bang: { label: 'mái bằng', gender: 'nu' },
  mai_bay: { label: 'mái bay', gender: 'nu' },
  mai_cheo: { label: 'mái chéo', gender: 'nu' },
  ngoi_giua: { label: 'rẽ ngôi giữa', gender: 'nu' },
  ngoi_lech: { label: 'rẽ ngôi lệch', gender: 'nu' },
  mai_kep: { label: 'mái kẹp gọn', gender: 'nu' },
  // Nam
  mai_nam_bang: { label: 'mái bằng', gender: 'nam' },
  mai_nam_tia: { label: 'mái tỉa thưa', gender: 'nam' },
  mai_nam_cheo: { label: 'mái vuốt chéo', gender: 'nam' },
  mai_nam_hai_ben: { label: 'mái rẽ hai bên', gender: 'nam' },
  mai_nam_phay: { label: 'mái dấu phẩy', gender: 'nam' },
  mai_nam_vuot: { label: 'vuốt ngược trước trán', gender: 'nam' },
  mai_nam_khong: { label: 'không mái', gender: 'nam' },
} as const;
export type Fringe = keyof typeof FRINGES;

const ALL = ['mai_thua', 'mai_bang', 'mai_bay', 'mai_cheo', 'ngoi_giua', 'ngoi_lech', 'mai_kep'] as const;
const SOFT = ['mai_thua', 'mai_bang', 'mai_bay', 'mai_cheo'] as const;
const nu = <L extends string>(label: L, weight: number, fringes: readonly Fringe[] = ALL) => ({ label, gender: 'nu' as const, weight, fringes });
const nam = <L extends string>(label: L, weight: number, ...fringes: readonly Fringe[]) => ({ label, gender: 'nam' as const, weight, fringes });

export const HAIR_STYLES = {
  // --- Nữ -------------------------------------------------------------------
  nu_dai_thang: nu('Tóc dài thẳng', 8),
  nu_dai_ngang_eo: nu('Tóc dài ngang eo', 4),
  nu_dai_tang: nu('Tóc dài tỉa tầng', 4),
  nu_dai_chu_u: nu('Tóc dài cắt chữ U', 3),
  nu_hush: nu('Tóc dài tỉa lơi', 3, SOFT),
  nu_gon_nhe: nu('Tóc gợn sóng tự nhiên', 4),
  nu_ngang_xuong_don: nu('Tóc ngang xương đòn', 4),
  nu_ngang_vai_thang: nu('Tóc ngang vai thẳng', 5),
  nu_ngang_vai_tang: nu('Tóc ngang vai tỉa tầng', 3),
  nu_lo_cup_c: nu('Tóc lỡ uốn cụp chữ C', 3),
  nu_bob_co_dien: nu('Tóc ngắn ngang cằm', 3),
  nu_bob_bang: nu('Tóc ngang cằm cắt bằng', 2),
  nu_bob_cup: nu('Tóc ngang cằm uốn cụp', 3),
  nu_bob_tang: nu('Tóc ngang cằm tỉa tầng', 2),
  nu_bob_dai: nu('Tóc ngắn chấm vai', 3),
  nu_nam: nu('Tóc nấm', 1, ['mai_bang', 'mai_thua']),
  nu_wolf: nu('Tóc tỉa đuôi dài ngắn', 1, SOFT),
  nu_tomboy: nu('Tóc tém cá tính', 1, ['mai_thua', 'mai_cheo', 'ngoi_lech']),
  nu_pixie: nu('Tóc tém ngắn', 1, ['mai_cheo', 'mai_thua', 'ngoi_lech']),
  nu_duoi_ngua_cao: nu('Tóc đuôi ngựa cao', 6),
  nu_duoi_ngua_vua: nu('Tóc đuôi ngựa vừa', 5),
  nu_duoi_ngua_thap: nu('Tóc đuôi ngựa thấp', 4),
  nu_nua_dau: nu('Tóc buộc nửa đầu', 4),
  nu_nua_dau_no: nu('Tóc nửa đầu buộc ruy băng', 3),
  nu_bui_cang_cua: nu('Tóc búi kẹp càng cua', 3),
  nu_nua_dau_cang_cua: nu('Tóc nửa đầu kẹp càng cua', 3),
  nu_bui_cao_roi: nu('Tóc búi cao rối', 3),
  nu_bui_thap: nu('Tóc búi thấp gọn', 2),
  nu_hai_chum_cao: nu('Tóc hai chùm cao', 1),
  nu_hai_chum_thap: nu('Tóc hai chùm thấp', 3),
  nu_duoi_ngua_lech: nu('Tóc đuôi ngựa lệch', 2),
  nu_hai_bim_toc: nu('Tóc hai bím', 4),
  nu_bim_sau: nu('Tóc tết một bím sau', 3),
  nu_bim_lech: nu('Tóc tết bím lệch', 2),
  nu_nua_dau_tet: nu('Tóc nửa đầu tết', 2),
  nu_tet_phap: nu('Tóc tết kiểu Pháp hai bên', 1),
  nu_tet_ha_lan: nu('Tóc tết kiểu Hà Lan hai bên', 1),
  nu_tet_xuong_ca: nu('Tóc tết xương cá', 1),
  nu_tet_bong: nu('Tóc tết bong bóng', 1),
  // --- Nam ------------------------------------------------------------------
  nam_cua: nam('Tóc cua', 2, 'mai_nam_khong'),
  nam_crew: nam('Tóc húi cua cao', 3, 'mai_nam_khong', 'mai_nam_vuot'),
  nam_crop: nam('Tóc ngắn mái bằng', 3, 'mai_nam_bang', 'mai_nam_tia'),
  nam_crop_tia: nam('Tóc ngắn mái tỉa', 3, 'mai_nam_tia', 'mai_nam_bang'),
  nam_french_crop: nam('Tóc ngắn kiểu Pháp', 2, 'mai_nam_bang'),
  nam_ivy: nam('Tóc ngắn rẽ lệch', 2, 'mai_nam_cheo', 'mai_nam_vuot'),
  nam_re_gon: nam('Tóc rẽ ngôi gọn', 4, 'mai_nam_cheo', 'mai_nam_vuot'),
  nam_chai_lech: nam('Tóc chải lệch ngắn', 2, 'mai_nam_cheo'),
  nam_dinh: nam('Tóc đinh vuốt dựng', 3, 'mai_nam_vuot', 'mai_nam_tia'),
  nam_noi_up: nam('Tóc nồi úp', 1, 'mai_nam_bang'),
  nam_hoc_sinh: nam('Tóc học sinh', 8, 'mai_nam_bang', 'mai_nam_tia', 'mai_nam_cheo'),
  nam_tang_ngan: nam('Tóc ngắn tỉa tầng', 4, 'mai_nam_tia', 'mai_nam_cheo'),
  nam_two_block: nam('Tóc cạo gáy mái dài', 5, 'mai_nam_tia', 'mai_nam_bang', 'mai_nam_hai_ben', 'mai_nam_phay'),
  nam_dandy: nam('Tóc lãng tử', 2, 'mai_nam_cheo', 'mai_nam_vuot'),
  nam_rem: nam('Tóc rẽ mái rèm', 3, 'mai_nam_hai_ben'),
  nam_ngoi_6_4: nam('Tóc rẽ ngôi 6/4', 4, 'mai_nam_cheo', 'mai_nam_vuot'),
  nam_ngoi_7_3: nam('Tóc rẽ ngôi 7/3', 4, 'mai_nam_cheo', 'mai_nam_vuot'),
  nam_dau_phay: nam('Tóc dấu phẩy', 3, 'mai_nam_phay'),
  nam_mai_roi: nam('Tóc mái rối', 3, 'mai_nam_tia'),
  nam_mai_xeo: nam('Tóc mái xéo', 3, 'mai_nam_cheo'),
  nam_uon_bong: nam('Tóc uốn phồng nhẹ', 2, 'mai_nam_tia', 'mai_nam_hai_ben'),
  nam_xoan_mem: nam('Tóc xoăn bồng', 1, 'mai_nam_tia', 'mai_nam_bang'),
  nam_undercut: nam('Tóc cạo sát hai bên', 3, 'mai_nam_vuot', 'mai_nam_cheo'),
  nam_taper: nam('Tóc vuốt thon gáy', 2, 'mai_nam_tia', 'mai_nam_cheo'),
  nam_low_fade: nam('Tóc cạo mờ thấp', 2, 'mai_nam_tia', 'mai_nam_vuot'),
  nam_mid_fade: nam('Tóc cạo mờ vừa', 2, 'mai_nam_vuot', 'mai_nam_bang'),
  nam_quiff: nam('Tóc vuốt phồng ngắn', 2, 'mai_nam_vuot'),
  nam_quiff_tia: nam('Tóc vuốt phồng tỉa', 2, 'mai_nam_vuot'),
  nam_mao_ga: nam('Tóc mào gà nhẹ', 1, 'mai_nam_vuot'),
  nam_vuot_nguoc: nam('Tóc vuốt ngược', 1, 'mai_nam_vuot'),
  nam_mullet: nam('Tóc đuôi vịt ngắn', 1, 'mai_nam_tia', 'mai_nam_bang'),
  nam_mullet_tang: nam('Tóc đuôi vịt tỉa tầng', 1, 'mai_nam_tia', 'mai_nam_hai_ben'),
  nam_wolf: nam('Tóc đuôi sói', 1, 'mai_nam_tia', 'mai_nam_hai_ben'),
  nam_leaf: nam('Tóc rẽ hình lá', 2, 'mai_nam_hai_ben'),
  nam_mai_xoan: nam('Tóc mái xoăn', 2, 'mai_nam_tia'),
  nam_gon_ngan: nam('Tóc ngắn gợn tự nhiên', 3, 'mai_nam_tia', 'mai_nam_cheo'),
  nam_moi_ngu_day: nam('Tóc rối mới ngủ dậy', 2, 'mai_nam_tia'),
} as const;
export type HairStyle = keyof typeof HAIR_STYLES;
/** Mọi kiểu tóc vẽ được, kể cả tóc giáo viên trong `looksAdult.ts`. */
export type AnyHair = HairStyle | AdultHair;

/** Kiểu tóc cần dây buộc nên đi với chun, thun hoặc nơ. */
export const TIED_HAIR: readonly HairStyle[] = [
  'nu_duoi_ngua_cao', 'nu_duoi_ngua_vua', 'nu_duoi_ngua_thap', 'nu_nua_dau', 'nu_bui_cao_roi', 'nu_bui_thap', 'nu_hai_chum_cao', 'nu_hai_chum_thap', 'nu_duoi_ngua_lech',
  'nu_hai_bim_toc', 'nu_bim_sau', 'nu_bim_lech', 'nu_nua_dau_tet', 'nu_tet_phap', 'nu_tet_ha_lan', 'nu_tet_xuong_ca', 'nu_tet_bong',
];
export const CLAW_HAIR: readonly HairStyle[] = ['nu_bui_cang_cua', 'nu_nua_dau_cang_cua'];

export type HairColor = 'den' | 'nau_dam' | 'nau_sang' | 'xanh_than' | 'do_ruou' | 'xanh_reu' | AdultHairColor;
export type SkinTone = 'sang' | 'vang' | 'ngam';
export type Accessory = 'day_chun_vai' | 'kep_cang_cua' | 'thun_den' | 'no_toc';
/** Phần đầu của một người, đủ cho việc vẽ tóc và mặt. */
export interface Appearance {
  gender: 'nam' | 'nu';
  hairStyle: AnyHair;
  fringe: Fringe;
  hairColor: HairColor;
  skin: SkinTone;
  accessories: readonly Accessory[];
}
