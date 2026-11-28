import * as C from './config';
import type { LimitId } from './config';
import type { GameState } from './types';

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  desc: string;
  check: (s: GameState) => boolean;
}

const handsAt = (s: GameState, l: LimitId) => s.limitStats[l]?.hands ?? 0;
const regular = (l: LimitId, icon: string): Achievement => ({
  id: `regular_${l}`,
  icon,
  name: `Regular de ${l}`,
  desc: `Juega 50.000 manos en ${l}.`,
  check: (s) => handsAt(s, l) >= 50_000,
});
const maxSetup = (s: GameState) => C.UPGRADE_CATEGORIES.every(({ id }) => s.setup[id] === C.UPGRADES[id].length - 1);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primer_100', icon: '💶', name: 'Primer +100 €', desc: 'Gana 100 € en las mesas.', check: (s) => s.career.netEur >= 100 },
  { id: 'primer_1000', icon: '💰', name: 'Cuatro cifras', desc: 'Gana 1.000 € en las mesas.', check: (s) => s.career.netEur >= 1000 },
  { id: 'cien_mil', icon: '🏦', name: 'Seis cifras', desc: 'Ten un bankroll de 100.000 €.', check: (s) => s.bankroll >= 100_000 },
  { id: 'millonario', icon: '💎', name: 'Millonario', desc: 'Ten un bankroll de 1.000.000 €.', check: (s) => s.bankroll >= 1_000_000 },
  regular('NL10', '🥉'),
  regular('NL25', '🥈'),
  regular('NL100', '🥇'),
  regular('NL500', '🎖️'),
  {
    id: 'high_stakes',
    icon: '👑',
    name: 'High stakes',
    desc: 'Juega en NL2000.',
    check: (s) => s.career.maxLimitIndex >= C.LIMITS.length - 1,
  },
  { id: 'cien_mil_manos', icon: '🃏', name: 'Grinder', desc: 'Juega 100.000 manos.', check: (s) => s.career.hands >= 100_000 },
  { id: 'millon_manos', icon: '🤖', name: 'Un millón de manos', desc: 'Juega 1.000.000 de manos.', check: (s) => s.career.hands >= 1_000_000 },
  {
    id: 'superviviente_20',
    icon: '🛡️',
    name: 'Superviviente',
    desc: 'Sobrevive a un downswing de 20 buy-ins y vuelve a máximos.',
    check: (s) => s.career.maxDownswingBI >= 20 && s.downswing.cumBI >= s.downswing.peakBI - 0.01,
  },
  { id: 'bad_beats', icon: '💥', name: 'Imán de bad beats', desc: 'Sufre 50 bad beats o coolers.', check: (s) => s.career.badBeats >= 50 },
  { id: 'bancarrota', icon: '🪦', name: 'Todos hemos estado ahí', desc: 'Arruínate una vez.', check: (s) => s.career.busts >= 1 },
  { id: 'piso', icon: '🏢', name: 'Independiente', desc: 'Múdate a tu propio piso.', check: (s) => s.career.moves >= 1 && s.home !== 'habitacion' },
  { id: 'atico', icon: '🌆', name: 'Vistas de millonario', desc: 'Vive en el ático de lujo.', check: (s) => s.home === 'atico' },
  { id: 'setup_max', icon: '🖥️', name: 'Setup definitivo', desc: 'Compra lo mejor en todas las categorías de la tienda.', check: maxSetup },
  { id: 'primer_directo', icon: '🔴', name: 'En directo', desc: 'Haz tu primer stream.', check: (s) => s.career.weeksStreamed >= 1 },
  { id: 'mil_seguidores', icon: '👥', name: 'Comunidad', desc: 'Llega a 1.000 seguidores.', check: (s) => s.followers >= 1000 },
  { id: 'cien_mil_seguidores', icon: '📣', name: 'Estrella del streaming', desc: 'Llega a 100.000 seguidores.', check: (s) => s.followers >= 100_000 },
  { id: 'viral', icon: '🔥', name: 'Viral', desc: 'Consigue un clip viral.', check: (s) => s.stream.virals >= 1 },
  { id: 'patrocinado', icon: '♠️', name: 'Embajador', desc: `Firma con ${C.ROOM_NAME}.`, check: (s) => s.sponsor.active || s.sponsor.totalEarned > 0 },
  { id: 'bancado', icon: '💼', name: 'Bancado', desc: 'Acepta un acuerdo de staking.', check: (s) => s.staking.active || s.staking.paidToPlayer + s.staking.paidToBacker > 0 },
  { id: 'primer_alumno', icon: '🧑‍🏫', name: 'Profe', desc: 'Da tu primera clase.', check: (s) => s.coaching.hours > 0 },
  { id: 'escuela', icon: '🏫', name: 'Director', desc: 'Abre tu escuela de póker.', check: (s) => s.school.open },
  { id: 'cinco_coaches', icon: '👔', name: 'Gran equipo', desc: `Ten ${C.SCHOOL_MAX_COACHES} coaches en tu escuela.`, check: (s) => s.school.coaches.length >= C.SCHOOL_MAX_COACHES },
  { id: 'diez_cursos', icon: '📼', name: 'Catálogo completo', desc: 'Publica 10 cursos.', check: (s) => s.school.courses.length >= 10 },
  { id: 'zen', icon: '🧘', name: 'Mente de acero', desc: 'Llega a 90 de Mental game.', check: (s) => s.skills.mental >= 90 },
  { id: 'diez_anos', icon: '🎂', name: 'Diez años de carrera', desc: 'Llega al final de la partida.', check: (s) => s.finished },
];

