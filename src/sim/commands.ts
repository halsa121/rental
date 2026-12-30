import type { GameState, Property } from './state';

export const MAX_NAME_LENGTH = 30;

/** Mọi việc người chơi làm đều đi qua đây. Thêm loại lệnh mới vào union này. */
export type Command = { type: 'renameProperty'; propertyId: number; name: string };

export type CommandResult = { ok: true } | { ok: false; reason: string };

const fail = (reason: string): CommandResult => ({ ok: false, reason });

/** Lệnh lỗi thì `state` giữ nguyên. */
export function execute(state: GameState, command: Command): CommandResult {
  switch (command.type) {
    case 'renameProperty': {
      const property = findProperty(state, command.propertyId);
      const name = command.name.trim();
      if (!property) return fail('Không tìm thấy khu trọ này.');
      if (name.length === 0) return fail('Hãy nhập tên khu trọ.');
      if (name.length > MAX_NAME_LENGTH) return fail(`Tên dài tối đa ${MAX_NAME_LENGTH} chữ.`);
      property.name = name;
      return { ok: true };
    }
  }
}

export function findProperty(state: GameState, id: number): Property | undefined {
  return state.properties.find((p) => p.id === id);
}
