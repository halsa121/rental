// Nhân vật tách lớp. Khung và dáng lấy từ mẫu "girl" đã duyệt (girl-goc.lua), phần bị tóc che được vẽ bù.
// Mỗi lớp là lưới ký tự; ký tự cho biết chất liệu, nên đổi màu chỉ là đổi dải màu.
import { readFileSync } from 'node:fs';
import { Pic } from './kit.mjs';

export const W = 48;
export const H = 64;
export const ANCHOR = [24, 61];
export const ANIMS = { idle: { from: 0, frames: 8, fps: 3 }, walk: { from: 8, frames: 8, fps: 10 } };

const source = readFileSync(new URL('./girl-goc.lua', import.meta.url), 'utf8');
export const BASE_PAL = Object.fromEntries([...source.matchAll(/\["(.)"\]="(#\w{6})"/g)].map((m) => [m[1], m[2]]));

function readFrames(name) {
  const start = source.indexOf(`local ${name} =`);
  const rows = [...source.slice(start, source.indexOf('\n}', start)).matchAll(/"([^"\n]{48})"/g)].map((m) => m[1]);
  return Array.from({ length: rows.length / H }, (_, i) => rows.slice(i * H, (i + 1) * H));
}
export const ORIGINAL = [...readFrames('IDLE'), ...readFrames('WALK')];

/** Đầu nhấp nhô bao nhiêu px so với frame đầu của mỗi hoạt ảnh. */
const HEAD_DY = [0, 0, 1, 1, 0, 0, 1, 0, 0, -1, -2, -1, 0, -1, -2, -1];
const isSide = (f) => f >= 8;

/** Dải màu theo chất liệu, ký tự từ tối tới sáng. */
export const MATERIALS = {
  toc: '12345',
  da: 'utps',
  ao: 'ZYXW',
  tay: 'abc',
  quan: 'ABCDEF',
  giay: 'mnoq',
};
const materialOf = {};
for (const [name, letters] of Object.entries(MATERIALS)) for (const l of letters) materialOf[l] = name;

const blank = () => Array.from({ length: H }, () => new Array(W).fill('.'));
function put(grid, x, y, rows) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && grid[y + j]) grid[y + j][x + i] = ch; }));
}

// ---- Đầu trọc, nằm dưới tóc -------------------------------------------------
const HEAD_FRONT = [ // x 13, y 5
  '........ssssssss........',
  '......ssssssssssss......',
  '.....ssssssssssssss.....',
  '....ssssssssssssssss....',
  '....ssssssssssssssss....',
  '....ssssssssssssssss....',
  '....ssssssssssssssss....',
  '....ssssssssssssssss....',
  '....ssssssssssssssss....',
  '.uu.ssssssssssssssss....',
  'uttsssssssssssssssss....',
  'utusssssssssssssssss....',
  '.utsssssssssssssssss....',
  '..uussssssssssssssss....',
  '....tssssssssssssst.....',
  '.....tssssssssssst......',
  '......uttttttttu........',
  '........uttttu..........',
  '........uttttu..........',
];
const HEAD_SIDE = [ // x 14, y 6
  '......sssssss.....',
  '....sssssssssss...',
  '...sssssssssssss..',
  '..ssssssssssssss..',
  '..sssssssssssssss.',
  '.ssssssssssssssss.',
  '.ssssssssssssssss.',
  '.ssssssssssssssss.',
  '.ssssssssssssssss.',
  '.sssssssssssssssss',
  '.sssssssssusssssss',
  '.tssssssssttssssss',
  '..tsssssssuttsssss',
  '...tssssssssssssss',
  '....ttsssssssssss.',
  '......ttsssssssu..',
  '.......uttsssss...',
  '.......utttttt....',
  '.......uttt.......',
  '.......uttt.......',
];

// ---- Áo: vẽ bù phần vai bị tóc che ------------------------------------------
const TORSO_FRONT = [ // x 13, y 23
  '......aabYYYYbbaa.....',
  '....aabbbbbbbbbXbaa...',
  '...abccXXXXXXXXXccba..',
  '..abccbXXWWWXXXXbccba.',
  '..acbbaXWWWWWXXXabbca.',
  '.abcbbaXWWWWXXYYabbcba',
  '.acbbbaXWWWWXXYYabbbca',
  '.accbbaXWWWXXXXYabbcca',
  '.aacbaaYXWWXXWXXabbcaa',
];