export function getAchievement(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/** Desbloquea los logros nuevos. Muta `s` y devuelve los ids desbloqueados. */
export function unlockAchievements(s: GameState): string[] {
  const unlocked: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (s.achievements[a.id] === undefined && a.check(s)) unlocked.push(a.id);
  }
  if (unlocked.length) {
    s.achievements = { ...s.achievements, ...Object.fromEntries(unlocked.map((id) => [id, s.week])) };
  }
  return unlocked;
}

// ── Final de partida ──────────────────────────────────────────

export interface ScoreLine {
  label: string;
  detail: string;
  points: number;
}

export interface FinalScore {
  lines: ScoreLine[];
  total: number;
  title: string;
  desc: string;
}

export function finalScore(s: GameState): FinalScore {
  const fmt = (v: number) => Math.round(v).toLocaleString('es-ES');
  const maxLimit = C.LIMITS[s.career.maxLimitIndex]?.id ?? '—';
  const schoolPts = s.school.open
    ? C.SCORE_SCHOOL_OPEN +
      Math.min(C.SCORE_SCHOOL_MEMBERS_MAX, s.school.members * C.SCORE_PER_MEMBER) +
      s.school.courses.length * C.SCORE_PER_COURSE
    : 0;
  const nAch = Object.keys(s.achievements).length;
  const lines: ScoreLine[] = [
    { label: 'Bankroll', detail: `${fmt(s.bankroll)} €`, points: C.SCORE_BANKROLL * Math.log10(1 + Math.max(0, s.bankroll) / 100) },
    { label: 'Límite máximo', detail: maxLimit, points: C.SCORE_PER_LIMIT * (s.career.maxLimitIndex + 1) },
    { label: 'Seguidores', detail: fmt(s.followers), points: C.SCORE_FOLLOWERS * Math.log10(1 + s.followers) },
    {
      label: 'Escuela',
      detail: s.school.open ? `${fmt(s.school.members)} miembros, ${s.school.courses.length} cursos` : 'Sin escuela',
      points: schoolPts,
    },
    { label: 'Logros', detail: `${nAch} de ${ACHIEVEMENTS.length}`, points: nAch * C.SCORE_PER_ACHIEVEMENT },
  ].map((l) => ({ ...l, points: Math.round(l.points) }));
  const total = lines.reduce((a, l) => a + l.points, 0);
  let tier: (typeof C.FINAL_TITLES)[number] = C.FINAL_TITLES[0];
  for (const t of C.FINAL_TITLES) if (total >= t.min) tier = t;
  return { lines, total, title: tier.title, desc: tier.desc };
}

export function isGameOverWeek(week: number): boolean {
  return week >= C.GAME_YEARS * C.WEEKS_PER_YEAR;
}
