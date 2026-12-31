import type { Session } from '../session';
import { storePauseForVisitors, storeSound, type SoundSettings } from '../storage';
import { openPanel } from './dialogs';
import { el } from './dom';
import { button } from './parts';

export interface SettingsActions {
  sound: SoundSettings;
  setSound(settings: SoundSettings): void;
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
    ),
    el('div', { className: 'row' }, button('Đóng', panel.close)),
  ]);
}
