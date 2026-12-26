import type { GameState, LogEntry } from './types';

export function log(s: GameState, kind: LogEntry['kind'], text: string, buildingId?: string) {
  s.log.push({ week: s.week, kind, text, buildingId });
  if (s.log.length > 160) s.log.splice(0, s.log.length - 160);
}
