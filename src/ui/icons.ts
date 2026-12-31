// Hình nhỏ 12 x 12 điểm cho các nút, vẽ bằng chữ để dễ sửa. Dấu chấm là trong suốt.

const COLORS: Record<string, string> = { k: '#3a1712', a: '#b4593a', y: '#f2c14e', w: '#fff6e4', b: '#5b9db0', g: '#4d8a56', s: '#a48b6a', r: '#c23b3f', c: '#aebcc4' };

const GRIDS = {
  // Người đứng hỏi trước cửa
  visitors: ['kkkkkk......', 'kaaaak.kkkk.', 'kaaaakkwwwwk', 'kaaaakkwkwkk', 'kaaaakkwwwwk', 'kaaaak.kkkk.', 'kayaakkbbbbk', 'kaaaakkbbbbk', 'kaaaakkbbbbk', 'kaaaak.kbbk.', 'kaaaak.kkkk.', 'kkkkkk.k..k.'],
  people: ['..kkk.......', '.kwwwk.kkk..', '.kwwwkkwwwk.', '.kwwwkkwwwk.', '..kkk.kwwwk.', '.kaaak.kkk..', 'kaaaaakbbbk.', 'kaaaaakbbbbk', 'kaaaaakbbbbk', 'kaaaaakbbbbk', 'kaaaaakbbbbk', 'kkkkkkkkkkkk'],
  build: ['.kkkkkkkk...', 'kcccccccckk.', 'kccccccccck.', 'kcccccccck..', '.kkkaakkk...', '...kaak.....', '...kaak.....', '...kaak.....', '...kaak.....', '...kaak.....', '...kaak.....', '...kkkk.....'],
  ads: ['.........kk.', '.......kkak.', '.....kkaaak.', '.kkkkaaaaak.', 'kwwkaaaaaakk', 'kwwkaaaaaayk', 'kwwkaaaaaakk', '.kkkkaaaaak.', '.kyk.kkaaak.', '.kyyk..kkak.', '..kyk....kk.', '..kkk.......'],
  estates: ['.....kk.....', '....kaak....', '...kaaaak...', '..kaaaaaak..', '.kaaaaaaaak.', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kwbbwkkkwk.', '.kwbbwkakwk.', '.kwwwwkakwk.', '.kwwwwkakwk.', '.kkkkkkkkkk.'],
  ledger: ['.kkkkkkkkk..', 'kagwwwwwwwk.', 'kagwkkkkkwk.', 'kagwwwwwwwk.', 'kagwkkkkkwk.', 'kagwwwwwwwk.', 'kagwkkkwkkkk', 'kagwwwwkyyyk', 'kagwkkkkywyk', 'kagwwwwkyyyk', '.kkkkkkkkkk.', '............'],
  goals: ['kkkkkkkkkkkk', 'kykyyyyyykyk', 'kykyywyyykyk', 'kykyywyyykyk', '.kkyyyyyykk.', '..kyyyyyyk..', '...kyyyyk...', '....kyyk....', '.....kk.....', '....kyyk....', '...kaaaak...', '...kkkkkk...'],
  news: ['............', 'kkkkkkkkkk..', 'kwwwwwwwwk..', 'kwkkkkkkwkkk', 'kwwwwwwwwkwk', 'kwbbbwkkwkwk', 'kwbbbwwwwkwk', 'kwbbbwkkwkwk', 'kwwwwwwwwkwk', 'kwkkkkkkwkwk', 'kwwwwwwwwkwk', '.kkkkkkkkkk.'],
  info: ['...kkkkkk...', '..k......k..', '.k...kk...k.', 'k....kk....k', 'k..........k', 'k...kkk....k', 'k....kk....k', 'k....kk....k', 'k....kk....k', '.k..kkkk..k.', '..k......k..', '...kkkkkk...'],
  menu: ['............', '.kkkkkkkkkk.', '.kkkkkkkkkk.', '............', '............', '.kkkkkkkkkk.', '.kkkkkkkkkk.', '............', '............', '.kkkkkkkkkk.', '.kkkkkkkkkk.', '............'],
  // Thời tiết, tên trùng với `weathers` trong data/seasons.json
  dep: ['.....yy.....', '.y...yy...y.', '..y......y..', '....kkkk....', '...kyyyyk...', 'yy.kyyyyk.yy', 'yy.kyyyyk.yy', '...kyyyyk...', '....kkkk....', '..y......y..', '.y...yy...y.', '.....yy.....'],
  nong: ['.....rr.....', '.r...rr...r.', '..r......r..', '....kkkk....', '...kaaaak...', 'rr.kayyak.rr', 'rr.kayyak.rr', '...kaaaak...', '....kkkk....', '..r......r..', '.r...rr...r.', '.....rr.....'],
  'am-u': ['............', '............', '....kkkk....', '...kwwwwk...', '.kkwwwwwwkk.', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kccccccccck.', '.kkkkkkkkk..', '............', '............', '............'],
  mua: ['....kkkk....', '...kwwwwk...', '.kkwwwwwwkk.', 'kwwwwwwwwwwk', 'kcccccccccck', '.kkkkkkkkkk.', '............', '..b...b...b.', '..b...b...b.', '....b...b...', '....b...b...', '............'],
  'mua-to': ['....kkkk....', '...kcccck...', '.kkcccccckk.', 'kcccccccccck', 'kssssssssssk', '.kkkkkkkkkk.', '.b..b..b..b.', '.b..b..b..b.', '..b..b..b...', '..b..b..b...', 'b..b..b..b..', 'b..b..b..b..'],
  bao: ['....kkkk....', '...kssssk...', '.kksssssskk.', 'kssssssssssk', 'kssssssssssk', '.kkkkyykkkk.', '.b..yyy...b.', '.b.yyyyy..b.', '......yy....', '.b...yy...b.', '.b..yy....b.', '....y.......'],
  ret: ['.....bb.....', '..b..bb..b..', '...b.bb.b...', '....bbbb....', '.b...bb...b.', 'bbbbbbbbbbbb', 'bbbbbbbbbbbb', '.b...bb...b.', '....bbbb....', '...b.bb.b...', '..b..bb..b..', '.....bb.....'],
  nom: ['...k........', '..kbk.......', '..kbk...k...', '.kbbbk.kbk..', '.kbwbk.kbk..', '.kbbbkkbbbk.', '..kkk.kbwbk.', '......kbbbk.', '...k...kkk..', '..kbk.......', '.kbbbk......', '..kkk.......'],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof GRIDS;
export const isIcon = (name: string): name is IconName => name in GRIDS;

const SVG = 'http://www.w3.org/2000/svg', SIZE = 12;

/** `mono` thì vẽ bằng màu chữ của nút. Hình chỉ để trang trí, nút phải tự có chữ hoặc nhãn. */
export function icon(name: IconName, size = 24, mono = false): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [key, value] of Object.entries({ width: size, height: size, viewBox: `0 0 ${SIZE} ${SIZE}`, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true' })) svg.setAttribute(key, String(value));
  GRIDS[name].forEach((row, y) => {
    // Điểm cùng màu nằm cạnh nhau thì gộp thành một thanh
    for (const run of row.matchAll(/([a-z])\1*/g)) {
      const rect = document.createElementNS(SVG, 'rect');
      for (const [key, value] of Object.entries({ x: run.index, y, width: run[0].length, height: 1, fill: mono ? 'currentColor' : COLORS[run[1]!]! })) rect.setAttribute(key, String(value));
      svg.append(rect);
    }
  });
  return svg;
}
