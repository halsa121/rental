import { assetUrl } from '../game/assets';
import { ageOf } from '../sim/clock';
import type { Person, Prices } from '../sim/state';
import { findJob, findTrait } from '../data';
import { el } from './dom';

// Các mảnh giao diện dùng chung cho nhiều bảng.

export const button = (label: string, onclick: () => void, className = ''): HTMLButtonElement => el('button', { type: 'button', className, onclick }, label);

export function rows(pairs: readonly (readonly [string, string | Node])[]): HTMLElement {
  return el('dl', {}, ...pairs.flatMap(([term, value]) => [el('dt', {}, term), el('dd', {}, value)]));
}

/** Nửa người trên, cắt từ khung hình đầu của nhân vật. Trẻ em thấp hơn nên lấy khung thấp hơn, dưới 7 tuổi thì phóng to gấp đôi. */
export function portrait(person: Person, age: number): HTMLElement {
  const box = el('span', { className: `portrait ${age < 2 ? 'big baby' : age < 4 ? 'big toddler' : age < 7 ? 'big' : age < 13 ? 'kid' : age < 18 ? 'teen' : ''}`.trim(), role: 'img', aria: { label: `Hình ${person.name}` } });
  box.style.backgroundImage = `url("${assetUrl(`nguoi/${person.look}.png`)}")`;
  return box;
}

export function jobOf(person: Person, age: number): string {
  if (person.jobId) return findJob(person.jobId).name;
  return age >= 6 ? 'Học sinh' : 'Em bé';
}

/** Tên (bấm để xem hồ sơ), tuổi, nghề và tính cách. */
export function personLine(person: Person, week: number, open: () => void, ...extra: Node[]): HTMLElement {
  const age = ageOf(person.birthWeek, week);
  const traits = person.traitIds.map((id) => findTrait(id));
  return el('div', { className: 'person' },
    portrait(person, age),
    el('div', {},
      el('button', { type: 'button', className: 'name-link', title: `Xem hồ sơ ${person.name}`, onclick: open }, person.name),
      el('div', {}, `${age} tuổi, ${jobOf(person, age).toLowerCase()}`),
      ...traits.map((trait) => el('div', { className: 'muted' }, `${trait.name}: ${trait.note.toLowerCase()}`)),
      ...extra,
    ),
  );
}

export function moodWord(mood: number): string {
  return mood >= 75 ? 'Rất vui' : mood >= 60 ? 'Hài lòng' : mood >= 45 ? 'Tạm ổn' : mood >= 35 ? 'Không vui' : 'Rất buồn';
}

/** Thanh ngang từ 0 đến 100, luôn kèm chữ. */
export function gauge(value: number, text: string, good: number, bad: number): HTMLElement {
  const fill = el('span', { className: value >= good ? 'good' : value < bad ? 'bad' : '' });
  fill.style.width = `${Math.round(value)}%`;
  return el('div', { className: 'gauge' }, el('span', { className: 'track' }, fill), el('span', {}, text));
}

const digits = (text: string): number => (/\d/.test(text) ? Number(text.replace(/\D/g, '')) : NaN);
const plain = new Intl.NumberFormat('vi-VN');

let fieldCount = 0;
/** Ô nhập tiền, có nút tăng giảm từng nấc. Đọc `value()` ra NaN khi để trống. */
export function moneyField(label: string, unit: string, value: number, step: number, onChange: () => void): { node: HTMLElement; value(): number } {
  const id = `tien-${++fieldCount}`;
  const input = el('input', { type: 'text', inputMode: 'numeric', id, value: plain.format(value), autocomplete: 'off' });
  const nudge = (by: number) => {
    input.value = plain.format(Math.max(0, (digits(input.value) || 0) + by));
    onChange();
  };
  input.addEventListener('input', onChange);
  input.addEventListener('blur', () => { const n = digits(input.value); if (!Number.isNaN(n)) input.value = plain.format(n); });
  const nudgeButton = (text: string, name: string, by: number) => el('button', { type: 'button', aria: { label: `${name} ${label.toLowerCase()}` }, onclick: () => nudge(by) }, text);
  return {
    node: el('div', { className: 'field' },
      el('label', { htmlFor: id }, label, el('span', { className: 'muted' }, ` (đ/${unit})`)),
      el('div', { className: 'stepper' }, nudgeButton('−', 'Giảm', -step), input, nudgeButton('+', 'Tăng', step)),
    ),
    value: () => digits(input.value),
  };
}

/** Bốn ô giá của một phòng. */
export function priceFields(prices: Prices, onChange: () => void): { node: HTMLElement; value(): Prices } {
  const rent = moneyField('Tiền thuê', 'tháng', prices.rent, 50_000, onChange);
  const electricity = moneyField('Điện', 'kWh', prices.electricity, 100, onChange);
  const water = moneyField('Nước', 'm³', prices.water, 1000, onChange);
  const service = moneyField('Dịch vụ', 'người', prices.service, 10_000, onChange);
  return {
    node: el('div', { className: 'fields' }, rent.node, electricity.node, water.node, service.node),
    value: () => ({ rent: rent.value(), electricity: electricity.value(), water: water.value(), service: service.value() }),
  };
}

/** Nhóm lựa chọn, mỗi lúc chọn một. */
export function choices<T>(label: string, options: readonly (readonly [T, string])[], selected: T, onPick: (value: T) => void): HTMLElement {
  const group = el('div', { className: 'choices', role: 'group', aria: { label } });
  for (const [value, text] of options) {
    const option = el('button', { type: 'button', aria: { pressed: String(value === selected) } }, text);
    option.addEventListener('click', () => {
      for (const other of group.children) other.setAttribute('aria-pressed', String(other === option));
      onPick(value);
    });
    group.append(option);
  }
  return el('div', { className: 'field' }, el('span', { className: 'label' }, label), group);
}
