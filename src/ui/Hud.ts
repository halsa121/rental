import { findArea, floors, goals, maxAdults, time } from '../data';
import { currentBill } from '../sim/contracts';
import { listedRatio } from '../sim/pricing';
import { dateOf, monthIndex } from '../sim/clock';
import { averageMood, roomFactors } from '../sim/satisfaction';
import { bayName, type SlotRef } from '../game/layout';
import type { Session, Speed } from '../session';
import { BUILDING_NAMES, roomNumber, tenantsOf, type Bill, type Contract, type GameState, type News, type Place, type RoomSpot } from '../sim/state';
import { buildRoomBox, upgradeLaundryBox, upgradeRoomBox, type Build } from './building';
import { el } from './dom';
import { formatChange, formatDate, formatMoney, formatMonth } from './format';
import { goalsDone } from './goals';
import type { HintTarget } from './guide';
import { icon, isIcon } from './icons';
import { describeSky, TOOLS, type ToolName } from './info';
import { priceVerdict } from './panels';
import { button, gauge, moodWord, personLine, rows } from './parts';

const PAUSE_ICON = '<svg width="14" height="14" viewBox="0 0 7 7" fill="currentColor" aria-hidden="true"><path d="M1 0h2v7H1zM4 0h2v7H4z"/></svg>';
const TOAST_MS = 4000, GOAL_TOAST_MS = 9000;
const MAX_TOASTS = 4;

/** Nút có hình và nhãn ngắn ở dưới. */
const tool = (name: ToolName, onclick: () => void): HTMLButtonElement => el('button', { type: 'button', title: TOOLS[name][1], onclick }, icon(name), el('span', {}, TOOLS[name][0]));

/** Con số nhỏ ở góc nút, 0 thì ẩn. */
function setBadge(node: HTMLButtonElement, name: ToolName, count: number, note: string): void {
  node.querySelector('.badge')?.remove();
  if (count) node.append(el('span', { className: 'badge', aria: { hidden: 'true' } }, String(count)));
  node.setAttribute('aria-label', count ? `${TOOLS[name][0]}, ${note}` : TOOLS[name][0]);
}

export interface HudActions {
  openMenu(): void;
  openInfo(): void;
  zoomBy(step: number): void;
  /** Sang khu trọ trước hoặc sau. */
  stepProperty(step: number): void;
  setSpeed(speed: Speed): void;
  closeCard(): void;
  openEvent(): void;
  openApplicants(): void;
  openBuild(): void;
  build: Build;
  openAds(): void;
  openPeople(): void;
  openProfile(id: number): void;
  openLedger(): void;
  openEstates(): void;
  openNews(): void;
  openGoals(): void;
  openPrices(roomId: number): void;
  setRenewal(roomId: number, renew: boolean): void;
  endContract(roomId: number): void;
}

export class Hud {
  private name = el('div', { className: 'name' });
  /** Nút sang khu trọ bên cạnh, chỉ hiện khi có từ hai khu. */
  private switches = ([[-1, '‹', 'Khu trọ trước'], [1, '›', 'Khu trọ sau']] as const).map(([step, text, label]) => el('button', { type: 'button', className: 'switch', title: label, aria: { label }, onclick: () => this.actions.stepProperty(step) }, text));
  private estates = tool('estates', () => this.actions.openEstates());
  private area = el('div', { className: 'area' });
  private date = el('span', { className: 'date' });
  /** Bốn ô vuông, tô tới tuần đang chạy của tháng. */
  private weeks = el('span', { className: 'weeks' }, ...Array.from({ length: time.weeksPerMonth }, () => el('i')));
  private sky = el('span', { className: 'icon' });
  private when = el('button', { type: 'button', className: 'when', onclick: () => this.actions.openInfo() }, this.sky, el('span', {}, this.date, this.weeks));
  private info = el('button', { type: 'button', className: 'round', title: 'Hướng dẫn và cách chơi', onclick: () => this.actions.openInfo() }, icon('info', 24, true));
  private cash = el('div', { className: 'cash' });
  /** Khoản vừa thu hoặc vừa chi, hiện một lúc đè lên số tiền. */
  private change = el('div', { className: 'change', aria: { hidden: 'true' } });
  private lastCash: { state: GameState | null; cash: number } = { state: null, cash: 0 };
  private speedButtons = new Map<number, HTMLButtonElement>();
  private zoomLevel = el('output', { aria: { label: 'Mức phóng to' } });
  private card = el('section', { className: 'card panel', hidden: true, aria: { label: 'Thông tin ô đang chọn' } });
  private visitors = tool('visitors', () => this.actions.openApplicants());
  private ads = tool('ads', () => this.actions.openAds());
  private ledger = tool('ledger', () => this.actions.openLedger());
  private goals = tool('goals', () => this.actions.openGoals());
  private hinted: HintTarget | null = null;
  private event = button('Cần quyết định', () => this.actions.openEvent(), 'panel decide');
  private toasts = el('div', { className: 'toasts', role: 'status' });
  /** Góc phải dưới thanh trên: việc cần quyết định, hướng dẫn, thông báo xếp chồng nên không che nhau. */
  private corner = el('div', { className: 'corner' }, this.event, this.toasts);
  private slot: SlotRef | null = null;

