import type { GameState, LogEntry } from './types';

export function log(s: GameState, text: string, tone: LogEntry['tone'] = 'info') {
  s.log.unshift({ week: s.week, text, tone });
  if (s.log.length > 80) s.log.length = 80;
}
