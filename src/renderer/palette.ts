/** Bảng màu ấm. Mỗi ramp: Sáng | Nền | Tối | Viền sel-out. Không dùng đen/trắng tuyệt đối. */
export interface Ramp {
  l: string;
  m: string;
  d: string;
  o: string;
}
const R = (l: string, m: string, d: string, o: string): Ramp => ({ l, m, d, o });

export const INK = '#382D2B';
export const INK2 = '#453732';

export const P = {
  wood: R('#D9A066', '#B9784A', '#8A5338', '#4F3029'),
  woodDark: R('#B07650', '#8B583D', '#66402F', '#382D2B'),
  woodPale: R('#EBC48C', '#D4A470', '#AE7D52', '#6B4A36'),
  cream: R('#FBF0D6', '#F2E0BC', '#D9BF97', '#8E735A'),
  lime: R('#D8CDB4', '#C4B69C', '#A1937D', '#695D51'),
  peach: R('#F6D9C0', '#EDC3A4', '#CE9C83', '#8A5F52'),
  sage: R('#C9D8B4', '#ABC098', '#87A07C', '#4F624C'),
  blue: R('#A9C4D6', '#7FA2BD', '#5B7C9B', '#34495E'),
  navy: R('#6279A0', '#475C82', '#34436A', '#232B45'),
  red: R('#E0796A', '#C25450', '#8F3A40', '#4F2026'),
  mustard: R('#F2CF6B', '#E0AE46', '#B3812F', '#6E4B20'),
  green: R('#8FBF6E', '#5D9459', '#3F6D48', '#27432F'),
  leaf: R('#9CCB6B', '#6FA653', '#487C45', '#2B4A2E'),
  cement: R('#BDB6AA', '#A49C91', '#837C75', '#565049'),
  metal: R('#C4CBD4', '#9CA4B0', '#70798A', '#424857'),
  steel: R('#8496A5', '#5D707D', '#475061', '#1A1E29'),
  white: R('#F7F1E6', '#EDE8DF', '#CBC4BA', '#7C746D'),
  tile: R('#EAF0EA', '#D3DFDB', '#AFC1C0', '#677C7F'),
  pink: R('#F4B9B4', '#DE9297', '#B36A78', '#6B3B47'),
  plum: R('#A58BB0', '#806A93', '#5F4E73', '#372D45'),
  asphalt: R('#7A7D8A', '#636673', '#454754', '#292A33'),
  block: R('#CFC5B8', '#B8ADA0', '#958B81', '#5E5650'),
  epoxy: R('#CBD1D9', '#A8B0BC', '#7D8694', '#454B57'),
  clay: R('#D9906B', '#B96E52', '#8C4E40', '#54302A'),
};

export const GOLD = '#D4A74C';
export const LAMP = '#FFF1BF';
export const LED_RED = '#E84A43';
export const LED_GREEN = '#74B570';
export const YELLOW_WARN = '#E5B742';
export const GLASS = '#B9D9DD';
export const SKY = {
  day: ['#9CC7DB', '#B4D5DD', '#CFE2DC', '#E9ECD9'],
  dusk: ['#7A6C9A', '#B0799A', '#E09A86', '#F2C58F'],
  night: ['#22263F', '#2A3050', '#353C60', '#444B6E'],
  rain: ['#76839A', '#8894A6', '#9DA7B3', '#B2BABF'],
};
