/**
 * Sprites originales del juego (estilo acogedor 3/4).
 * Cada carácter es un color de la paleta; '.' es transparente.
 * El contorno se añade automáticamente al dibujar (ver pixel.ts).
 */
import { P, type Sprite } from './pixel';

/** Cabeza del jugador vista de espaldas (16×13) */
export const HEAD_BACK: Sprite = [
  '....hHHHHHHh....',
  '..hHHHHLLHHHHh..',
  '.hHHHLLLLLLHHHh.',
  '.HHHLLLHHHLLHHH.',
  'hHHHHHHHHHHHHHHh',
  'hHHHHHHHHHHHHHHh',
  'SHHHHHHHHHHHHHHS',
  'SsHHHHHHHHHHHHsS',
  '.hHHHHHHHHHHHHh.',
  '.hhHHHHHHHHHHhh.',
  '..hhHHHHHHHHhh..',
  '....hhsSSshh....',
  '.....sSSSSs.....',
];

export const HEAD_PAL = { h: P.h0, H: P.h1, L: P.h2, S: P.s1, s: P.s0 };

/** Hombros con sudadera y capucha (26×7) */
export const SHOULDERS: Sprite = [
  '.......lLLLLLLLLLLl.......',
  '....bBBBBBBBBBBBBBBBBb....',
  '..bBBBBBBBBBBBBBBBBBBBBb..',
  '.bBBBBBBBBBBBBBBBBBBBBBBb.',
  'bBBBBBBBBBBBBBBBBBBBBBBBBb',
  'bBBBBBBBBBBBBBBBBBBBBBBBBb',
  'bBBBBBBBBBBBBBBBBBBBBBBBBb',
];

export const BODY_PAL = { b: P.b1, B: P.b2, l: P.b2, L: P.b3 };

/** Cara del jugador durmiendo boca arriba (14×10) */
export const FACE_SLEEP: Sprite = [
  '...hhHHHHhh...',
  '..hHHLLLLHHh..',
  '.hHHHHHHHHHHh.',
  '.HHSSSSSSSSHH.',
  'hHSSSSSSSSSSHh',
  'hSSeeSSSSeeSSh',
  '.SSSSSSSSSSSS.',
  '.SpSSSSSSSSpS.',
  '..SSSSmmSSSS..',
  '...SSSSSSSS...',
];

export const FACE_PAL = { h: P.h0, H: P.h1, L: P.h2, S: P.s2, e: P.h0, p: '#f0a08a', m: P.s0 };

/** Gato atigrado sentado, de frente (13×12) */
export const CAT_SIT: Sprite = [
  '..o.......o..',
  '..oo.....oo..',
  '..ooooooooo..',
  '.ooOoOoOoOoo.',
  '.ooeeoooeeoo.',
  '.oooooooooo..',
  '..oowwpwwoo..',
  '..ooowwwooo..',
  '.ooooooooooo.',
  '.oOoooooooOo.',
  '.ooooooooooo.',
  '.ow.ow.wo.wo.',
];

/** Gato dormido hecho una bola (14×6) */
export const CAT_SLEEP: Sprite = [
  '...oooooooo...',
  '.ooOooOooOooo.',
  'oooooooooooooo',
  'ooooooooooowwo',
  'oOooooooooooOo',
  '.oooooooooooo.',
];

export const CAT_PAL = { o: '#e0904a', O: '#b0602c', e: P.h0, w: P.c2, p: '#e87b8a' };

/** Planta en maceta (12×11) */
export const PLANT_SMALL: Sprite = [
  '....g..G....',
  '..gGg.gGg...',
  '.gGLgGGLgg..',
  'gGGGGgGGGGg.',
  '.gGGLGGGGGg.',
  '..gGGgGGgg..',
  '...gg.gg....',
  '..rRRRRRRr..',
  '..rRRRRRRr..',
  '...rRRRRr...',
  '...rrrrrr...',
];

export const PLANT_PAL = { g: P.g1, G: P.g2, L: P.g3, r: P.r1, R: P.r2 };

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

/** Copa de trofeo (9×10) */
export const TROPHY: Sprite = [
  'yYYYYYYYy',
  'yYLYYYYYy',
  '.yYLYYYy.',
  '.yYYYYYy.',
  '..yYYYy..',
  '...yYy...',
  '....y....',
  '...yYy...',
  '..wwwww..',
  '..wwwww..',
];

export const TROPHY_PAL = { y: P.y0, Y: P.y1, L: P.y3, w: P.w1 };
