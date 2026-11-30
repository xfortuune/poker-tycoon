import { useEffect, useRef, useState, type CSSProperties } from 'react';
import * as C from './game/config';
import { useStore } from './store';
import { coachMissing, coachUnlocked } from './game/coaching';
import { streamMissing } from './game/streaming';
import AchievementsPanel from './ui/AchievementsPanel';
import RakebackPanel from './ui/RakebackPanel';
import CoachModal from './ui/CoachModal';
import ContractsPanel from './ui/ContractsPanel';
import EventModal from './ui/EventModal';
import GameOverModal from './ui/GameOverModal';
import Tutorial from './ui/Tutorial';
import { num, signedEur } from './ui/format';
import { sfx, useSound } from './ui/sound';
import SchoolPanel from './ui/SchoolPanel';
import StreamingPanel from './ui/StreamingPanel';
import GraphModal from './ui/GraphModal';
import { activityLabel } from './ui/live';
import Modal from './ui/Modal';
import PlayModal from './ui/PlayModal';
import SaveModal from './ui/SaveModal';
import ShopModal from './ui/ShopModal';
import { getHome, weeklyRecovery } from './game/setup';
import Scene, { HEAD_POS, SCENE_H, SCENE_W } from './ui/Scene';
import StatsModal from './ui/StatsModal';
import StudyModal from './ui/StudyModal';
import SummaryModal from './ui/SummaryModal';
import TitleScreen from './ui/TitleScreen';
import Toasts from './ui/Toasts';
import TopBar from './ui/TopBar';

function useTicker() {
  const tick = useStore((s) => s.tick);
  const running = useStore((s) => !!s.running);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let raf = 0;
    const loop = (t: number) => {
      tick(t - last);
      last = t;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, tick]);
}

function RestModal() {
  const doAction = useStore((s) => s.doAction);
  const openModal = useStore((s) => s.openModal);
  const game = useStore((s) => s.game)!;
  const restGain = C.REST_ENERGY + weeklyRecovery(game) - C.WEEKLY_ENERGY_RECOVERY;
  return (
    <Modal title="Descansar" onClose={() => openModal(null)}>
      <p>
        Una semana sin mesas: recuperas <strong>+{Math.round(restGain)}</strong> de energía, el tilt baja{' '}
        <strong>{C.REST_TILT}+</strong> puntos y sube la moral.
      </p>
      <p className="muted">
        Energía {Math.round(game.energy)} → {Math.min(100, Math.round(game.energy + restGain))}
      </p>
      <div className="modal-actions">
        <button className="btn" onClick={() => openModal(null)}>
          Cancelar
        </button>
        <button className="btn primary" onClick={() => doAction({ type: 'rest' })}>
          Descansar
        </button>
      </div>
    </Modal>
  );
}

/** Fichas que saltan al ganar (posiciones fijas para que sea determinista) */
const CHIPS = [
  { dx: -38, dy: -60, color: '#e8c547', delay: 0 },
  { dx: -12, dy: -84, color: '#c0392b', delay: 60 },
  { dx: 16, dy: -72, color: '#2f4b7c', delay: 30 },
  { dx: 40, dy: -54, color: '#e8c547', delay: 90 },
  { dx: -26, dy: -40, color: '#1f7a4a', delay: 120 },
  { dx: 28, dy: -96, color: '#e9e9e9', delay: 150 },
  { dx: 4, dy: -50, color: '#e8c547', delay: 180 },
];

