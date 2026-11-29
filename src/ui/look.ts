/**
 * Apariencia del personaje: paletas de pelo, piel y sudadera, peinados (de frente y
 * de espaldas), retrato para la creación de personaje y mascotas.
 * Mismas reglas que sprites.ts: luz desde arriba a la izquierda, rampas con cambio de
 * tono y contorno del tono más oscuro de cada material. ',' = hueco interior sin contorno.
 */
import type { HairStyle, PetId } from '../game/config';
import type { Appearance } from '../game/types';
import { type Ctx, type Outline, type Sprite, shadow, sprite } from './pixel';
import { CAT_SIT, CAT_SLEEP, CAT_TAIL_UP, HEAD_BACK } from './sprites';

type Ramp = { d: string; m: string; l: string; h: string };

export const HAIR_PALETTES: { name: string; ramp: Ramp; out: string }[] = [
  { name: 'Castaño', ramp: { d: '#3a1f2a', m: '#5e3428', l: '#83502e', h: '#a8703a' }, out: '#1f0f17' },
  { name: 'Negro', ramp: { d: '#14111c', m: '#262232', l: '#3a3448', h: '#56506a' }, out: '#08060c' },
  { name: 'Rubio', ramp: { d: '#8a5a2a', m: '#c8913e', l: '#e8bd5e', h: '#f8e094' }, out: '#4a2c14' },
  { name: 'Pelirrojo', ramp: { d: '#6a2418', m: '#a8401e', l: '#d86a2a', h: '#f09a4a' }, out: '#36100a' },
  { name: 'Canoso', ramp: { d: '#5a5868', m: '#8e8c9a', l: '#bab8c4', h: '#e4e2ea' }, out: '#2a2834' },
  { name: 'Rosa', ramp: { d: '#7a2a5a', m: '#c0508a', l: '#e47aac', h: '#f8b0d0' }, out: '#3c102c' },
];

export const SKIN_PALETTES: { s: string; S: string; out: string }[] = [
  { s: '#fcd9bd', S: '#d9a088', out: '#7a3e36' },
  { s: '#f2b98e', S: '#c98068', out: '#6a2e2e' },
  { s: '#d89868', S: '#a8664a', out: '#5a2a22' },
  { s: '#a86a44', S: '#7c4630', out: '#3e1c16' },
  { s: '#6e4430', S: '#4c2c20', out: '#24100c' },
];

export const HOODIE_PALETTES: { name: string; ramp: Ramp; out: string }[] = [
  { name: 'Azul', ramp: { d: '#262c66', m: '#3a4f9a', l: '#5577c0', h: '#86a8de' }, out: '#141436' },
  { name: 'Rojo', ramp: { d: '#5e1a22', m: '#93302e', l: '#c5503c', h: '#e88a64' }, out: '#2e0c12' },
  { name: 'Verde', ramp: { d: '#1e3a2a', m: '#2f6a3a', l: '#4f9a48', h: '#8cc870' }, out: '#0e1e16' },
  { name: 'Mostaza', ramp: { d: '#6a4a16', m: '#a87a22', l: '#d8a83a', h: '#f2d270' }, out: '#33220a' },
  { name: 'Morado', ramp: { d: '#2e1e4e', m: '#4f3484', l: '#7a56b8', h: '#aa8ae0' }, out: '#170e2a' },
  { name: 'Gris', ramp: { d: '#2e2e38', m: '#4e4e5c', l: '#747484', h: '#a4a4b4' }, out: '#16161c' },
  { name: 'Rosa', ramp: { d: '#6a2048', m: '#a83a6e', l: '#d8669a', h: '#f4a2c4' }, out: '#340e24' },
  { name: 'Crema', ramp: { d: '#8a7458', m: '#c4ac84', l: '#e6d4ae', h: '#fbf0d6' }, out: '#4a3a28' },
];

const pick = <T>(xs: T[], i: number) => xs[((i % xs.length) + xs.length) % xs.length];

