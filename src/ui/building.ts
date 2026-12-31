import { amenities, economy, findAmenity, findArea, floors, floorTypeList, hasSharedLaundry, maxAdults, type FloorType } from '../data';
import type { Session } from '../session';
import { amenityCost, canAddFloor, elevatorCost, elevatorUpkeep, floorCost, laundryCost, lotCost, roomCost, upgradeCost } from '../sim/building';
import type { Command } from '../sim/commands';
import { amenityMonth } from '../sim/manager';
import { climbFloors, fairRent, usualPrices } from '../sim/pricing';
import { laundryQueue } from '../sim/satisfaction';
import { BUILDING_NAMES, type Building, type Floor, type Place, type Property, type RoomSpot, type Side } from '../sim/state';
import { openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { formatMoney, formatPercent } from './format';
import { button, rows } from './parts';
import { NEAR_NAMES } from './regions';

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
export function buildRoomBox(place: Place, slot: number, cash: number, build: Build): Node[] {
  const { property, building, floor } = place, size = floors.floorTypes[floor.type].slots[slot]!;
  const { rent } = usualPrices(place, { size, level: 1 });
  return [
    rows([['Giá thuê dự kiến', perMonth(rent)]]),
    payButton('Xây phòng', roomCost(property, size), cash, () => build({ type: 'buildRoom', propertyId: property.id, side: building.side, floorLevel: floor.level, slot }), 'primary'),
  ];
}

/** Phần nâng cấp trong thẻ phòng. */
export function upgradeRoomBox(spot: RoomSpot, cash: number, build: Build): Node[] {
  const { room } = spot, size = floors.roomSizes[room.size], next = room.level + 1;
  if (next > floors.maxRoomLevel) return [el('h3', {}, 'Nâng cấp'), el('p', {}, 'Phòng đã ở cấp cao nhất.')];
  const now = fairRent(spot, room), after = fairRent(spot, { size: room.size, level: next });
  const people = maxAdults(room.size, next), more = people > maxAdults(room.size, room.level);
  return [
    el('h3', {}, `Nâng lên cấp ${next}`),
    el('p', {}, `${size.levelNames[next - 1]!}.${more ? ` Ở được ${people} người lớn.` : ''}`),
    rows([['Giá thuê hợp lý', `tăng ${perMonth(after - now)}`]]),
    ...(room.contract ? [el('p', { className: 'muted' }, 'Khách đang ở vẫn trả giá cũ tới khi gia hạn, nhưng sẽ vui hơn.')] : []),
    payButton('Nâng cấp', upgradeCost(spot.property, room.size, room.level), cash, () => build({ type: 'upgradeRoom', roomId: room.id })),
  ];
}

/** Phần nâng cấp trong thẻ khu giặt phơi chung. */
export function upgradeLaundryBox({ property, building, floor }: Place, cash: number, build: Build): Node[] {
  const level = floor.laundryLevel;
  if (level === null) return [];
  const { serves, levelNames, coveredFrom } = floors.sharedLaundry, waiting = laundryQueue(property, floor);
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
    payButton('Nâng cấp', laundryCost(property, level), cash, () => build({ type: 'upgradeLaundry', propertyId: property.id, side: building.side, floorLevel: floor.level })),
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
      const { name, width, hasPrivateLaundry } = floors.roomSizes[size];
      return cell(width, i < built ? 'built' : 'later', el('span', {}, name.replace('Phòng ', '')), ...(hasPrivateLaundry ? [icon(PRIVATE)] : []));
    }),
  );
}