/** Bocadillo de emoción y dinero flotante tras cada semana */
function SceneOverlay() {
  const summary = useStore((s) => s.summary);
  const running = useStore((s) => s.running);
  const game = useStore((s) => s.game)!;
  const [float, setFloat] = useState<{
    key: number;
    text: string;
    pos: boolean;
  } | null>(null);
  const lastSummary = useRef(summary);

  // El dinero y las fichas saltan al cerrar el resumen, cuando la escena vuelve a verse
  useEffect(() => {
    const prev = lastSummary.current;
    if (!summary && prev?.play) {
      setFloat({
        key: Date.now(),
        text: signedEur(prev.play.netEur),
        pos: prev.play.netEur >= 0,
      });
    }
    lastSummary.current = summary;
  }, [summary]);

  let emote = '';
  if (running) {
    const p = running.result.play;
    if (p) {
      const idx = Math.floor(running.progress * p.curveEur.length);
      const cur = p.curveEur[Math.min(idx, p.curveEur.length - 1)] ?? 0;
      const bi = (p.curveEur.length ? cur : 0) / (C.LIMITS.find((l) => l.id === p.limit)!.bb * C.BUYIN_BB);
      const handsNow = running.progress * p.hands;
      const recent = [...p.events].reverse().find((e) => e.hand <= handsNow && handsNow - e.hand < p.hands * 0.08);
      if (recent) emote = recent.kind === 'herocall' ? '😎' : recent.kind === 'exhausted' ? '😴' : '😤';
      else emote = bi <= -3 ? '😤' : bi >= 3 ? '😎' : '';
    } else if (running.result.action.type === 'study') emote = '🤓';
    else if (running.result.action.type === 'coach') emote = '🗣️';
  } else if (game.tilt >= 50) emote = '😤';
  else if (game.energy < 25) emote = '🥱';

  return (
    <>
      {emote && (
        <div className="bubble" style={{ left: `${HEAD_POS.x}%`, top: `${HEAD_POS.y}%` }}>
          {emote}
        </div>
      )}
      {float && float.pos && (
        <div key={`chips-${float.key}`} className="chip-burst" style={{ left: `${HEAD_POS.x + 14}%`, top: `${HEAD_POS.y + 6}%` }}>
          {CHIPS.map((c, i) => (
            <span
              key={i}
              className="chip"
              style={
                {
                  '--dx': `${c.dx}px`,
                  '--dy': `${c.dy}px`,
                  '--c': c.color,
                  animationDelay: `${c.delay}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
      {float && (
        <div
          key={float.key}
          className={`float-money ${float.pos ? 'pos' : 'neg'}`}
          style={{ left: `${HEAD_POS.x + 12}%`, top: `${HEAD_POS.y}%` }}
          onAnimationEnd={() => setFloat(null)}
        >
          {float.pos ? '🪙 ' : '💸 '}
          {float.text}
        </div>
      )}
    </>
  );
}

/** Atajos de teclado de la partida */
function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const st = useStore.getState();
      const g = st.game;
      if (!g) return;
      const idle = !st.running && !st.modal && !st.summary && !g.pendingEvent;
      const key = e.key.toLowerCase();
      if (key === ' ' && st.running) {
        e.preventDefault();
        st.togglePause();
      } else if (key === '1' || key === '2' || key === '3') {
        st.setSpeed(([1, 2, 4] as const)[Number(key) - 1]);
      } else if (key === 'enter' && st.summary && !st.modal) {
        e.preventDefault();
        st.closeSummary();
      } else if (key === 'm') {
        const snd = useSound.getState();
        snd.setEnabled(!snd.enabled);
      } else if (idle && key === 'j') st.openModal('play');
      else if (idle && key === 'e') st.openModal('study');
      else if (idle && key === 'd') st.openModal('rest');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Clic suave en cualquier botón */
function useClickSound() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement | null)?.closest('button');
      if (b && !b.disabled) sfx('click');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
}

/**
 * Escala entera para el pixel art: el mayor múltiplo (1×, 2×, 3×…) de 320×180 que cabe en
 * el hueco, contado en píxeles físicos para que todos los píxeles del juego midan lo mismo.
 */
function useIntegerScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const dpr = window.devicePixelRatio || 1;
      // El lienzo tiene 2 px de borde por cada lado
      const k = Math.max(1, Math.floor(Math.min(((w - 4) * dpr) / SCENE_W, ((h - 4) * dpr) / SCENE_H)));
      setSize({ w: (SCENE_W * k) / dpr + 4, h: (SCENE_H * k) / dpr + 4 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    // El zoom del navegador cambia devicePixelRatio sin cambiar siempre el tamaño del hueco
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  return { ref, size };
}

function GameScreen() {
  useTicker();
  useShortcuts();
  const sceneBox = useIntegerScale();
  const running = useStore((s) => s.running);
  const paused = useStore((s) => s.paused);
  const modal = useStore((s) => s.modal);
  const summary = useStore((s) => s.summary);
  const openModal = useStore((s) => s.openModal);
  const game = useStore((s) => s.game)!;

  const action = running?.result.action;
  const activity = !action ? 'idle' : action.type;
  const tables = action?.type === 'play' || action?.type === 'stream' ? action.tables : 0;
  const busy = !!running || !!game.pendingEvent;
  const play = running?.result.play;
  const handsNow = running && play ? running.progress * play.hands : 0;
  const shaking =
    !!play &&
    play.events.some(
      (e) => (e.kind === 'badbeat' || e.kind === 'cooler') && e.hand <= handsNow && handsNow - e.hand < play.hands * 0.03,
    );
  const streamLocks = streamMissing(game);
  const canCoach = coachUnlocked(game);

  return (
    <div className="game">
      <TopBar />
      <main className="stage">
        <div ref={sceneBox.ref} className={`scene pixel-box ${shaking ? 'shake' : ''}`} data-tut="scene">
          <div className="scene-frame" style={sceneBox.size ? { width: sceneBox.size.w, height: sceneBox.size.h } : undefined}>
            <Scene
              activity={activity}
              tables={tables}
              home={game.home}
              setup={game.setup}
              look={game.profile.look}
              gear={game.stream.gear}
              schoolOpen={game.school.open}
            />
            <SceneOverlay />
            {running && action?.type === 'stream' && (
              <div className="live-badge">
                <span className="live-dot" /> EN DIRECTO · @{game.profile.nick} · {num(running.result.stream?.viewers ?? 0)} 👀
              </div>
            )}
            <div className="scene-label">{getHome(game.home).name}</div>
            {running && (
              <div className="progress">
                <span>
                  {activityLabel(running.result)}… {paused && '(pausa)'}
                </span>
                <div className="bar bar-progress">
                  <div style={{ width: `${Math.round(running.progress * 100)}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>

        <nav className="actions" data-tut="actions">
          <button className="action-btn play" disabled={busy} onClick={() => openModal('play')}>
            <span className="ico">🃏</span>Jugar
          </button>
          <button className="action-btn study" disabled={busy} onClick={() => openModal('study')}>
            <span className="ico">📚</span>Estudiar
          </button>
          <button className="action-btn rest" disabled={busy} onClick={() => openModal('rest')}>
            <span className="ico">🛏️</span>Descansar
          </button>
          <button
            className={`action-btn stream ${streamLocks.length ? 'locked' : ''}`}
            disabled={busy}
            title={streamLocks.length ? `Te falta: ${streamLocks.join(', ')}` : 'Juega en directo'}
            onClick={() => openModal(streamLocks.length ? 'streaming' : 'stream')}
          >
            <span className="ico">{streamLocks.length ? '🔒' : '🔴'}</span>
            Streamear
          </button>
          <button
            className={`action-btn coach ${canCoach ? '' : 'locked'}`}
            disabled={busy}
            title={canCoach ? 'Da clases particulares' : `Te falta: ${coachMissing(game).join(', ')}`}
            onClick={() => openModal(canCoach ? 'coach' : 'school')}
          >
            <span className="ico">{canCoach ? '🧑‍🏫' : '🔒'}</span>Coaching
          </button>
        </nav>

        <nav className="panels" data-tut="panels">
          <button className="panel-btn" disabled={busy} onClick={() => openModal('stats')}>
            📊 Estadísticas
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('graph')}>
            📈 Gráfica
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('shop')}>
            🛒 Tienda
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('streaming')}>
            🎥 Streaming
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('school')}>
            🏫 Escuela
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('contracts')}>
            💼 Contratos
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('achievements')}>
            🏆 Logros
          </button>
          <button className="panel-btn" disabled={busy} onClick={() => openModal('save')}>
            💾 Partida
          </button>
        </nav>
      </main>

      {modal === 'play' && <PlayModal />}
      {modal === 'stream' && <PlayModal mode="stream" />}
      {modal === 'coach' && <CoachModal />}
      {modal === 'streaming' && <StreamingPanel />}
      {modal === 'school' && <SchoolPanel />}
      {modal === 'study' && <StudyModal />}
      {modal === 'rest' && <RestModal />}
      {modal === 'stats' && <StatsModal />}
      {modal === 'graph' && <GraphModal />}
      {modal === 'save' && <SaveModal />}
      {modal === 'shop' && <ShopModal />}
      {modal === 'contracts' && <ContractsPanel />}
      {modal === 'achievements' && <AchievementsPanel />}
      {modal === 'rakeback' && <RakebackPanel />}
      {summary && !modal && <SummaryModal />}
      {!summary && !running && !modal && game.pendingEvent && <EventModal />}
      {!summary && !running && !modal && !game.pendingEvent && game.finished && !game.freePlay && <GameOverModal />}
      {!summary && !running && !modal && !game.pendingEvent && <Tutorial />}
    </div>
  );
}

export default function App() {
  useClickSound();
  const screen = useStore((s) => s.screen);
  return (
    <>
      {screen === 'title' ? <TitleScreen /> : <GameScreen />}
      <Toasts />
    </>
  );
}