/** Paletas listas para dibujar a partir de la apariencia elegida */
export function lookColors(look: Appearance) {
  const hair = pick(HAIR_PALETTES, look.hairColor);
  const skin = pick(SKIN_PALETTES, look.skin);
  const hood = pick(HOODIE_PALETTES, look.hoodie);
  // El rapado apenas brilla: sube un tono la rampa
  const hr = look.hair === 'rapado' ? { d: hair.ramp.d, m: hair.ramp.d, l: hair.ramp.m, h: hair.ramp.m } : hair.ramp;
  return {
    head: { ...hr, s: skin.s, S: skin.S, r: '#c55a3c' },
    headOut: { s: skin.out, S: skin.out, '*': hair.out } as Outline,
    skin: { s: skin.s, S: skin.S },
    skinOut: skin.out,
    hood: hood.ramp,
    hoodShade: { d: hood.out, m: hood.ramp.d, l: hood.ramp.m },
    hoodOut: hood.out,
    face: { ...hr, s: skin.s, S: skin.S, e: '#1c1018', p: '#f0928a', M: '#a84a4a', w: '#f6ead0' },
    faceOut: { s: skin.out, S: skin.out, p: skin.out, e: skin.out, M: skin.out, '*': hair.out } as Outline,
  };
}

// ── Peinados de espaldas (16 de ancho; los ojos del juego miran a la pantalla) ──

const BACK_LARGO: Sprite = [
  ...HEAD_BACK.slice(0, 7),
  'mmllmmmmmmmmdddd',
  'mmlmmmmmmmmmdddd',
  '.mlmmmmmmmmmddd.',
  '.mlmmmmmmmmmddd.',
  '.mlmmmdmmmmmddd.',
  '.mmlmmmmmmmmmdd.',
  '..mlmmmmmmmmdd..',
  '..mmmmmmmmmmdd..',
  '..mmmdmmmdmmdd..',
  '...mdmmdmmdmd...',
  '....d.d..d.d....',
];

const BACK_COLETA: Sprite = [
  ...HEAD_BACK.slice(0, 9),
  '.smmmmmrrmmmddS.',
  '..mmdmmllmmddd..',
  '...dmdmlmmddd...',
  '....dsmlmSSd....',
  '.....smlmSS.....',
  '......mlmd......',
  '......mmdd......',
  '.......md.......',
];

const BACK_RAPADO: Sprite = [
  '.....mmmmmm.....',
  '...mmllmmmmmm...',
  '..mllmmmmmmmmd..',
  '.mllmmmmmmmmmdd.',
  '.mlmmmmmmmmmmdd.',
  'mlmmmmmmmmmmmmdd',
  'mmmmmmmmmmmmmddd',
  'smmmmmmmmmmmdddS',
  'ssmmmmmmmmmmdddS',
  '.ssSmmmmmmmdSSS.',
  '..sssSSSSSSSSS..',
  '...ssSSSSSSSS...',
  '....sssSSSSS....',
  '.....sSSSSS.....',
];

const BACK_RIZADO: Sprite = [
  '..m.mmmm.mm.....',
  '.mlmlhhmlhlmm...',
  'mlhlhllhlllmmdm.',
  'mllhllllhlmlmmdd',
  'mlhllmllllmlmmdd',
  'mllmllmlmlmmmddd',
  'mlmmlmmmmmmmdddd',
  'mmmlmmmlmmmmdddd',
  'mmlmmmlmmmmddddd',
  '.mmmlmmmmmmdddd.',
  '.mmdmmdmmdmddd..',
  '..mdmdmddmdd....',
  '....sssSSSSS....',
  '.....sSSSSS.....',
];

export const HEAD_BACKS: Record<HairStyle, Sprite> = {
  corto: HEAD_BACK,
  largo: BACK_LARGO,
  coleta: BACK_COLETA,
  rapado: BACK_RAPADO,
  rizado: BACK_RIZADO,
};