function floorCard(property: Property, building: Building, type: FloorType, cash: number, pick: () => void): HTMLElement {
  const { name, slots, buildFactor } = floors.floorTypes[type], built = economy.building.floor.rooms;
  const level = building.floors.length + 2, shared = slots.filter((size) => !floors.roomSizes[size].hasPrivateLaundry).length;
  const floor: Floor = { level, type, slots: [], laundryLevel: hasSharedLaundry(type) ? 1 : null };
  const rent = slots.reduce((sum, size) => sum + fairRent({ property, building, floor }, { size, level: 1 }), 0);
  const rest = slots.slice(built).reduce((sum, size) => sum + roomCost(property, size), 0);
  const laundry = shared === 0 ? 'Phòng nào cũng giặt phơi riêng' : shared === slots.length ? `${shared} phòng giặt chung` : `${shared} phòng giặt chung, ${slots.length - shared} phòng giặt riêng`;
  return el('section', { className: 'ad floor-type' },
    el('h3', {}, name, el('span', { className: 'factor' }, `giá x${buildFactor.toLocaleString('vi-VN', { minimumFractionDigits: 1 })}`)),
    floorPlan(type),
    rows([
      ['Giặt phơi', laundry],
      ['Xây nốt các ô còn lại', rest ? formatMoney(rest) : 'Không cần, giao đủ phòng'],
      ['Tiền thuê khi kín phòng', perMonth(rent)],
    ]),
    payButton(`Xây ${lower(name.split(',')[0]!)}`, floorCost(property, building, type), cash, pick, 'primary'),
  );
}

function elevatorBox(property: Property, building: Building, cash: number, run: () => void): Node[] {
  const upkeep = `${formatMoney(elevatorUpkeep({ ...building, hasElevator: true }))}/tháng`;
  if (building.floors.length === 0) return [];
  if (building.hasElevator) return [el('h3', {}, 'Thang máy'), rows([['Tình trạng', 'Đang chạy'], ['Bảo trì', upkeep]])];
  const high = building.floors.filter((floor) => climbFloors(building, floor) > 0).map((floor) => floor.level);
  const { from, penalty } = economy.pricing.highFloor;
  return [
    el('h3', {}, 'Thang máy'),
    el('p', {}, `Không có thang máy thì từ tầng ${from} trở lên, mỗi tầng rẻ đi ${Math.round(penalty * 100)}%, người già và nhà có con nhỏ ngại thuê.`),
    rows([['Có lợi cho', high.length ? `Tầng ${high.join(', ')}` : `Chưa có tầng nào từ tầng ${from}`], ['Bảo trì', upkeep]]),
    payButton('Lắp thang máy', elevatorCost(property, building), cash, run),
  ];
}

/** Lô đất chưa mua: giá, tiền thuê đất thêm và việc phải làm tiếp. */
function lotBox(property: Property, side: Side, landRent: number, cash: number, run: () => void): Node[] {
  const { name, where } = BUILDING_NAMES[side];
  return [
    el('p', {}, `Lô đất ${where} còn trống. Mở ${lower(name)} thì có ngay tầng trệt để xe, sân nối liền và chung cổng với khu trọ, rồi xây tầng ở như toà đầu.${side === 'trai' ? ' Dãy hàng quán dời ra bên trái toà mới, không mất gì.' : ''}`),
    rows([['Tiền thuê đất thêm', `${formatMoney(landRent)}/tháng`], ['Xây tầng ở đầu tiên', `Từ ${formatMoney(Math.min(...floorTypeList.map((type) => floorCost(property, { side, floors: [], hasElevator: false }, type))))}`]]),
    payButton(`Mở ${lower(name)}`, lotCost(property), cash, run, 'primary'),
  ];
}

const WHO = { all: 'mọi phòng', children: 'nhà có trẻ em', sharedLaundry: 'phòng giặt chung' } as const;

/** Một tiện ích: đang có gì, cấp kế được gì, tốn bao nhiêu. */
function amenityBox({ state, property }: Session, id: string, cash: number, run: () => void): HTMLElement {
  const amenity = findAmenity(id), level = property.amenities[id] ?? 0, cost = amenityCost(property, id, level), next = amenity.levels[level], now = amenity.levels[level - 1];
  const month = (at: number) => { const { income, upkeep } = amenityMonth(property, id, at, state.week); return `thu ${formatMoney(income)}, chi ${formatMoney(upkeep)}, ${income >= upkeep ? 'lãi' : 'lỗ'} ${formatMoney(Math.abs(income - upkeep))}`; };
  const good = (at: (typeof amenity.levels)[number]) => `+${at.mood} cho ${WHO[amenity.audience]}, giá thuê hợp lý +${formatPercent(at.rentBonus, 1)}`;
  const { nearby } = findArea(property.regionId, property.areaId).area;
  const around = (sign: number) => nearby.filter((place) => Math.sign((amenity.near[place] ?? 1) - 1) === sign).map((place) => NEAR_NAMES[place]).join(', ');
  return el('section', { className: 'ad' },
    el('h3', {}, amenity.name, el('span', { className: 'factor' }, level ? `cấp ${level}/${amenity.levels.length}` : 'chưa có')),
    el('p', {}, amenity.note),
    rows([
      ...(now ? [['Đang có', now.name], ['Mỗi tháng', month(level)], ['Khách vui hơn', good(now)]] as const : []),
      ...(next ? [[level ? `Cấp ${level + 1}` : 'Xây', next.name], ['Dự kiến mỗi tháng', month(level + 1)], [level ? 'Khách vui hơn, cấp kế' : 'Khách vui hơn', good(next)]] as const : []),
      ...(around(1) ? [['Đông hơn nhờ gần', around(1)]] as const : []),
      ...(around(-1) ? [['Vắng hơn vì gần', around(-1)]] as const : []),
    ]),
    cost === null ? el('p', { className: 'status' }, 'Đã ở cấp cao nhất.') : payButton(level ? 'Nâng cấp' : `Xây ${lower(next!.name)}`, cost, cash, run, 'primary'),
  );
}

