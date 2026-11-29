/**
 * Sprites originales del juego (estilo acogedor 3/4).
 * Cada carácter es un color de la paleta; '.' es transparente.
 *
 * Reglas comunes (guía pixel-art-sprites):
 *  - Luz siempre desde arriba a la izquierda: luces arriba/izquierda, sombras abajo/derecha
 *    (nada de "sombreado almohada" oscureciendo todos los bordes por igual).
 *  - Rampas con desplazamiento de tono: sombras hacia frío/morado, luces hacia amarillo.
 *  - Contorno de 1 px del tono más oscuro de cada material (contorno de color).
 */
import { P, type Outline, type Sprite } from './pixel';

// ── Jugador ──────────────────────────────────────────────────

/** Cabeza vista de espaldas (16×14): pelo con mechones, orejas y nuca */
export const HEAD_BACK: Sprite = [
  '.....mmmmmm.....',
  '...mmlhhhllmm...',
  '..mlhhhllllmmd..',
  '.mlhhllllllmmdd.',
  '.mlhlllllmmmmdd.',
  'mllllllmmmmmmmdd',
  'mlllmmmmmmmmmddd',
  'smllmmmmmmmmdddS',
  'ssmlmmmmmmmmdddS',
  '.smmmmmmmmmmddS.',
  '..mmdmmmdmmddd..',
  '...dmdmddmddd...',
  '....dssSSSSd....',
  '.....sSSSSS.....',
];

export const HAIR = { d: '#3a1f2a', m: '#5e3428', l: '#83502e', h: '#a8703a' };
export const SKIN = { s: '#f2b98e', S: '#c98068' };
export const HEAD_PAL = { ...HAIR, ...SKIN };
export const HEAD_OUT: Outline = { s: '#6a2e2e', S: '#6a2e2e', '*': '#1f0f17' };

/** Espalda con sudadera y capucha recogida (28×12) */
export const TORSO_BACK: Sprite = [
  '.........mlllllllm..........',
  '........mlhhhhhllmd.........',
  '.....mmmlhllllllmmdmmd......',
  '...mlllmllllllllmmdmmmdd....',
  '..mlhllllmlllllmmddmmmmdd...',
  '.mlhllllllmmmmmmddmmmmmmdd..',
  '.mlllllllllmmmmmmmmmmmmmddd.',
  'mllllllllllmmmmmmmmmmmmmmddd',
  'mlllllllllmmmmmmmmmmmmmmmddd',
  'mllllllllmmmmmmmmmmmmmmmmddd',
  'mlllllllmmmmmmmmmmmmmmmmmddd',
  'dmmmmmmmmmmmmmmmmmmmmmmmdddd',
];

export const HOODIE = { d: '#262c66', m: '#3a4f9a', l: '#5577c0', h: '#86a8de' };
export const HOODIE_OUT = '#141436';

/**
 * Antebrazo izquierdo (11×7) apoyado en la mesa: del codo (abajo, por fuera del
 * cuerpo) a la muñeca (arriba, junto al teclado). El derecho se dibuja reflejado.
 */
export const ARM: Sprite = [
  '........mlm',
  '......mllmd',
  '....mmllmd.',
  '..mmllmmd..',
  '.mllmmdd...',
  'mllmdd.....',
  'mmdd.......',
];

/** Brazo derecho: misma forma, en sombra (la luz viene de la izquierda) */
export const ARM_SHADE_PAL = { d: '#1c2052', m: HOODIE.d, l: HOODIE.m };

/** Mano vista desde atrás (4×3) */
export const HAND: Sprite = ['ss.', 'sSS'];

/** Cara del jugador durmiendo boca arriba (14×10) */
export const FACE_SLEEP: Sprite = [
  '...mmllllmm...',
  '..mlhhllllmd..',
  '.mlhlllllmmmd.',
  '.mlssssssssmd.',
  'mlssssssssssSd',
  'msseessssseeSd',
  '.ssssssssssSS.',
  '.spssssssspSS.',
  '..sssssSSSSS..',
  '...ssSSSSSS...',
];

