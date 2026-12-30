import { economy, findArea, floors, floorTypeList, hasSharedLaundry, maxAdults, type FloorType } from '../data';
import type { Session } from '../session';
import { canAddFloor, elevatorCost, elevatorUpkeep, floorCost, laundryCost, roomCost, upgradeCost } from '../sim/building';
import type { Command } from '../sim/commands';
import { climbFloors, fairRent, usualPrices } from '../sim/pricing';
import { laundryQueue } from '../sim/satisfaction';
import type { Floor, Property, Room } from '../sim/state';
import { openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { formatMoney } from './format';
import { button, rows } from './parts';

/** Chạy một lệnh xây và báo kết quả. */
export type Build = (command: Command) => boolean;

/** Nút trả tiền: ghi rõ giá, thiếu tiền thì khoá và nói còn thiếu bao nhiêu. */
function payButton(label: string, cost: number, cash: number, run: () => void, className = ''): HTMLElement {
  const pay = button(`${label}, ${formatMoney(cost)}`, run, className);
  pay.disabled = cash < cost;
  return el('div', { className: 'pay' }, pay, ...(cash < cost ? [el('p', { className: 'muted' }, `Còn thiếu ${formatMoney(cost - cash)}.`)] : []));
}

const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);
const perMonth = (rent: number): string => `${formatMoney(Math.round(rent / 10_000) * 10_000)}/tháng`;

/** Phần xây phòng trong thẻ của ô trống. */
export function buildRoomBox(property: Property, floor: Floor, slot: number, cash: number, build: Build): Node[] {
  const size = floors.floorTypes[floor.type].slots[slot]!;
  const { rent } = usualPrices(property, floor, { size, level: 1 });
  return [
    rows([['Giá thuê dự kiến', perMonth(rent)]]),
    payButton('Xây phòng', roomCost(size), cash, () => build({ type: 'buildRoom', propertyId: property.id, floorLevel: floor.level, slot }), 'primary'),
  ];
}

/** Phần nâng cấp trong thẻ phòng. */
export function upgradeRoomBox(property: Property, floor: Floor, room: Room, cash: number, build: Build): Node[] {
  const size = floors.roomSizes[room.size], next = room.level + 1;
  if (next > floors.maxRoomLevel) return [el('h3', {}, 'Nâng cấp'), el('p', {}, 'Phòng đã ở cấp cao nhất.')];
  const now = fairRent(property, floor, room), after = fairRent(property, floor, { size: room.size, level: next });
  const people = maxAdults(room.size, next), more = people > maxAdults(room.size, room.level);
  return [
    el('h3', {}, `Nâng lên cấp ${next}`),
    el('p', {}, `${size.levelNames[next - 1]!}.${more ? ` Ở được ${people} người lớn.` : ''}`),
    rows([['Giá thuê hợp lý', `tăng ${perMonth(after - now)}`]]),
    ...(room.contract ? [el('p', { className: 'muted' }, 'Khách đang ở vẫn trả giá cũ tới khi gia hạn, nhưng sẽ vui hơn.')] : []),
    payButton('Nâng cấp', upgradeCost(room.size, room.level), cash, () => build({ type: 'upgradeRoom', roomId: room.id })),
  ];
}

/** Phần nâng cấp trong thẻ khu giặt phơi chung. */
export function upgradeLaundryBox(property: Property, floor: Floor, cash: number, build: Build): Node[] {
  const level = floor.laundryLevel;
  if (level === null) return [];
  const { serves, levelNames, coveredFrom } = floors.sharedLaundry, waiting = laundryQueue(floor);
  const queue = waiting ? [el('p', { className: 'warn' }, `${waiting} phòng phải chờ lượt giặt, khách kém vui.`)] : [];
  if (level >= floors.maxRoomLevel) return [...queue, el('p', {}, 'Khu giặt phơi đã ở cấp cao nhất.')];
  const gains = [
    ...(serves[level]! > serves[level - 1]! ? [`Đủ chỗ cho ${serves[level]} phòng.`] : []),
    ...(level + 1 === coveredFrom ? ['Đồ phơi không còn bị ướt mưa.'] : []),
    'Phòng giặt chung ở tầng này có giá hơn.',
  ];
  return [
    ...queue,
    el('h3', {}, `Nâng lên cấp ${level + 1}`),
    el('p', {}, `${levelNames[level]!}. ${gains.join(' ')}`),
    payButton('Nâng cấp', laundryCost(level), cash, () => build({ type: 'upgradeLaundry', propertyId: property.id, floorLevel: floor.level })),
  ];
}

// ---- Xây tầng mới và thang máy ----------------------------------------------

const SHARED = '<svg width="16" height="16" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><path d="M0 1h8v1H0zM1 2h2v3H1zM4 2h3v4H4z"/></svg>';
const PRIVATE = '<svg width="16" height="16" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><path d="M1 0h6v8H1zM2 1v1h1V1zM3 3v1H2v2h1v1h2V6h1V4H5V3z" fill-rule="evenodd"/></svg>';
/** Hình có sẵn trong mã nguồn, không chứa chữ của người chơi. */
const icon = (svg: string): HTMLElement => { const box = el('span', { className: 'icon' }); box.innerHTML = svg; return box; };

