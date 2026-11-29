import * as C from './config';
import type { HomeConfig, HomeId, UpgradeCategory, UpgradeItem } from './config';
import { monthlySchoolCosts } from './school';
import type { ExpensesBreakdown, GameState, SchoolState, Setup } from './types';

export const EMPTY_SETUP: Setup = { silla: 0, monitores: 0, pc: 0 };

export interface SetupEffects {
  comfortTables: number;
  maxTables: number;
  energyCostMult: number;
  energyRecovery: number;
  handsMult: number;
  skillBonus: number;
  studyMult: number;
  /** Multiplicador de estudio por habilidad (software) */
  study: Record<'preflop' | 'postflop' | 'lectura' | 'mental', number>;
  /** Multiplicador de la experiencia por manos (tracker) */
  playXpMult: number;
}

export function getHome(id: HomeId): HomeConfig {
  const h = C.HOMES.find((x) => x.id === id);
  if (!h) throw new Error(`Vivienda desconocida: ${id}`);
  return h;
}

export function homeIndex(id: HomeId): number {
  return C.HOMES.findIndex((h) => h.id === id);
}

export function currentItem(setup: Setup, cat: UpgradeCategory): UpgradeItem {
  return C.UPGRADES[cat][setup[cat]];
}

export function nextItem(setup: Setup, cat: UpgradeCategory): UpgradeItem | undefined {
  return C.UPGRADES[cat][setup[cat] + 1];
}

/** Efectos combinados del setup actual (cada categoría aporta los de su nivel) */
/**
 * Efectos del setup y del software. `format` decide si cuentan las herramientas
 * de torneo (ICM).
 */
export function setupEffects(setup: Setup, software: C.SoftwareId[] = [], format: C.FormatId = 'cash'): SetupEffects {
  const e: SetupEffects = {
    comfortTables: C.BASE_COMFORT_TABLES,
    maxTables: C.MAX_TABLES,
    energyCostMult: 1,
    energyRecovery: 0,
    handsMult: 1,
    skillBonus: 0,
    studyMult: 1,
    study: { preflop: 1, postflop: 1, lectura: 1, mental: 1 },
    playXpMult: 1,
  };
  for (const id of software) {
    const sw = C.getSoftware(id);
    if (!sw.formats || sw.formats.includes(format)) e.skillBonus += sw.skillBonus ?? 0;
    e.playXpMult *= sw.playXpMult ?? 1;
    for (const [k, v] of Object.entries(sw.study ?? {})) e.study[k as keyof typeof e.study] *= v;
  }
  for (const { id } of C.UPGRADE_CATEGORIES) {
    const fx = currentItem(setup, id).effects;
    if (fx.comfortTables !== undefined) e.comfortTables = fx.comfortTables;
    if (fx.maxTables !== undefined) e.maxTables = fx.maxTables;
    if (fx.energyCostMult !== undefined) e.energyCostMult *= fx.energyCostMult;
    if (fx.handsMult !== undefined) e.handsMult *= fx.handsMult;
    e.energyRecovery += fx.energyRecovery ?? 0;
    e.skillBonus += fx.skillBonus ?? 0;
    if (fx.studyMult !== undefined) e.studyMult *= fx.studyMult;
  }
  e.comfortTables = Math.min(e.comfortTables, e.maxTables);
  return e;
}

export function monthlyExpenses(
  state: Pick<GameState, 'home' | 'setup'> & { school?: SchoolState; perks?: string[]; software?: C.SoftwareId[] },
): ExpensesBreakdown {
  const h = getHome(state.home);
  const subscriptions =
    C.UPGRADE_CATEGORIES.reduce((a, { id }) => a + currentItem(state.setup, id).monthly, 0) +
    (state.software ?? []).reduce((a, id) => a + C.getSoftware(id).monthly, 0) +
    (state.perks ?? []).reduce((a, p) => a + (C.PERKS[p]?.monthly ?? 0), 0);
  const school = state.school ? monthlySchoolCosts(state.school) : 0;
  return {
    rent: h.rent,
    food: h.food,
    bills: h.bills,
    subscriptions,
    school,
    total: h.rent + h.food + h.bills + subscriptions + school,
  };
}

/** Mes global (0, 1, 2…) al que pertenece una semana */
export function monthOf(week: number): number {
  return Math.floor((week * 12) / C.WEEKS_PER_YEAR);
}

