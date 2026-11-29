import * as C from './config';
import {
  acceptSponsor,
  acceptStaking,
  sponsorEligible,
  sponsorSalaryFor,
  stakingEligible,
  stakingOfferLimit,
} from './contracts';
import { Rng } from './rng';
import { buyinEur } from './simulation';
import { applySkillDelta, diminishing } from './skills';
import type { GameState, PendingEvent, WeekAction } from './types';

export interface EventOutcome {
  state: GameState;
  message: string;
  kind: 'good' | 'bad' | 'info';
  /** Acción de semana que se lanza al elegir esta opción (p. ej. descansar) */
  followUp?: WeekAction;
}

export interface EventOption {
  label: string;
  hint?: string;
  /** Motivo por el que no se puede elegir (null = disponible) */
  disabled?: string | null;
  resolve: (s: GameState, rng: Rng, amount: number) => EventOutcome;
}

export interface GameEventDef {
  id: string;
  icon: string;
  title: string;
  weight: number;
  /** Semanas mínimas entre dos apariciones */
  cooldown: number;
  condition: (s: GameState) => boolean;
  amount: (s: GameState, rng: Rng) => number;
  text: (s: GameState, amount: number) => string;
  options: (s: GameState, amount: number) => EventOption[];
}

const eur = (v: number) => `${Math.round(v).toLocaleString('es-ES')} €`;
const clamp100 = (v: number) => Math.max(0, Math.min(100, v));
const round10 = (v: number) => Math.max(10, Math.round(v / 10) * 10);

function with_(s: GameState, patch: Partial<GameState>): GameState {
  return { ...s, ...patch };
}

const decline = (message = 'Lo dejas pasar.'): EventOption => ({
  label: 'No, gracias',
  resolve: (s) => ({ state: s, message, kind: 'info' }),
});

function cost(label: string, amount: number, s: GameState): Pick<EventOption, 'label' | 'disabled'> {
  return { label: `${label} (${eur(amount)})`, disabled: s.bankroll < amount ? 'No tienes suficiente dinero' : null };
}

