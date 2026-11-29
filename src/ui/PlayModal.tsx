import { useState } from 'react';
import * as C from '../game/config';
import type { LimitId } from '../game/config';
import { setupEffects } from '../game/setup';
import {
  buyinEur,
  buyinsFor,
  expectedWinrate,
  handsFor,
  handsPerTournament,
  limitName,
  playEnergyCost,
  rateWinrate,
  wrToRoi,
} from '../game/simulation';
import { expectedViewers } from '../game/streaming';
import { isStakedLimit } from '../game/contracts';
import { bankrollFor, isExhausted, maxHoursThisWeek } from '../game/week';
import { useStore } from '../store';
import { eur, num } from './format';
import Modal from './Modal';

const RATING_LABEL = { favorable: 'Favorable', ajustado: 'Ajustado', desfavorable: 'Difícil' } as const;

export default function PlayModal({ mode = 'play' }: { mode?: 'play' | 'stream' }) {
  const live = mode === 'stream';
  const game = useStore((s) => s.game)!;
  const doAction = useStore((s) => s.doAction);
  const openModal = useStore((s) => s.openModal);
  const last = game.sessions[game.sessions.length - 1];
  const fx = setupEffects(game.setup, game.software, game.profile.format);
  const maxHours = maxHoursThisWeek(game, 'play');
  const exhausted = isExhausted(game);
  const format = game.profile.format;
  const fmt = C.FORMATS[format];
  const rec = fmt.recommendedBuyins;
  const tourney = format !== 'cash';

  const [limit, setLimit] = useState<LimitId>(last && bankrollFor(game, last.limit) >= buyinEur(last.limit, format) ? last.limit : 'NL2');
  const [tables, setTables] = useState(Math.min(last?.tables ?? 2, fx.maxTables));
  const [hours, setHours] = useState(Math.min(last?.hours ?? 20, maxHours));

  const hands = handsFor(tables, hours, fx.handsMult);
  const cost = playEnergyCost(tables, hours, fx.energyCostMult) * (live ? C.STREAM_ENERGY_MULT : 1);
  const skillBonus = fx.skillBonus - (live ? C.STREAM_SKILL_PENALTY : 0);
  const stakedNow = isStakedLimit(game, limit);
  const bis = buyinsFor(bankrollFor(game, limit), limit, format);
  const energyAfter = Math.max(0, game.energy - cost);

  return (
    <Modal title={live ? '🔴 Streamear' : 'Jugar sesión'} onClose={() => openModal(null)} wide>
      {live && (
        <p className="hint">
          Juegas en directo: el chat te distrae (−{C.STREAM_SKILL_PENALTY} de habilidad) y cansa un{' '}
          {Math.round((C.STREAM_ENERGY_MULT - 1) * 100)} % más, pero ganas seguidores, subs y donaciones. Los límites altos atraen más
          público.
        </p>
      )}
      <p className="hint">
        {tourney
          ? `Elige el buy-in de tus ${fmt.name}. En torneos la varianza es enorme: se recomiendan al menos ${rec} buy-ins.`
          : `Elige el límite. Se recomiendan al menos ${rec} buy-ins (1 buy-in = 100 bb).`}
      </p>
      <div className="limit-grid">
        {C.LIMITS.map((l) => {
          const staked = isStakedLimit(game, l.id);
          const n = buyinsFor(bankrollFor(game, l.id), l.id, format);
          const locked = n < 1;
          const wr = expectedWinrate({
            skills: game.skills,
            limit: l.id,
            tables,
            energy: game.energy,
            tilt: game.tilt,
            comfortTables: fx.comfortTables,
            skillBonus,
          }).netWR;
          const rating = rateWinrate(wr);
          return (
            <button
              key={l.id}
              className={`limit-btn ${limit === l.id ? 'on' : ''} ${locked ? 'locked' : ''}`}
              disabled={locked}
              onClick={() => setLimit(l.id)}
            >
              <strong>
                {limitName(l.id, format)}
                {staked && ' 💼'}
              </strong>
              <span>{locked ? `🔒 ${eur(buyinEur(l.id, format))}` : `${Math.floor(n)} BI`}</span>
              {!locked && (
                <span className={`rating ${rating}`} title={tourney ? `ROI esperado ${Math.round(wrToRoi(wr, l.id, format) * 100)} %` : `${wr.toFixed(1)} bb/100`}>
                  {RATING_LABEL[rating]}
                </span>
              )}
              {!locked && !staked && n < rec && <span className="warn-dot" title="Poco bankroll">!</span>}
            </button>
          );
        })}
      </div>

      <label className="slider">
        <span>
          Mesas: <strong>{tables}</strong> <em className="muted">(máx. {fx.maxTables} con tu ordenador)</em>
          {tables > fx.comfortTables && <em className="neg"> · más de {fx.comfortTables}: juegas peor</em>}
        </span>
        <input type="range" min={C.MIN_TABLES} max={fx.maxTables} value={tables} onChange={(e) => setTables(+e.target.value)} />
      </label>
      <label className="slider">
        <span>
          Horas esta semana: <strong>{hours}</strong>
          {hours > C.LONG_WEEK_HOURS && <em className="neg"> · más de {C.LONG_WEEK_HOURS} h cansa mucho más</em>}
        </span>
        <input type="range" min={C.MIN_PLAY_HOURS} max={maxHours} value={hours} onChange={(e) => setHours(+e.target.value)} />
      </label>

      <div className="preview">
        <div>
          {tourney ? (
            <>
              Torneos estimados <strong>{num(Math.max(1, Math.round(hands / handsPerTournament(format))))}</strong>
            </>
          ) : (
            <>
              Manos estimadas <strong>{num(hands)}</strong>
            </>
          )}
        </div>
        <div>
          Energía <strong>{Math.round(game.energy)} → {Math.round(energyAfter)}</strong>
        </div>
        {live && (
          <div>
            Espectadores <strong>~{num(expectedViewers(game.followers, game.stream.gear, limit))}</strong>
          </div>
        )}
        <div>
          Bankroll en {limitName(limit, format)} <strong className={bis < rec ? 'neg' : 'pos'}>{Math.floor(bis)} BI</strong>
        </div>
      </div>
      {exhausted && (
        <p className="warning">😵 Estás agotado: esta semana solo puedes jugar {C.EXHAUSTED_MAX_HOURS} h. Mejor descansa.</p>
      )}
      {stakedNow && (
        <p className="hint">💼 Juegas {limitName(limit, format)} con el dinero de tu backer ({eur(game.staking.bank)}).</p>
      )}
      {!stakedNow && bis < rec && (
        <p className="warning">⚠ Tienes menos de {rec} buy-ins para {limitName(limit, format)}. Un downswing normal podría arruinarte.</p>
      )}
      {energyAfter <= 0 ? (
        <p className="warning">⚠ No te llega la energía: te quedarás dormido antes de acabar la sesión.</p>
      ) : (
        energyAfter < C.ENERGY_PENALTY_THRESHOLD && <p className="warning">⚠ Acabarás cansado: con poca energía juegas peor.</p>
      )}
      {game.tilt >= 40 && <p className="warning">😤 Vas con {Math.round(game.tilt)} de tilt: jugarás peor. ¿Seguro que no prefieres descansar?</p>}
      <div className="modal-actions">
        <button className="btn" onClick={() => openModal(null)}>
          Cancelar
        </button>
        <button className="btn primary" onClick={() => doAction({ type: mode, limit, tables, hours })}>
          {live ? '¡En directo!' : '¡A jugar!'}
        </button>
      </div>
    </Modal>
  );
}
