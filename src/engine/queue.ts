import type { GameState, PendingEvent } from './types';
import { uid } from './rng';

export function queueEvent(s: GameState, e: Omit<PendingEvent, 'uid' | 'week'>, force = false) {
  if (!force && s.events.length >= 3) return;
  s.events.push({ ...e, uid: uid(s, 'e'), week: s.week });
}
