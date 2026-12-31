import { findTrait } from '../data';
import type { Session } from '../session';
import { ageOf } from '../sim/clock';
import { findPerson, residents } from '../sim/people';
import { averageMood } from '../sim/satisfaction';
import { roomsOf, type GameState, type Person, type Status } from '../sim/state';
import { openPanel, type Panel } from './dialogs';
import { el } from './dom';
import { formatDate, formatMoney } from './format';
import { button, choices, gauge, jobOf, moodWord, portrait, rows } from './parts';

/** Tuổi hiện nay, hoặc tuổi lúc mất. */
const ageNow = (state: GameState, person: Person): number => ageOf(person.birthWeek, person.status === 'daMat' ? person.leftWeek! : state.week);

/** Số phòng, kèm tên khu trọ khi có nhiều khu. */
const roomOf = (state: GameState, id: number): string => {
  const spot = state.properties.flatMap((property) => roomsOf(property)).find(({ room }) => room.contract?.tenantIds.includes(id));
  return spot ? `${spot.number}${state.properties.length > 1 ? `, ${spot.property.name}` : ''}` : '';
};

/** Những người đang ở cùng phòng, gồm cả chính người đó. */
const roommatesOf = (state: GameState, id: number): number[] => state.properties.flatMap((property) => roomsOf(property)).find(({ room }) => room.contract?.tenantIds.includes(id))?.room.contract?.tenantIds ?? [];

/** Đang ở đâu, nói ngắn. */
function whereabouts(state: GameState, person: Person): string {
  switch (person.status) {
    case 'dangO': return `Phòng ${roomOf(state, person.id)}`;
    case 'daChuyenDi': return 'Đã chuyển đi';
    case 'daMat': return 'Đã mất';
    case 'nguoiNgoai': return state.people[person.id] ? 'Ở nơi khác' : 'Đang hỏi phòng';
  }
}

/** Mở hồ sơ của một người. */
export function openProfile(session: Session, id: number): void {
  const person = findPerson(session.state, id);
  if (person) openPanel(session, person.name, (panel) => profile(session, panel, person));
}

/** Đổi bảng đang mở sang hồ sơ của một người; `back` đưa về nội dung trước đó. */
export function showProfile(session: Session, panel: Panel, id: number, back: () => void): void {
  const person = findPerson(session.state, id);
  if (person) panel.show(person.name, () => profile(session, panel, person, back));
}

function profile(session: Session, panel: Panel, person: Person, back?: () => void): Node[] {
  const { state } = session, { partner } = person, age = ageNow(state, person), gone = person.status === 'daMat';
  const again = () => showProfile(session, panel, person.id, back ?? panel.close);
  const get = (ids: readonly number[]) => ids.flatMap((id) => findPerson(state, id) ?? []);
  const parents = get(person.parentIds), children = get(person.childIds);
  const siblings = get([...new Set(parents.flatMap((parent) => parent.childIds))].filter((id) => id !== person.id));
  const other = partner && findPerson(state, partner.id);
  const ties: [string, Person][] = [
    ...(partner && other ? [[partner.married ? (other.gender === 'nam' ? 'Chồng' : 'Vợ') : 'Người yêu', other] as [string, Person]] : []),
    ...parents.map((p): [string, Person] => [p.gender === 'nam' ? 'Bố' : 'Mẹ', p]),
    ...children.map((p): [string, Person] => [p.gender === 'nam' ? 'Con trai' : 'Con gái', p]),
    ...siblings.map((p): [string, Person] => [p.birthWeek < person.birthWeek ? (p.gender === 'nam' ? 'Anh' : 'Chị') : 'Em', p]),
  ];
  const roommates = new Set(roommatesOf(state, person.id));
  const friends = get(person.friendIds).filter((friend) => friend.status !== 'daMat').sort((a, b) => Number(roommates.has(b.id)) - Number(roommates.has(a.id)));
  const traits = person.traitIds.map((id) => findTrait(id));
  return [
    el('div', { className: 'person' },
      portrait(person, age),
      el('div', {},
        el('div', {}, `${gone ? 'Thọ ' : ''}${age} tuổi, ${jobOf(person, age).toLowerCase()}`),
        el('div', { className: 'status' }, `${whereabouts(state, person)}${person.leftWeek === null ? '' : ` từ ${formatDate(person.leftWeek).toLowerCase()}`}`),
        ...(person.status === 'dangO' ? [gauge(person.satisfaction, moodWord(person.satisfaction), 60, 45)] : []),
      ),
    ),
    rows([
      ...(person.income > 0 && !gone ? [['Thu nhập', `${formatMoney(person.income)}/tháng`] as const] : []),
      ...traits.map((trait) => ['Tính cách', `${trait.name}, ${trait.note.charAt(0).toLowerCase()}${trait.note.slice(1)}`] as const),
      ...(person.bedroom === null ? [] : [['Phòng ngủ', 'Có phòng riêng'] as const]),
      ...(partner ? [[partner.married ? 'Cưới từ' : 'Yêu từ', formatDate(partner.since)] as const] : []),
    ]),
    el('h3', {}, 'Gia đình'),
    ...(ties.length ? [el('ul', { className: 'kin' }, ...ties.map(([tie, kin]) => el('li', {}, personButton(state, kin, tie, () => showProfile(session, panel, kin.id, again)))))]
      : [el('p', { className: 'muted' }, 'Không có người thân nào trong xóm.')]),
    ...(friends.length ? [
      el('h3', {}, 'Bạn bè'),
      el('ul', { className: 'kin' }, ...friends.map((friend) => el('li', {}, personButton(state, friend, roommates.has(friend.id) ? 'Bạn cùng phòng' : 'Bạn', () => showProfile(session, panel, friend.id, again))))),
    ] : []),
    el('h3', {}, 'Tiểu sử'),
    person.history.length
      ? el('ul', { className: 'news' }, ...person.history.toReversed().map(({ week, text }) => el('li', {}, el('span', { className: 'muted' }, formatDate(week)), text)))
      : el('p', { className: 'muted' }, 'Chưa có chuyện gì đáng nhớ.'),
    el('div', { className: 'row' }, ...(back ? [button('Quay lại', back)] : []), button('Đóng', panel.close)),
  ];
}

