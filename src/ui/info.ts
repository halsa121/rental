import { economy } from '../data';
import type { Session } from '../session';
import type { Property } from '../sim/state';
import { isTet, seasonOf, weatherOf } from '../sim/weather';
import { openPanel } from './dialogs';
import { el } from './dom';
import { formatDate, formatMoney } from './format';
import { currentStep, STEPS, type Guide } from './guide';
import { icon } from './icons';
import { button, rows } from './parts';

// Bảng mở từ nút i: mọi lời hướng dẫn đều nằm ở đây.

/** Nhãn và công dụng của từng nút trên màn hình chính. */
export const TOOLS = {
  visitors: ['Khách hỏi', 'Người đang muốn thuê phòng. Mời họ ký hợp đồng ở đây.'],
  people: ['Cư dân', 'Mọi người trong khu trọ, kể cả người đã chuyển đi.'],
  build: ['Xây dựng', 'Xây phòng, thêm tầng, thang máy, toà nhà mới và quán xá.'],
  ads: ['Quảng cáo', 'Đăng tin tìm khách và đổi giá.'],
  estates: ['Khu trọ', 'So các khu trọ, thuê quản lý, mở khu ở tỉnh khác.'],
  ledger: ['Thu chi', 'Tiền vào, tiền ra từng tháng.'],
  goals: ['Mục tiêu', 'Việc nên làm tiếp, đạt thì có thưởng.'],
  news: ['Tin tức', 'Chuyện vừa xảy ra trong xóm.'],
} as const satisfies Record<string, readonly [string, string]>;
export type ToolName = keyof typeof TOOLS;

/** Mùa và thời tiết của khu trọ. */
export const describeSky = (property: Property, week: number): string => [isTet(week) ? 'Tết' : seasonOf(property, week).name, weatherOf(property).name.toLowerCase()].join(', ');

const HELP: readonly (readonly [string, readonly string[]])[] = [
  ['Kiếm tiền', [
    'Phòng trống không ra tiền mà vẫn phải trả tiền thuê đất. Phòng sắp trống thì đăng quảng cáo sớm.',
    'Giá gần mặt bằng là an toàn nhất. Mỗi hạng phòng có mặt bằng riêng. Đòi cao hơn thì ít người hỏi, khách đang chờ cũng có thể bỏ đi, và phòng càng nhỏ càng dễ bị chê đắt.',
    'Tiền nhà, điện nước và chi phí đều chốt vào cuối tuần 4 mỗi tháng.',
  ]],
  ['Giữ khách', [
    'Khách vui thì ở lâu và làm khu trọ có tiếng tốt. Bấm vào phòng để biết điều gì làm họ vui hay buồn.',
    'Giá mới chỉ áp dụng khi ký mới hoặc gia hạn.',
    'Có sự cố thì game dừng lại hỏi. Cách rẻ nhất thường làm khách kém vui.',
  ]],
  ['Mở rộng', [
    'Bấm vào ô trống để xây phòng, bấm vào phòng để nâng cấp, mở Xây dựng để thêm tầng, thang máy và quán xá.',
    'Bấm biển Đất trống ở hai đầu khu trọ để mở toà nhà mới. Bấm Khu trọ để mở khu ở tỉnh khác và thuê quản lý.',
    'Khách leo nhiều tầng mà không có thang máy thì chịu trả ít hơn.',
  ]],
];

const KEYS: readonly (readonly [string, string])[] = [['Chạy, dừng', 'Phím cách'], ['Tốc độ x1, x2, x4', '1, 2, 3'], ['Phóng to, thu nhỏ', '+ và -, hoặc lăn chuột'], ['Di chuyển', 'Kéo chuột'], ['Bật, tắt tiếng', 'M'], ['Đóng thẻ, đóng bảng', 'Esc']];

const TABS = [['now', 'Lúc này'], ['play', 'Cách chơi'], ['keys', 'Các nút']] as const;
type Tab = (typeof TABS)[number][0];

export function openInfo(session: Session, guide: Guide): void {
  let tab: Tab = 'now';
  openPanel(session, 'Hướng dẫn', (panel) => {
    const pages: Record<Tab, () => Node[]> = { now: () => nowPage(session, guide, panel.refresh), play: playPage, keys: keysPage };
    return [
      el('div', { className: 'tabs', role: 'group', aria: { label: 'Phần hướng dẫn' } }, ...TABS.map(([id, label]) => {
        const node = button(label, () => { tab = id; panel.refresh(); });
        node.setAttribute('aria-pressed', String(id === tab));
        return node;
      })),
      ...pages[tab](),
      el('div', { className: 'row' }, button('Đóng', panel.close, 'primary')),
    ];
  });
}

function nowPage(session: Session, guide: Guide, refresh: () => void): Node[] {
  const { state, property } = session, at = guide.on ? currentStep(state, property, guide.seen) : -1;
  const toggle = (on: boolean) => { guide.toggle(on); refresh(); };
  return [
    rows([['Thời gian', formatDate(state.week)], ['Mùa, thời tiết', describeSky(property, state.week)]]),
    el('h3', {}, 'Từng bước cho người mới'),
    ...(at < 0
      ? [el('p', {}, 'Hướng dẫn đang tắt.'), el('div', { className: 'stack' }, button('Bật hướng dẫn', () => toggle(true)))]
      : [
          el('ol', { className: 'steps' }, ...STEPS.map((step, i) => el('li', { className: i < at ? 'done' : i === at ? 'here' : '' }, step.title, ...(i === at ? [el('p', {}, step.text(state, property))] : i < at ? [el('span', { className: 'muted' }, ' Đã xong')] : [])))),
          el('div', { className: 'stack' }, button('Tắt hướng dẫn', () => toggle(false))),
        ]),
  ];
}

function playPage(): Node[] {
  const { bankruptcy } = economy;
  return [
    ...HELP.flatMap(([title, lines]) => [el('h3', {}, title), el('ul', { className: 'tips' }, ...lines.map((line) => el('li', {}, line)))]),
    el('h3', {}, 'Khi nào thì thua'),
    el('p', {}, `Tiền âm ${bankruptcy.negativeMonths} lần chốt tháng liền, hoặc nợ quá ${bankruptcy.debtMonths} tháng doanh thu và quá ${formatMoney(bankruptcy.debtFloor)}. Lúc bị âm, bạn được vay gia đình một lần, không lãi.`),
  ];
}

const keysPage = (): Node[] => [
  el('ul', { className: 'keys' }, ...(Object.keys(TOOLS) as ToolName[]).map((name) => el('li', {}, icon(name), el('span', {}, el('b', {}, TOOLS[name][0]), TOOLS[name][1])))),
  el('p', {}, 'Bốn ô vuông dưới ngày tháng là bốn tuần của tháng. Tiền nhà thu vào cuối tuần thứ tư.'),
  el('h3', {}, 'Phím tắt trên máy tính'),
  rows(KEYS),
];