  constructor(root: HTMLElement, private session: Session, private actions: HudActions) {
    const speeds = el('div', { className: 'speeds', role: 'group', aria: { label: 'Tốc độ' } });
    for (const speed of [0, ...time.speeds]) {
      const label = speed === 0 ? 'Tạm dừng (phím cách)' : `Chạy x${speed} (phím ${time.speeds.indexOf(speed) + 1})`;
      const button = el('button', { type: 'button', title: label, aria: { label }, onclick: () => actions.setSpeed(speed) });
      if (speed === 0) button.innerHTML = PAUSE_ICON;
      else button.textContent = `x${speed}`;
      this.speedButtons.set(speed, button);
      speeds.append(button);
    }
    const zoomButton = (text: string, label: string, step: number) =>
      el('button', { type: 'button', title: label, aria: { label }, onclick: () => actions.zoomBy(step) }, text);

    root.append(
      el('header', { className: 'bar panel' },
        el('div', { className: 'place' }, this.switches[0]!, el('div', { className: 'names' }, this.name, this.area), this.switches[1]!),
        // Màn hình hẹp thì dải nút này xuống sát đáy, xem style.css
        el('nav', { className: 'tools', aria: { label: 'Quản lý' } },
          this.visitors,
          tool('people', () => actions.openPeople()),
          tool('build', () => actions.openBuild()),
          this.ads,
          this.estates,
          this.ledger,
          this.goals,
          tool('news', () => actions.openNews()),
        ),
        el('div', { className: 'time' }, this.when, speeds),
        el('div', { className: 'purse' }, this.cash, this.change),
        el('div', { className: 'ends' }, this.info, el('button', { type: 'button', title: 'Menu', aria: { label: 'Menu' }, onclick: () => actions.openMenu() }, icon('menu', 24, true))),
      ),
      this.corner,
      this.card,
      el('div', { className: 'zoom panel' }, zoomButton('−', 'Thu nhỏ (phím -)', -1), this.zoomLevel, zoomButton('+', 'Phóng to (phím +)', 1)),
    );
    session.onChange(() => this.render());
    this.render();
  }

  render(): void {
    const { state, speed, property } = this.session;
    const { region, area } = findArea(property.regionId, property.areaId);
    this.name.textContent = property.name;
    this.area.textContent = `${area.name}, ${region.name}`;
    const { weekOfMonth } = dateOf(state.week), today = `${formatDate(state.week)}. ${describeSky(property, state.week)}`;
    this.date.textContent = formatMonth(monthIndex(state.week));
    [...this.weeks.children].forEach((mark, i) => mark.classList.toggle('on', i < weekOfMonth));
    this.when.title = today;
    this.when.setAttribute('aria-label', today);
    if (this.sky.dataset.weather !== property.weather) {
      this.sky.dataset.weather = property.weather;
      this.sky.replaceChildren(icon(isIcon(property.weather) ? property.weather : 'dep'));
    }
    for (const step of this.switches) step.hidden = state.properties.length < 2;
    const others = state.properties.filter((other) => other !== property && !other.manager?.sign).reduce((sum, { applicants }) => sum + applicants.length, 0);
    setBadge(this.estates, 'estates', others, `${others} khách chờ ở khu khác`);
    this.event.hidden = state.pending.length === 0;
    this.cash.textContent = formatMoney(state.cash);
    this.cash.classList.toggle('negative', state.cash < 0);
    this.showChange(state);
    this.goals.title = `${TOOLS.goals[1]} Đã đạt ${goalsDone(state)}/${goals.length}.`;
    const waiting = property.applicants.length;
    setBadge(this.visitors, 'visitors', waiting, `${waiting} khách đang chờ`);
    this.visitors.classList.toggle('alert', waiting > 0);
    for (const [value, button] of this.speedButtons) button.setAttribute('aria-pressed', String(value === speed));
    this.renderCard();
  }

