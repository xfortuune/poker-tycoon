import { useEffect } from 'react';
import { getEvent, pendingOptions } from '../game/events';
import { sfx } from './sound';
import { useStore } from '../store';
import { useL } from './useL';
import Modal from './Modal';

/** Evento aleatorio con decisión. No se puede cerrar sin elegir. */
export default function EventModal() {
  const game = useStore((s) => s.game)!;
  const L = useL();
  const choose = useStore((s) => s.chooseEvent);
  const p = game.pendingEvent!;
  useEffect(() => {
    sfx('event');
  }, [p.id, p.week]);
  const def = getEvent(p.id);
  if (!def) return null;
  const options = pendingOptions(game);

  return (
    <Modal title={`${def.icon} ${def.title}`}>
      <p className="lead event-text">{L(def.text(game, p.amount))}</p>
      <div className="event-options">
        {options.map((o, i) => (
          <button
            key={i}
            className={`btn event-option ${i === 0 ? 'primary' : ''}`}
            disabled={!!o.disabled}
            title={o.disabled ?? undefined}
            onClick={() => choose(i)}
          >
            <span>{L(o.label)}</span>
            {(o.hint || o.disabled) && <small>{L(o.disabled ?? o.hint ?? '')}</small>}
          </button>
        ))}
      </div>
    </Modal>
  );
}
