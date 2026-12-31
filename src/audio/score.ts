/** Nhạc nền viết riêng cho game: ngũ cung C D F G A, chủ âm F. Mỗi ô nhịp 8 nốt móc đơn, dấu `-` là ngân tiếp. */
const A = ['g4 - a4 c5 - a4 g4 -', 'f4 - g4 a4 - g4 f4 d4', 'c4 - d4 f4 - g4 a4 -', 'g4 - - - - - f4 g4'];
const A2 = ['a4 - c5 d5 - c5 a4 -', 'g4 - a4 g4 - f4 d4 -', 'f4 - g4 a4 - f4 d4 c4', 'f4 - - - - - - -'];
const B = ['c5 - d5 f5 - d5 c5 -', 'a4 - c5 d5 - c5 a4 g4', 'f4 - a4 c5 - a4 g4 f4', 'g4 - - - a4 - c5 -'];
const B2 = ['d5 - c5 a4 - c5 d5 -', 'c5 - a4 g4 - a4 f4 -', 'd4 - f4 g4 - a4 g4 f4', 'f4 - - - - - - -'];
/** Chỉ còn tiếng đệm, cho tai nghỉ. */
const REST = ['- - - - - - - -', '- - - - - - - -', '- - - - c5 - a4 -', 'g4 - - - - - - -'];

/** Hợp âm của từng câu: nốt trầm, rồi ba nốt rải. */
const F = ['f2', 'f3', 'a3', 'c4'], DM = ['d2', 'd3', 'f3', 'a3'], BB = ['a#1', 'f3', 'a#3', 'd4'], C = ['c2', 'g3', 'c4', 'd4'];
const CHORDS = { a: [F, DM, BB, C], a2: [F, DM, BB, F], b: [BB, F, DM, C], b2: [BB, F, C, F] };

const SONG: readonly (readonly [readonly string[], readonly (readonly string[])[]])[] = [
  [REST, CHORDS.a], [A, CHORDS.a], [A2, CHORDS.a2], [B, CHORDS.b], [B2, CHORDS.b2], [REST, CHORDS.a], [A, CHORDS.a], [A2, CHORDS.a2], [B2, CHORDS.b2],
];

export type Voice = 'lead' | 'pluck' | 'bass';
export interface Note {
  /** Tính bằng móc đơn từ đầu bài. */
  at: number;
  length: number;
  frequency: number;
  voice: Voice;
}

const SEMITONES: Record<string, number> = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 };
/** `a4` là 440 Hz. */
export function frequencyOf(name: string): number {
  const [, key, octave] = /^([a-g]#?)(\d)$/.exec(name) ?? [], step = key === undefined ? undefined : SEMITONES[key];
  if (step === undefined) throw new Error(`Không có nốt ${name}`);
  return 440 * 2 ** ((step - 9) / 12 + Number(octave) - 4);
}

const BAR = 8;
/** Thứ tự rải ba nốt hợp âm trong một ô nhịp, bỏ phách đầu cho nốt trầm. */
const ARPEGGIO = [null, 1, 2, 3, null, 2, 3, 2] as const;

export const songLength = SONG.length * 4 * BAR;
export const songNotes: readonly Note[] = SONG.flatMap(([tune, chords], phrase) => tune.flatMap((bar, i) => {
  const start = (phrase * 4 + i) * BAR, tokens = bar.split(' '), chord = chords[i]!;
  if (tokens.length !== BAR) throw new Error(`Ô nhịp "${bar}" không đủ ${BAR} nốt`);
  const lead = tokens.flatMap((name, at): Note[] => {
    if (name === '-') return [];
    const next = tokens.findIndex((other, k) => k > at && other !== '-');
    return [{ at: start + at, length: (next < 0 ? BAR : next) - at, frequency: frequencyOf(name), voice: 'lead' }];
  });
  const plucks = ARPEGGIO.flatMap((k, at): Note[] => (k === null ? [] : [{ at: start + at, length: 2, frequency: frequencyOf(chord[k]!), voice: 'pluck' }]));
  return [...lead, ...plucks, { at: start, length: BAR, frequency: frequencyOf(chord[0]!), voice: 'bass' as const }];
})).sort((a, b) => a.at - b.at);
