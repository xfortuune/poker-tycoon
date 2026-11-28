import type { GameState } from '../types';

/** En los tests que encadenan semanas, ignoramos los eventos aleatorios pendientes */
export function skipEvent(g: GameState): GameState {
  return g.pendingEvent ? { ...g, pendingEvent: null } : g;
}
