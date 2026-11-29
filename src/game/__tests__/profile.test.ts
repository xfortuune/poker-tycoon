import { describe, expect, it } from 'vitest';
import * as C from '../config';
import { Rng } from '../rng';
import { deserialize } from '../save';
import {
  buyinEur,
  expectedWinrate,
  handsPerTournament,
  limitName,
  localizeLimits,
  payoutTable,
  simulateSession,
  type SessionInput,
} from '../simulation';
import { defaultProfile, newGame } from '../state';
import type { FormatId } from '../config';
import { runWeek, studyGainFor, validateAction } from '../week';

const profile = (patch: Partial<ReturnType<typeof defaultProfile>>) => ({ ...defaultProfile(), ...patch });

function session(format: FormatId, skill: number, seed: number, hands = 20000) {
  const input: SessionInput = {
    limit: 'NL25',
    hands,
    bankroll: 1e9,
    skills: { preflop: skill, postflop: skill, lectura: skill, mental: 100 },
    tables: 4,
    comfortTables: 4,
    energy: 100,
    energyPerHand: 0,
    tilt: 0,
    downswing: { cumBI: 0, peakBI: 0, announced: 0 },
    format,
  };
  return simulateSession(new Rng(seed), input);
}

describe('perfil y trasfondo', () => {
  it('la partida guarda el personaje creado', () => {
    const p = profile({ name: 'Ana', nick: 'AnaRiver', format: 'sng', look: { hair: 'largo', hairColor: 2, skin: 3, hoodie: 5, pet: 'perro' } });
    expect(newGame(1, p).profile).toEqual(p);
  });

  it('cada trasfondo cambia el punto de partida', () => {
    const base = newGame(1);
    const est = newGame(1, profile({ background: 'estudiante' }));
    const cru = newGame(1, profile({ background: 'excrupier' }));
    const aho = newGame(1, profile({ background: 'ahorrador' }));
    const str = newGame(1, profile({ background: 'streamer' }));
    expect(est.bankroll).toBeLessThan(base.bankroll);
    expect(studyGainFor(est, 'preflop', 10)).toBeCloseTo(studyGainFor(base, 'preflop', 10) * 1.2);
    expect(cru.skills.postflop).toBe(base.skills.postflop + 6);
    expect(studyGainFor(cru, 'mental', 10)).toBeLessThan(studyGainFor(base, 'mental', 10));
    expect(aho.bankroll).toBe(200);
    expect(aho.skills.preflop).toBeLessThan(base.skills.preflop);
    expect(str.followers).toBe(250);
    expect(str.stream.gear.micro).toBe(1);
    expect(str.stream.gear.camara).toBe(1);
    expect(str.skills.mental).toBeLessThan(base.skills.mental);
  });

  it('las partidas antiguas reciben un perfil por defecto', () => {
    const old = { ...newGame(3), version: 4 } as Partial<ReturnType<typeof newGame>>;
    delete old.profile;
    const json = JSON.stringify({ game: 'poker-tycoon', version: 4, savedAt: 1, state: old });
    const { state } = deserialize(json);
    expect(state.profile).toEqual(defaultProfile());
    expect(state.version).toBe(C.SAVE_VERSION);
  });
});

describe('migración a software por separado', () => {
  it('el software antiguo por niveles se convierte en herramientas', () => {
    const g = newGame(3) as unknown as Record<string, unknown>;
    const old: Record<string, unknown> = { ...g, version: 5, setup: { silla: 1, monitores: 0, pc: 0, software: 2 } };
    delete old.software;
    delete old.rakeback;
    const { state } = deserialize(JSON.stringify({ game: 'poker-tycoon', version: 5, savedAt: 1, state: old }));
    expect(state.setup).toEqual({ silla: 1, monitores: 0, pc: 0 });
    expect(state.software).toEqual(['tracker', 'hud', 'equity']);
    expect(state.rakeback.pending).toBe(0);
  });
});

describe('especialidades', () => {
  it('cada especialidad tiene su buy-in y su nombre de nivel', () => {
    expect(buyinEur('NL25')).toBe(25);
    expect(buyinEur('NL25', 'mtt')).toBe(5);
    expect(buyinEur('NL25', 'sng')).toBe(10);
    expect(limitName('NL2', 'mtt')).toBe('MTT 0,50 €');
    expect(limitName('NL100', 'sng')).toBe('SNG 50 €');
    expect(localizeLimits('Llegar a NL25 o NL100', 'mtt')).toBe('Llegar a MTT 5 € o MTT 22 €');
    expect(localizeLimits('Juega en NL2000.', 'cash')).toBe('Juega en NL2000.');
  });

  it('los premios del MTT reparten todo el bote y el ganador se lleva mucho más', () => {
    for (const field of C.FORMATS.mtt.fields) {
      const pay = payoutTable('mtt', field);
      expect(pay.reduce((a, b) => a + b, 0)).toBeCloseTo(field, 6);
      expect(pay[0]).toBeGreaterThan(30);
      expect(pay[pay.length - 1]).toBeGreaterThan(C.MTT_MIN_CASH_BI);
      expect(pay[pay.length - 1]).toBeLessThan(3);
    }
    expect(payoutTable('sng', 9).reduce((a, b) => a + b, 0)).toBeCloseTo(9);
  });

  it('una sesión de torneos cuenta torneos, premios y cuadra el dinero', () => {
    const r = session('mtt', 50, 4);
    const t = r.tourney!;
    expect(t.count).toBe(Math.round(20000 / handsPerTournament('mtt')));
    expect(t.cashes).toBeLessThanOrEqual(t.count);
    const netEur = r.netBB * 0.25;
    expect(netEur).toBeCloseTo(t.prizesEur - t.count * buyinEur('NL25', 'mtt'), 1);
    expect(session('mtt', 50, 4)).toEqual(r);
  });

  it('a la larga, torneos y cash dan la misma ganancia esperada', () => {
    const skill = 60;
    const wr = expectedWinrate({
      skills: { preflop: skill, postflop: skill, lectura: skill, mental: 100 },
      limit: 'NL25',
      tables: 4,
      comfortTables: 4,
      energy: 100,
      tilt: 0,
    }).netWR;
    const expected = (wr / 100) * 20000 * 0.25;
    for (const f of ['mtt', 'sng'] as FormatId[]) {
      let eur = 0;
      const n = 150;
      for (let i = 0; i < n; i++) eur += session(f, skill, 100 + i).netBB * 0.25;
      // La varianza del MTT es enorme: comprobamos el orden de magnitud
      expect(eur / n).toBeGreaterThan(expected * 0.7);
      expect(eur / n).toBeLessThan(expected * 1.4);
    }
  });

  it('en MTT basta con tener un buy-in de torneo para jugar', () => {
    const cash = { ...newGame(5), bankroll: 1 };
    const mtt = { ...newGame(5, profile({ format: 'mtt' })), bankroll: 1 };
    const a = { type: 'play' as const, limit: 'NL2' as const, tables: 2, hours: 10 };
    expect(validateAction(cash, a)).toMatch('buy-in');
    expect(validateAction(mtt, a)).toBeNull();
  });

  it('la semana de torneos registra los torneos en estadísticas y sesiones', () => {
    const g = newGame(8, profile({ format: 'sng' }));
    const r = runWeek(g, { type: 'play', limit: 'NL2', tables: 2, hours: 10 });
    expect(r.play?.tourney?.count).toBeGreaterThan(0);
    expect(r.after.limitStats.NL2?.tournaments).toBe(r.play!.tourney!.count);
    expect(r.after.sessions.at(-1)?.tournaments).toBe(r.play!.tourney!.count);
  });
});
