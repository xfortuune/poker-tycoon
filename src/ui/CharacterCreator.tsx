import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as C from '../game/config';
import { buyinEur, limitName } from '../game/simulation';
import { defaultProfile } from '../game/state';
import type { Appearance, Profile } from '../game/types';
import { eur } from './format';
import { drawPet, drawPortrait, HAIR_PALETTES, HOODIE_PALETTES, SKIN_PALETTES } from './look';
import { P, px } from './pixel';

const NICKS = [
  'RiverRat',
  'NitDelBarrio',
  'AceHunter',
  'FoldEquity',
  'ElFarolero',
  'SetMiner',
  'TiltProof',
  'BluffMaster',
  'ColorAlRiver',
  'CheckRaise',
  'MrSqueeze',
  'LaReinaDeCorazones',
];
const NAMES = ['Álex', 'Sara', 'Leo', 'Nuria', 'Dani', 'Irene', 'Hugo', 'Marta', 'Pablo', 'Lucía', 'Iker', 'Carla'];

const rnd = (n: number) => Math.floor(Math.random() * n);
const choice = <T,>(xs: T[]) => xs[rnd(xs.length)];

function randomLook(): Appearance {
  return {
    hair: choice(C.HAIR_STYLES).id,
    hairColor: rnd(C.HAIR_COLORS),
    skin: rnd(C.SKIN_TONES),
    hoodie: rnd(C.HOODIE_COLORS),
    pet: choice(C.PETS).id,
  };
}

const PW = 64;
const PH = 40;

/** Vista previa animada: el personaje y su mascota en un rincón de la habitación */
function Preview({ look }: { look: Appearance }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lookRef = useRef(look);
  lookRef.current = look;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 50) return;
      last = t;
      const lk = lookRef.current;
      // Pared con papel pintado y suelo de madera
      px(ctx, '#6f8f5e', 0, 0, PW, PH);
      for (let y = 2; y < 26; y += 6) for (let x = (y / 6) % 2 ? 1 : 4; x < PW; x += 6) px(ctx, '#82a26f', x, y, 1, 1);
      px(ctx, P.w1, 0, 26, PW, 1);
      px(ctx, P.w3, 0, 27, PW, PH - 27);
      for (let y = 30; y < PH; y += 4) px(ctx, P.w2, 0, y, PW, 1);
      const bob = Math.floor(t / 700) % 2;
      drawPortrait(ctx, lk, 12, 12 + bob);
      drawPet(ctx, lk.pet, 40, 22, false, t);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={PW} height={PH} className="creator-preview" aria-label="Vista previa del personaje" />;
}

function Swatches({
  colors,
  value,
  onChange,
  label,
}: {
  colors: string[];
  value: number;
  onChange: (i: number) => void;
  label: string;
}) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {colors.map((c, i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          className={`swatch ${value === i ? 'on' : ''}`}
          style={{ background: c }}
          onClick={() => onChange(i)}
        />
      ))}
    </div>
  );
}

export default function CharacterCreator({ onStart, onCancel }: { onStart: (p: Profile) => void; onCancel: () => void }) {
  const [p, setP] = useState<Profile>(() => ({ ...defaultProfile(), name: '', nick: '', look: randomLook() }));
  const setLook = (patch: Partial<Appearance>) => setP((x) => ({ ...x, look: { ...x.look, ...patch } }));
  const bg = C.getBackground(p.background);
  const name = p.name.trim();
  const nick = p.nick.trim();

  const start = () => onStart({ ...p, name: name || 'Jugador', nick: nick || name || 'Jugador' });

  return createPortal(
    <div className="creator-backdrop">
      <section className="creator pixel-box" aria-label="Crear personaje">
        <header className="modal-head">
          <h2>Crea tu personaje</h2>
        </header>
        <div className="creator-body">
          <div className="creator-side">
            <Preview look={p.look} />
            <div className="creator-card-name">
              <strong>{name || 'Jugador'}</strong>
              <span>@{nick || name || 'Jugador'}</span>
            </div>
            <button
              type="button"
              className="btn small"
              onClick={() => setP((x) => ({ ...x, name: choice(NAMES), nick: choice(NICKS), look: randomLook() }))}
            >
              🎲 Aleatorio
            </button>
            <div className="creator-form">
              <fieldset>
                <legend>Identidad</legend>
                <label className="field">
                  <span>Nombre</span>
                  <input
                    value={p.name}
                    maxLength={C.NAME_MAX}
                    placeholder="Jugador"
                    onChange={(e) => setP({ ...p, name: e.target.value })}
                    autoFocus
                  />
                </label>
                <label className="field">
                  <span>Nick en las salas</span>
                  <input
                    value={p.nick}
                    maxLength={C.NAME_MAX}
                    placeholder={name || 'Jugador'}
                    onChange={(e) => setP({ ...p, nick: e.target.value.replace(/\s/g, '') })}
                  />
                </label>
              </fieldset>
            </div>
          </div>

          <div className="creator-form">
            <fieldset>
              <legend>Especialidad</legend>
              <div className="option-cards formats">
                {C.FORMAT_IDS.map((id) => {
                  const f = C.FORMATS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`option-card ${p.format === id ? 'on' : ''}`}
                      onClick={() => setP({ ...p, format: id })}
                    >
                      <strong>{f.name}</strong>
                      <span className="small" title={f.desc}>
                        {f.tagline}
                      </span>
                      <em>
                        Empiezas en {limitName('NL2', id)} · buy-in {eur(buyinEur('NL2', id))} · {f.recommendedBuyins} BI
                        recomendados
                      </em>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend>Trasfondo</legend>
              <div className="option-cards backgrounds">
                {C.BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`option-card small ${p.background === b.id ? 'on' : ''}`}
                    onClick={() => setP({ ...p, background: b.id })}
                  >
                    <strong>{b.name}</strong>
                    <span className="pos">+ {b.pro}</span>
                    <span className="neg">− {b.con}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="creator-form">
            <fieldset>
              <legend>Apariencia</legend>
              <div className="look-row">
                <span>Peinado</span>
                <div className="picks">
                  {C.HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className={`pick ${p.look.hair === h.id ? 'on' : ''}`}
                      onClick={() => setLook({ hair: h.id })}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="look-row">
                <span>Pelo</span>
                <Swatches
                  label="Color de pelo"
                  colors={HAIR_PALETTES.map((h) => h.ramp.l)}
                  value={p.look.hairColor}
                  onChange={(i) => setLook({ hairColor: i })}
                />
              </div>
              <div className="look-row">
                <span>Piel</span>
                <Swatches
                  label="Tono de piel"
                  colors={SKIN_PALETTES.map((s) => s.s)}
                  value={p.look.skin}
                  onChange={(i) => setLook({ skin: i })}
                />
              </div>
              <div className="look-row">
                <span>Sudadera</span>
                <Swatches
                  label="Color de la sudadera"
                  colors={HOODIE_PALETTES.map((h) => h.ramp.m)}
                  value={p.look.hoodie}
                  onChange={(i) => setLook({ hoodie: i })}
                />
              </div>
              <div className="look-row">
                <span>Mascota</span>
                <div className="picks">
                  {C.PETS.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      className={`pick ${p.look.pet === x.id ? 'on' : ''}`}
                      onClick={() => setLook({ pet: x.id })}
                    >
                      {x.name}
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>
          </div>
        </div>
        <footer className="creator-foot">
          <span className="muted">
            Empiezas con {eur(bg.bankroll)} en {limitName('NL2', p.format)}.
          </span>
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="btn primary" onClick={start}>
            Empezar partida
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