  private showChange(state: GameState): void {
    const by = state.cash - this.lastCash.cash, same = this.lastCash.state === state;
    this.lastCash = { state, cash: state.cash };
    if (!same || by === 0) return;
    const note = el('span', { className: by < 0 ? 'loss' : 'gain' }, formatChange(by));
    note.addEventListener('animationend', () => note.remove());
    this.change.replaceChildren(note);
  }

  /** Làm nổi nút mà hướng dẫn đang chỉ tới. */
  hint(target: HintTarget | null): void {
    if (target === this.hinted) return;
    this.hinted = target;
    const nodes: Record<HintTarget, HTMLElement> = { ads: this.ads, play: this.speedButtons.get(time.speeds[0]!)!, visitors: this.visitors, ledger: this.ledger, goals: this.goals };
    for (const [name, node] of Object.entries(nodes)) node.classList.toggle('hint', name === target);
  }

  /** Gắn thẻ hướng dẫn vào góc phải, trên các thông báo. */
  attachGuide(node: HTMLElement): void {
    this.toasts.before(node);
  }

  /** Bước đang làm hiện trên nút i khi thẻ hướng dẫn đã thu gọn. */
  setGuideMark(text: string | null): void {
    this.info.setAttribute('aria-label', text ? `Hướng dẫn và cách chơi, đang ở bước ${text}` : 'Hướng dẫn và cách chơi');
    this.info.querySelector('.badge')?.remove();
    if (text) this.info.append(el('span', { className: 'badge' }, text));
  }

  setZoom(zoom: number): void {
    this.zoomLevel.textContent = `x${zoom}`;
  }

  setSlot(slot: SlotRef | null): void {
    this.slot = slot;
    this.renderCard();
  }

  toast(message: string, tone: News['tone'] | 'goal' = 'plain'): void {
    const box = el('div', { className: `panel ${tone}` }, message);
    this.toasts.append(box);
    while (this.toasts.children.length > MAX_TOASTS) this.toasts.firstElementChild!.remove();
    setTimeout(() => box.remove(), tone === 'goal' ? GOAL_TOAST_MS : TOAST_MS);
  }

  private renderCard(): void {
    const { slot } = this;
    const property = this.session.state.properties.find((p) => p.id === slot?.propertyId);
    const building = property?.buildings.find((b) => b.side === slot?.side);
    const floor = building?.floors.find((f) => f.level === slot?.floorLevel);
    this.card.hidden = !slot || !floor;
    if (!slot || !property || !building || !floor) return;
    const place: Place = { property, building, floor };
    const { title, body } = slot.slotIndex === 'bay' ? this.describeBay(this.session.state, place) : this.describeSlot(this.session.state, place, slot.slotIndex);
    const top = this.card.scrollTop;
    this.card.replaceChildren(el('header', {}, el('h2', {}, title), button('Đóng', () => this.actions.closeCard())), ...body);
    this.card.scrollTop = top;
  }

  private describeSlot(state: GameState, place: Place, index: number): CardText {
    const { property, building, floor } = place, room = floor.slots[index];
    const id = floors.floorTypes[floor.type].slots[index]!;
    const size = floors.roomSizes[id];
    const number = roomNumber(building.side, floor.level, index);
    const facts: [string, string][] = [
      ['Hạng phòng', `${size.name}, ${size.width * 6} ô`],
      ['Sức chứa', `${maxAdults(id, room?.level ?? 1)} người lớn, ${size.maxChildren} trẻ em`],
      ['Giặt phơi', size.hasPrivateLaundry ? 'Riêng trong phòng' : 'Khu chung đầu tầng'],
    ];
    if (!room) return { title: `Ô ${number}`, body: [rows([...facts, ['Tình trạng', 'Chưa xây']]), ...buildRoomBox(place, index, state.cash, this.actions.build)] };
    facts.push(['Cấp phòng', levelText(size.levelNames, room.level)]);
    const spot: RoomSpot = { ...place, room, index, number }, { contract } = room, { actions } = this;
    if (contract) return { title: `Phòng ${number}`, body: this.describeTenants(state, spot, contract) };
    const waiting = property.applicants.length;
    return {
      title: `Phòng ${number}`,
      body: [
        el('p', { className: 'status' }, 'Đang trống'),
        rows([...facts, ['Giá niêm yết', `${formatMoney(room.listed.rent)}/tháng`], ['Mức giá', priceVerdict(listedRatio(spot, room, room.listed))]]),
        el('div', { className: 'stack' },
          waiting ? button(`Xem ${waiting} khách đang hỏi`, () => actions.openApplicants(), 'primary') : button('Đăng quảng cáo', () => actions.openAds(), 'primary'),
          button('Đổi giá niêm yết', () => actions.openPrices(room.id)),
        ),
        ...upgradeRoomBox(spot, state.cash, actions.build),
      ],
    };
  }

