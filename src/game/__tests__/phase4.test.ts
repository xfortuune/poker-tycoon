import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, finalScore, unlockAchievements } from '../achievements';
import * as C from '../config';
import {
  acceptSponsor,
  acceptStaking,
  applySponsorMonth,
  applyStakingMonth,
  endStaking,
  sponsorEligible,
  stakingMissing,
} from '../contracts';
import { EVENTS, getEvent, pendingOptions, resolveEvent, rollEvent } from '../events';
import { Rng } from '../rng';
import { deserialize } from '../save';
import { monthlyExpenses, weeklyRecovery } from '../setup';
import { buyinEur, expectedWinrate } from '../simulation';
import { newGame } from '../state';
import type { GameState, WeekAction } from '../types';
import { runWeek, validateAction } from '../week';
import { skipEvent } from './helpers';

const pro = (): GameState => ({
  ...newGame(21),
  week: 61, // a mitad de mes (la semana 60 cierra mes)
  bankroll: 20_000,
  followers: 20_000,
  skills: { preflop: 60, postflop: 60, lectura: 60, mental: 60 },
  career: { ...newGame(21).career, hands: 200_000, maxLimitIndex: 5 },
  limitStats: {
    NL50: { hands: 200_000, netBB: 10_000, sdBB: 0, nsdBB: 0, netEur: 5000, rakeEur: 0, cumBB: 10_000, peakBB: 10_000, maxDownswingBB: 0 },
  },
});

describe('eventos aleatorios', () => {
  it('no salen en las primeras semanas', () => {
    const g = newGame(1);
    expect(rollEvent({ ...g }, new Rng(1))).toBeNull();
  });

  it('salen de vez en cuando y bloquean la semana hasta decidir', () => {
    let found: GameState | null = null;
    for (let seed = 0; seed < 300 && !found; seed++) {
      const g: GameState = { ...newGame(seed), week: 20, bankroll: 1000, rng: seed };
      const r = runWeek(g, { type: 'rest' });
      if (r.event) found = r.after;
    }
    expect(found).not.toBeNull();
    const g = found!;
    expect(validateAction(g, { type: 'rest' })).toMatch(/evento/);
    expect(pendingOptions(g).length).toBeGreaterThan(0);
    const firstEnabled = pendingOptions(g).findIndex((o) => !o.disabled);
    const out = resolveEvent(g, firstEnabled);
    expect(out.state.pendingEvent).toBeNull();
    expect(out.message.length).toBeGreaterThan(0);
  });

  it('todas las opciones de todos los eventos se pueden resolver', () => {
    for (const def of EVENTS) {
      const g: GameState = { ...pro(), energy: 30, tilt: 30, setup: { ...pro().setup, pc: 1 } };
      if (!def.condition(g)) continue;
      const amount = def.amount(g, new Rng(3));
      const state: GameState = { ...g, pendingEvent: { id: def.id, week: g.week, amount } };
      def.options(state, amount).forEach((opt, i) => {
        if (opt.disabled) return;
        const out = resolveEvent(state, i);
        expect(Number.isFinite(out.state.bankroll)).toBe(true);
        expect(out.state.pendingEvent).toBeNull();
      });
    }
  });

  it('quemado: tomarte la semana libre lanza un descanso', () => {
    const g: GameState = { ...pro(), energy: 20, pendingEvent: { id: 'quemado', week: 61, amount: 0 } };
    expect(resolveEvent(g, 0).followUp).toEqual({ type: 'rest' });
  });

  it('no deja elegir una opción que no puedes pagar', () => {
    const g: GameState = { ...newGame(1), week: 20, bankroll: 50, pendingEvent: { id: 'bootcamp', week: 20, amount: 300 } };
    expect(() => resolveEvent(g, 0)).toThrow(/dinero/);
  });

  it('el gimnasio da energía cada semana y cuesta al mes', () => {
    const g: GameState = { ...newGame(1), week: 20, pendingEvent: { id: 'gimnasio', week: 20, amount: 40 } };
    const after = resolveEvent(g, 0).state;
    expect(after.perks).toContain('gimnasio');
    expect(weeklyRecovery(after)).toBeGreaterThan(weeklyRecovery(g));
    expect(monthlyExpenses(after).subscriptions).toBe(40);
  });

  it('cada evento tiene definición y respeta su condición', () => {
    expect(getEvent('cripto')).toBeDefined();
    expect(getEvent('ordenador')!.condition(newGame(1))).toBe(false);
  });
});

describe('patrocinio de la sala', () => {
  it('se ofrece con 10.000 seguidores', () => {
    expect(sponsorEligible(newGame(1))).toBe(false);
    const g = pro();
    expect(sponsorEligible(g)).toBe(true);
    const s = { ...g };
    expect(rollEvent(s, new Rng(1))!.id).toBe('patrocinio');
    expect(sponsorEligible(s)).toBe(false); // no se repite la semana siguiente
  });

  it('pagas menos rake y cobras sueldo si cumples las horas', () => {
    const g = acceptSponsor(pro(), 800);
    const base = expectedWinrate({ skills: g.skills, limit: 'NL50', tables: 1, energy: 100, tilt: 0 }).netWR;
    const sponsored = expectedWinrate({ skills: g.skills, limit: 'NL50', tables: 1, energy: 100, tilt: 0, rakeMult: C.ROOM_SPONSOR_RAKE_MULT }).netWR;
    expect(sponsored).toBeGreaterThan(base);
    const s: GameState = { ...g, sponsor: { ...g.sponsor, hoursThisMonth: 50 } };
    const msgs: string[] = [];
    expect(applySponsorMonth(s, msgs)).toBe(800);
    expect(s.bankroll).toBe(g.bankroll + 800);
    expect(msgs).toHaveLength(0);
  });

  it('sin horas de directo te avisan y al segundo aviso te rescinden', () => {
    const s = acceptSponsor(pro(), 800);
    const msgs: string[] = [];
    applySponsorMonth(s, msgs);
    expect(s.sponsor.strikes).toBe(1);
    expect(s.sponsor.active).toBe(true);
    applySponsorMonth(s, msgs);
    expect(s.sponsor.active).toBe(false);
  });

  it('las horas de stream cuentan para el contrato', () => {
    let g = acceptSponsor(pro(), 800);
    g = { ...g, stream: { ...g.stream, gear: { micro: 1, camara: 1, luz: 0 } }, setup: { ...g.setup, monitores: 1 } };
    const a: WeekAction = { type: 'stream', limit: 'NL50', tables: 2, hours: 20 };
    const r = runWeek(g, a);
    expect(r.after.sponsor.hoursThisMonth).toBeGreaterThan(0);
  });
});

