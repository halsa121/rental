import { goals, type Goal } from '../data';
import type { Session } from '../session';
import { goalProgress } from '../sim/goals';
import type { GameState } from '../sim/state';
import { openPanel } from './dialogs';
import { el } from './dom';
import { formatDate, formatMoney } from './format';
import { button, gauge } from './parts';

const STAGES: Record<Goal['stage'], string> = { dau: 'Chặng đầu', giua: 'Chặng giữa', dai: 'Chặng dài', 'ky-niem': 'Kỷ niệm trong xóm' };
const BADGE = '<svg width="36" height="45" viewBox="0 0 12 15" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M2 9h3v6H4v-1H3v1H2zM7 9h3v6H9v-1H8v1H7z"/><path fill="#3a1712" d="M3 0h6v1h2v2h1v5h-1v2H9v1H3v-1H1V8H0V3h1V1h2z"/><path class="face" d="M3 1h6v1h1v1h1v5h-1v1H9v1H3V9H2V8H1V3h1V2h1z"/><path class="star" d="M5 3h2v1h2v2H8v2H7V7H5v1H4V6H3V4h2z"/></svg>';

const count = (value: number, target: number, unit: string): string => `${Math.floor(value)}/${target} ${unit}`;
/** Đang tới đâu. */
const TEXTS: Record<Goal['kind'], (value: number, target: number) => string> = {
  rented: (v, t) => count(v, t, 'phòng'),
  profit: (v) => `Tháng trước ${v < 0 ? 'lỗ' : 'lãi'} ${formatMoney(Math.abs(v))}`,
  floors: (v, t) => count(v, t, 'tầng ở'),
  elevator: () => 'Chưa có',
  roomLevel: (v, t) => `Phòng cao nhất cấp ${v}/${t}`,
  happyWeeks: (v, t) => count(v, t, 'tuần liền'),
  amenities: () => 'Chưa mở',
  fullTower: (v, t) => (v ? `Đang kín ${v}/${t} tầng` : 'Chưa toà nào kín'),
  regions: (v, t) => count(v, t, 'tỉnh, thành phố'),
  wealth: (v) => `Đang có ${formatMoney(v)}`,
  reputation: (v, t) => `${Math.floor(v)}/${t}`,
  births: () => 'Chưa có em bé nào',
  returned: () => 'Chưa có ai',
  generations: (v, t) => count(v, t, 'thế hệ'),
  stayYears: (v, t) => `Lâu nhất ${v}/${t} năm`,
};

export const goalsDone = (state: GameState): number => goals.filter(({ id }) => state.goals.done[id] !== undefined).length;

function goalItem(state: GameState, goal: Goal): HTMLElement {
  const week = state.goals.done[goal.id], done = week !== undefined, badge = el('span', { className: 'badge' });
  badge.innerHTML = BADGE;
  const value = done ? goal.target : goalProgress(state, goal);
  const share = Math.min(100, Math.max(0, (value / goal.target) * 100));
  return el('li', { className: done ? 'done' : '' }, badge, el('div', {},
    el('strong', {}, goal.name),
    el('div', {}, goal.note),
    done ? el('div', { className: 'gain' }, `Đã đạt: ${formatDate(week).toLowerCase()}, thưởng ${formatMoney(goal.reward)}`) : gauge(share, TEXTS[goal.kind](value, goal.target), 100, 0),
    ...(done ? [] : [el('div', { className: 'muted' }, `Thưởng ${formatMoney(goal.reward)}`)]),
  ));
}

export function openGoals(session: Session): void {
  openPanel(session, 'Mục tiêu', (panel) => [
    el('p', {}, `Đã đạt ${goalsDone(session.state)}/${goals.length}. Không bắt buộc và không có thứ tự, thích gì làm trước cũng được.`),
    ...(Object.keys(STAGES) as Goal['stage'][]).flatMap((stage) => [
      el('h3', {}, STAGES[stage]),
      el('ul', { className: 'goals' }, ...goals.filter((goal) => goal.stage === stage).map((goal) => goalItem(session.state, goal))),
    ]),
    el('div', { className: 'row' }, button('Đóng', panel.close)),
  ], { size: 'large' });
}
