import * as C from './config';
import type { LimitId } from './config';
import { buyinEur, buyinsFor } from './simulation';
import type { GameState, SponsorState, StakingSettlement, StakingState } from './types';

// ── Patrocinio de la sala ─────────────────────────────────────

export function newSponsorState(): SponsorState {
  return { active: false, monthlySalary: 0, monthsLeft: 0, hoursThisMonth: 0, strikes: 0, lastOfferWeek: -999, totalEarned: 0 };
}

export function sponsorEligible(s: GameState): boolean {
  return (
    !s.sponsor.active &&
    s.followers >= C.ROOM_SPONSOR_MIN_FOLLOWERS &&
    s.week - s.sponsor.lastOfferWeek >= C.ROOM_SPONSOR_REOFFER_WEEKS
  );
}

export function sponsorSalaryFor(followers: number): number {
  return Math.round(followers * C.ROOM_SPONSOR_SALARY_PER_FOLLOWER);
}

export function acceptSponsor(s: GameState, salary: number): GameState {
  return {
    ...s,
    sponsor: {
      ...s.sponsor,
      active: true,
      monthlySalary: salary,
      monthsLeft: C.ROOM_SPONSOR_MONTHS,
      hoursThisMonth: 0,
      strikes: 0,
    },
  };
}

export function rakeMultFor(s: GameState): number {
  return s.sponsor.active ? C.ROOM_SPONSOR_RAKE_MULT : 1;
}

/** Cierre de mes del patrocinio: sueldo, horas exigidas, avisos y fin de contrato. Muta `s`. */
export function applySponsorMonth(s: GameState, messages: string[]): number | undefined {
  const sp = { ...s.sponsor };
  if (!sp.active) return undefined;
  let paid = 0;
  if (sp.hoursThisMonth < C.ROOM_SPONSOR_HOURS_PER_MONTH) {
    sp.strikes += 1;
    if (sp.strikes >= C.ROOM_SPONSOR_MAX_STRIKES) {
      sp.active = false;
      messages.push(`${C.ROOM_NAME} rescinde tu patrocinio: no cumpliste las horas de directo.`);
      s.sponsor = { ...sp, hoursThisMonth: 0 };
      return undefined;
    }
    messages.push(
      `Aviso de ${C.ROOM_NAME}: este mes solo has emitido ${Math.round(sp.hoursThisMonth)} h de ${C.ROOM_SPONSOR_HOURS_PER_MONTH}.`,
    );
  }
  paid = sp.monthlySalary;
  s.bankroll += paid;
  sp.totalEarned += paid;
  sp.monthsLeft -= 1;
  sp.hoursThisMonth = 0;
  if (sp.monthsLeft <= 0) {
    sp.active = false;
    sp.lastOfferWeek = -999; // te ofrecerán renovar en cuanto cumplas los requisitos
    messages.push(`Termina tu contrato con ${C.ROOM_NAME}.`);
  }
  s.sponsor = sp;
  return paid;
}

// ── Staking ───────────────────────────────────────────────────

export function newStakingState(): StakingState {
  return {
    active: false,
    limit: 'NL2',
    bank: 0,
    initialBank: 0,
    playerShare: C.STAKING_PLAYER_SHARE,
    monthPnl: 0,
    makeup: 0,
    paidToPlayer: 0,
    paidToBacker: 0,
    lastOfferWeek: -999,
  };
}

/** Winrate global de la carrera (bb/100) */
export function careerWinrate(s: GameState): number {
  let bb = 0;
  let hands = 0;
  for (const ls of Object.values(s.limitStats)) {
    if (!ls) continue;
    bb += ls.netBB;
    hands += ls.hands;
  }
  return hands > 0 ? (bb / hands) * 100 : 0;
}

/** Límite que te bancaría un backer: el siguiente al más alto que te puedes permitir con 30 BI */
export function stakingOfferLimit(s: GameState): LimitId | null {
  let idx = 0;
  C.LIMITS.forEach((l, i) => {
    if (buyinsFor(s.bankroll, l.id, s.profile.format) >= C.FORMATS[s.profile.format].recommendedBuyins) idx = i;
  });
  const next = C.LIMITS[idx + 1];
  return next ? next.id : null;
}

export function stakingMissing(s: GameState): string[] {
  const out: string[] = [];
  if (s.staking.active) out.push('Ya tienes un backer');
  if (s.career.hands < C.STAKING_MIN_HANDS) out.push(`Jugar ${C.STAKING_MIN_HANDS.toLocaleString('es-ES')} manos (llevas ${s.career.hands.toLocaleString('es-ES')})`);
  if (careerWinrate(s) <= 0) out.push('Tener un winrate positivo');
  if (!stakingOfferLimit(s)) out.push('Ya juegas el límite más alto');
  return out;
}

export function stakingEligible(s: GameState): boolean {
  return stakingMissing(s).length === 0 && s.week - s.staking.lastOfferWeek >= C.STAKING_REOFFER_WEEKS;
}

export function acceptStaking(s: GameState, limit: LimitId): GameState {
  const bank = buyinEur(limit) * C.STAKING_BUYINS;
  return {
    ...s,
    staking: {
      ...s.staking,
      active: true,
      limit,
      bank,
      initialBank: bank,
      playerShare: C.STAKING_PLAYER_SHARE,
      monthPnl: 0,
      makeup: 0,
    },
  };
}

/** Terminar el acuerdo: si hay makeup, el backer lo asume pero te vas sin cobrar ese mes */
export function endStaking(s: GameState): GameState {
  return { ...s, staking: { ...s.staking, active: false, bank: 0, monthPnl: 0, makeup: 0 } };
}

/** Reparto de fin de mes: primero se recupera el makeup, luego se reparten los beneficios. Muta `s`. */
export function applyStakingMonth(s: GameState): StakingSettlement | undefined {
  const st = { ...s.staking };
  if (!st.active) return undefined;
  const makeupBefore = st.makeup;
  const total = st.monthPnl - st.makeup;
  let toPlayer = 0;
  let toBacker = 0;
  if (total > 0) {
    toPlayer = total * st.playerShare;
    toBacker = total - toPlayer;
    st.makeup = 0;
  } else {
    st.makeup = -total;
  }
  s.bankroll += toPlayer;
  st.paidToPlayer += toPlayer;
  st.paidToBacker += toBacker;
  const settlement: StakingSettlement = { monthPnl: st.monthPnl, makeupBefore, makeupAfter: st.makeup, toPlayer, toBacker };
  st.monthPnl = 0;
  st.bank = st.initialBank; // el backer repone (o retira) hasta el bankroll acordado
  s.staking = st;
  return settlement;
}

export function isStakedLimit(s: GameState, limit: LimitId): boolean {
  return s.staking.active && s.staking.limit === limit;
}