describe('staking', () => {
  it('pide manos y winrate positivo', () => {
    expect(stakingMissing(newGame(1)).length).toBeGreaterThan(0);
    expect(stakingMissing(pro())).toEqual([]);
  });

  it('juegas el límite acordado con el dinero del backer', () => {
    const g = acceptStaking({ ...pro(), bankroll: 500 }, 'NL100');
    expect(g.staking.bank).toBe(buyinEur('NL100') * C.STAKING_BUYINS);
    expect(validateAction(g, { type: 'play', limit: 'NL100', tables: 2, hours: 10 })).toBeNull();
    const r = runWeek(g, { type: 'play', limit: 'NL100', tables: 2, hours: 10 });
    expect(r.after.staking.monthPnl).toBeCloseTo(r.play!.netEur, 6);
    // Tu bankroll no cambia por el resultado: solo por el rakeback cobrado y los gastos de fin de mes
    const expected = g.bankroll + (r.rakebackPaid ?? 0) - (r.expenses?.total ?? 0) + (r.staking?.toPlayer ?? 0);
    expect(r.after.bankroll).toBeCloseTo(expected, 6);
  });

  it('las pérdidas van a makeup y hay que recuperarlas antes de cobrar', () => {
    const s = acceptStaking(pro(), 'NL100');
    s.staking = { ...s.staking, monthPnl: -2000 };
    const r1 = applyStakingMonth(s)!;
    expect(r1.makeupAfter).toBe(2000);
    expect(r1.toPlayer).toBe(0);
    s.staking = { ...s.staking, monthPnl: 3000 };
    const before = s.bankroll;
    const r2 = applyStakingMonth(s)!;
    expect(r2.makeupAfter).toBe(0);
    expect(r2.toPlayer).toBe(500);
    expect(s.bankroll).toBe(before + 500);
    expect(s.staking.bank).toBe(s.staking.initialBank);
  });

  it('puedes terminar el acuerdo', () => {
    const g = endStaking(acceptStaking(pro(), 'NL100'));
    expect(g.staking.active).toBe(false);
  });
});

describe('logros y final', () => {
  it('se desbloquean una sola vez', () => {
    const g: GameState = { ...newGame(1), career: { ...newGame(1).career, netEur: 150 } };
    expect(unlockAchievements(g)).toContain('primer_100');
    expect(unlockAchievements(g)).not.toContain('primer_100');
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(25);
  });

  it('la partida termina a los 10 años con puntuación y título', () => {
    let g: GameState = { ...newGame(1), week: C.GAME_YEARS * C.WEEKS_PER_YEAR - 1 };
    const r = runWeek(g, { type: 'rest' });
    expect(r.gameOver).toBe(true);
    expect(r.after.finished).toBe(true);
    expect(r.achievements).toContain('diez_anos');
    g = skipEvent(r.after);
    const score = finalScore(g);
    expect(score.total).toBeGreaterThan(0);
    expect(score.title).toBeTruthy();
    // Se puede seguir jugando en modo libre, sin volver a terminar, y vuelven los eventos
    expect(runWeek(g, { type: 'rest' }).gameOver).toBe(false);
    expect(rollEvent({ ...g, freePlay: false }, new Rng(1))).toBeNull();
    const free = { ...g, freePlay: true, followers: 20_000 };
    expect(rollEvent(free, new Rng(1))?.id).toBe('patrocinio');
  });

  it('una gran carrera saca mejor título que una pequeña', () => {
    const small = finalScore(newGame(1));
    const big = finalScore({
      ...pro(),
      bankroll: 2_000_000,
      followers: 500_000,
      career: { ...pro().career, maxLimitIndex: 9 },
      school: { ...pro().school, open: true, members: 1000, courses: [] },
    });
    expect(big.total).toBeGreaterThan(small.total);
    expect(small.title).toBe('Recreacional');
    expect(['Regular de high stakes', 'Pro de élite', 'Leyenda del póker']).toContain(big.title);
  });
});

describe('migración v3 → v4', () => {
  it('añade los campos nuevos y no muestra el tutorial a partidas empezadas', () => {
    const v3 = { ...newGame(3) } as Partial<GameState>;
    for (const k of ['sponsor', 'staking', 'pendingEvent', 'eventHistory', 'perks', 'achievements', 'finished', 'freePlay', 'tutorial'] as const) {
      delete v3[k];
    }
    const json = JSON.stringify({ game: 'poker-tycoon', version: 3, savedAt: 1, state: { ...v3, version: 3 } });
    const { state } = deserialize(json);
    expect(state.tutorial).toBe(-1);
    expect(state.achievements).toEqual({});
    expect(state.sponsor.active).toBe(false);
    expect(() => runWeek(state, { type: 'rest' })).not.toThrow();
  });
});
