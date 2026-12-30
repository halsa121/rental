import { findEvent, type EventChoice, type GameEvent } from '../data';
import type { Session } from '../session';
import { ageOf } from '../sim/clock';
import { choiceBlocker, fillText, outlook } from '../sim/events';
import { findPerson } from '../sim/people';
import type { Pending } from '../sim/state';
import { openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { formatPercent } from './format';
import { button, jobOf, portrait } from './parts';
import { showProfile } from './profile';

const GROUPS: Record<GameEvent['group'], string> = {
  'hu-hong': 'Hư hỏng', 'thoi-tiet': 'Thời tiết', 'khach-thue': 'Khách thuê', 'an-ninh': 'An ninh', 'chinh-quyen': 'Chính quyền', 'xom-tro': 'Xóm trọ',
};

const sentence = (parts: string[], empty: string): string => {
  const text = parts.join(', ') || empty;
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
};

/** Hỏi người chơi về sự kiện đang chờ. `showRoom` đưa khung nhìn tới phòng gặp chuyện. */
export function openEvent(session: Session, showRoom: (roomId: number) => void, done: () => void): void {
  const pending = session.state.pending[0];
  if (!pending) return;
  openPanel(session, findEvent(pending.eventId).title, (panel) => question(session, panel, pending, showRoom, done));
}

function question(session: Session, panel: Panel, pending: Pending, showRoom: (roomId: number) => void, done: () => void): Node[] {
  const { state } = session, event = findEvent(pending.eventId);
  const person = pending.personId === null ? undefined : findPerson(state, pending.personId);
  const remember = el('input', { type: 'checkbox' });
  const back = () => panel.show(event.title, () => question(session, panel, pending, showRoom, done));
  const pickChoice = (index: number) => {
    const result = session.run({ type: 'chooseEvent', choice: index, remember: remember.checked });
    if (!result.ok) return panel.refresh();
    const { text, tone } = session.state.news.at(-1)!;
    done();
    panel.show(event.title, () => [
      el('p', { className: `outcome ${tone}`, role: 'status' }, text.slice(event.title.length + 2)),
      ...(remember.checked ? [el('p', { className: 'muted' }, 'Lần sau sẽ tự xử lý như vậy. Đổi ý thì vào bảng Tin tức.')] : []),
      el('div', { className: 'row' }, button('Chơi tiếp', panel.close, 'primary')),
    ]);
    document.querySelector<HTMLButtonElement>('dialog[open] .row .primary')?.focus();
  };
  const age = person ? ageOf(person.birthWeek, state.week) : 0;
  const story = el('p', {}, fillText(state, pending, event.text));
  return [
    el('p', { className: 'muted' }, state.properties.length > 1 ? `${GROUPS[event.group]}, ở ${state.properties.find(({ id }) => id === pending.propertyId)!.name}` : GROUPS[event.group]),
    person
      ? el('div', { className: 'person' }, portrait(person, age), el('div', {},
          el('button', { type: 'button', className: 'name-link', title: `Xem hồ sơ ${person.name}`, onclick: () => showProfile(session, panel, person.id, back) }, person.name),
          el('div', { className: 'muted' }, `${age} tuổi, ${jobOf(person, age).toLowerCase()}`), story))
      : story,
    ...event.choices.map((choice, index) => choiceBox(session, pending, choice, () => pickChoice(index))),
    el('div', { className: 'footer' },
      el('label', { className: 'check' }, remember, 'Lần sau tự làm như vậy'),
      ...(pending.roomId === null ? [] : [button('Xem phòng', () => { panel.close(); showRoom(pending.roomId!); })]),
      button('Để sau', panel.close),
    ),
  ];
}

function choiceBox(session: Session, pending: Pending, choice: EventChoice, run: () => void): HTMLElement {
  const { sure, risk } = outlook(session.state, pending, choice), problem = choiceBlocker(session.state, pending, choice);
  const pickButton = button(choice.label, run);
  pickButton.disabled = problem !== null;
  return el('section', { className: 'event-choice' },
    pickButton,
    ...(sure.length || !risk ? [el('p', {}, sentence(sure, 'không mất gì'))] : []),
    ...(risk ? [
      el('p', {}, el('strong', {}, `${formatPercent(risk.chance)} êm xuôi: `), sentence(risk.win, 'không mất gì')),
      el('p', {}, el('strong', {}, `${formatPercent(1 - risk.chance)} trục trặc: `), sentence(risk.lose, 'không mất gì')),
    ] : []),
    ...(problem ? [el('p', { className: 'warn' }, problem)] : []),
  );
}

/** Những việc người chơi đã dặn tự xử lý, kèm nút để lần sau hỏi lại. */
export function habitList(session: Session, panel: Panel): Node[] {
  const habits = Object.entries(session.state.habits);
  if (!habits.length) return [];
  return [
    el('h3', {}, 'Việc tự xử lý'),
    el('ul', { className: 'habits' }, ...habits.map(([id, index]) => {
      const event = findEvent(id);
      return el('li', {}, el('span', {}, `${event.title}: ${event.choices[index]!.label.toLowerCase()}`), button('Hỏi lại tôi', () => { session.run({ type: 'forgetHabit', eventId: id }); panel.refresh(); }));
    })),
  ];
}
