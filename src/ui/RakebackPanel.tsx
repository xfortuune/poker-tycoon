import * as C from '../game/config';
import { isMonthEnd } from '../game/setup';
import { vipLevelFor } from '../game/simulation';
import { useStore } from '../store';
import { eur, pct } from './format';
import Modal from './Modal';

function weeksToMonthEnd(week: number): number {
  let k = 0;
  while (!isMonthEnd(week + k)) k++;
  return k;
}

/** Programa VIP de la sala: nivel, progreso y rakeback que se cobra a final de mes */
export default function RakebackPanel() {
  const game = useStore((s) => s.game)!;
  const openModal = useStore((s) => s.openModal);
  const rake = game.rakeHistory.reduce((a, b) => a + b, 0);
  const vip = vipLevelFor(rake);
  const idx = C.VIP_LEVELS.findIndex((l) => l.name === vip.name);
  const next = C.VIP_LEVELS[idx + 1];
  const progress = next ? Math.min(1, (rake - vip.minRakeEur) / (next.minRakeEur - vip.minRakeEur)) : 1;
  const toPay = weeksToMonthEnd(game.week);
  const tourney = game.profile.format !== 'cash';
  const rakeWord = tourney ? 'puntos VIP' : 'rake';

  return (
    <Modal title={`💰 ${C.ROOM_NAME} · Rakeback`} onClose={() => openModal(null)} wide>
      <p className="hint">
        Cada sesión pagas {tourney ? 'comisiones' : 'rake'} a la sala. Según {tourney ? 'los puntos VIP' : 'el rake'} de las últimas{' '}
        {C.VIP_WINDOW_WEEKS} semanas tienes un nivel VIP, y la sala te devuelve un porcentaje como rakeback. Se acumula sesión a sesión y se
        cobra a <strong>final de mes</strong>. Si dejas de jugar, bajas de nivel.
      </p>

      <div className="summary-grid">
        <div className="kpi">
          <span>Nivel VIP</span>
          <strong className="gold">
            {vip.name} · {pct(vip.rakeback)}
          </strong>
        </div>
        <div className="kpi">
          <span>Pendiente de cobro</span>
          <strong className="pos">{eur(game.rakeback.pending)}</strong>
        </div>
        <div className="kpi">
          <span>Se cobra</span>
          <strong>{toPay === 0 ? 'esta semana' : `en ${toPay + 1} semanas`}</strong>
        </div>
        <div className="kpi">
          <span>Último pago</span>
          <strong>{eur(game.rakeback.lastPaid)}</strong>
        </div>
        <div className="kpi">
          <span>Cobrado en total</span>
          <strong className="pos">{eur(game.rakeback.paidTotal)}</strong>
        </div>
        <div className="kpi">
          <span>
            {tourney ? 'Puntos VIP' : 'Rake'} ({C.VIP_WINDOW_WEEKS} sem.)
          </span>
          <strong>{eur(rake)}</strong>
        </div>
      </div>

      <h3>Progreso</h3>
      {next ? (
        <>
          <div className="bar vip-bar" aria-label={`Progreso hacia ${next.name}`}>
            <div style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="muted small">
            Te faltan {eur(Math.max(0, next.minRakeEur - rake))} de {rakeWord} en {C.VIP_WINDOW_WEEKS} semanas para {next.name} (
            {pct(next.rakeback)} de rakeback).
          </p>
        </>
      ) : (
        <p className="gold">Estás en el nivel más alto. ✓</p>
      )}

      <div className="table-wrap">
        <table className="stats-table">
          <thead>
            <tr>
              <th>Nivel</th>
              <th>{tourney ? 'Puntos VIP' : 'Rake'} en {C.VIP_WINDOW_WEEKS} semanas</th>
              <th>Rakeback</th>
            </tr>
          </thead>
          <tbody>
            {C.VIP_LEVELS.map((l) => (
              <tr key={l.name} className={l.name === vip.name ? 'total-row' : ''}>
                <td>{l.name}</td>
                <td>desde {eur(l.minRakeEur)}</td>
                <td>{pct(l.rakeback)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
