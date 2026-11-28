import { useEffect } from 'react';
import { useStore } from '../store';

interface Step {
  /** data-tut del elemento que se resalta */
  target: string;
  text: string;
}

export const TUTORIAL: Step[] = [
  { target: 'scene', text: '👋 ¡Bienvenido a Poker Tycoon! Empiezas en tu habitación con 50 € para jugar NL2. Tu meta: llegar a high stakes en 10 años.' },
  { target: 'topbar', text: '📊 Arriba tienes tu bankroll, energía, tilt, moral y fama. Con poca energía o mucho tilt juegas peor.' },
  { target: 'actions', text: '🃏 Cada semana eliges una acción. Empieza jugando NL2 o estudiando: con más habilidad ganarás más.' },
  { target: 'speed', text: '⏩ Mientras pasa la semana puedes pausar o acelerar (x1, x2, x4). Al acabar verás un resumen con tus resultados.' },
  { target: 'panels', text: '📈 En la Gráfica y las Estadísticas sigues tu evolución. En la Tienda mejoras tu setup y ves tus gastos.' },
  { target: 'actions', text: '🔒 Más adelante se desbloquean el streaming y el coaching. ¡Mucha suerte en las mesas!' },
];

/** Tarjeta del tutorial que resalta la zona de la interfaz de cada paso */
export default function Tutorial() {
  const step = useStore((s) => s.game?.tutorial ?? -1);
  const setTutorial = useStore((s) => s.setTutorial);
  const current = step >= 0 ? TUTORIAL[step] : undefined;

  useEffect(() => {
    if (!current) return;
    const el = document.querySelector(`[data-tut="${current.target}"]`);
    el?.classList.add('tut-highlight');
    return () => el?.classList.remove('tut-highlight');
  }, [current]);

  if (!current) return null;
  const last = step === TUTORIAL.length - 1;

  return (
    <div className="tutorial pixel-box" role="dialog" aria-label="Tutorial">
      <p>{current.text}</p>
      <div className="tutorial-foot">
        <span className="muted small">
          {step + 1}/{TUTORIAL.length}
        </span>
        <button className="btn small" onClick={() => setTutorial(-1)}>
          Saltar
        </button>
        <button className="btn primary small" onClick={() => setTutorial(last ? -1 : step + 1)}>
          {last ? '¡A jugar!' : 'Siguiente'}
        </button>
      </div>
    </div>
  );
}
