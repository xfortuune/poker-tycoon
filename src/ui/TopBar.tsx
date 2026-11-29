import { vipLevelFor } from '../game/simulation';
import * as C from '../game/config';
import { useEffect, useRef, useState } from 'react';
import { calendar } from '../game/state';
import { useStore, type Speed } from '../store';
import { eur, num } from './format';
import { liveBankroll, liveTilt } from './live';
import { useSound } from './sound';

function Meter({ label, value, kind }: { label: string; value: number; kind: 'energy' | 'tilt' | 'moral' }) {
  const v = Math.round(value);
  return (
    <div className="stat meter" title={`${label}: ${v}/100`}>
      <span className="stat-label">{label}</span>
      <div className={`bar bar-${kind}`}>
        <div style={{ width: `${v}%` }} />
      </div>
      <span className="stat-small">{v}</span>
    </div>
  );
}

const SPEEDS: Speed[] = [1, 2, 4];

export default function TopBar() {
  const game = useStore((s) => s.game)!;
  const running = useStore((s) => s.running);
  const paused = useStore((s) => s.paused);
  const speed = useStore((s) => s.speed);
  const setSpeed = useStore((s) => s.setSpeed);
  const togglePause = useStore((s) => s.togglePause);
  const openModal = useStore((s) => s.openModal);
  const soundOn = useSound((s) => s.enabled);
  const setSound = useSound((s) => s.setEnabled);

  const cal = calendar(game.week);
  const vip = vipLevelFor(game.rakeHistory.reduce((a, b) => a + b, 0));
  const bankroll = running ? liveBankroll(running.result, running.progress) : game.bankroll;
  const tilt = running ? liveTilt(running.result, running.progress) : game.tilt;
  const delta = running ? bankroll - running.result.before.bankroll : 0;

  // Destello verde o rojo cuando cambia el bankroll (compras, cobros, fin de semana)
  const prev = useRef(game.bankroll);
  const [flash, setFlash] = useState<{ key: number; up: boolean } | null>(null);
  useEffect(() => {
    const diff = game.bankroll - prev.current;
    prev.current = game.bankroll;
    if (Math.abs(diff) >= 0.01) setFlash({ key: Date.now(), up: diff > 0 });
  }, [game.bankroll]);

  return (
    <header className="topbar pixel-box" data-tut="topbar">
      <div className="stat" title={`@${game.profile.nick} · ${C.FORMATS[game.profile.format].name}`}>
        <span className="stat-label">
          {game.profile.name} · {C.FORMATS[game.profile.format].short}
        </span>
        <span className="stat-value">
          Año {cal.year} · Sem {cal.week}
        </span>
      </div>
      <div className="stat">
        <span className="stat-label">Bankroll</span>
        <span
          key={flash?.key}
          className={`stat-value gold ${flash ? (flash.up ? 'flash-up' : 'flash-down') : ''}`}
        >
          {eur(bankroll)}
          {running && Math.abs(delta) > 0.005 && (
            <small className={delta > 0 ? 'pos' : 'neg'}> {delta > 0 ? '▲' : '▼'}</small>
          )}
        </span>
      </div>
      <Meter label="Energía" value={game.energy} kind="energy" />
      <Meter label="Tilt" value={tilt} kind="tilt" />
      <Meter label="Moral" value={game.moral} kind="moral" />
      <button
        type="button"
        className="stat stat-btn"
        onClick={() => openModal('rakeback')}
        title="Programa VIP: rakeback que se cobra a final de mes"
        data-tut="rakeback"
      >
        <span className="stat-label">Rakeback · {vip.name}</span>
        <span className="stat-value pos">+{eur(game.rakeback.pending)}</span>
      </button>
      <div className="stat">
        <span className="stat-label">Seguidores</span>
        <span className="stat-value">{num(game.followers)}</span>
      </div>
      <div className="stat" title="Fama: sube con tus seguidores, el límite más alto que has jugado y tu reputación como coach">
        <span className="stat-label">Fama</span>
        <span className="stat-value gold">{Math.floor(game.fame)}</span>
      </div>
      <div className="speed" role="group" aria-label="Velocidad" data-tut="speed">
        <button className={`speed-btn ${paused ? 'on' : ''}`} onClick={togglePause} aria-label="Pausa" title="Pausa">
          ❚❚
        </button>
        {SPEEDS.map((s) => (
          <button
            key={s}
            className={`speed-btn ${!paused && speed === s ? 'on' : ''}`}
            onClick={() => setSpeed(s)}
            title={`Velocidad x${s}`}
          >
            x{s}
          </button>
        ))}
        <button
          className="speed-btn"
          onClick={() => setSound(!soundOn)}
          title={soundOn ? 'Silenciar sonidos (M)' : 'Activar sonidos (M)'}
          aria-label={soundOn ? 'Silenciar sonidos' : 'Activar sonidos'}
        >
          {soundOn ? '🔊' : '🔇'}
        </button>
        <button className="speed-btn" onClick={() => openModal('save')} title="Partida" aria-label="Menú de partida">
          ☰
        </button>
      </div>
    </header>
  );
}
