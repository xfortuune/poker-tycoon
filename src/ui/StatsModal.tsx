import * as C from '../game/config';
import { currentItem, getHome } from '../game/setup';
import { baseSkill, buyinEur, getLimit, limitName, vipLevelFor } from '../game/simulation';
import { SKILL_IDS, SKILL_LABELS } from '../game/skills';
import { bb100 } from '../game/stats';
import { useStore } from '../store';
import { d1, eur, num, signed1, signedEur, tone } from './format';
import Modal from './Modal';

export default function StatsModal() {
  const game = useStore((s) => s.game)!;
  const openModal = useStore((s) => s.openModal);
  const c = game.career;
  const vip = vipLevelFor(game.rakeHistory.reduce((a, b) => a + b, 0));
  const nextVip = C.VIP_LEVELS.find((l) => l.minRakeEur > vip.minRakeEur);
  const monthRake = game.rakeHistory.reduce((a, b) => a + b, 0);
  const format = game.profile.format;
  const tourney = format !== 'cash';
  const totalTourneys = Object.values(game.limitStats).reduce((a, s) => a + (s?.tournaments ?? 0), 0);

  return (
    <Modal title="Estadísticas" onClose={() => openModal(null)} wide>
      <p className="profile-line">
        <strong>{game.profile.name}</strong> <span className="muted">@{game.profile.nick}</span> · {C.FORMATS[format].name} ·{' '}
        {C.getBackground(game.profile.background).name}
      </p>
      <h3>Habilidades</h3>
      <div className="skills">
        {SKILL_IDS.map((id) => (
          <div key={id} className="skill-row">
            <span>{SKILL_LABELS[id]}</span>
            <span className="skill-bar">
              <i style={{ width: `${game.skills[id]}%` }} />
            </span>
            <strong>{d1(game.skills[id])}</strong>
          </div>
        ))}
        <div className="skill-row total">
          <span>Nivel técnico</span>
          <span className="skill-bar">
            <i style={{ width: `${baseSkill(game.skills)}%` }} />
          </span>
          <strong>{d1(baseSkill(game.skills))}</strong>
        </div>
      </div>

      <h3>Carrera</h3>
      <div className="summary-grid">
        <div className="kpi">
          <span>{tourney ? 'Torneos jugados' : 'Manos totales'}</span>
          <strong>{num(tourney ? totalTourneys : c.hands)}</strong>
        </div>
        <div className="kpi">
          <span>Ganancias en mesa</span>
          <strong className={tone(c.netEur)}>{signedEur(c.netEur)}</strong>
        </div>
        {!tourney && (
          <div className="kpi">
            <span>Rake pagado</span>
            <strong className="neg">{eur(c.rakeEur)}</strong>
          </div>
        )}
        <div className="kpi">
          <span>{tourney ? 'Recompensas VIP' : 'Rakeback cobrado'}</span>
          <strong className="pos">{eur(c.rakebackEur)}</strong>
        </div>
        <div className="kpi">
          <span>Mayor downswing</span>
          <strong className="neg">{eur(c.maxDownswingEur)}</strong>
        </div>
        <div className="kpi">
          <span>Bancarrotas</span>
          <strong>{c.busts}</strong>
        </div>
        {!tourney && (
          <div className="kpi">
            <span>Peor downswing</span>
            <strong className="neg">{d1(c.maxDownswingBI)} BI</strong>
          </div>
        )}
        <div className="kpi">
          <span>{tourney ? 'Burbujas y bad beats' : 'Bad beats y coolers'}</span>
          <strong>{c.badBeats}</strong>
        </div>
        <div className="kpi">
          <span>Gastos fijos pagados</span>
          <strong className="neg">{eur(c.expensesEur)}</strong>
        </div>
      </div>

      <h3>Tu setup</h3>
      <ul className="setup-list">
        {C.UPGRADE_CATEGORIES.map(({ id, name }) => (
          <li key={id}>
            {name}: <strong>{currentItem(game.setup, id).name}</strong>
          </li>
        ))}
        <li>
          Vivienda: <strong>{getHome(game.home).name}</strong>
        </li>
      </ul>

      <h3>Por límite</h3>
      <div className="table-wrap">
        <table className="stats-table">
          <thead>
            <tr>
              <th>{tourney ? 'Buy-in' : 'Límite'}</th>
              <th>{tourney ? 'Torneos' : 'Manos'}</th>
              <th>{tourney ? 'ROI' : 'bb/100'}</th>
              <th>Ganancias</th>
              <th>Peor bajón</th>
            </tr>
          </thead>
          <tbody>
            {C.LIMITS.filter((l) => game.limitStats[l.id]).map((l) => {
              const s = game.limitStats[l.id]!;
              const bi = buyinEur(l.id, format);
              const n = s.tournaments ?? 0;
              return (
                <tr key={l.id}>
                  <td>{limitName(l.id, format)}</td>
                  <td>{num(tourney ? n : s.hands)}</td>
                  <td className={tone(s.netBB)}>
                    {tourney ? `${signed1(n > 0 ? (s.netEur / (n * bi)) * 100 : 0)} %` : signed1(bb100(s.netBB, s.hands))}
                  </td>
                  <td className={tone(s.netEur)}>{signedEur(s.netEur)}</td>
                  <td className="neg">{d1((s.maxDownswingBB * getLimit(l.id).bb) / bi)} BI</td>
                </tr>
              );
            })}
            {Object.keys(game.limitStats).length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  Todavía no has jugado ninguna sesión.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h3>{C.ROOM_NAME} · VIP</h3>
      <p>
        Nivel actual: <strong className="gold">{vip.name}</strong> ({Math.round(vip.rakeback * 100)} % de{' '}
        {tourney ? 'recompensas' : 'rakeback'}). {tourney ? 'Puntos VIP' : 'Rake'} del último mes: {eur(monthRake)}.
        {nextVip && (
          <>
            {' '}
            Siguiente nivel: {nextVip.name} con {eur(nextVip.minRakeEur)} de {tourney ? 'puntos' : 'rake'} en {C.VIP_WINDOW_WEEKS}{' '}
            semanas.
          </>
        )}
      </p>
    </Modal>
  );
}
