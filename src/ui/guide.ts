import { floors } from '../data';
import type { Session } from '../session';
import { roomCost } from '../sim/building';
import { roomBlocker } from '../sim/contracts';
import { roomsOf, type GameState, type Property } from '../sim/state';
import { loadGuide, storeGuide, type GuideState } from '../storage';
import { el } from './dom';
import { formatMoney } from './format';
import { button } from './parts';

/** Nút trên màn hình mà bước hướng dẫn chỉ vào. */
export type HintTarget = 'ads' | 'play' | 'visitors' | 'ledger' | 'goals';

interface Step {
  title: string;
  text(state: GameState, property: Property): string;
  target: HintTarget | null;
  /** Nhìn thẳng vào ván, nên quảng cáo hết hạn mà chưa có khách thì tự quay lại bước đăng tin. */
  done(state: GameState, property: Property, seen: ReadonlySet<string>): boolean;
}

const START_ROOMS = floors.start.rooms;
const rented = (property: Property): number => roomsOf(property).filter(({ room }) => room.contract).length;
/** Có người đang hỏi mà ở được một phòng trống. Khách không hợp phòng nào thì chưa ký được. */
const hasMatch = (property: Property): boolean => roomsOf(property).some(({ room }) => !room.contract && property.applicants.some((applicant) => roomBlocker(room, applicant) === null));
const cheapestRoom = (property: Property): number => Math.min(...property.buildings.flatMap(({ floors: built }) => built.flatMap(({ type, slots }) => slots.flatMap((room, i) => (room ? [] : [roomCost(property, floors.floorTypes[type].slots[i]!)])))));

export const STEPS: readonly Step[] = [
  {
    title: 'Tìm khách', target: 'ads',
    text: (_, property) => `Có ${roomsOf(property).filter(({ room }) => !room.contract).length} phòng đang trống. Mở Quảng cáo và đăng một tin.`,
    done: (_, property) => property.ads.length > 0 || hasMatch(property) || rented(property) > 0,
  },
  {
    title: 'Cho thời gian chạy', target: 'play',
    text: () => 'Bấm x1 hoặc phím cách. Có người hợp với phòng trống thì game tự dừng.',
    done: (_, property) => hasMatch(property) || rented(property) > 0,
  },
  {
    title: 'Ký hợp đồng', target: 'visitors',
    text: () => 'Có người hợp với phòng trống. Mở Khách hỏi rồi mời họ ký. Phòng nhỏ mà đòi giá cao thì họ bỏ đi.',
    done: (_, property) => rented(property) > 0,
  },
  {
    title: 'Chờ tiền nhà', target: 'play',
    text: (_, property) => (rented(property) < START_ROOMS ? 'Khách trả tiền vào cuối tuần 4 mỗi tháng. Cứ cho thời gian chạy và tìm khách cho các phòng còn trống.' : 'Khách trả tiền vào cuối tuần 4 mỗi tháng. Cứ cho thời gian chạy.'),
    done: ({ ledger }) => ledger.some(({ income }) => (income.rent ?? 0) > 0),
  },
  {
    title: 'Xem lãi lỗ', target: 'ledger',
    text: () => 'Đã có tiền nhà. Mở Thu chi rồi bấm Trước để xem tháng vừa xong lãi hay lỗ.',
    done: (_, __, seen) => seen.has('so'),
  },
  {
    title: 'Hỏi thăm khách', target: null,
    text: () => 'Bấm vào một phòng có người ở để xem khách có vui không, hợp đồng còn bao lâu và nâng cấp phòng.',
    done: (_, __, seen) => seen.has('phong'),
  },
  {
    title: 'Đặt mục tiêu', target: 'goals',
    text: () => 'Mở Mục tiêu để xem những việc nên làm tiếp. Mỗi mục tiêu đạt được có thưởng.',
    done: (_, __, seen) => seen.has('muc-tieu'),
  },
  {
    title: 'Xây thêm phòng', target: null,
    text: ({ cash }, property) => {
      const cost = cheapestRoom(property);
      return `Bấm vào ô trống trên tầng 2 để xây. ${cash < cost ? `Cần ${formatMoney(cost)}, còn thiếu ${formatMoney(cost - cash)}. ` : ''}Giữ lại một ít tiền phòng tháng vắng khách.`;
    },
    done: (_, property) => roomsOf(property).length > START_ROOMS,
  },
];

/** Bước đang cần làm, -1 là đã xong hết. */
export const currentStep = (state: GameState, property: Property, seen: ReadonlySet<string>): number => STEPS.findIndex((step) => !step.done(state, property, seen));

/** Thẻ hướng dẫn từng bước cho người mới, thu gọn được vào nút i. Không chặn gì, người chơi làm theo hay không tuỳ ý. */
export class Guide {
  readonly node = el('section', { className: 'guide panel', hidden: true, aria: { label: 'Hướng dẫn', live: 'polite' } });
  private state: GuideState;
  private shown = '';

  constructor(private session: Session, private hint: (target: HintTarget | null, mark: string | null) => void, private finish: () => void) {
    this.state = loadGuide() ?? { on: false, seen: [] };
    session.onChange(() => this.render());
  }

  get on(): boolean {
    return this.state.on;
  }

  get seen(): ReadonlySet<string> {
    return new Set(this.state.seen);
  }

  /** Bật lại từ đầu, hoặc tắt. */
  toggle(on: boolean): void {
    this.save({ on, seen: [] });
  }

  /** Người chơi vừa mở một bảng mà hướng dẫn chờ. */
  see(what: string): void {
    if (this.state.on && !this.state.seen.includes(what)) this.save({ ...this.state, seen: [...this.state.seen, what] });
  }

  private save(state: GuideState): void {
    this.state = state;
    storeGuide(state);
    this.render();
  }

  render(): void {
    const { state, property } = this.session, { on, seen, tucked } = this.state;
    const at = on ? currentStep(state, property, new Set(seen)) : -1, step = STEPS[at];
    const mark = `${at + 1}/${STEPS.length}`;
    this.node.hidden = !step || !!tucked;
    this.hint(step?.target ?? null, step && tucked ? mark : null);
    if (!step) {
      this.shown = '';
      if (!on) return;
      this.save({ on: false, seen: [] });
      return this.finish();
    }
    const text = step.text(state, property);
    // Vẽ lại đúng lúc chữ đổi, để trình đọc màn hình không đọc đi đọc lại
    if (this.shown === text) return;
    this.shown = text;
    this.node.replaceChildren(
      el('header', {}, el('h2', {}, step.title), el('span', { className: 'muted' }, `Bước ${mark}`)),
      el('p', {}, text),
      button('Thu vào nút i', () => this.save({ ...this.state, tucked: true })),
    );
  }
}
