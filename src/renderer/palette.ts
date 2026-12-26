/** Bảng màu ấm, mềm. Mỗi ramp: Sáng | Nền | Tối | Viền nâu. Không dùng đen/trắng tuyệt đối. */
export interface Ramp {
  l: string;
  m: string;
  d: string;
  o: string;
}
const R = (l: string, m: string, d: string, o: string): Ramp => ({ l, m, d, o });

export const INK = '#5A3A2E';
export const INK2 = '#6E4B39';

export const P = {
  wood: R('#DDA76A', '#C18550', '#9C6439', '#5F3B29'),
  woodDark: R('#B98256', '#9A6540', '#764A2F', '#4E3025'),
  woodPale: R('#F1D09A', '#DEB274', '#BC8D55', '#7A5236'),
  cream: R('#FDF1D2', '#F7E2B2', '#E6C385', '#8A6240'),
  lime: R('#E6DAC0', '#D3C4A4', '#B3A284', '#73604C'),
  peach: R('#FBE1C8', '#F4CBA8', '#DBA884', '#8A5A44'),
  sage: R('#DCE5C4', '#C3D3A8', '#9EB586', '#5C7050'),
  blue: R('#BCD6E2', '#8FB4C9', '#6A8FAD', '#3F5872'),
  navy: R('#7F95B8', '#5C739A', '#44577C', '#2C3854'),
  red: R('#EC9079', '#D2685B', '#A84848', '#6A2C30'),
  mustard: R('#F9DB84', '#EDBB55', '#C68F37', '#7C5424'),
  green: R('#A2CC80', '#73AA67', '#508054', '#33553A'),
  leaf: R('#ACD077', '#7DB25A', '#578A49', '#345533'),
  cement: R('#D2C9BA', '#BCB2A3', '#9D9386', '#665C52'),
  metal: R('#DDE2E6', '#BDC4CC', '#919AA6', '#565C68'),
  steel: R('#98A8B4', '#71828F', '#566270', '#323844'),
  white: R('#FCF8EE', '#F1ECE0', '#D3CBBD', '#85796C'),
  tile: R('#F4F1E2', '#E4E0CD', '#C6C0AB', '#7F7866'),
  pink: R('#F9CBC2', '#E9A6A4', '#C47A80', '#7C4650'),
  plum: R('#B9A0C2', '#967CA6', '#725C86', '#46365A'),
  asphalt: R('#8E8A8C', '#78757A', '#5C5960', '#3E3B42'),
  block: R('#E2D5C2', '#CCBCA8', '#AB9A86', '#6E5E50'),
  epoxy: R('#D8D8D4', '#BFC0C0', '#9C9EA2', '#5C5E64'),
  clay: R('#E49F76', '#C97A58', '#A05A44', '#66382C'),
  brick: R('#D98E6A', '#BC6C50', '#94503E', '#633226'),
};

export const GOLD = '#E0B250';
export const LAMP = '#FFF1BF';
export const LED_RED = '#E84A43';
export const LED_GREEN = '#7CC47A';
export const YELLOW_WARN = '#EDBE45';
export const GLASS = '#C4E2E4';
export const SKY = {
  day: ['#F8EBCF', '#F6EBD2', '#F2EBD6', '#EDE9D5'],
  dusk: ['#C9A0A4', '#E0AD96', '#EDC396', '#F4D9A8'],
  night: ['#2B2F4C', '#333858', '#3D4264', '#4A4E6E'],
  rain: ['#AEB6C0', '#BAC1C8', '#C6CACD', '#D0D2D1'],
};