function layersOf(f) {
  const src = ORIGINAL[f];
  const side = isSide(f);
  const dy = HEAD_DY[f];
  const than = blank(), quan = blank(), giay = blank(), ao = blank(), toc = blank();
  put(than, side ? 14 : 13, (side ? 6 : 5) + dy, side ? HEAD_SIDE : HEAD_FRONT);
  if (!side) put(ao, 13, 23 + dy, TORSO_FRONT);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ch = src[y][x];
      if (ch === '.' || ch === 'g') continue;
      const m = materialOf[ch];
      const layer = m === 'toc' ? toc : m === 'quan' ? quan : m === 'giay' ? giay : m === 'ao' || m === 'tay' ? ao : than;
      layer[y][x] = ch;
    }
  }
  if (side) { // lưng áo: chỗ tóc dài che thì nối tiếp mép lưng phía dưới
    for (let y = 22 + dy; y < 33 + dy; y++) {
      const arm = ao[y].findIndex((c) => materialOf[c] === 'tay');
      const back = 20 + (y < 24 + dy ? 1 : 0);
      const end = arm < 0 ? 24 : arm;
      for (let x = back; x < end; x++) if (ao[y][x] === '.') ao[y][x] = x === back ? 'Y' : 'X';
      for (let x = end; x < 30; x++) if (ao[y][x] === '.' && materialOf[src[y][x]] === 'toc') ao[y][x] = 'Y';
    }
  }
  return { than, quan, giay, ao, toc };
}
const BASE = ORIGINAL.map((_, f) => layersOf(f));

// ---- Kiểu tóc ---------------------------------------------------------------
const NGAN_FRONT = [ // x 13, y 3
  '.......11111111111......',
  '.....114444443333311....',
  '...1144555444433333311..',
  '..114455544443333333321.',
  '..144554433344433333321.',
  '.11445443333444333333221',
  '.13444433334443333333221',
  '.13344333344333334332221',
  '.13343333443333343322221',
  '.12333334433.33433132221',
  '.12333.3433...331.133221',
  '.1223...33.....1...13221',
  '.122................1221',
  '..12.................21.',
];
const NGAN_SIDE = [ // x 12, y 4
  '......11111111.....',
  '....1144443333111..',
  '...114455443333331.',
  '..11445544333333331',
  '.114455443333333331',
  '.114454433333333331',
  '.13444433333331.131',
  '.1344433333331...1.',
  '.133433333331......',
  '.123333333321......',
  '.12333333321.......',
  '.1223333322........',
  '.122333332.........',
  '..1223332..........',
  '..122233...........',
  '...112221..........',
  '.....111...........',
];
const BUN_FRONT = [ // x 13, y 3
  '........1111111111......',
  '......114444433331......',
  '....114455444333331.1...',
  '...11445544123333333311.',
  '..114455433.112333333321',
  '..14454433...11233333321',
  '..1444333......113333221',
  '.114433...........133221',
  '.13433.............13221',
  '.1333...............1321',
  '.123.................321',
  '.12...................21',
];
const BUN_SIDE = [ // x 6, y 4
  '............11111111.....',
  '..........1144443333111..',
  '.........114455443333331.',
  '........11445544333333331',
  '.......114455443333333331',
  '...1111114454433333331131',
  '..1344313444433333331....',
  '.134443313444333333......',
  '.134433313443333332......',
  '.134333313433333332......',
  '.123333213333333321......',
  '..12222113333333322......',
  '...1111112333333322......',
  '.......1223333322........',
  '........122333221........',
  '.........1122211.........',
];

/** Tai bên phải: tóc dài che mất nên chỉ các kiểu để lộ tai mới có. */
const RIGHT_EAR = ['.uu.', 'sttu', 'ssut', 'sts.', 'uu..']; // x 33, y 14
const drawnHair = (front, fx, side, sx) => (f) => {
  const g = blank();
  if (isSide(f)) put(g, sx, 4 + HEAD_DY[f], side);
  else {
    put(g, 33, 14 + HEAD_DY[f], RIGHT_EAR);
    put(g, fx, 3 + HEAD_DY[f], front);
  }
  return g;
};
/** Tóc dài cắt ngang vai. */
const bob = (f) => {
  const cut = 21 + HEAD_DY[f];
  return BASE[f].toc.map((row, y) => row.map((ch, x) => {
    if (ch === '.' || y > cut) return '.';
    return y === cut || (y === cut - 1 && BASE[f].toc[y][x - 1] === '.') ? '1' : ch;
  }));
};

// ---- Kiểu áo ----------------------------------------------------------------
/** Tay ngắn: dưới khuỷu là da. */
const SKIN_ARM = { a: 'u', b: 't', c: 's' };
const shortSleeve = (f) => {
  const elbow = 30 + HEAD_DY[f];
  return BASE[f].ao.map((row, y) => row.map((ch) => (y > elbow && SKIN_ARM[ch] ? SKIN_ARM[ch] : ch)));
};

