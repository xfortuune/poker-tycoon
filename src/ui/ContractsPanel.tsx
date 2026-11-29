import { useState } from 'react';
import * as C from '../game/config';
import { careerWinrate, endStaking, sponsorSalaryFor, stakingMissing, stakingOfferLimit } from '../game/contracts';
import { buyinEur } from '../game/simulation';
import { useStore } from '../store';
import { useL } from './useL';
import { d1, eur, num, signedEur, tone } from './format';
import Modal from './Modal';

export default function ContractsPanel() {
  const game = useStore((s) => s.game)!;
  const L = useL();
  const openModal = useStore((s) => s.openModal);
  const apply = useStore((s) => s.apply);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const sp = game.sponsor;
  const st = game.staking;
  const missing = stakingMissing(game);
  const offerLimit = stakingOfferLimit(game);

  return (
    <Modal title="Contratos" onClose={() => openModal(null)} wide>
      <h3>♠️ Patrocinio de {C.ROOM_NAME}</h3>
      {sp.active ? (
        <>
          <div className="summary-grid">
            <div className="kpi">
              <span>Sueldo</span>
              <strong className="pos">{eur(sp.monthlySalary)}/mes</strong>
            </div>
            <div className="kpi">
              <span>Meses restantes</span>
              <strong>{sp.monthsLeft}</strong>
            </div>
            <div className="kpi">
              <span>Rake</span>
              <strong className="pos">−{Math.round((1 - C.ROOM_SPONSOR_RAKE_MULT) * 100)} %</strong>
            </div>
            <div className="kpi">
              <span>Directo este mes</span>
              <strong className={sp.hoursThisMonth >= C.ROOM_SPONSOR_HOURS_PER_MONTH ? 'pos' : 'neg'}>
                {Math.round(sp.hoursThisMonth)} / {C.ROOM_SPONSOR_HOURS_PER_MONTH} h
              </strong>
            </div>
            <div className="kpi">
              <span>Avisos</span>
              <strong className={sp.strikes ? 'neg' : ''}>
                {sp.strikes} / {C.ROOM_SPONSOR_MAX_STRIKES}
              </strong>
            </div>
            <div className="kpi">
              <span>Cobrado en total</span>
              <strong className="pos">{eur(sp.totalEarned)}</strong>
            </div>
          </div>
          <p className="muted small">Si un mes no llegas a las horas de directo te dan un aviso; con {C.ROOM_SPONSOR_MAX_STRIKES} avisos te rescinden el contrato.</p>
        </>
      ) : (
        <div className="unlock-box">
          {game.followers >= C.ROOM_SPONSOR_MIN_FOLLOWERS ? (
            <p>
              Ya tienes seguidores para que {C.ROOM_NAME} se fije en ti. Te llegará una oferta (unos {eur(sponsorSalaryFor(game.followers))}/mes).
              {sp.totalEarned > 0 && <> Has cobrado {eur(sp.totalEarned)} en contratos anteriores.</>}
            </p>
          ) : (
            <p>
              🔒 Con {num(C.ROOM_SPONSOR_MIN_FOLLOWERS)} seguidores (tienes {num(game.followers)}) {C.ROOM_NAME} te ofrecerá un contrato:
              sueldo mensual y menos rake a cambio de {C.ROOM_SPONSOR_HOURS_PER_MONTH} h de directo al mes.
            </p>
          )}
        </div>
      )}

      <h3>💼 Staking</h3>
      {st.active ? (
        <>
          <div className="summary-grid">
            <div className="kpi">
              <span>Límite acordado</span>
              <strong>{L(st.limit)}</strong>
            </div>
            <div className="kpi">
              <span>Bankroll del backer</span>
              <strong className="gold">{eur(st.bank)}</strong>
            </div>
            <div className="kpi">
              <span>Resultado este mes</span>
              <strong className={tone(st.monthPnl)}>{signedEur(st.monthPnl)}</strong>
            </div>
            <div className="kpi">
              <span>Makeup</span>
              <strong className={st.makeup > 0 ? 'neg' : ''}>{eur(st.makeup)}</strong>
            </div>
            <div className="kpi">
              <span>Cobrado por ti</span>
              <strong className="pos">{eur(st.paidToPlayer)}</strong>
            </div>
            <div className="kpi">
              <span>Para el backer</span>
              <strong>{eur(st.paidToBacker)}</strong>
            </div>
          </div>
          <p className="muted small">
            Cuando juegas {L(st.limit)} usas el dinero del backer. A final de mes, si el resultado supera el makeup, te llevas el{' '}
            {Math.round(st.playerShare * 100)} % del beneficio; si no, la pérdida se suma al makeup. El backer repone su bankroll cada mes.
          </p>
          {confirmEnd ? (
            <div className="slot-actions">
              <span className="warning-inline">
                {st.makeup > 0 ? `Tienes ${eur(st.makeup)} de makeup: el backer no estará contento.` : '¿Terminar el acuerdo?'}
              </span>
              <button
                className="btn danger small"
                onClick={() => {
                  apply(
                    (g) => ({ ...endStaking(g), moral: st.makeup > 0 ? Math.max(0, g.moral - 10) : g.moral }),
                    'Has terminado el acuerdo de staking.',
                  );
                  setConfirmEnd(false);
                }}
              >
                Sí, terminar
              </button>
              <button className="btn small" onClick={() => setConfirmEnd(false)}>
                No
              </button>
            </div>
          ) : (
            <button className="btn danger small" onClick={() => setConfirmEnd(true)}>
              Terminar acuerdo
            </button>
          )}
        </>
      ) : (
        <div className="unlock-box">
          <p>
            Un backer te pone {C.STAKING_BUYINS} buy-ins para jugar un límite por encima del tuyo y os repartís los beneficios al{' '}
            {Math.round(C.STAKING_PLAYER_SHARE * 100)} %. Tu winrate de carrera: <strong>{d1(careerWinrate(game))} bb/100</strong>.
          </p>
          {missing.length > 0 ? (
            <>
              <strong>🔒 Te falta:</strong>
              <ul>
                {missing.map((m) => (
                  <li key={m}>{L(m)}</li>
                ))}
              </ul>
            </>
          ) : (
            offerLimit && (
              <button
                className="btn primary"
                disabled={!!game.pendingEvent}
                onClick={() => {
                  apply((g) => ({
                    ...g,
                    staking: { ...g.staking, lastOfferWeek: g.week },
                    pendingEvent: { id: 'backer', week: g.week, amount: C.LIMITS.findIndex((l) => l.id === offerLimit) },
                  }));
                  openModal(null);
                }}
              >
                Buscar backer para {L(offerLimit)} ({eur(buyinEur(offerLimit) * C.STAKING_BUYINS)})
              </button>
            )
          )}
        </div>
      )}
    </Modal>
  );
}