/** Mặt bằng thu nhỏ của một kiểu sàn, bề ngang đúng tỉ lệ. */
function floorPlan(type: FloorType): HTMLElement {
  const { slots } = floors.floorTypes[type], built = economy.building.floor.rooms, shared = hasSharedLaundry(type);
  const cell = (grow: number, className: string, ...content: (Node | string)[]) => { const box = el('div', { className }, ...content); box.style.flexGrow = String(grow); return box; };
  return el('div', { className: 'plan', role: 'img', aria: { label: `Mặt bằng: cầu thang, ${shared ? 'khu giặt phơi chung' : 'sảnh ban công'}, ${slots.map((s) => floors.roomSizes[s].name).join(', ')}` } },
    cell(0.45, 'stair', ''), cell(0.55, 'shared', ...(shared ? [icon(SHARED)] : ['Sảnh'])),
    ...slots.map((size, i) => {
      const { name, units, hasPrivateLaundry } = floors.roomSizes[size];
      return cell(units, i < built ? 'built' : 'later', el('span', {}, name.replace('Phòng ', '')), ...(hasPrivateLaundry ? [icon(PRIVATE)] : []));
    }),
  );
}

function floorCard(property: Property, type: FloorType, cash: number, pick: () => void): HTMLElement {
  const { name, slots, buildFactor } = floors.floorTypes[type], built = economy.building.floor.rooms;
  const level = property.floors.length + 2, shared = slots.filter((size) => !floors.roomSizes[size].hasPrivateLaundry).length;
  const floor: Floor = { level, type, slots: [], laundryLevel: hasSharedLaundry(type) ? 1 : null };
  const rent = slots.reduce((sum, size) => sum + fairRent(property, floor, { size, level: 1 }), 0);
  const rest = slots.slice(built).reduce((sum, size) => sum + roomCost(size), 0);
  const laundry = shared === 0 ? 'Phòng nào cũng giặt phơi riêng' : shared === slots.length ? `${shared} phòng giặt chung` : `${shared} phòng giặt chung, ${slots.length - shared} phòng giặt riêng`;
  return el('section', { className: 'ad floor-type' },
    el('h3', {}, name, el('span', { className: 'factor' }, `giá x${buildFactor.toLocaleString('vi-VN', { minimumFractionDigits: 1 })}`)),
    floorPlan(type),
    rows([
      ['Giặt phơi', laundry],
      ['Xây nốt các ô còn lại', rest ? formatMoney(rest) : 'Không cần, giao đủ phòng'],
      ['Tiền thuê khi kín phòng', perMonth(rent)],
    ]),
    payButton(`Xây ${lower(name.split(',')[0]!)}`, floorCost(property, type), cash, pick, 'primary'),
  );
}

function elevatorBox(property: Property, cash: number, run: () => void): Node[] {
  const upkeep = `${formatMoney(elevatorUpkeep({ ...property, hasElevator: true }))}/tháng`;
  if (property.hasElevator) return [el('h3', {}, 'Thang máy'), rows([['Tình trạng', 'Đang chạy'], ['Bảo trì', upkeep]])];
  const high = property.floors.filter((floor) => climbFloors(property, floor) > 0).map((floor) => floor.level);
  const { from, penalty } = economy.pricing.highFloor;
  return [
    el('h3', {}, 'Thang máy'),
    el('p', {}, `Không có thang máy thì từ tầng ${from} trở lên, mỗi tầng rẻ đi ${Math.round(penalty * 100)}%, người già và nhà có con nhỏ ngại thuê.`),
    rows([['Có lợi cho', high.length ? `Tầng ${high.join(', ')}` : `Chưa có tầng nào từ tầng ${from}`], ['Bảo trì', upkeep]]),
    payButton('Lắp thang máy', elevatorCost(property), cash, run),
  ];
}

export function openBuild(session: Session, build: Build): void {
  openPanel(session, 'Xây tầng mới', (panel: Panel) => {
    const { state } = session, property = state.properties[0]!, { cash } = state;
    const { area } = findArea(property.regionId, property.areaId), done = (command: Command, close: boolean) => { if (build(command)) { if (close) panel.close(); else panel.refresh(); } };
    return [
      rows([['Tiền đang có', formatMoney(cash)], ['Số tầng ở', `${property.floors.length}/${area.maxLivingFloors}`]]),
      ...(canAddFloor(property)
        ? [
            el('p', {}, `Tầng ${property.floors.length + 2} được giao sẵn ${economy.building.floor.rooms} phòng cấp 1 (ô đậm), các ô còn lại xây dần. Xây rồi thì không đổi kiểu sàn được.`),
            el('p', { className: 'legend' }, el('span', {}, icon(SHARED), 'Khu giặt chung'), el('span', {}, icon(PRIVATE), 'Giặt riêng trong phòng')),
            ...floorTypeList.map((type) => floorCard(property, type, cash, () => done({ type: 'buildFloor', propertyId: property.id, floorType: type }, true))),
          ]
        : [el('p', {}, 'Khu vực này không cho xây cao hơn nữa. Vẫn có thể nâng cấp từng phòng trong thẻ phòng.')]),
      ...elevatorBox(property, cash, () => done({ type: 'buildElevator', propertyId: property.id }, false)),
    ];
  });
}