/** Một người trong danh sách, bấm để xem hồ sơ. */
function personButton(state: GameState, person: Person, lead: string, open: () => void): HTMLButtonElement {
  const age = ageNow(state, person);
  return el('button', { type: 'button', className: 'kin-button', onclick: open },
    portrait(person, age),
    el('span', {}, el('strong', {}, person.name), el('span', {}, `${lead}, ${person.status === 'daMat' ? 'thọ ' : ''}${age} tuổi`), el('span', { className: 'muted' }, whereabouts(state, person))),
  );
}

const GROUPS: readonly (readonly [Status, string, string])[] = [
  ['dangO', 'Đang ở', 'Chưa có ai ở trọ. Hãy duyệt khách hỏi phòng.'], ['daChuyenDi', 'Đã chuyển đi', 'Chưa có ai chuyển đi.'], ['daMat', 'Đã mất', 'Chưa có ai qua đời.'],
];

/** Danh sách mọi người, gồm cả người đã chuyển đi và đã mất. */
export function openPeople(session: Session): void {
  openPanel(session, 'Cư dân', (panel) => peopleList(session, panel, 'dangO'));
}

function peopleList(session: Session, panel: Panel, status: Status): Node[] {
  const { state } = session, all = Object.values(state.people), show = (next: Status) => panel.show('Cư dân', () => peopleList(session, panel, next));
  const here = residents(state);
  // Khu đang xem đứng đầu, rồi tới các khu khác, trong mỗi khu thì theo số phòng
  const order = [session.property, ...state.properties.filter((property) => property !== session.property)];
  const rooms = new Map(order.flatMap((property) => roomsOf(property).toSorted((a, b) => a.number.localeCompare(b.number))).flatMap(({ room }) => room.contract?.tenantIds ?? []).map((id, i) => [id, i] as const));
  // Đang ở thì xếp theo phòng, đã rời đi thì ai đi sau đứng trước
  const listed = all.filter((p) => p.status === status).sort((a, b) => (status === 'dangO' ? rooms.get(a.id)! - rooms.get(b.id)! : b.leftWeek! - a.leftWeek!));
  return [
    choices('Xem', GROUPS.map(([key, label]) => [key, `${label} (${all.filter((p) => p.status === key).length})`] as const), status, show),
    ...(status === 'dangO' && here.length ? [el('p', { className: 'muted' }, `Nhìn chung: ${moodWord(averageMood(here)).toLowerCase()}, trung bình ${Math.round(averageMood(here))}/100.`)] : []),
    listed.length
      ? el('ul', { className: 'kin' }, ...listed.map((person) => el('li', {}, personButton(state, person, jobOf(person, ageNow(state, person)), () => showProfile(session, panel, person.id, () => show(status))))))
      : el('p', {}, GROUPS.find(([key]) => key === status)![2]),
    el('div', { className: 'row' }, button('Đóng', panel.close)),
  ];
}
