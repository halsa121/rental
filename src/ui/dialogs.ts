import type { Session } from '../session';
import { el } from './dom';

/** Mở một hộp thoại, tự gỡ khỏi trang khi đóng. Esc luôn đóng được. */
function open(title: string, ...content: Node[]): HTMLDialogElement {
  const heading = el('h2', { id: 'dialog-title' }, title);
  const dialog = el('dialog', { className: 'panel', aria: { labelledby: 'dialog-title' } }, heading, ...content);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export interface PanelOptions {
  /** `large` cho bảng nhiều cột, `full` cho màn chọn khu vực. */
  size?: 'wide' | 'large' | 'full';
  /** Bắt buộc trả lời: Esc không đóng được, bên trong phải có nút gọi `panel.close`. */
  forced?: boolean;
}

/** Bảng lớn có nội dung vẽ lại được. Thời gian đứng yên trong lúc mở, đóng lại thì chạy tiếp như cũ. */
export function openPanel(session: Session, title: string, render: (panel: Panel) => Node[], { size = 'wide', forced = false }: PanelOptions = {}): void {
  const speed = session.resumeSpeed;
  session.setSpeed(0);
  const body = el('div', { className: 'body' });
  const dialog = open(title, body);
  dialog.classList.add('wide', size);
  if (forced) {
    dialog.addEventListener('cancel', (event) => event.preventDefault());
    // Chrome cho bấm Esc lần hai để bỏ qua việc chặn ở trên, nên chặn luôn phím
    dialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') event.preventDefault(); });
  }
  const panel: Panel = {
    refresh: () => {
      const top = dialog.scrollTop;
      body.replaceChildren(...render(panel));
      dialog.scrollTop = top;
    },
    show: (nextTitle, next) => {
      dialog.querySelector('h2')!.textContent = nextTitle;
      render = next;
      panel.refresh();
      dialog.scrollTop = 0;
    },
    close: () => dialog.close(),
  };
  dialog.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) session.setSpeed(speed); });
  panel.refresh();
}

export interface Panel {
  refresh(): void;
  /** Đổi sang nội dung khác trong cùng bảng. */
  show(title: string, render: (panel: Panel) => Node[]): void;
  close(): void;
}

export interface MenuItem {
  label: string;
  run: () => void;
}

export function openMenu(title: string, note: string, items: MenuItem[]): void {
  const stack = el('div', { className: 'stack' });
  const dialog = open(title, stack, el('p', { className: 'note' }, note));
  for (const item of items) {
    stack.append(el('button', { type: 'button', onclick: () => { dialog.close(); item.run(); } }, item.label));
  }
  stack.append(el('button', { type: 'button', className: 'primary', onclick: () => dialog.close() }, 'Chơi tiếp'));
}

export function confirm(title: string, message: string, action: string, run: () => void, cancel = 'Giữ ván này'): void {
  const dialog = open(
    title,
    el('p', {}, message),
    el('div', { className: 'row' },
      el('button', { type: 'button', autofocus: true, onclick: () => dialog.close() }, cancel),
      el('button', { type: 'button', className: 'danger', onclick: () => { dialog.close(); run(); } }, action),
    ),
  );
}

/** `submit` trả về lý do lỗi, hoặc null khi xong. */
export function askText(title: string, label: string, value: string, action: string, submit: (text: string) => string | null): void {
  const error = el('p', { className: 'error', id: 'text-error', role: 'alert' });
  const input = el('input', { type: 'text', id: 'text-input', value, autocomplete: 'off', aria: { describedby: 'text-error' } });
  input.addEventListener('input', () => { error.textContent = ''; });
  // Không dùng <form>: trang nhúng trong khung bị giới hạn có thể chặn gửi form
  const content = el('div', {},
    el('label', { htmlFor: 'text-input' }, label), input, error,
    el('div', { className: 'row' },
      el('button', { type: 'button', onclick: () => dialog.close() }, 'Bỏ qua'),
      el('button', { type: 'button', className: 'primary', onclick: () => send() }, action),
    ),
  );
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); send(); } });
  const send = () => {
    const reason = submit(input.value);
    if (reason === null) dialog.close();
    else { error.textContent = reason; input.focus(); }
  };
  const dialog = open(title, content);
  input.select();
}

/** Báo tin quan trọng kèm vài lựa chọn. Lựa chọn đầu là nút chính. */
export function choose(title: string, message: string, items: MenuItem[]): void {
  const dialog = open(title, el('p', {}, message), el('div', { className: 'stack' }, ...items.map((item, i) =>
    el('button', { type: 'button', className: i === 0 ? 'primary' : '', onclick: () => { dialog.close(); item.run(); } }, item.label))));
}