export const EVENTS: GameEventDef[] = [
  {
    id: 'cripto',
    icon: '🪙',
    title: 'Un amigo te habla de cripto',
    weight: 1,
    cooldown: 40,
    condition: (s) => s.bankroll >= 500,
    amount: (s) => round10(s.bankroll * 0.2),
    text: (_s, a) =>
      `Un amigo te jura que una moneda nueva «va a la luna» y te propone meter ${eur(a)}. Suena demasiado bien… ¿o no?`,
    options: (s, a) => [
      {
        ...cost('Invertir', a, s),
        hint: 'Mucho riesgo',
        resolve: (st, rng, amt) => {
          const r = rng.next();
          if (r < 0.35) return { state: with_(st, { bankroll: st.bankroll + amt * 2 }), message: `¡La moneda se dispara! Ganas ${eur(amt * 2)}.`, kind: 'good' };
          if (r < 0.6) return { state: with_(st, { bankroll: st.bankroll + amt * 0.2 }), message: `Sube un poco. Ganas ${eur(amt * 0.2)}.`, kind: 'good' };
          return {
            state: with_(st, { bankroll: st.bankroll - amt * 0.85, moral: clamp100(st.moral - 6), tilt: clamp100(st.tilt + 8) }),
            message: `La moneda se hunde. Pierdes ${eur(amt * 0.85)}.`,
            kind: 'bad',
          };
        },
      },
      decline('Prefieres que tu dinero esté en las mesas.'),
    ],
  },
  {
    id: 'bootcamp',
    icon: '🎓',
    title: 'Te invitan a un bootcamp de póker',
    weight: 1.2,
    cooldown: 30,
    condition: (s) => s.week >= 8 && s.bankroll >= (300 + 150 * Math.max(0, s.career.maxLimitIndex)) * 5,
    amount: (s) => 300 + 150 * Math.max(0, s.career.maxLimitIndex),
    text: (_s, a) => `Una semana intensiva con coaches de high stakes. Cuesta ${eur(a)}, pero se aprende muchísimo.`,
    options: (s, a) => [
      {
        ...cost('Ir al bootcamp', a, s),
        hint: '+habilidad, −energía',
        resolve: (st, _rng, amt) => {
          const raw = 5;
          const skills = applySkillDelta(st.skills, {
            preflop: diminishing(st.skills.preflop, raw),
            postflop: diminishing(st.skills.postflop, raw),
            lectura: diminishing(st.skills.lectura, raw),
          });
          return {
            state: with_(st, { bankroll: st.bankroll - amt, skills, energy: clamp100(st.energy - 15), moral: clamp100(st.moral + 5) }),
            message: 'Vuelves del bootcamp con la cabeza llena de rangos. ¡Has mejorado!',
            kind: 'good',
          };
        },
      },
      decline(),
    ],
  },
  {
    id: 'quemado',
    icon: '🥵',
    title: 'Estás quemado',
    weight: 2,
    cooldown: 10,
    condition: (s) => s.energy < 40 || s.tilt > 50,
    amount: () => 0,
    text: () => 'Llevas semanas sin parar y ya no disfrutas del juego. ¿Te tomas una semana libre?',
    options: () => [
      {
        label: 'Tomarte la semana libre',
        hint: 'Descansas esta semana',
        resolve: (st) => ({
          state: with_(st, { moral: clamp100(st.moral + 5) }),
          message: 'Apagas el ordenador y te vas a la playa.',
          kind: 'good',
          followUp: { type: 'rest' },
        }),
      },
      {
        label: 'Seguir grindando',
        hint: '−moral, +tilt',
        resolve: (st) => ({
          state: with_(st, { moral: clamp100(st.moral - 6), tilt: clamp100(st.tilt + 5) }),
          message: 'Sigues adelante, aunque te cuesta.',
          kind: 'bad',
        }),
      },
    ],
  },
  {
    id: 'torneo',
    icon: '🏆',
    title: 'Torneo en vivo',
    weight: 1,
    cooldown: 20,
    condition: (s) => s.career.maxLimitIndex >= 1 && s.bankroll >= round10(50 * Math.pow(2, Math.max(0, s.career.maxLimitIndex) / 2)) * 10,
    amount: (s) => round10(50 * Math.pow(2, Math.max(0, s.career.maxLimitIndex) / 2)),
    text: (_s, a) => `Un amigo te invita a un torneo en el casino de tu ciudad. La entrada cuesta ${eur(a)}.`,
    options: (s, a) => [
      {
        ...cost('Jugar el torneo', a, s),
        hint: 'Lotería con algo de habilidad',
        resolve: (st, rng, amt) => {
          const r = rng.next();
          if (r < 0.03) {
            return {
              state: with_(st, { bankroll: st.bankroll + amt * 39, followers: Math.round(st.followers * 1.05 + 300), moral: clamp100(st.moral + 15) }),
              message: `¡GANAS EL TORNEO! Te llevas ${eur(amt * 40)} y sales en la prensa local.`,
              kind: 'good',
            };
          }
          if (r < 0.13) return { state: with_(st, { bankroll: st.bankroll + amt * 7, moral: clamp100(st.moral + 8) }), message: `Mesa final. Cobras ${eur(amt * 8)}.`, kind: 'good' };
          if (r < 0.35) return { state: with_(st, { bankroll: st.bankroll + amt * 1.5 }), message: `Entras en premios y cobras ${eur(amt * 2.5)}.`, kind: 'good' };
          return { state: with_(st, { bankroll: st.bankroll - amt }), message: 'Te eliminan con AK contra QQ. Otra vez será.', kind: 'bad' };
        },
      },
      decline(),
    ],
  },
  {
    id: 'prestamo',
    icon: '🤝',
    title: 'Un amigo te pide dinero',
    weight: 0.8,
    cooldown: 40,
    condition: (s) => s.bankroll >= (200 + 100 * Math.max(0, s.career.maxLimitIndex)) * 5,
    amount: (s) => 200 + 100 * Math.max(0, s.career.maxLimitIndex),
    text: (_s, a) => `Un amigo lo está pasando mal y te pide ${eur(a)} prestados. Promete devolvértelos pronto.`,
    options: (s, a) => [
      {
        ...cost('Prestárselos', a, s),
        resolve: (st, rng, amt) =>
          rng.next() < 0.55
            ? { state: with_(st, { moral: clamp100(st.moral + 4) }), message: 'Te lo devuelve al mes, con un abrazo.', kind: 'good' }
            : { state: with_(st, { bankroll: st.bankroll - amt, moral: clamp100(st.moral - 4) }), message: `Nunca vuelves a ver esos ${eur(amt)}.`, kind: 'bad' },
      },
      {
        label: 'Decirle que no',
        resolve: (st) => ({ state: with_(st, { moral: clamp100(st.moral - 2) }), message: 'Se queda un poco frío contigo.', kind: 'info' }),
      },
    ],
  },
  {
    id: 'ordenador',
    icon: '💥',
    title: 'Se te rompe el ordenador',
    weight: 0.8,
    cooldown: 40,
    condition: (s) => s.setup.pc >= 1,
    amount: (s) => round10(C.UPGRADES.pc[s.setup.pc].price * 0.25),
    text: (s, a) => `Tu ${C.UPGRADES.pc[s.setup.pc].name} no arranca. Repararlo cuesta ${eur(a)}.`,
    options: (s, a) => [
      {
        ...cost('Repararlo', a, s),
        resolve: (st, _r, amt) => ({ state: with_(st, { bankroll: st.bankroll - amt }), message: 'Como nuevo.', kind: 'info' }),
      },
      {
        label: 'Volver a tu equipo anterior',
        hint: '−1 nivel de ordenador',
        resolve: (st) => ({
          state: with_(st, { setup: { ...st.setup, pc: st.setup.pc - 1 } }),
          message: `Rescatas el ${C.UPGRADES.pc[st.setup.pc - 1].name} del armario.`,
          kind: 'bad',
        }),
      },
    ],
  },
  {
    id: 'troll',
    icon: '👾',
    title: 'Un troll en el chat',
    weight: 1,
    cooldown: 15,
    condition: (s) => s.followers >= 500,
    amount: () => 0,
    text: () => 'Un troll lleva todo el directo diciendo que eres un fish con suerte. El chat está pendiente de ti.',
    options: () => [
      {
        label: 'Ignorarlo',
        resolve: (st) => ({ state: with_(st, { tilt: clamp100(st.tilt - 2) }), message: 'Lo baneas y sigues a lo tuyo.', kind: 'info' }),
      },
      {
        label: 'Contestarle en directo',
        hint: 'Puede salir bien… o no',
        resolve: (st, rng) =>
          rng.next() < 0.5
            ? { state: with_(st, { followers: Math.round(st.followers * 1.06) }), message: 'Tu respuesta se hace viral. ¡Más seguidores!', kind: 'good' }
            : {
                state: with_(st, { followers: Math.round(st.followers * 0.97), tilt: clamp100(st.tilt + 10) }),
                message: 'Pierdes los nervios en directo. Mal día.',
                kind: 'bad',
              },
      },
    ],
  },
  {
    id: 'gimnasio',
    icon: '🏋️',
    title: 'Ponte en forma',
    weight: 0.8,
    cooldown: 30,
    condition: (s) => !s.perks.includes('gimnasio') && s.week >= 6 && s.bankroll >= C.PERKS.gimnasio.monthly * 30,
    amount: () => C.PERKS.gimnasio.monthly,
    text: (_s, a) =>
      `Tu espalda y tu cabeza te piden moverte. El gimnasio de tu barrio cuesta ${eur(a)} al mes y te daría +${C.PERKS.gimnasio.energyRecovery} de energía por semana.`,
    options: () => [
      {
        label: 'Apuntarte',
        hint: `+${C.PERKS.gimnasio.energyRecovery} energía/semana`,
        resolve: (st) => ({ state: with_(st, { perks: [...st.perks, 'gimnasio'], moral: clamp100(st.moral + 3) }), message: '¡Te apuntas al gimnasio!', kind: 'good' }),
      },
      decline('Mañana empiezas. O pasado.'),
    ],
  },
  {
    id: 'meditacion',
    icon: '🧘',
    title: 'Descubres la meditación',
    weight: 1,
    cooldown: 30,
    condition: (s) => s.tilt > 20 || s.skills.mental < 50,
    amount: () => 0,
    text: () => 'Un reg te recomienda meditar 10 minutos antes de cada sesión. Dice que le cambió la vida.',
    options: () => [
      {
        label: 'Probarlo',
        hint: '+Mental, −tilt',
        resolve: (st) => ({
          state: with_(st, {
            skills: applySkillDelta(st.skills, { mental: diminishing(st.skills.mental, 3) }),
            tilt: clamp100(st.tilt - 10),
          }),
          message: 'Respiras hondo. El próximo bad beat dolerá menos.',
          kind: 'good',
        }),
      },
      decline('No es para ti.'),
    ],
  },
  {
    id: 'fiesta',
    icon: '🎉',
    title: 'Fiesta el sábado',
    weight: 1.2,
    cooldown: 8,
    condition: () => true,
    amount: () => 0,
    text: () => 'Tus amigos te invitan a una fiesta el sábado. Hace meses que no los ves.',
    options: () => [
      {
        label: 'Ir a la fiesta',
        hint: '+moral, −energía',
        resolve: (st) => ({
          state: with_(st, { moral: clamp100(st.moral + 8), energy: clamp100(st.energy - 15), tilt: clamp100(st.tilt - 10) }),
          message: 'Gran noche. Hasta te olvidas del último cooler.',
          kind: 'good',
        }),
      },
      {
        label: 'Quedarte grindando',
        resolve: (st) => ({ state: with_(st, { moral: clamp100(st.moral - 3) }), message: 'Las mesas no se juegan solas…', kind: 'info' }),
      },
    ],
  },
  {
    id: 'notas',
    icon: '📒',
    title: 'Intercambio de notas',
    weight: 0.8,
    cooldown: 30,
    condition: (s) => s.career.hands >= 20_000,
    amount: () => 0,
    text: () => 'Un reg de tu límite te propone intercambiar las notas que tenéis sobre los rivales.',
    options: () => [
      {
        label: 'Aceptar',
        hint: '+Lectura',
        resolve: (st) => ({
          state: with_(st, { skills: applySkillDelta(st.skills, { lectura: diminishing(st.skills.lectura, 3) }) }),
          message: 'Ahora sabes que el de la mesa 3 nunca farolea en el river.',
          kind: 'good',
        }),
      },
      decline('Tus notas son tuyas.'),
    ],
  },
  {
    id: 'hacienda',
    icon: '🧾',
    title: 'Carta de Hacienda',
    weight: 1,
    cooldown: 52,
    condition: (s) => s.career.netEur >= 3000 && s.bankroll >= 1000,
    amount: (s) => round10(s.bankroll * 0.08),
    text: (_s, a) => `Te toca declarar tus ganancias del póker. Te salen ${eur(a)} a pagar.`,
    options: (_s, a) => [
      {
        label: `Pagar (${eur(a)})`,
        resolve: (st, _r, amt) => ({ state: with_(st, { bankroll: st.bankroll - amt }), message: 'Pagas y duermes tranquilo.', kind: 'info' }),
      },
      {
        label: `Contratar un asesor (${eur(a * 0.6 + 300)})`,
        hint: 'Paga menos',
        resolve: (st, _r, amt) => ({
          state: with_(st, { bankroll: st.bankroll - (amt * 0.6 + 300) }),
          message: 'El asesor encuentra unas cuantas deducciones.',
          kind: 'info',
        }),
      },
    ],
  },
  {
    id: 'abuela',
    icon: '🎁',
    title: 'Regalo de cumpleaños',
    weight: 0.6,
    cooldown: 52,
    condition: () => true,
    amount: (_s, rng) => round10(100 + rng.next() * 200),
    text: (_s, a) => `Tu abuela te manda ${eur(a)} por tu cumpleaños: «para tus cartitas».`,
    options: () => [
      {
        label: '¡Gracias, abuela!',
        resolve: (st, _r, amt) => ({ state: with_(st, { bankroll: st.bankroll + amt, moral: clamp100(st.moral + 3) }), message: 'Qué detalle.', kind: 'good' }),
      },
    ],
  },
  {
    id: 'reto',
    icon: '⚔️',
    title: 'Un pro te reta a heads-up',
    weight: 0.7,
    cooldown: 40,
    condition: (s) =>
      s.career.maxLimitIndex >= 5 &&
      s.followers >= 2000 &&
      s.bankroll >= buyinEur(C.LIMITS[s.career.maxLimitIndex].id) * 50,
    amount: (s) => round10(buyinEur(C.LIMITS[s.career.maxLimitIndex].id) * 10),
    text: (_s, a) => `Un pro conocido te reta a un heads-up retransmitido por ${eur(a)}. Si ganas, todo el mundo lo verá.`,
    options: (s, a) => [
      {
        ...cost('Aceptar el reto', a, s),
        hint: 'Gana el que sabe más… casi siempre',
        resolve: (st, rng, amt) => {
          const skill = (st.skills.preflop + st.skills.postflop + st.skills.lectura) / 3;
          const p = Math.max(0.2, Math.min(0.75, 0.45 + (skill - 70) / 100));
          return rng.next() < p
            ? {
                state: with_(st, { bankroll: st.bankroll + amt, followers: Math.round(st.followers * 1.1), moral: clamp100(st.moral + 10) }),
                message: `¡Ganas el heads-up y ${eur(amt)}! El clip da la vuelta al mundo.`,
                kind: 'good',
              }
            : {
                state: with_(st, { bankroll: st.bankroll - amt, followers: Math.round(st.followers * 1.02), tilt: clamp100(st.tilt + 12) }),
                message: 'Pierdes, pero el directo bate récords de audiencia.',
                kind: 'bad',
              };
        },
      },
      decline('Hoy no.'),
    ],
  },
  {
    id: 'espalda',
    icon: '🩹',
    title: 'Te duele la espalda',
    weight: 1,
    cooldown: 20,
    condition: (s) => s.setup.silla <= 1 && s.week >= 15 && s.bankroll >= 600,
    amount: () => 120,
    text: () => 'Tantas horas sentado te están pasando factura. ¿Vas al fisio?',
    options: (s, a) => [
      {
        ...cost('Ir al fisio', a, s),
        resolve: (st, _r, amt) => ({ state: with_(st, { bankroll: st.bankroll - amt, energy: clamp100(st.energy + 10) }), message: 'Sales nuevo.', kind: 'good' }),
      },
      {
        label: 'Aguantar',
        hint: '−energía, −moral',
        resolve: (st) => ({ state: with_(st, { energy: clamp100(st.energy - 10), moral: clamp100(st.moral - 5) }), message: 'Ay.', kind: 'bad' }),
      },
    ],
  },
];

