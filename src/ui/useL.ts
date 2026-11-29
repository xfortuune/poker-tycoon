import { localizeLimits } from '../game/simulation';
import { useStore } from '../store';

/** Traduce los nombres de límite ("NL25") a la especialidad del jugador ("MTT 5 €") */
export function useL(): (text: string) => string {
  const format = useStore((s) => s.game?.profile.format ?? 'cash');
  return (text: string) => localizeLimits(text, format);
}