// ── Retrato de frente (creación de personaje) ────────────────

/** Cara de frente (14×14) con orejas, ojos, coloretes y boca */
const FACE_FRONT: Sprite = [
  '...ssssssss...',
  '..ssssssssSS..',
  '.sssssssssSSS.',
  '.sssssssssSSS.',
  '.sssssssssSSS.',
  '.sssessssesSS.',
  'ssssessssesSSS',
  'ssspsssssspSSS',
  '.ssssssssssSS.',
  '.sssssMMssSSS.',
  '..ssssssssSS..',
  '...ssssssSS...',
  '.....sSSS.....',
  '.....sSSS.....',
];

/** Pelo de frente (16 de ancho, empieza 3 filas por encima de la cara y 1 columna a la izquierda) */
const FRONT_HAIR: Record<HairStyle, Sprite> = {
  corto: [
    '....mmmmmmm.....',
    '..mmlhhhlllmm...',
    '.mlhhlllllllmd..',
    '.mlhllllllllmdd.',
    'mllllllmmmmmmddd',
    'mllmmlmmmdmmmddd',
    'mlm,mm,mm,m,,ddd',
    'mm,,,,,,,,,,,,,d',
    'm...............',
  ],
  largo: [
    '....mmmmmmm.....',
    '..mmlhhhlllmm...',
    '.mlhhlllllllmd..',
    '.mlhllllllllmdd.',
    'mllllllmmmmmmddd',
    'mllmmmd,,dmmmddd',
    'mlmd,,,,,,,,dmdd',
    'mlm,,,,,,,,,,mdd',
    'mlm,,,,,,,,,,mdd',
    'mlm,,,,,,,,,,mdd',
    'mlm,,,,,,,,,,mdd',
    'mlm,,,,,,,,,,mdd',
    'mlmm,,,,,,,,mmdd',
    'mlmm,,,,,,,,mmdd',
    'mmmm,,,,,,,,mmdd',
    'mmm,,,,,,,,,,mdd',
    'mmd,,,,,,,,,,ddd',
    '.md..........dd.',
  ],
  coleta: [
    '....mmmmmmm.....',
    '..mmlhhhlllmm...',
    '.mlhhlllllllmd..',
    '.mlhllllllllmdd.',
    'mllllllmmmmmmddd',
    'mllmmlmmmdmmmddd',
    'mlmmd,,,,,,,mddd',
    'mm,,,,,,,,,,,,dd',
    '..............dm',
    '..............dm',
    '.............ddm',
    '..............d.',
  ],
  rapado: [
    '................',
    '................',
    '....mmmmmmmm....',
    '...mlmmmmmmdd...',
    '..mlmmmmmmmmdd..',
    '..mmmmmmmmmmdd..',
  ],
  rizado: [
    '..m.mmm.mmm.m...',
    '.mlmlhhmlhlmlm..',
    'mlhlhllhllllmdm.',
    'mlllhlllllhlmmdd',
    'mlhlllllllllmmdd',
    'mllmlmlmlmlmmddd',
    'mlm,m,,m,,m,mddd',
    'mlm,,,,,,,,,,mdd',
    'mm,,,,,,,,,,,,dd',
    '.m............d.',
  ],
};

/** Sudadera de frente (22×8) con cordones */
const TORSO_FRONT: Sprite = [
  '...mlhllm....lmmdd....',
  '..mlhllllm..mlmmmdd...',
  '.mlhlllllllwmlmmmmddd.',
  'mlhllllllllwmmmmmmmddd',
  'mllllllllllwmmmmmmmddd',
  'mlllllllllmmmmmmmmmddd',
  'mllllllllmmmmmmmmmmddd',
  'mlllllllmmmmmmmmmmmddd',
];

/**
 * Retrato del personaje de cintura para arriba (22×25 px) con la esquina superior
 * izquierda en (x, y).
 */
