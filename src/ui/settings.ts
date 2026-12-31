import { economy } from '../data';
import type { Session } from '../session';
import { storePauseForVisitors, storeSound, type SoundSettings } from '../storage';
import { openPanel } from './dialogs';
import { el } from './dom';
import { formatMoney } from './format';
import { button, rows } from './parts';

export interface SettingsActions {
  sound: SoundSettings;
  setSound(settings: SoundSettings): void;
  guideOn(): boolean;
  setGuide(on: boolean): void;
}

function check(label: string, checked: boolean, onChange: (on: boolean) => void): HTMLElement {
  const input = el('input', { type: 'checkbox', checked });
  input.addEventListener('change', () => onChange(input.checked));
  return el('label', { className: 'check' }, input, label);
}

const VOLUMES = [['music', 'Nhạc'], ['ambience', 'Tiếng xung quanh'], ['effects', 'Tiếng bấm và báo tin']] as const;

export function openSettings(session: Session, actions: SettingsActions): void {
  let { sound } = actions;
  const change = (part: Partial<SoundSettings>) => { sound = { ...sound, ...part }; storeSound(sound); actions.setSound(sound); };
  openPanel(session, 'Cài đặt', (panel) => [
    el('h3', {}, 'Âm thanh'),
    el('div', { className: 'stack' }, check('Bật tiếng (phím M)', !sound.muted, (on) => change({ muted: !on }))),
    ...VOLUMES.map(([key, label]) => {
      const value = el('output', {}, `${sound[key]}%`), slider = el('input', { type: 'range', id: `tieng-${key}`, min: '0', max: '100', step: '5', value: String(sound[key]) });
      slider.addEventListener('input', () => { value.textContent = `${slider.value}%`; change({ [key]: Number(slider.value) }); });
      return el('div', { className: 'volume' }, el('label', { htmlFor: slider.id }, label), slider, value);
    }),
    el('h3', {}, 'Khi chơi'),
    el('div', { className: 'stack' },
      check('Tạm dừng khi có khách hợp với phòng trống', session.pauseForVisitors, (on) => { session.pauseForVisitors = on; storePauseForVisitors(on); }),
      check('Hướng dẫn từng bước', actions.guideOn(), (on) => actions.setGuide(on)),
    ),
    el('div', { className: 'row' }, button('Đóng', panel.close)),
  ]);
}

const HELP: readonly (readonly [string, readonly string[]])[] = [
  ['Kiếm tiền', [
    'Phòng trống không ra tiền mà vẫn phải trả tiền thuê đất. Phòng sắp trống thì đăng quảng cáo sớm.',
    'Giá gần mặt bằng là an toàn nhất. Mỗi hạng phòng có mặt bằng riêng. Đòi cao hơn thì ít người hỏi, khách đang chờ cũng có thể bỏ đi, và phòng càng nhỏ càng dễ bị chê đắt.',
    'Tiền nhà, điện nước và chi phí đều chốt vào cuối tuần 4 mỗi tháng.',
  ]],
  ['Giữ khách', [
    'Khách vui thì ở lâu và làm khu trọ có tiếng tốt. Bấm vào phòng để biết điều gì làm họ vui hay buồn.',
    'Giá mới chỉ áp dụng khi ký mới hoặc gia hạn.',
    'Có sự cố thì game dừng lại hỏi. Cách rẻ nhất thường làm khách kém vui.',
  ]],
  ['Mở rộng', [
    'Bấm vào ô trống để xây phòng, bấm vào phòng để nâng cấp, mở Xây dựng để thêm tầng, thang máy và quán xá.',
    'Bấm biển Đất trống ở hai đầu khu trọ để mở toà nhà mới. Bấm Khu trọ để mở khu ở tỉnh khác và thuê quản lý.',
    'Khách leo nhiều tầng mà không có thang máy thì chịu trả ít hơn.',
  ]],
];

export function openHelp(session: Session, startGuide: () => void): void {
  const { bankruptcy } = economy;
  openPanel(session, 'Cách chơi', (panel) => [
    ...HELP.flatMap(([title, lines]) => [el('h3', {}, title), el('ul', { className: 'tips' }, ...lines.map((line) => el('li', {}, line)))]),
    el('h3', {}, 'Khi nào thì thua'),
    el('p', {}, `Tiền âm ${bankruptcy.negativeMonths} lần chốt tháng liền, hoặc nợ quá ${bankruptcy.debtMonths} tháng doanh thu và quá ${formatMoney(bankruptcy.debtFloor)}. Lúc bị âm, bạn được vay gia đình một lần, không lãi.`),
    el('h3', {}, 'Phím tắt'),
    rows([['Chạy, dừng', 'Phím cách'], ['Tốc độ x1, x2, x4', '1, 2, 3'], ['Phóng to, thu nhỏ', '+ và -, hoặc lăn chuột'], ['Di chuyển', 'Kéo chuột'], ['Bật, tắt tiếng', 'M'], ['Đóng thẻ, đóng bảng', 'Esc']]),
    el('div', { className: 'row' }, button('Đóng', panel.close), button('Hướng dẫn từng bước', () => { panel.close(); startGuide(); }, 'primary')),
  ]);
}