export const FACE_PAL = { ...HAIR, ...SKIN, e: '#5a2a30', p: '#f0928a' };
export const FACE_OUT: Outline = { s: '#6a2e2e', S: '#6a2e2e', p: '#6a2e2e', e: '#6a2e2e', '*': '#1f0f17' };

// ── Gato ─────────────────────────────────────────────────────

/** Gato atigrado sentado en 3/4, cola enroscada a la derecha (15×14) */
export const CAT_SIT: Sprite = [
  '.m.....m.......',
  '.mm...mm.......',
  '.mpmmmpm.......',
  'mhhllmmmm......',
  'mhlllllmmd.....',
  'mlkllkmmmd.....',
  'mllcncmmmd.....',
  '.mlcccmmd......',
  '..mllmmmmd.....',
  '.mlccmmdmmd....',
  '.mlccmmmdmmd...',
  '.mlccmmmmdmd.dm',
  '.mlccmmmmmmd.dm',
  '..cc.cc.mmmmmmd',
];

/** Punta de la cola levantada (2×3), alterna con la cola en reposo */
export const CAT_TAIL_UP: Sprite = ['.m', 'dm', 'd.'];

/** Gato dormido hecho una rosca, cola rodeando el cuerpo (16×8) */
export const CAT_SLEEP: Sprite = [
  '.m.m............',
  '.mmmm.mmmmmm....',
  'mllllmlllmmmmd..',
  'mldllmlldmmdmmd.',
  'mlcclmllmmmdmmmd',
  '.mccmmmmmmmmmmdd',
  '..lllllllllmmmd.',
  '...dddddddddd...',
];

export const CAT_PAL = {
  d: '#9a4430',
  m: '#d47a3a',
  l: '#eea055',
  h: '#ffd08a',
  c: '#fbe8c6',
  p: '#e88a90',
  n: '#d0606a',
  k: '#2a1630',
};
export const CAT_OUT = '#4e1f22';

// ── Decoración ───────────────────────────────────────────────

/** Planta en maceta de barro (12×12) */
export const PLANT_SMALL: Sprite = [
  '.....l......',
  '..l.lhl.l...',
  '.lhlmhllhl..',
  'lhllmlmlllm.',
  '.mllmdmlmmmd',
  'mlmmdmmdmmd.',
  '.mmd.mmd.dd.',
  '.pppppppppq.',
  '..rRRRRRRq..',
  '..rRRRRRRq..',
  '...rRRRRq...',
  '...qqqqqq...',
];

export const PLANT_PAL = {
  d: '#2c5a3a',
  m: '#4a8a3e',
  l: '#7cb84e',
  h: '#b8de70',
  p: '#f0a874',
  r: '#e08a58',
  R: '#b85a36',
  q: '#7a3428',
};
export const PLANT_OUT: Outline = { p: '#4a1c18', r: '#4a1c18', R: '#4a1c18', q: '#4a1c18', '*': '#173022' };

/** Pica (7×8) para pósteres y logos de la sala ficticia */
export const SPADE: Sprite = [
  '...x...',
  '..xxx..',
  '.xxxxx.',
  'xxxxxxx',
  'xxxxxxx',
  'xx.x.xx',
  '...x...',
  '..xxx..',
];

/** Copa de trofeo (9×10), brillo a la izquierda y peana de madera */
export const TROPHY: Sprite = [
  'hLLYYYYyd',
  'hLYYYYYyd',
  '.LLYYYyd.',
  '.LYYYyyd.',
  '..LYYyd..',
  '...Yyd...',
  '....y....',
  '...LYy...',
  '..wwwwW..',
  '..wwwWW..',
];

export const TROPHY_PAL = { h: P.y3, L: P.y2, Y: P.y1, y: P.y0, d: '#6e3e1a', w: P.w2, W: P.w1 };
export const TROPHY_OUT: Outline = { w: P.w0, W: P.w0, '*': '#4a2a10' };
