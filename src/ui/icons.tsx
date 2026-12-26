/** Biểu tượng pixel 16x16 cho thanh chức năng */
const COLORS: Record<string, string> = {
  o: '#3B2A33', r: '#D2685B', R: '#A84848', c: '#FBE7B6', C: '#E6C385', w: '#C18550', W: '#7A5236',
  g: '#73AA67', G: '#508054', b: '#8FB4C9', B: '#5C739A', y: '#F6CE66', Y: '#C68F37', s: '#BDC4CC', S: '#71828F', p: '#F4CBA8', k: '#6B4248',
};

const ICONS = {
  home: [
    '................', '.......oo.......', '.....oorroo.....', '...oorrrrrroo...', '.oorrrrrrrrrroo.', 'oRRRRRRRRRRRRRRo',
    '.occccccccccCCo.', '.ocbbbccccccCCo.', '.ocbbbcooooccCo.', '.ocbbbcowwocCCo.', '.ocCCCcowwocCCo.', '.occccCoyWocCCo.',
    '.occcccowwocCCo.', '.oooooooooooooo.', '................', '................',
  ],
  build: [
    '................', '.....ooooooo....', '....osssssssso..', '...osssssssssSo.', '...oSSSooowooSo.', '....ooo.owwo.oo.',
    '.......owwo.....', '......owwo......', '.....owwo.......', '....owwo..oooooo', '...owwo...oyyyYo', '..owwo....oyyYYo',
    '.oWWo.....oooooo', '.oWo......orrrRo', '..o.......oooooo', '................',
  ],
  people: [
    '................', '.....oooo.......', '....okkkko......', '...okkkkkko.....', '...okppppko.oo..', '...opopopooowwo.',
    '....opppp.owwwwo', '.....oooo.owppwo', '...oobbbbooopopo', '..obbbbbbbbopppo', '.obbbbbbbbbbooo.', '.obBbbbbbbBbgggo',
    '.obBbbbbbbBbgGgo', '.oooooooooooooo.', '................', '................',
  ],
  book: [
    '................', '..ooooooooooo...', '..oggggggggGGo..', '..ogccccccgGGo..', '..ogcoooocgGGo..', '..ogccccccgGGo..',
    '..oggggggggGGo..', '..oggggooggGGo..', '..ogggoyyogGGo..', '..ogggoyYogGGo..', '..oggggooggGGo..', '..oggggggggGGo..',
    '..ooooooooooGo..', '...occcccccccco.', '...oooooooooooo.', '................',
  ],
  more: [
    '................', '.ooooooo.oooooo.', '.oyyyyyo.obbbbo.', '.oyyyyYo.obbbBo.', '.oyyyYYo.obbBBo.', '.oYYYYYo.oBBBBo.',
    '.ooooooo.oooooo.', '................', '.ooooooo.oooooo.', '.orrrrro.oggggo.', '.orrrrRo.ogggGo.', '.orrrRRo.oggGGo.',
    '.oRRRRRo.oGGGGo.', '.ooooooo.oooooo.', '................', '................',
  ],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

export function PixelIcon({ name, size = 32 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {ICONS[name].flatMap((row, y) => [...row].map((ch, x) => (COLORS[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[ch]} /> : null)))}
    </svg>
  );
}
