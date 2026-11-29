/**
 * Bot que juega partidas completas con una estrategia razonable.
 * Sirve para medir el balance (npm run balance), no forma parte del juego.
 */
import * as C from './config';
import { coachDemand, coachUnlocked } from './coaching';
import { pendingOptions, resolveEvent } from './events';
import { createCourse, hireCoach, monthlySchoolCosts, openSchool, schoolMissing } from './school';
import {
  buySoftware,
  buyUpgrade,
  canBuy,
  canBuySoftware,
  canMove,
  monthlyExpenses,
  moveHome,
  moveRecommendation,
  setupEffects,
} from './setup';
import { buyinEur, buyinsFor, expectedWinrate } from './simulation';
import { buyGear, canBuyGear, streamMissing } from './streaming';
import type { GameState, LimitId, SkillId, WeekAction } from './types';
import { bankrollFor, maxHoursThisWeek } from './week';

function bestLimit(s: GameState): { limit: LimitId; wr: number } | null {
  const fx = setupEffects(s.setup, s.software, s.profile.format);
  let best: { limit: LimitId; wr: number } | null = null;
  for (const l of C.LIMITS) {
    const staked = s.staking.active && s.staking.limit === l.id;
    const bis = buyinsFor(bankrollFor(s, l.id), l.id, s.profile.format);
    if (!staked && bis < C.FORMATS[s.profile.format].recommendedBuyins) continue;
    if (staked && bis < 5) continue;
    const wr = expectedWinrate({
      skills: s.skills,
      limit: l.id,
      tables: fx.comfortTables,
      energy: s.energy,
      tilt: s.tilt,
      comfortTables: fx.comfortTables,
      skillBonus: fx.skillBonus,
    }).netWR;
    if (wr >= 2) best = { limit: l.id, wr };
  }
  return best;
}

function reserve(s: GameState): number {
  const lim = bestLimit(s)?.limit ?? 'NL2';
  return Math.max(buyinEur(lim) * C.RECOMMENDED_BUYINS, monthlyExpenses(s).total * 6);
}

/** Compras instantáneas: setup, equipo de streaming, mudanzas y escuela */
export function botShop(s: GameState): GameState {
  const spare = () => s.bankroll - reserve(s) * 1.5;
  for (const cat of ['monitores', 'pc', 'silla'] as const) {
    const next = C.UPGRADES[cat][s.setup[cat] + 1];
    if (next && !canBuy(s, cat) && spare() > next.price) s = buyUpgrade(s, cat);
  }
  for (const id of ['tracker', 'equity', 'hud', 'icm', 'solver'] as const) {
    const sw = C.getSoftware(id);
    if (sw.formats && !sw.formats.includes(s.profile.format)) continue;
    if (!canBuySoftware(s, id) && spare() > sw.price + sw.monthly * 12) s = buySoftware(s, id);
  }
  if (s.career.maxLimitIndex >= C.STREAM_UNLOCK_LIMIT_INDEX) {
    for (const id of ['micro', 'camara', 'luz'] as const) {
      const next = C.STREAM_GEAR[id][s.stream.gear[id] + 1];
      if (next && !canBuyGear(s, id) && spare() > next.price * 2) s = buyGear(s, id);
    }
  }
  const lim = bestLimit(s)?.limit ?? 'NL2';
  for (const h of C.HOMES) {
    const idx = C.HOMES.indexOf(h);
    if (idx <= C.HOMES.findIndex((x) => x.id === s.home)) continue;
    if (!canMove(s, h.id) && s.bankroll > moveRecommendation(s, h.id, buyinEur(lim)) * 1.5) s = moveHome(s, h.id);
  }
  if (!s.school.open && schoolMissing(s).length === 0 && spare() > C.SCHOOL_OPEN_COST * 2) s = openSchool(s);
  if (s.school.open) {
    const cand = [...s.school.candidates].sort((a, b) => b.skill - a.skill)[0];
    if (cand && s.school.coaches.length < 3 && spare() > (monthlySchoolCosts(s.school) + cand.salary) * 12) s = hireCoach(s, cand.id);
    if (s.week % 13 === 0 && spare() > C.COURSE_COST * 5) {
      const topic = (['postflop', 'preflop', 'mental', 'lectura'] as SkillId[])[s.school.courses.length % 4];
      s = createCourse(s, topic);
    }
  }
  return s;
}

/** Decide el evento pendiente: acepta ofertas, evita riesgos caros */
export function botEvent(s: GameState): { state: GameState; followUp?: WeekAction } {
  const p = s.pendingEvent!;
  const opts = pendingOptions(s);
  let choice = opts.length - 1; // por defecto, rechazar / la opción prudente
  if (['patrocinio', 'backer', 'quemado', 'gimnasio', 'meditacion', 'notas', 'abuela', 'fiesta', 'ordenador', 'hacienda', 'espalda'].includes(p.id)) choice = 0;
  if (p.id === 'bootcamp' && s.bankroll > p.amount * 20) choice = 0;
  // Solo paga lo que le sobra de verdad
  if (['espalda', 'gimnasio'].includes(p.id) && s.bankroll < Math.max(p.amount, 40) * 40) choice = opts.length - 1;
  if (opts[choice]?.disabled) choice = opts.findIndex((o) => !o.disabled);
  const out = resolveEvent(s, Math.max(0, choice));
  return { state: out.state, followUp: out.followUp };
}

export function botAction(s: GameState): WeekAction {
  if (s.energy < 35 || s.tilt >= 35) return { type: 'rest' };
  const best = bestLimit(s);
  const tech = (['preflop', 'postflop', 'lectura'] as SkillId[]).sort((a, b) => s.skills[a] - s.skills[b]);
  if (!best || s.week % 4 === 0) {
    const topic: SkillId = s.career.weeksStudied % 4 === 3 ? 'mental' : tech[0];
    return { type: 'study', topic, hours: Math.min(30, maxHoursThisWeek(s, 'study')) };
  }
  if (coachUnlocked(s) && s.week % 5 === 1) {
    return { type: 'coach', hours: Math.max(C.MIN_COACH_HOURS, Math.min(coachDemand(s), maxHoursThisWeek(s, 'study'), C.MAX_COACH_HOURS)) };
  }
  const fx = setupEffects(s.setup, s.software, s.profile.format);
  const hours = Math.min(s.energy > 80 ? 35 : 28, maxHoursThisWeek(s, 'play'));
  const type = streamMissing(s).length === 0 ? 'stream' : 'play';
  return { type, limit: best.limit, tables: fx.comfortTables, hours };
}
