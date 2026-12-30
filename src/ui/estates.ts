import { ads, amenities, findArea, findManager, managers, type ManagerKind } from '../data';
import type { Session } from '../session';
import { managerPay } from '../sim/manager';
import { averageMood } from '../sim/satisfaction';
import { roomsOf, tenantsOf, type LedgerShare, type Manager, type Property } from '../sim/state';
import { openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { formatChange, formatMoney, formatMonth, formatPercent } from './format';
import { button, choices, moodWord, rows } from './parts';

export interface EstateActions {
  /** Xem khu trọ này trong cảnh. */
  visit(property: Property): void;
  /** Mở màn chọn khu vực để thêm khu trọ. */
  expand(): void;
  save(): void;
}

const NONE: LedgerShare = { income: 0, expense: 0, building: 0 };
/** Lãi từ việc cho thuê, chưa trừ tiền xây dựng. */
const running = ({ income, expense, building }: LedgerShare): number => income - expense + building;

/** Bảng tổng hợp mọi khu trọ. */
export function openEstates(session: Session, actions: EstateActions): void {
  openPanel(session, 'Các khu trọ', (panel) => overview(session, panel, actions), { size: 'large' });
}

function overview(session: Session, panel: Panel, actions: EstateActions): Node[] {
  const { state } = session, last = state.ledger.at(-2);
  const lines = state.properties.map((property) => {
    const rooms = roomsOf(property), rented = rooms.filter(({ room }) => room.contract), people = rented.flatMap(({ room }) => tenantsOf(state, room.contract!));
    return { property, rooms: rooms.length, rented: rented.length, people, share: last?.shares[property.id] ?? NONE };
  });
  const total = lines.reduce((sum, { share }) => ({ income: sum.income + share.income, expense: sum.expense + share.expense, building: sum.building + share.building }), NONE);
  const back = () => panel.show('Các khu trọ', () => overview(session, panel, actions));
  const cell = (label: string, content: string | Node, className = '') => { const td = el('td', { className }, content); td.dataset['label'] = label; return td; };
  const money = (label: string, share: LedgerShare) => cell(label, formatChange(running(share)), running(share) < 0 ? 'loss' : 'gain');
  return [
    el('table', { className: 'estates' },
      el('thead', {}, el('tr', {}, ...['Khu trọ', 'Phòng kín', 'Khách chờ', 'Danh tiếng', 'Hài lòng', 'Lãi tháng trước', 'Quản lý', ''].map((name) => el('th', { scope: 'col' }, name)))),
      el('tbody', {}, ...lines.map(({ property, rooms, rented, people, share }) => {
        const { area, region } = findArea(property.regionId, property.areaId), here = property === session.property;
        return el('tr', { className: here ? 'here' : '' },
          el('th', { scope: 'row' }, property.name, el('span', { className: 'muted' }, `${area.name}, ${region.name}`), ...shops(property)),
          cell('Phòng kín', `${rented}/${rooms}`),
          cell('Khách chờ', String(property.applicants.length)),
          cell('Danh tiếng', `${Math.round(property.reputation)}/100`),
          cell('Hài lòng', people.length ? moodWord(averageMood(people)) : 'Chưa có khách'),
          money('Lãi tháng trước', share),
          cell('Quản lý', button(property.manager ? findManager(property.manager.kindId).name : 'Tự trông', () => panel.show(`Quản lý ${property.name}`, () => managerForm(session, panel, property, back, actions.save)))),
          cell('', here ? 'Đang xem' : button('Tới xem', () => { panel.close(); actions.visit(property); }, 'primary'), 'go'),
        );
      })),
      ...(lines.length > 1 ? [el('tfoot', {}, el('tr', {},
        el('th', { scope: 'row' }, `Tổng ${lines.length} khu`),
        cell('Phòng kín', `${lines.reduce((sum, l) => sum + l.rented, 0)}/${lines.reduce((sum, l) => sum + l.rooms, 0)}`),
        cell('Khách chờ', String(lines.reduce((sum, { property }) => sum + property.applicants.length, 0))),
        cell('', ''), cell('', ''),
        money('Lãi tháng trước', total),
        cell('', ''), cell('', ''),
      ))] : []),
    ),
    el('p', { className: 'muted' }, last ? `Lãi của ${formatMonth(last.month).toLowerCase()}, chưa trừ tiền xây dựng${total.building ? ` ${formatMoney(total.building)}` : ''}. Xem kỹ hơn ở Sổ thu chi.` : 'Hết tháng đầu tiên sẽ có số lãi của từng khu.'),
    el('div', { className: 'row' }, button('Đóng', panel.close), button('Mở khu trọ ở nơi khác', () => { panel.close(); actions.expand(); }, 'primary')),
  ];
}

/** Các tiện ích đã xây, viết gọn. */
function shops(property: Property): Node[] {
  const built = amenities.filter(({ id }) => property.amenities[id]).map(({ id, name }) => `${name.toLowerCase()} ${property.amenities[id]}`);
  return built.length ? [el('span', { className: 'muted' }, `Có ${built.join(', ')}`)] : [];
}

/** Thuê, đổi hoặc cho nghỉ quản lý, và dặn việc. */
function managerForm(session: Session, panel: Panel, property: Property, back: () => void, save: () => void): Node[] {
  const { manager } = property, error = el('p', { className: 'error', role: 'alert' });
  const set = (next: Manager | null) => {
    const result = session.run({ type: 'setManager', propertyId: property.id, manager: next });
    if (!result.ok) { error.textContent = result.reason; return; }
    save();
    panel.refresh();
  };
  const check = (label: string, checked: boolean, change: (on: boolean) => void) => {
    const box = el('input', { type: 'checkbox', checked });
    box.addEventListener('change', () => change(box.checked));
    return el('label', { className: 'check' }, box, label);
  };
  const kind = manager && findManager(manager.kindId);
  return [
    el('p', {}, 'Người quản lý trông khu trọ thay bạn, việc nào đã giao thì game không dừng lại hỏi nữa. Bạn vẫn lo giá thuê và xây dựng, hợp đồng vẫn tự gia hạn.'),
    ...(manager && kind ? [
      el('h3', {}, `Việc giao cho ${kind.name.toLowerCase()}`),
      check('Duyệt khách, ký theo giá niêm yết', manager.sign, (sign) => set({ ...manager, sign })),
      ...(kind.events ? [check('Tự xử lý sự kiện, chọn cách chu đáo nhất còn đủ tiền', manager.events, (events) => set({ ...manager, events }))] : []),
      choices('Khi còn phòng trống thì đăng tin ở', [[null, 'Không đăng'] as const, ...ads.filter(({ weeks }) => weeks > 0).map(({ id, name, cost }) => [id, `${name}, ${formatMoney(cost)}`] as const)], manager.adId, (adId) => set({ ...manager, adId })),
    ] : []),
    el('h3', {}, manager ? 'Đổi người' : 'Chọn người'),
    ...managers.map((option) => managerCard(property, option, option.id === manager?.kindId, () => set({ sign: true, adId: ads.find(({ weeks }) => weeks > 0)!.id, ...manager, kindId: option.id, events: option.events && (kind?.events ? manager!.events : true) }))),
    error,
    el('div', { className: 'row' }, button('Quay lại', back), ...(manager ? [button('Cho nghỉ, tự trông', () => set(null))] : [])),
  ];
}

function managerCard(property: Property, { id, name, note, wage, revenueShare, perWeek, events }: ManagerKind, hired: boolean, hire: () => void): HTMLElement {
  return el('section', { className: 'ad' },
    el('h3', {}, name),
    el('p', {}, note),
    rows([
      ['Trả mỗi tháng', `${formatMoney(managerPay(property, id))}${revenueShare ? ` (${formatMoney(wage)} và ${formatPercent(revenueShare)} tiền phòng)` : ''}`],
      ['Mỗi tuần mời được', `${perWeek} nhóm khách`],
      ['Xử lý sự kiện', events ? 'Có' : 'Không, vẫn hỏi bạn'],
    ]),
    hired ? el('p', { className: 'status' }, 'Đang làm ở đây.') : button(`Thuê ${name.toLowerCase()}`, hire, 'primary'),
  );
}
