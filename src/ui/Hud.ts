import { findArea, floors, time } from '../data';
import type { SlotRef } from '../game/layout';
import type { Session } from '../session';
import { roomNumber } from '../sim/state';
import { el } from './dom';
import { formatDate, formatMoney } from './format';

const PAUSE_ICON = '<svg width="14" height="14" viewBox="0 0 7 7" fill="currentColor" aria-hidden="true"><path d="M1 0h2v7H1zM4 0h2v7H4z"/></svg>';
const TOAST_MS = 4000;

export interface HudActions {
  openMenu(): void;
  zoomBy(step: number): void;
  closeCard(): void;
}

export class Hud {
  private name = el('div', { className: 'name' });
  private area = el('div', { className: 'area' });
  private date = el('div', { className: 'date' });
  private cash = el('div', { className: 'cash' });
  private speedButtons = new Map<number, HTMLButtonElement>();
  private zoomLevel = el('output', { aria: { label: 'Mức phóng to' } });
  private card = el('section', { className: 'card panel', hidden: true, aria: { label: 'Thông tin ô đang chọn' } });
  private toasts = el('div', { className: 'toasts', role: 'status' });
  private slot: SlotRef | null = null;

  constructor(root: HTMLElement, private session: Session, private actions: HudActions) {
    const speeds = el('div', { className: 'speeds', role: 'group', aria: { label: 'Tốc độ' } });
    for (const speed of [0, ...time.speeds]) {
      const label = speed === 0 ? 'Tạm dừng (phím cách)' : `Chạy x${speed} (phím ${time.speeds.indexOf(speed) + 1})`;
      const button = el('button', { type: 'button', title: label, aria: { label }, onclick: () => session.setSpeed(speed) });
      if (speed === 0) button.innerHTML = PAUSE_ICON;
      else button.textContent = `x${speed}`;
      this.speedButtons.set(speed, button);
      speeds.append(button);
    }
    const zoomButton = (text: string, label: string, step: number) =>
      el('button', { type: 'button', title: label, aria: { label }, onclick: () => actions.zoomBy(step) }, text);

    root.append(
      el('header', { className: 'bar panel' },
        el('div', { className: 'place' }, this.name, this.area),
        el('div', { className: 'time' }, this.date, speeds),
        el('div', { className: 'money' }, this.cash, el('button', { type: 'button', onclick: () => actions.openMenu() }, 'Mở menu')),
      ),
      this.toasts,
      this.card,
      el('div', { className: 'zoom panel' }, zoomButton('−', 'Thu nhỏ (phím -)', -1), this.zoomLevel, zoomButton('+', 'Phóng to (phím +)', 1)),
    );
    session.onChange(() => this.render());
    this.render();
  }

  render(): void {
    const { state, speed } = this.session;
    const property = state.properties[0]!;
    const { region, area } = findArea(property.regionId, property.areaId);
    this.name.textContent = property.name;
    this.area.textContent = `${area.name}, ${region.name}`;
    this.date.textContent = formatDate(state.week);
    this.cash.textContent = formatMoney(state.cash);
    this.cash.classList.toggle('negative', state.cash < 0);
    for (const [value, button] of this.speedButtons) button.setAttribute('aria-pressed', String(value === speed));
    this.renderCard();
  }

  setZoom(zoom: number): void {
    this.zoomLevel.textContent = `x${zoom}`;
  }

  setSlot(slot: SlotRef | null): void {
    this.slot = slot;
    this.renderCard();
  }

  toast(message: string): void {
    const box = el('div', { className: 'panel' }, message);
    this.toasts.append(box);
    setTimeout(() => box.remove(), TOAST_MS);
  }

  private renderCard(): void {
    const { slot } = this;
    const property = this.session.state.properties.find((p) => p.id === slot?.propertyId);
    const floor = property?.floors.find((f) => f.level === slot?.floorLevel);
    this.card.hidden = !slot || !floor;
    if (!slot || !floor) return;
    const room = floor.slots[slot.slotIndex];
    const size = floors.roomSizes[floors.floorTypes[floor.type].slots[slot.slotIndex]!];
    const rows: [string, string][] = [
      ['Loại phòng', size.name],
      ['Sức chứa', `${size.maxAdults} người lớn, ${size.maxChildren} trẻ em`],
      ...(room
        ? ([['Cấp phòng', `${room.level}/${floors.maxRoomLevel}`], ['Tình trạng', 'Đang trống']] as [string, string][])
        : ([['Tình trạng', 'Chưa xây']] as [string, string][])),
    ];
    const number = roomNumber(floor.level, slot.slotIndex);
    this.card.replaceChildren(
      el('header', {},
        el('h2', {}, room ? `Phòng ${number}` : `Ô ${number}`),
        el('button', { type: 'button', onclick: () => this.actions.closeCard() }, 'Đóng'),
      ),
      el('dl', {}, ...rows.flatMap(([term, value]) => [el('dt', {}, term), el('dd', {}, value)])),
    );
  }
}