const all = (make) => ORIGINAL.map((_, f) => make(f));
/** Thứ tự vẽ từ sau ra trước. */
export const ORDER = ['quan', 'giay', 'than', 'ao', 'toc'];
/** Lưới vẽ tay, dùng lại khi sinh Lua. */
export const GRIDS = { HEAD_FRONT, HEAD_SIDE, TORSO_FRONT, RIGHT_EAR, NGAN_FRONT, NGAN_SIDE, BUN_FRONT, BUN_SIDE, HEAD_DY };
export const LAYERS = {
  than: { 'nguoi-lon': all((f) => BASE[f].than) },
  quan: { jean: all((f) => BASE[f].quan) },
  giay: { bup: all((f) => BASE[f].giay) },
  ao: { raglan: all((f) => BASE[f].ao), 'tay-ngan': all(shortSleeve) },
  toc: { dai: all((f) => BASE[f].toc), bob: all(bob), ngan: all(drawnHair(NGAN_FRONT, 13, NGAN_SIDE, 12)), bui: all(drawnHair(BUN_FRONT, 13, BUN_SIDE, 6)) },
};

/** Dải màu, tối tới sáng, dài đúng bằng số ký tự của chất liệu. */
export const RAMPS = {
  toc: {
    nau: [...MATERIALS.toc].map((l) => BASE_PAL[l]),
    den: ['#12101a', '#211e2b', '#322f3f', '#494659', '#6a667c'],
    hung: ['#3f1410', '#6d2417', '#96381d', '#bb5427', '#dc7c3d'],
    bac: ['#4a4652', '#77727e', '#9f9aa3', '#c3bfc4', '#e4e1e2'],
  },
  da: {
    sang: [...MATERIALS.da].map((l) => BASE_PAL[l]),
    ngam: ['#a85c38', '#d49366', '#d97f62', '#e8b583'],
  },
  ao: {
    trang: [...MATERIALS.ao].map((l) => BASE_PAL[l]),
    'xanh-la': ['#2c6350', '#3f8567', '#56a57d', '#7cc497'],
    'vang-nghe': ['#a8641e', '#d08a2a', '#eaae3f', '#f7cd6b'],
    'hoa-ca': ['#6b3a5e', '#945079', '#b96a92', '#d991ad'],
  },
  tay: {
    den: [...MATERIALS.tay].map((l) => BASE_PAL[l]),
    'xanh-la': ['#214b3f', '#2f6b55', '#4a9472'],
    'vang-nghe': ['#7f4716', '#b87324', '#dc9a34'],
    'hoa-ca': ['#4f2a48', '#7a4167', '#a55c83'],
  },
  quan: {
    jean: [...MATERIALS.quan].map((l) => BASE_PAL[l]),
    'kaki': ['#4a3524', '#8a6a47', '#a98659', '#c2a172', '#d8bd90', '#ecdab8'],
    'den': ['#17171f', '#2a2a36', '#3a3a48', '#4b4b5a', '#5f5f6f', '#7c7c8c'],
    'tim-than': ['#1d2142', '#333a66', '#444d80', '#5a6498', '#7680b0', '#9aa3c8'],
  },
  giay: {
    den: [...MATERIALS.giay].map((l) => BASE_PAL[l]),
    nau: ['#2e1a12', '#5a3823', '#83573a', '#a87a55'],
  },
};

/** Bốn mẫu để duyệt. */
export const SAMPLES = {
  girl: { toc: ['dai', 'nau'], ao: ['raglan', 'trang'], tay: 'den', quan: ['jean', 'jean'], da: 'sang', giay: ['bup', 'den'] },
  'nam-sinh': { toc: ['ngan', 'den'], ao: ['tay-ngan', 'xanh-la'], tay: 'xanh-la', quan: ['jean', 'kaki'], da: 'ngam', giay: ['bup', 'nau'] },
  'co-bob': { toc: ['bob', 'hung'], ao: ['raglan', 'vang-nghe'], tay: 'vang-nghe', quan: ['jean', 'tim-than'], da: 'sang', giay: ['bup', 'nau'] },
  'bac-gai': { toc: ['bui', 'bac'], ao: ['raglan', 'hoa-ca'], tay: 'hoa-ca', quan: ['jean', 'den'], da: 'sang', giay: ['bup', 'nau'] },
};

export function paint(grid, pal = BASE_PAL) {
  return new Pic(W, H).grid(0, 0, grid.map((r) => r.join('')), pal);
}

export function compose(look, f) {
  const pal = { ...BASE_PAL };
  const swap = (material, name) => [...MATERIALS[material]].forEach((l, i) => { pal[l] = RAMPS[material][name][i]; });
  swap('toc', look.toc[1]);
  swap('ao', look.ao[1]);
  swap('tay', look.tay);
  swap('quan', look.quan[1]);
  swap('giay', look.giay[1]);
  swap('da', look.da);
  const pic = new Pic(W, H);
  for (const layer of ORDER) {
    const style = layer === 'than' ? 'nguoi-lon' : look[layer][0];
    pic.lay(paint(LAYERS[layer][style][f], pal));
  }
  return pic;
}
