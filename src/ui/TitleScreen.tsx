import { useState } from 'react';
import * as C from '../game/config';
import { calendar } from '../game/state';
import CharacterCreator from './CharacterCreator';
import { useStore } from '../store';
import { eur } from './format';
import { useImport } from './SaveModal';

const SUITS = Array.from({ length: 14 }, (_, i) => ({
  suit: ['♠', '♥', '♦', '♣'][i % 4],
  red: i % 4 === 1 || i % 4 === 2,
  left: (i * 37) % 100,
  delay: -((i * 2.3) % 14),
  dur: 12 + ((i * 5) % 9),
  size: 18 + ((i * 7) % 22),
}));

export default function TitleScreen() {
  const slots = useStore((s) => s.slots);
  const startNew = useStore((s) => s.startNew);
  const loadGame = useStore((s) => s.loadGame);
  const deleteGame = useStore((s) => s.deleteGame);
  const [importSlot, setImportSlot] = useState(0);
  const imp = useImport(importSlot);
  const [confirm, setConfirm] = useState<{ slot: number; kind: 'new' | 'delete' } | null>(null);
  const [creating, setCreating] = useState<number | null>(null);

  return (
    <main className="title-screen">
      <div className="suits-bg" aria-hidden="true">
        {SUITS.map((x, i) => (
          <span
            key={i}
            className={x.red ? 'red' : ''}
            style={{ left: `${x.left}%`, animationDelay: `${x.delay}s`, animationDuration: `${x.dur}s`, fontSize: `${x.size}px` }}
          >
            {x.suit}
          </span>
        ))}
      </div>
      <div className="logo">
        <span className="logo-suit">♠</span>
        <h1>
          POKER
          <br />
          TYCOON
        </h1>
        <p className="tagline">De NL2 en tu habitación a leyenda de las high stakes</p>
      </div>

      <section className="slots">
        {slots.map((s) => {
          const cal = s.state ? calendar(s.state.week) : null;
          const asking = confirm?.slot === s.slot;
          return (
            <div key={s.slot} className="slot pixel-box">
              <div className="slot-info">
                <strong>{s.state ? s.state.profile.name : `Ranura ${s.slot + 1}`}</strong>
                {s.state && cal ? (
                  <span>
                    {C.FORMATS[s.state.profile.format].short} · Año {cal.year}, sem {cal.week} · {eur(s.state.bankroll)}
                  </span>
                ) : (
                  <span className="muted">Vacía</span>
                )}
              </div>
              {asking ? (
                <div className="slot-actions">
                  <span className="warning-inline">
                    {confirm!.kind === 'new' ? '¿Sobrescribir la partida?' : '¿Borrar la partida?'}
                  </span>
                  <button
                    className="btn danger small"
                    onClick={() => {
                      if (confirm!.kind === 'new') setCreating(s.slot);
                      else deleteGame(s.slot);
                      setConfirm(null);
                    }}
                  >
                    Sí
                  </button>
                  <button className="btn small" onClick={() => setConfirm(null)}>
                    No
                  </button>
                </div>
              ) : (
                <div className="slot-actions">
                  {s.state && (
                    <button className="btn primary small" onClick={() => loadGame(s.slot)}>
                      Continuar
                    </button>
                  )}
                  <button
                    className="btn small"
                    onClick={() => (s.state ? setConfirm({ slot: s.slot, kind: 'new' }) : setCreating(s.slot))}
                  >
                    Nueva
                  </button>
                  <button
                    className="btn small"
                    onClick={() => {
                      setImportSlot(s.slot);
                      setTimeout(imp.open, 0);
                    }}
                  >
                    Importar
                  </button>
                  {s.state && (
                    <button className="btn small danger" onClick={() => setConfirm({ slot: s.slot, kind: 'delete' })}>
                      Borrar
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {imp.input}
      </section>
      {creating !== null && (
        <CharacterCreator
          onCancel={() => setCreating(null)}
          onStart={(p) => {
            startNew(creating, p);
            setCreating(null);
          }}
        />
      )}
      <footer className="credits">Juego de simulación. Ninguna sala de póker real está asociada.</footer>
    </main>
  );
}
