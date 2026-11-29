import { finalScore } from '../game/achievements';
import * as C from '../game/config';
import { useStore } from '../store';
import { useL } from './useL';
import { eur, num } from './format';
import Modal from './Modal';

export default function GameOverModal() {
  const game = useStore((s) => s.game)!;
  const L = useL();
  const continueFreePlay = useStore((s) => s.continueFreePlay);
  const toTitle = useStore((s) => s.toTitle);
  const score = finalScore(game);
  const next = C.FINAL_TITLES.find((t) => t.min > score.total);

  return (
    <Modal title={`${C.GAME_YEARS} años de carrera`} wide>
      <div className="final">
        <span className="final-suit">♠</span>
        <p className="muted">Tu título final</p>
        <h1 className="final-title">{score.title}</h1>
        <p className="lead">{score.desc}</p>
      </div>
      <table className="stats-table">
        <tbody>
          {score.lines.map((l) => (
            <tr key={l.label}>
              <td>{l.label}</td>
              <td className="muted">{L(l.detail)}</td>
              <td className="gold">{num(l.points)} pts</td>
            </tr>
          ))}
          <tr className="total-row">
            <td>Puntuación total</td>
            <td />
            <td>{num(score.total)} pts</td>
          </tr>
        </tbody>
      </table>
      <p className="muted small">
        {game.profile.name} (@{game.profile.nick}) · {C.FORMATS[game.profile.format].name} · Manos jugadas: {num(game.career.hands)} · Ganancias en mesa: {eur(game.career.netEur)} · Bancarrotas: {game.career.busts}
        {next && <> · Con {num(next.min - score.total)} puntos más habrías sido «{next.title}».</>}
      </p>
      <div className="modal-actions">
        <button className="btn" onClick={toTitle}>
          Menú principal
        </button>
        <button className="btn primary" onClick={continueFreePlay}>
          Seguir jugando (modo libre)
        </button>
      </div>
    </Modal>
  );
}
