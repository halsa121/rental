import { findSegment, provinces, regions, type Area, type NearbyId, type Region } from '../data';
import type { Session } from '../session';
import { openCost } from '../sim/building';
import { askText, openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { formatMoney } from './format';
import { button, choices, rows } from './parts';

export const NEAR_NAMES: Record<NearbyId, string> = { truong: 'trường học', cho: 'chợ', 'sieu-thi': 'siêu thị', 'benh-vien': 'bệnh viện', 'ben-xe': 'bến xe', kcn: 'khu công nghiệp' };

interface PickOptions {
  title: string;
  lead: string;
  /** Mở thêm khu trọ trong ván đang chơi: ghi giá và khoá những nơi đã có. Không có thì là chọn nơi bắt đầu ván mới. */
  expand: boolean;
  /** Bắt buộc chọn, không đóng được. */
  forced?: boolean;
  /** Tên gợi ý cho khu trọ. */
  name: (area: Area) => string;
  /** Mở ở nơi đã chọn. Trả về lý do không được, hoặc null khi xong. */
  start: (regionId: string, areaId: string, name: string) => string | null;
}

/** Màn chọn khu vực: bản đồ 34 tỉnh thành bên trái, các khu vực của tỉnh đang chọn bên phải. */
export function openRegions(session: Session, options: PickOptions): void {
  let region = regions.find(({ id }) => id === session.property.regionId) ?? regions[0]!;
  openPanel(session, options.title, (panel) => {
    const pick = (next: Region) => { region = next; panel.refresh(); };
    return [
      el('p', {}, options.lead),
      el('div', { className: 'atlas' },
        provinceMap(session, options.expand, region, pick),
        el('div', { className: 'areas' },
          choices('Tỉnh, thành đang mở', regions.map((r) => [r, r.name] as const), region, pick),
          ...region.areas.map((area) => areaCard(session, panel, region, area, options)),
        ),
      ),
      el('p', { className: 'muted' }, 'Số liệu GIẢ LẬP để chơi, không phải giá thị trường thật. Tên và số tỉnh theo 34 đơn vị hành chính cấp tỉnh từ 1/7/2025.'),
      ...(options.forced ? [] : [el('div', { className: 'row' }, button('Đóng', panel.close))]),
    ];
  }, { size: 'full', forced: options.forced ?? false });
}

/** Mỗi tỉnh một ô vuông, xếp theo hình đất nước. */
function provinceMap(session: Session, expand: boolean, selected: Region, pick: (region: Region) => void): HTMLElement {
  const place = <T extends HTMLElement>(node: T, [row, column]: readonly [number, number], wide = 1): T => { node.style.gridArea = `${row} / ${column} / auto / span ${wide}`; return node; };
  const cells = provinces.map(({ id, name, at }) => {
    const region = regions.find((r) => r.id === id), label = name.replace('TP. Hồ Chí Minh', 'TP.HCM');
    if (!region) return place(el('span', { className: 'cell', title: `${name}: chưa mở` }, label), at);
    const owned = expand && session.state.properties.some(({ regionId }) => regionId === id);
    const cell = el('button', { type: 'button', className: owned ? 'cell open owned' : 'cell open', title: `${name}: ${region.areas.length} khu vực${owned ? ', đã có khu trọ' : ''}`, aria: { pressed: String(region === selected) }, onclick: () => pick(region) }, label);
    return place(cell, at);
  });
  return el('div', { className: 'map', role: 'group', aria: { label: 'Bản đồ 34 tỉnh thành, vẽ ước lệ' } },
    ...cells,
    place(el('span', { className: 'islands' }, 'Quần đảo Hoàng Sa\n(Đà Nẵng)'), [10, 5], 2),
    place(el('span', { className: 'islands' }, 'Quần đảo Trường Sa\n(Khánh Hoà)'), [15, 5], 2),
  );
}

const competitionWord = (level: number): string => (level >= 0.7 ? 'Cao, đặt giá cao dễ mất khách' : level >= 0.55 ? 'Khá cao' : level >= 0.45 ? 'Vừa phải' : 'Thấp');
const demandWord = (demand: number): string => (demand >= 1.1 ? 'Rất cao' : demand >= 1.03 ? 'Cao' : 'Khá');
/** Hai tháng đông khách nhất. */
const peakMonths = ({ demandByMonth }: Area): string => demandByMonth.map((value, i) => ({ value, month: i + 1 })).sort((a, b) => b.value - a.value).slice(0, 2).map(({ month }) => month).sort((a, b) => a - b).join(' và ');
const topSegments = ({ segments }: Area): string => Object.entries(segments).sort(([, a], [, b]) => b.weight - a.weight).slice(0, 2).map(([id, { weight }]) => `${findSegment(id).name.toLowerCase()} ${Math.round(weight * 100)}%`).join(', ');
/** Thu nhập trung bình của một người đi thuê trong khu vực. */
function typicalIncome({ segments, wage }: Area): number {
  const mean = Object.entries(segments).reduce((sum, [id, { weight }]) => { const { jobs } = findSegment(id); return sum + (weight * jobs.reduce((total, { income: [low, high] }) => total + (low + high) / 2, 0)) / jobs.length; }, 0);
  return Math.round((mean * wage) / 100_000) * 100_000;
}

function areaCard({ state }: Session, panel: Panel, region: Region, area: Area, { expand, name, start }: PickOptions): HTMLElement {
  const owned = expand && state.properties.some((p) => p.regionId === region.id && p.areaId === area.id), cost = expand ? openCost(area, state.properties.length) : 0;
  const ask = () => askText(`Khu trọ ở ${area.name}`, 'Tên trên cổng', name(area), expand ? `Mở, ${formatMoney(cost)}` : 'Bắt đầu', (text) => {
    const problem = start(region.id, area.id, text);
    if (problem === null) panel.close();
    return problem;
  });
  const go = button(expand ? `Mở khu trọ, ${formatMoney(cost)}` : 'Chọn khu này', ask, 'primary');
  go.disabled = state.cash < cost;
  return el('section', { className: 'ad' },
    el('h3', {}, area.name),
    el('p', {}, area.note),
    rows([
      ['Khách chính', topSegments(area)],
      ['Thu nhập khách', `Khoảng ${formatMoney(typicalIncome(area))}/tháng`],
      ['Giá thuê phòng nhỏ', `Khoảng ${formatMoney(area.baseRent)}/tháng`],
      ['Nhu cầu thuê', `${demandWord(area.demand)}, đông nhất tháng ${peakMonths(area)}`],
      ['Cạnh tranh', competitionWord(area.competition)],
      ['Thuê đất', `${formatMoney(area.landRent)}/tháng`],
      ['Giá một lô đất', formatMoney(area.landCost)],
      ['Giá xây dựng', area.buildCost === 1 ? 'Bình thường' : `${area.buildCost > 1 ? 'Đắt' : 'Rẻ'} hơn ${Math.round(Math.abs(area.buildCost - 1) * 100)}%`],
      ['Được xây', `${area.maxLivingFloors} tầng ở mỗi toà`],
      ['Gần đây có', area.nearby.map((id) => NEAR_NAMES[id]).join(', ')],
    ]),
    ...(owned ? [el('p', { className: 'status' }, 'Bạn đã có khu trọ ở đây.')] : [go, ...(go.disabled ? [el('p', { className: 'muted' }, `Còn thiếu ${formatMoney(cost - state.cash)}.`)] : [])]),
  );
}
