import { findArea, floors, maxAdults, time } from '../data';
import { bayName, type SlotRef } from '../game/layout';
import type { Session } from '../session';
import { roomNumber, type Floor } from '../sim/state';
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
    const { title, rows } = slot.slotIndex === 'bay' ? describeBay(floor) : describeSlot(floor, slot.slotIndex);
    this.card.replaceChildren(
      el('header', {},
        el('h2', {}, title),
        el('button', { type: 'button', onclick: () => this.actions.closeCard() }, 'Đóng'),
      ),
      el('dl', {}, ...rows.flatMap(([term, value]) => [el('dt', {}, term), el('dd', {}, value)])),
    );
  }
}

interface CardText {
  title: string;
  rows: [string, string][];
}

const levelText = (names: string[], level: number): string => `${level}/${floors.maxRoomLevel}, ${lowerFirst(names[level - 1]!)}`;
const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function describeSlot(floor: Floor, index: number): CardText {
  const room = floor.slots[index];
  const id = floors.floorTypes[floor.type].slots[index]!;
  const size = floors.roomSizes[id];
  const number = roomNumber(floor.level, index);
  return {
    title: room ? `Phòng ${number}` : `Ô ${number}`,
    rows: [
      ['Hạng phòng', `${size.name}, ${size.units * 6} ô`],
      ['Sức chứa', `${maxAdults(id, room?.level ?? 1)} người lớn, ${size.maxChildren} trẻ em`],
      ['Giặt phơi', size.hasPrivateLaundry ? 'Riêng trong phòng' : 'Khu chung đầu tầng'],
      ...(room ? [['Cấp phòng', levelText(size.levelNames, room.level)] as [string, string]] : []),
      ['Tình trạng', room ? 'Đang trống' : 'Chưa xây'],
    ],
  };
}

function describeBay(floor: Floor): CardText {
  const { slots, name } = floors.floorTypes[floor.type];
  const { laundryLevel: level } = floor;
  const users = slots.filter((size) => !floors.roomSizes[size].hasPrivateLaundry).length;
  return {
    title: bayName(floor.type),
    rows: [
      ['Tầng', `${floor.level}, ${lowerFirst(name)}`],
      ...(level === null
        ? ([['Giặt phơi', 'Phòng nào cũng có chỗ riêng']] as [string, string][])
        : ([
            ['Phục vụ', `${users} phòng`],
            ['Cấp', levelText(floors.sharedLaundry.levelNames, level)],
            ['Khi mưa', level < floors.sharedLaundry.coveredFrom ? 'Đồ phơi bị ướt' : 'Đồ phơi vẫn khô'],
          ] as [string, string][])),
    ],
  };
}
