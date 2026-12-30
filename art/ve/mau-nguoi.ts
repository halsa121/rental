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