  private describeTenants(state: GameState, spot: RoomSpot, contract: Contract): Node[] {
    const { actions } = this, { room } = spot, people = tenantsOf(state, contract), mood = averageMood(people);
    const factors = roomFactors(state, spot, contract);
    const bill = currentBill(contract, state.week), last = contract.lastBill;
    const left = contract.endWeek - state.week;
    return [
      ...people.map((person) => personLine(person, state.week, () => actions.openProfile(person.id), gauge(person.satisfaction, moodWord(person.satisfaction), 60, 45))),
      ...(factors.length ? [el('p', { className: 'muted' }, `Điều ảnh hưởng: ${factors.map((f) => `${f.label.toLowerCase()} ${f.value > 0 ? '+' : '−'}${Math.round(Math.abs(f.value) * 10) / 10}`).join(', ')}.`)] : []),
      ...(mood < 45 ? [el('p', { className: 'warn' }, 'Khách không vui, dễ bỏ đi trước hạn.')] : []),
      el('h3', {}, 'Tiền phòng'),
      rows([
        ['Tháng trước', last ? (last.paid ? `${formatMoney(last.total)}, đã trả` : `${formatMoney(last.total)}, chưa trả`) : 'Chưa có'],
        ...(contract.debt ? [['Đang nợ', formatMoney(contract.debt)] as [string, string]] : []),
        ...billRows(bill, contract),
      ]),
      el('h3', {}, 'Hợp đồng'),
      rows([
        ['Giá thuê', `${formatMoney(contract.prices.rent)}/tháng`],
        ['Điện, nước', `${formatMoney(contract.prices.electricity)}/kWh, ${formatMoney(contract.prices.water)}/m³`],
        ['Tiền cọc', formatMoney(contract.deposit)],
        ['Hết hạn', `${formatDate(contract.endWeek)}, còn ${left} tuần`],
        ['Khi hết hạn', contract.renew ? `Cho ở tiếp, giá ${formatMoney(room.listed.rent)}` : 'Lấy lại phòng'],
        ['Phòng', `${floors.roomSizes[room.size].name}, cấp ${room.level}`],
      ]),
      el('div', { className: 'stack' },
        button('Đổi giá niêm yết', () => actions.openPrices(room.id)),
        button(contract.renew ? 'Không cho gia hạn' : 'Cho gia hạn', () => actions.setRenewal(room.id, !contract.renew)),
        button('Chấm dứt hợp đồng', () => actions.endContract(room.id)),
      ),
      ...upgradeRoomBox(spot, state.cash, actions.build),
    ];
  }

  private describeBay(state: GameState, place: Place): CardText {
    const { property, building, floor } = place, { slots, name } = floors.floorTypes[floor.type], { laundryLevel: level } = floor;
    const users = slots.filter((size) => !floors.roomSizes[size].hasPrivateLaundry).length;
    return {
      title: bayName(floor.type),
      body: [
        rows([
          ...(property.buildings.length > 1 ? ([['Toà nhà', `${BUILDING_NAMES[building.side].name}, ${BUILDING_NAMES[building.side].where}`]] as [string, string][]) : []),
          ['Tầng', `${floor.level}, ${lowerFirst(name)}`],
          ...(level === null
            ? ([['Giặt phơi', 'Phòng nào cũng có chỗ riêng']] as [string, string][])
            : ([
                ['Dùng chung', `${users} phòng, đủ chỗ cho ${floors.sharedLaundry.serves[level - 1]}`],
                ['Cấp', levelText(floors.sharedLaundry.levelNames, level)],
                ['Khi mưa', level < floors.sharedLaundry.coveredFrom ? 'Đồ phơi bị ướt' : 'Đồ phơi vẫn khô'],
              ] as [string, string][])),
        ]),
        ...upgradeLaundryBox(place, state.cash, this.actions.build),
      ],
    };
  }
}

function billRows(bill: Bill, contract: Contract): [string, string][] {
  if (contract.weeks === 0) return [['Tháng này', 'Vừa bắt đầu']];
  return [
    ['Tháng này, thuê', formatMoney(bill.rent)],
    [`Điện, ${contract.kwh} kWh`, formatMoney(bill.electricity)],
    [`Nước, ${(contract.liters / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} m³`, formatMoney(bill.water)],
    ['Dịch vụ', formatMoney(bill.service)],
    ['Tạm tính', formatMoney(bill.total)],
  ];
}

interface CardText {
  title: string;
  body: Node[];
}

const levelText = (names: string[], level: number): string => `${level}/${floors.maxRoomLevel}, ${lowerFirst(names[level - 1]!)}`;
const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);