export function drawPortrait(ctx: Ctx, look: Appearance, x: number, y: number) {
  const c = lookColors(look);
  const fx = x + 4;
  const fy = y + 4;
  // La coleta asoma por detrás de la cabeza
  sprite(ctx, TORSO_FRONT, x, fy + 12, { ...c.hood, w: '#f6ead0' }, c.hoodOut);
  sprite(ctx, FACE_FRONT, fx, fy, c.face, c.faceOut);
  sprite(ctx, FRONT_HAIR[look.hair], fx - 1, fy - 3, c.face, c.faceOut);
}

// ── Mascotas ─────────────────────────────────────────────────

/** Perro sentado en 3/4, orejas caídas (15×14) */
const DOG_SIT: Sprite = [
  '...mmmmm.......',
  '..mlhhllm......',
  '.dmllllllmd....',
  'ddmlkllklmdd...',
  'ddmllllllmdd...',
  'dd.lccnccldd...',
  '.d.mcccccmd....',
  '...mmcccmmd....',
  '..mmccmmmmd....',
  '.mlccmmmmmmd...',
  '.mlccmmmmmmd...',
  '.mlccmmmmmmdmd.',
  '.mlccmmmmmmddmd',
  '..cc.cc.mmmmmd.',
];

/** Perro dormido (16×8) */
const DOG_SLEEP: Sprite = [
  '..dd............',
  '.dmmd.mmmmmm....',
  'dmllmmlllmmmmd..',
  'mldllmllmmmdmmd.',
  'cnclmllmmmmmmmmd',
  '.ccmmmmmmmmmmmdd',
  '..llllllllmmmmd.',
  '...dddddddddd...',
];

const DOG_TAIL_UP: Sprite = ['.m', 'md', 'd.'];

const PET_PALS: Record<Exclude<PetId, 'ninguna'>, { pal: Record<string, string>; out: string; blink: string }> = {
  gato: {
    pal: { d: '#9a4430', m: '#d47a3a', l: '#eea055', h: '#ffd08a', c: '#fbe8c6', p: '#e88a90', n: '#d0606a', k: '#2a1630' },
    out: '#4e1f22',
    blink: '#9a4430',
  },
  gatonegro: {
    pal: { d: '#141220', m: '#2c2838', l: '#46405a', h: '#6a6280', c: '#e8e4f0', p: '#c07088', n: '#c07088', k: '#e8c840' },
    out: '#06050a',
    blink: '#141220',
  },
  perro: {
    pal: { d: '#6e4228', m: '#b07a48', l: '#d8a868', h: '#f0cc90', c: '#f6e6c8', p: '#e88a90', n: '#2a1630', k: '#2a1630' },
    out: '#3a2014',
    blink: '#6e4228',
  },
};

/** Dibuja la mascota sentada (o dormida) con la esquina superior izquierda en (x, y) */
export function drawPet(ctx: Ctx, pet: PetId, x: number, y: number, sleeping: boolean, t: number) {
  if (pet === 'ninguna') return;
  const { pal, out, blink } = PET_PALS[pet];
  const dog = pet === 'perro';
  if (sleeping) {
    shadow(ctx, x + 8, y + 14, 9, 2);
    sprite(ctx, dog ? DOG_SLEEP : CAT_SLEEP, x, y + 7, pal, out);
    return;
  }
  shadow(ctx, x + 8, y + 14, 8, 2);
  // El perro mueve la cola a menudo; el gato la levanta de vez en cuando
  const tailUp = dog ? Math.floor(t / 250) % 2 === 0 : Math.floor(t / 700) % 3 === 0;
  if (tailUp) sprite(ctx, dog ? DOG_TAIL_UP : CAT_TAIL_UP, x + 13, y + 8, pal, out);
  const closed = t % 4200 < 160;
  sprite(ctx, dog ? DOG_SIT : CAT_SIT, x, y, closed ? { ...pal, k: blink } : pal, out);
}
