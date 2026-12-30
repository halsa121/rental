import { floors, roomSizeSchema } from '../data';
import { withLevel } from '../debug';
import type { Session } from '../session';
import { el } from './dom';
import { button } from './parts';

/** Bảng gỡ lỗi: kéo cấp của cả một hạng phòng để xem hình. Không che toà nhà, không tính tiền. */
export function openLevelSliders(root: HTMLElement, session: Session): void {
  root.querySelector('.sliders')?.remove();
  const box = el('section', { className: 'panel sliders', aria: { label: 'Kéo cấp phòng' } });
  const all = [...roomSizeSchema.options.map((id) => [id, floors.roomSizes[id].name, floors.roomSizes[id].levelNames] as const), ['giat-phoi', 'Khu giặt chung', floors.sharedLaundry.levelNames] as const];
  box.append(el('header', {}, el('h2', {}, 'Thử cấp phòng'), button('Đóng', () => box.remove())));
  for (const [what, name, levels] of all) {
    const input = el('input', { type: 'range', min: '1', max: String(floors.maxRoomLevel), value: '1', id: `cap-${what}` }), text = el('output', {}, `1, ${levels[0]!}`);
    input.addEventListener('input', () => {
      text.textContent = `${input.value}, ${levels[Number(input.value) - 1]!}`;
      session.replaceState(withLevel(session.state, what, Number(input.value)));
    });
    box.append(el('label', { htmlFor: input.id }, name), input, text);
  }
  root.append(box);
}