/** ¿Al terminar esta semana empieza un mes nuevo y toca pagar los gastos? */
export function isMonthEnd(week: number): boolean {
  return monthOf(week + 1) > monthOf(week);
}

/** Energía que recuperas cada semana sin contar la acción */
export function weeklyRecovery(state: Pick<GameState, 'home' | 'setup' | 'moral'> & { perks?: string[]; software?: C.SoftwareId[] }): number {
  return (
    (state.perks ?? []).reduce((a, p) => a + (C.PERKS[p]?.energyRecovery ?? 0), 0) +
    C.WEEKLY_ENERGY_RECOVERY +
    getHome(state.home).energyRecovery +
    setupEffects(state.setup, state.software).energyRecovery +
    (state.moral - 50) / C.MORAL_ENERGY_DIVISOR
  );
}

export function canBuy(state: GameState, cat: UpgradeCategory): string | null {
  const next = nextItem(state.setup, cat);
  if (!next) return 'Ya tienes lo mejor.';
  if (state.bankroll < next.price) return 'No tienes suficiente dinero.';
  return null;
}

/** Compra el siguiente nivel de una categoría. Función pura. */
export function buyUpgrade(state: GameState, cat: UpgradeCategory): GameState {
  const err = canBuy(state, cat);
  if (err) throw new Error(err);
  const next = nextItem(state.setup, cat)!;
  return {
    ...state,
    bankroll: state.bankroll - next.price,
    setup: { ...state.setup, [cat]: state.setup[cat] + 1 },
    career: { ...state.career, spentEur: state.career.spentEur + next.price },
  };
}

export function canMove(state: GameState, id: HomeId): string | null {
  if (id === state.home) return 'Ya vives aquí.';
  const h = getHome(id);
  if (state.bankroll < h.moveCost) return 'No tienes suficiente dinero para la mudanza.';
  return null;
}

/** Te mudas: pagas la mudanza y la fianza (no recuperable) y sube la moral. */
export function moveHome(state: GameState, id: HomeId): GameState {
  const err = canMove(state, id);
  if (err) throw new Error(err);
  const h = getHome(id);
  const upgrade = homeIndex(id) > homeIndex(state.home);
  return {
    ...state,
    home: id,
    bankroll: state.bankroll - h.moveCost,
    moral: upgrade ? Math.min(100, Math.max(state.moral, h.moral) + C.MORAL_MOVE_BONUS) : state.moral,
    career: { ...state.career, spentEur: state.career.spentEur + h.moveCost, moves: state.career.moves + 1 },
  };
}

/** Recomendación para mudarse: mudanza + N meses de gastos + 30 buy-ins de tu límite */
export function moveRecommendation(state: GameState, id: HomeId, buyin: number): number {
  const h = getHome(id);
  const exp = monthlyExpenses({ home: id, setup: state.setup, school: state.school, software: state.software }).total;
  return h.moveCost + exp * C.MOVE_RECOMMENDED_MONTHS + buyin * C.RECOMMENDED_BUYINS;
}

// ── Software ────────────────────────────────────────────────

export function canBuySoftware(state: GameState, id: C.SoftwareId): string | null {
  const sw = C.getSoftware(id);
  if (state.software.includes(id)) return 'Ya lo tienes.';
  if (sw.requires && !state.software.includes(sw.requires)) return `Necesitas antes: ${C.getSoftware(sw.requires).name}`;
  if (state.bankroll < sw.price) return 'No tienes suficiente dinero.';
  return null;
}

/** Compra una herramienta. Función pura. */
export function buySoftware(state: GameState, id: C.SoftwareId): GameState {
  const err = canBuySoftware(state, id);
  if (err) throw new Error(err);
  const sw = C.getSoftware(id);
  return {
    ...state,
    bankroll: state.bankroll - sw.price,
    software: [...state.software, id],
    career: { ...state.career, spentEur: state.career.spentEur + sw.price },
  };
}

/** Das de baja una herramienta (y las que dependen de ella). No se devuelve el dinero. */
export function dropSoftware(state: GameState, id: C.SoftwareId): GameState {
  const gone = new Set<C.SoftwareId>([id]);
  for (const sw of C.SOFTWARE) if (sw.requires && gone.has(sw.requires)) gone.add(sw.id);
  return { ...state, software: state.software.filter((x) => !gone.has(x)) };
}