/** `tab` là phần mở ra đầu tiên: một toà nhà, hoặc các tiện ích. */
export function openBuild(session: Session, build: Build, tab: Side | 'tien-ich'): void {
  openPanel(session, 'Xây dựng', (panel: Panel) => {
    const { state, property } = session, propertyId = property.id, { cash } = state, side = tab === 'tien-ich' ? 'giua' : tab;
    const { area } = findArea(property.regionId, property.areaId), done = (command: Command, close: boolean) => { if (build(command)) { if (close) panel.close(); else panel.refresh(); } };
    const building = property.buildings.find((b) => b.side === side);
    const pick = (id: Side | 'tien-ich', label: string) => { const b = button(label, () => { tab = id; panel.refresh(); }); b.setAttribute('aria-pressed', String(id === tab)); return b; };
    const tabs = el('div', { className: 'tabs', role: 'group', aria: { label: 'Chọn chỗ xây' } }, ...ORDER.map((id) => {
      const owned = property.buildings.some((b) => b.side === id);
      return pick(id, owned ? BUILDING_NAMES[id].name : `Đất ${BUILDING_NAMES[id].where}`);
    }), pick('tien-ich', 'Tiện ích'));
    if (tab === 'tien-ich') return [tabs, rows([['Tiền đang có', formatMoney(cash)]]), el('p', { className: 'muted' }, 'Hàng quán nằm ngoài hàng rào, bên trái cổng. Tầng trệt chỉ để xe.'), ...amenities.map(({ id }) => amenityBox(session, id, cash, () => done({ type: 'buildAmenity', propertyId, amenityId: id }, false)))];
    if (!building) return [tabs, rows([['Tiền đang có', formatMoney(cash)]]), ...lotBox(property, side, area.landRent, cash, () => done({ type: 'buyLot', propertyId, side }, false))];
    const level = building.floors.length + 2;
    return [
      tabs,
      rows([['Tiền đang có', formatMoney(cash)], ['Số tầng ở', `${building.floors.length}/${area.maxLivingFloors}`]]),
      ...(canAddFloor(property, building)
        ? [
            el('h3', {}, `Xây tầng ${level}`),
            el('p', {}, `Tầng được giao sẵn ${economy.building.floor.rooms} phòng cấp 1 (ô đậm), các ô còn lại xây dần. Xây rồi thì không đổi kiểu sàn được.`),
            el('p', { className: 'legend' }, el('span', {}, icon(SHARED), 'Khu giặt chung'), el('span', {}, icon(PRIVATE), 'Giặt riêng trong phòng')),
            ...floorTypeList.map((type) => floorCard(property, building, type, cash, () => done({ type: 'buildFloor', propertyId, side, floorType: type }, true))),
          ]
        : [el('p', {}, 'Khu vực này không cho xây cao hơn nữa. Vẫn có thể nâng cấp từng phòng trong thẻ phòng, hoặc mở toà bên cạnh.')]),
      ...elevatorBox(property, building, cash, () => done({ type: 'buildElevator', propertyId, side }, false)),
    ];
  });
}

/** Thứ tự nút chọn toà giống ngoài cảnh, từ trái sang phải. */
const ORDER: readonly Side[] = ['trai', 'giua', 'phai'];