/** Ofertas especiales: no salen al azar sino cuando cumples los requisitos */
export const SPECIAL_EVENTS: GameEventDef[] = [
  {
    id: 'patrocinio',
    icon: '♠️',
    title: `Oferta de patrocinio de ${C.ROOM_NAME}`,
    weight: 0,
    cooldown: 0,
    condition: sponsorEligible,
    amount: (s) => sponsorSalaryFor(s.followers),
    text: (_s, a) =>
      `${C.ROOM_NAME} quiere que seas su embajador: ${eur(a)} al mes durante ${C.ROOM_SPONSOR_MONTHS} meses y pagas un ${Math.round(
        (1 - C.ROOM_SPONSOR_RAKE_MULT) * 100,
      )} % menos de rake. A cambio, ${C.ROOM_SPONSOR_HOURS_PER_MONTH} h de directo al mes. Si no cumples dos meses, te rescinden el contrato.`,
    options: () => [
      {
        label: 'Firmar el contrato',
        resolve: (st, _r, amt) => ({ state: acceptSponsor(st, amt), message: `¡Ahora eres embajador de ${C.ROOM_NAME}!`, kind: 'good' }),
      },
      decline('Prefieres ser libre.'),
    ],
  },
  {
    id: 'backer',
    icon: '💼',
    title: 'Un backer quiere bancarte',
    weight: 0,
    cooldown: 0,
    condition: stakingEligible,
    amount: (s) => C.LIMITS.findIndex((l) => l.id === stakingOfferLimit(s)),
    text: (_s, a) => {
      const lim = C.LIMITS[a];
      return `Un inversor ha visto tus resultados y te ofrece ${C.STAKING_BUYINS} buy-ins para jugar ${lim.id} (${eur(
        buyinEur(lim.id) * C.STAKING_BUYINS,
      )}). Los beneficios se reparten al ${Math.round(C.STAKING_PLAYER_SHARE * 100)} % cada mes, pero si pierdes acumulas makeup: hay que recuperarlo antes de volver a cobrar.`;
    },
    options: () => [
      {
        label: 'Aceptar el acuerdo',
        resolve: (st, _r, idx) => ({
          state: acceptStaking(st, C.LIMITS[idx].id),
          message: `¡Trato hecho! Cuando juegues ${C.LIMITS[idx].id} usarás el dinero del backer.`,
          kind: 'good',
        }),
      },
      decline('Prefieres jugar con tu dinero.'),
    ],
  },
];

