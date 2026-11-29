import * as C from './config';
import { newCoachingState } from './coaching';
import { newSponsorState, newStakingState } from './contracts';
import { randomSeed } from './rng';
import { newSchoolState } from './school';
import { newStreamState } from './streaming';
import type { GameState, Profile } from './types';

/** Perfil por defecto (partidas antiguas y tests) */
export function defaultProfile(): Profile {
  return {
    name: 'Jugador',
    nick: 'Jugador',
    format: 'cash',
    background: 'ninguno',
    look: { hair: 'corto', hairColor: 0, skin: 1, hoodie: 0, pet: 'gato' },
  };
}

export function newGame(seed: number = randomSeed(), profile: Profile = defaultProfile()): GameState {
  const bg = C.getBackground(profile.background);
  const base = C.START_SKILL + bg.skillDelta;
  const stream = newStreamState();
  if (bg.streamGear) stream.gear = { ...stream.gear, micro: 1, camara: 1 };
  return {
    version: C.SAVE_VERSION,
    profile,
    seed,
    rng: seed,
    week: 0,
    bankroll: bg.bankroll,
    skills: {
      preflop: base,
      postflop: base,
      lectura: base,
      mental: C.START_SKILL + bg.mentalDelta,
    },
    energy: C.START_ENERGY,
    tilt: 0,
    fame: 0,
    followers: bg.followers,
    moral: C.HOMES[0].moral,
    home: 'habitacion',
    setup: { silla: 0, monitores: 0, pc: 0 },
    software: [],
    rakeback: { pending: 0, paidTotal: 0, lastPaid: 0 },
    downswing: { cumBI: 0, peakBI: 0, announced: 0 },
    stream,
    coaching: newCoachingState(),
    school: newSchoolState(),
    sponsor: newSponsorState(),
    staking: newStakingState(),
    pendingEvent: null,
    eventHistory: {},
    perks: [],
    achievements: {},
    finished: false,
    freePlay: false,
    tutorial: 0,
    rakeHistory: [],
    limitStats: {},
    sessions: [],
    career: {
      hands: 0,
      netEur: 0,
      rakeEur: 0,
      rakebackEur: 0,
      cumEur: 0,
      peakEur: 0,
      maxDownswingEur: 0,
      busts: 0,
      maxLimitIndex: -1,
      weeksPlayed: 0,
      weeksStudied: 0,
      weeksRested: 0,
      expensesEur: 0,
      spentEur: 0,
      maxDownswingBI: 0,
      badBeats: 0,
      moves: 0,
      weeksStreamed: 0,
      weeksCoached: 0,
    },
    createdAt: Date.now(),
  };
}

/** Semana (1–52) y año (1–10) a partir de las semanas transcurridas */
export function calendar(week: number): { week: number; year: number } {
  return { week: (week % C.WEEKS_PER_YEAR) + 1, year: Math.floor(week / C.WEEKS_PER_YEAR) + 1 };
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
