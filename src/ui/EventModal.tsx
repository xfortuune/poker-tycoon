import { getEvent, pendingOptions } from '../game/events';
import { useStore } from '../store';
import Modal from './Modal';

/** Evento aleatorio con decisión. No se puede cerrar sin elegir. */
export default function EventModal() {
  const game = useStore((s) => s.game)!;
  const choose = useStore((s) => s.chooseEvent);
  const p = game.pendingEvent!;
  const def = getEvent(p.id);
  if (!def) return null;
  const options = pendingOptions(game);

  return (
    <Modal title={`${def.icon} ${def.title}`}>
      <p className="lead event-text">{def.text(game, p.amount)}</p>
      <div className="event-options">
        {options.map((o, i) => (
          <button
            key={i}
            className={`btn event-option ${i === 0 ? 'primary' : ''}`}
            disabled={!!o.disabled}
            title={o.disabled ?? undefined}
            onClick={() => choose(i)}
          >
            <span>{o.label}</span>
            {(o.hint || o.disabled) && <small>{o.disabled ?? o.hint}</small>}
          </button>
        ))}
      </div>
    </Modal>
  );
}
