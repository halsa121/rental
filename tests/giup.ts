import { findEvent } from '../src/data';
import { execute } from '../src/sim/commands';
import { choiceBlocker } from '../src/sim/events';
import type { GameState } from '../src/sim/state';
import { tick } from '../src/sim/tick';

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
