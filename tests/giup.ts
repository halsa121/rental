import { findEvent } from '../src/data';
import { execute } from '../src/sim/commands';
import { choiceBlocker } from '../src/sim/events';
import { createFloor, newGame, type GameState, type NewGameOptions } from '../src/sim/state';
import { tick } from '../src/sim/tick';

/** Ván bắt đầu bằng 2 phòng Nhỏ như trước đây, để các con số trong test cũ vẫn đúng. */
export function smallStart(options: NewGameOptions): GameState {
  const state = newGame(options), property = state.properties[0]!, building = property.buildings[0]!;
  state.nextId = property.id + 1;
  building.floors = [createFloor(state, { property, building }, 2, '6', 2)];
  return state;
}

/** Sống qua một số tuần, gặp sự kiện thì chọn cách cuối cùng còn làm được. */
export function live(state: GameState, weeks = 1): void {
  for (let i = 0; i < weeks; i++) {
    while (state.pending.length) {
      const pending = state.pending[0]!, choice = findEvent(pending.eventId).choices.findLastIndex((c) => choiceBlocker(state, pending, c) === null);
      const result = execute(state, { type: 'chooseEvent', choice, remember: false });
      if (!result.ok) throw new Error(result.reason);
    }
    tick(state);
  }
}