const ALL = [...EVENTS, ...SPECIAL_EVENTS];

export function getEvent(id: string): GameEventDef | undefined {
  return ALL.find((e) => e.id === id);
}

/**
 * Decide si sale un evento al terminar la semana. Muta `s` (historial y ofertas).
 * Prioridad: oferta de patrocinio, oferta de backer y, si no, un evento al azar.
 */
export function rollEvent(s: GameState, rng: Rng): PendingEvent | null {
  // En la semana final no sale nada: primero se muestra la puntuación. En modo libre vuelven los eventos.
  if (s.week < C.EVENT_GRACE_WEEKS || s.pendingEvent || (s.finished && !s.freePlay)) return null;
  const make = (def: GameEventDef): PendingEvent => {
    s.eventHistory = { ...s.eventHistory, [def.id]: s.week };
    return { id: def.id, week: s.week, amount: def.amount(s, rng) };
  };
  if (sponsorEligible(s)) {
    s.sponsor = { ...s.sponsor, lastOfferWeek: s.week };
    return make(SPECIAL_EVENTS[0]);
  }
  if (stakingEligible(s) && rng.next() < 0.25) {
    s.staking = { ...s.staking, lastOfferWeek: s.week };
    return make(SPECIAL_EVENTS[1]);
  }
  if (rng.next() >= C.EVENT_CHANCE) return null;
  const candidates = EVENTS.filter(
    (e) => e.condition(s) && s.week - (s.eventHistory[e.id] ?? -999) >= e.cooldown,
  );
  if (!candidates.length) return null;
  const total = candidates.reduce((a, e) => a + e.weight, 0);
  let r = rng.next() * total;
  for (const e of candidates) {
    r -= e.weight;
    if (r <= 0) return make(e);
  }
  return make(candidates[candidates.length - 1]);
}

export function pendingOptions(s: GameState): EventOption[] {
  const p = s.pendingEvent;
  if (!p) return [];
  const def = getEvent(p.id);
  return def ? def.options(s, p.amount) : [];
}

/** Aplica la opción elegida del evento pendiente. */
export function resolveEvent(state: GameState, optionIndex: number): EventOutcome {
  const p = state.pendingEvent;
  if (!p) throw new Error('No hay ningún evento pendiente.');
  const def = getEvent(p.id);
  const base = { ...state, pendingEvent: null };
  if (!def) return { state: base, message: '', kind: 'info' };
  const opt = def.options(state, p.amount)[optionIndex];
  if (!opt) throw new Error('Opción no válida.');
  if (opt.disabled) throw new Error(opt.disabled);
  const rng = new Rng(state.rng);
  const out = opt.resolve(base, rng, p.amount);
  return { ...out, state: { ...out.state, rng: rng.state, pendingEvent: null } };
}
