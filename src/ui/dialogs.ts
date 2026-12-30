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

export function confirm(title: string, message: string, action: string, run: () => void): void {
  const dialog = open(
    title,
    el('p', {}, message),
    el('div', { className: 'row' },
      el('button', { type: 'button', autofocus: true, onclick: () => dialog.close() }, 'Giữ ván này'),
      el('button', { type: 'button', className: 'danger', onclick: () => { dialog.close(); run(); } }, action),
    ),
  );
}

/** `submit` trả về lý do lỗi, hoặc null khi xong. */
export function askText(title: string, label: string, value: string, action: string, submit: (text: string) => string | null): void {
  const error = el('p', { className: 'error', id: 'text-error', role: 'alert' });
  const input = el('input', { type: 'text', id: 'text-input', value, autocomplete: 'off', aria: { describedby: 'text-error' } });
  input.addEventListener('input', () => { error.textContent = ''; });
  const form = el('form', {},
    el('label', { htmlFor: 'text-input' }, label), input, error,
    el('div', { className: 'row' },
      el('button', { type: 'button', onclick: () => dialog.close() }, 'Bỏ qua'),
      el('button', { type: 'submit', className: 'primary' }, action),
    ),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const reason = submit(input.value);
    if (reason === null) dialog.close();
    else { error.textContent = reason; input.focus(); }
  });
  const dialog = open(title, form);
  input.select();
}
