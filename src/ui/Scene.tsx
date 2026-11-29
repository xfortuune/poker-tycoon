import { useEffect, useRef } from 'react';
import type { HomeId } from '../game/config';
import type { Setup, StreamGear } from '../game/types';
import { block, box, type Ctx, dither, ellipse, lcg, lighting, P, px, shadow, sprite } from './pixel';
import {
  ARM,
  ARM_SHADE_PAL,
  CAT_OUT,
  CAT_PAL,
  CAT_SIT,
  CAT_SLEEP,
  CAT_TAIL_UP,
  FACE_OUT,
  FACE_PAL,
  FACE_SLEEP,
  HAND,
  HEAD_BACK,
  HEAD_OUT,
  HEAD_PAL,
  HOODIE,
  HOODIE_OUT,
  PLANT_OUT,
  PLANT_PAL,
  PLANT_SMALL,
  SKIN,
  SPADE,
  TORSO_BACK,
  TROPHY,
  TROPHY_OUT,
  TROPHY_PAL,
} from './sprites';

export const SCENE_W = 320;
export const SCENE_H = 180;

/** Posición de la cabeza del personaje, en % del escenario (para bocadillos) */
export const HEAD_POS = { x: (160 / SCENE_W) * 100, y: (50 / SCENE_H) * 100 };

type Activity = 'idle' | 'play' | 'stream' | 'study' | 'rest' | 'coach';

interface Props {
  activity: Activity;
  tables: number;
  home: HomeId;
  setup: Setup;
  gear: StreamGear;
  schoolOpen: boolean;
}

const W = SCENE_W;
const H = SCENE_H;
/** Altura de la pared (el suelo empieza aquí) */
const FLOOR_Y = 63;
const CX = 160;

// ── Elementos comunes ─────────────────────────────────────────

function baseboard(ctx: Ctx, color: string, light: string) {
  px(ctx, P.out, 0, FLOOR_Y - 6, W, 1);
  px(ctx, color, 0, FLOOR_Y - 5, W, 5);
  px(ctx, light, 0, FLOOR_Y - 5, W, 1);
  px(ctx, P.out, 0, FLOOR_Y, W, 1);
}

function planks(ctx: Ctx, base: string, light: string, dark: string, seed: number) {
  px(ctx, base, 0, FLOOR_Y + 1, W, H - FLOOR_Y);
  const rnd = lcg(seed);
  for (let y = FLOOR_Y + 1, row = 0; y < H; y += 7, row++) {
    px(ctx, dark, 0, y + 6, W, 1);
    px(ctx, light, 0, y, W, 1);
    const off = (row * 23) % 40;
    for (let x = off; x < W; x += 40 + Math.floor(rnd() * 12)) px(ctx, dark, x, y, 1, 6);
    for (let i = 0; i < 6; i++) px(ctx, dark, Math.floor(rnd() * W), y + 2 + Math.floor(rnd() * 3), 2 + Math.floor(rnd() * 3), 1);
  }
  // Sombra junto a la pared
  ctx.fillStyle = 'rgba(30, 15, 10, 0.25)';
  ctx.fillRect(0, FLOOR_Y + 1, W, 3);
}

function nightWindow(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, seed: number) {
  // Marco
  box(ctx, x, y, w, h, P.w2);
  px(ctx, P.w3, x + 1, y + 1, w - 2, 1);
  // Cristal con degradado nocturno
  const gx = x + 3;
  const gy = y + 3;
  const gw = w - 6;
  const gh = h - 6;
  px(ctx, P.b0, gx, gy, gw, gh);
  px(ctx, P.b1, gx, gy + Math.floor(gh * 0.55), gw, gh - Math.floor(gh * 0.55));
  dither(ctx, gx, gy + Math.floor(gh * 0.45), gw, 3, P.b1);
  const rnd = lcg(seed);
  for (let i = 0; i < Math.floor((gw * gh) / 70); i++) {
    const sx = gx + Math.floor(rnd() * gw);
    const sy = gy + Math.floor(rnd() * gh * 0.6);
    const tw = Math.sin(t / 500 + i * 1.9) > 0.5;
    px(ctx, tw ? P.y3 : P.b4, sx, sy, 1, 1);
  }
  // Luna
  ellipse(ctx, gx + gw - 8, gy + 6, 3, 3, P.y3);
  ellipse(ctx, gx + gw - 7, gy + 5, 2, 2, P.b0);
  // Colinas lejanas
  for (let i = 0; i < gw; i++) {
    const hh = 3 + Math.round(2 * Math.sin((i + seed) / 5));
    px(ctx, P.g0, gx + i, gy + gh - hh, 1, hh);
  }
  // Cruceta
  px(ctx, P.w2, x + Math.floor(w / 2) - 1, y + 2, 2, h - 4);
  px(ctx, P.w2, x + 2, y + Math.floor(h / 2) - 1, w - 4, 2);
  // Alféizar
  block(ctx, x - 2, y + h - 1, w + 4, 4, 2, { top: P.w4, topLight: P.w5, front: P.w2, frontDark: P.w1 });
}

function curtains(ctx: Ctx, x: number, y: number, h: number, w: number, c: string, dark: string) {
  for (const cx of [x - 5, x + w - 2]) {
    px(ctx, P.out, cx, y - 1, 7, h + 2);
    px(ctx, c, cx + 1, y, 5, h);
    px(ctx, dark, cx + 2, y, 1, h);
    px(ctx, dark, cx + 4, y + 2, 1, h - 2);
  }
  px(ctx, P.w1, x - 7, y - 2, w + 14, 2);
}

function skyline(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number, t: number, sky: string[]) {
  const band = Math.ceil(h / sky.length);
  sky.forEach((c, i) => px(ctx, c, x0, y0 + i * band, w, Math.min(band, h - i * band)));
  for (let i = 0; i < sky.length - 1; i++) dither(ctx, x0, y0 + (i + 1) * band - 1, w, 2, sky[i + 1], i);
  const rnd = lcg(seed);
  let x = x0;
  while (x < x0 + w) {
    const bw = 6 + Math.floor(rnd() * 10);
    const bh = Math.floor(h * (0.25 + rnd() * 0.5));
    const top = y0 + h - bh;
    const ww = Math.min(bw, x0 + w - x);
    const col = rnd() > 0.5 ? '#16182c' : '#1d2038';
    px(ctx, col, x, top, ww, bh);
    px(ctx, '#2a2d4a', x, top, ww, 1);
    for (let wy = top + 2; wy < y0 + h - 2; wy += 3) {
      for (let wx = x + 1; wx < x + ww - 1; wx += 2) {
        const r = rnd();
        if (r > 0.6) {
          const off = r > 0.985 && Math.sin(t / 900 + wx * 3 + wy) > 0.6;
          px(ctx, off ? col : r > 0.9 ? P.y3 : P.y2, wx, wy, 1, 1);
        }
      }
    }
    x += bw;
  }
}

function rugOval(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, c1: string, c2: string, c3: string) {
  ellipse(ctx, cx, cy + 1, rx + 1, ry + 1, 'rgba(30,15,10,0.25)');
  ellipse(ctx, cx, cy, rx + 1, ry + 1, P.out);
  ellipse(ctx, cx, cy, rx, ry, c1);
  ellipse(ctx, cx, cy, rx - 4, ry - 2, c2);
  ellipse(ctx, cx, cy, rx - 7, ry - 4, c1);
  ellipse(ctx, cx, cy, rx - 12, ry - 6, c3);
  ellipse(ctx, cx, cy, rx - 16, ry - 8, c1);
}

function rugRect(ctx: Ctx, x: number, y: number, w: number, h: number, c1: string, c2: string, c3: string) {
  px(ctx, 'rgba(30,15,10,0.25)', x + 1, y + 2, w, h);
  box(ctx, x, y, w, h, c1);
  px(ctx, c2, x + 3, y + 3, w - 6, h - 6);
  px(ctx, c1, x + 5, y + 5, w - 10, h - 10);
  for (let i = x + 8; i < x + w - 8; i += 8) {
    px(ctx, c3, i, y + 8, 3, 3);
    px(ctx, c3, i + 4, y + h - 11, 3, 3);
  }
  ellipse(ctx, x + w / 2, y + h / 2, Math.min(18, w / 4), Math.min(7, h / 4), c3);
  // Flecos
  for (let i = x + 2; i < x + w - 2; i += 3) {
    px(ctx, P.c1, i, y - 2, 1, 2);
    px(ctx, P.c1, i, y + h, 1, 2);
  }
}

function plant(ctx: Ctx, x: number, y: number) {
  shadow(ctx, x + 6, y + 11, 6, 2);
  sprite(ctx, PLANT_SMALL, x, y, PLANT_PAL, PLANT_OUT);
}

function bigPlant(ctx: Ctx, x: number, y: number) {
  shadow(ctx, x + 9, y + 30, 10, 3);
  // Hojas (de atrás adelante)
  const leaves: [number, number, number, number, string][] = [
    [x + 3, y + 6, 6, 4, P.g1],
    [x + 15, y + 4, 6, 4, P.g1],
    [x + 9, y + 1, 5, 4, P.g2],
    [x + 2, y + 13, 6, 4, P.g2],
    [x + 16, y + 12, 6, 4, P.g2],
    [x + 9, y + 9, 6, 5, P.g3],
  ];
  for (const [lx, ly, rx, ry, c] of leaves) {
    ellipse(ctx, lx, ly, rx + 1, ry + 1, P.out);
    ellipse(ctx, lx, ly, rx, ry, c);
    px(ctx, P.g4, lx - 1, ly - 1, 2, 1);
    px(ctx, P.g0, lx, ly - ry + 1, 1, ry * 2 - 1);
  }
  px(ctx, P.g0, x + 9, y + 12, 1, 8);
  block(ctx, x + 3, y + 19, 13, 11, 3, { top: P.w1, topLight: P.r2, front: P.r1, frontDark: P.r0 });
}

function floorLamp(ctx: Ctx, x: number, y: number, on: boolean) {
  shadow(ctx, x + 4, y + 2, 6, 2);
  px(ctx, P.out, x + 3, y - 52, 3, 54);
  px(ctx, P.k2, x + 4, y - 52, 1, 53);
  box(ctx, x, y - 1, 9, 3, P.k1);
  // Pantalla
  px(ctx, P.out, x - 4, y - 64, 17, 13);
  px(ctx, on ? P.y3 : P.c1, x - 3, y - 63, 15, 11);
  px(ctx, on ? P.y2 : P.c0, x - 3, y - 56, 15, 4);
  px(ctx, P.c2, x - 3, y - 63, 15, 1);
}

function bookshelf(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  block(ctx, x, y, w, h, 4, { top: P.w3, topLight: P.w4, front: P.w1, frontDark: P.w0 });
  const rnd = lcg(seed);
  const colors = [P.r1, P.b2, P.g2, P.y1, P.m1, P.c1, P.r2, P.b1];
  const shelfH = Math.floor((h - 7) / 3);
  for (let s = 0; s < 3; s++) {
    const sy = y + 5 + s * shelfH;
    px(ctx, P.w0, x + 2, sy, w - 4, shelfH - 1);
    let bx = x + 3;
    while (bx < x + w - 5) {
      const bw = 2 + Math.floor(rnd() * 3);
      const bh = shelfH - 3 - Math.floor(rnd() * 3);
      const c = colors[Math.floor(rnd() * colors.length)];
      if (rnd() > 0.15) {
        px(ctx, P.out, bx, sy + shelfH - 2 - bh, bw, bh);
        px(ctx, c, bx, sy + shelfH - 1 - bh, bw - 1, bh - 1);
        px(ctx, P.c1, bx, sy + shelfH - bh + 1, bw - 1, 1);
      }
      bx += bw;
    }
    px(ctx, P.w3, x + 1, sy + shelfH - 1, w - 2, 1);
  }
}

function frame(ctx: Ctx, x: number, y: number, w: number, h: number, inner: (ix: number, iy: number) => void) {
  box(ctx, x, y, w, h, P.y1);
  px(ctx, P.y2, x + 1, y + 1, w - 2, 1);
  inner(x + 2, y + 2);
}

function sofa(ctx: Ctx, x: number, y: number, w: number, main: string, light: string, dark: string) {
  // Respaldo contra la pared
  shadow(ctx, x + w / 2, y + 44, w / 2 + 2, 3);
  block(ctx, x + 4, y, w - 8, 18, 3, { top: light, topLight: P.c2, front: main, frontDark: dark });
  // Asiento
  block(ctx, x + 4, y + 17, w - 8, 22, 14, { top: light, topLight: P.c2, front: main, frontDark: dark });
  // Cojines
  const cw = Math.floor((w - 12) / 2);
  box(ctx, x + 6, y + 18, cw, 12, light, dark);
  box(ctx, x + 6 + cw, y + 18, cw, 12, light, dark);
  // Brazos
  block(ctx, x, y + 8, 7, 32, 4, { top: light, topLight: P.c2, front: main, frontDark: dark });
  block(ctx, x + w - 7, y + 8, 7, 32, 4, { top: light, topLight: P.c2, front: main, frontDark: dark });
  px(ctx, P.w0, x + 4, y + 39, 2, 3);
  px(ctx, P.w0, x + w - 6, y + 39, 2, 3);
}

// ── Viviendas ─────────────────────────────────────────────────

function drawHabitacion(ctx: Ctx, t: number) {
  // Papel pintado verde salvia con rayas y florecitas
  px(ctx, '#7f9a5a', 0, 0, W, FLOOR_Y);
  for (let x = 0; x < W; x += 12) px(ctx, '#738d50', x, 0, 5, FLOOR_Y);
  for (let y = 6; y < FLOOR_Y - 8; y += 12) {
    for (let x = (y / 6) % 2 ? 8 : 2; x < W; x += 12) {
      px(ctx, '#c8d49a', x, y, 1, 1);
      px(ctx, '#c8d49a', x - 1, y + 1, 3, 1);
      px(ctx, '#c8d49a', x, y + 2, 1, 1);
    }
  }
  px(ctx, P.w1, 0, 0, W, 2);
  baseboard(ctx, P.w2, P.w3);
  planks(ctx, P.w3, P.w4, P.w2, 3);

  // Ventana con cortinas
  nightWindow(ctx, 24, 6, 44, 28, t, 5);
  curtains(ctx, 24, 6, 32, 44, P.r2, P.r1);

  // Póster de la sala ficticia
  frame(ctx, 80, 6, 18, 22, (ix, iy) => {
    px(ctx, '#2c4a30', ix, iy, 14, 18);
    sprite(ctx, SPADE, ix + 3, iy + 3, { x: P.y2 }, null);
    px(ctx, P.y2, ix + 2, iy + 13, 10, 1);
    px(ctx, P.r2, ix + 3, iy + 15, 8, 1);
  });

  // Estantería
  bookshelf(ctx, 248, 4, 40, 60, 11);

  // Cama
  shadow(ctx, 41, 114, 36, 4);
  // Cabecero con postes torneados
  px(ctx, P.out, 8, 42, 66, 16);
  px(ctx, P.w3, 9, 43, 64, 14);
  px(ctx, P.w4, 9, 43, 64, 1);
  for (let i = 16; i < 68; i += 8) px(ctx, P.w2, i, 46, 3, 10);
  for (const bx of [4, 72]) {
    px(ctx, P.out, bx, 36, 7, 26);
    px(ctx, P.w2, bx + 1, 37, 5, 24);
    px(ctx, P.w4, bx + 1, 37, 1, 24);
    ellipse(ctx, bx + 3, 36, 3, 2, P.w3);
  }
  block(ctx, 8, 56, 66, 52, 44, { top: P.c2, topLight: P.white, front: P.w2, frontDark: P.w1 }); // colchón
  // Almohada
  box(ctx, 14, 58, 26, 10, P.white, P.c0);
  px(ctx, P.c1, 15, 66, 24, 1);
  // Edredón de patchwork
  const quilt = [P.r2, P.c1, P.g3, P.b3, P.y2, P.r3];
  px(ctx, P.out, 8, 70, 66, 31);
  for (let qy = 0; qy < 5; qy++) {
    for (let qx = 0; qx < 8; qx++) {
      const c = quilt[(qx + qy * 3) % quilt.length];
      px(ctx, c, 9 + qx * 8, 71 + qy * 6, 8, 6);
      px(ctx, 'rgba(255,255,255,0.25)', 9 + qx * 8, 71 + qy * 6, 8, 1);
    }
  }
  px(ctx, P.out, 8, 101, 66, 1);
  px(ctx, P.w0, 9, 108, 3, 4);
  px(ctx, P.w0, 70, 108, 3, 4);

  // Alfombra y lámpara de pie
  rugOval(ctx, 168, 138, 70, 20, P.r1, P.c1, P.y1);
  floorLamp(ctx, 298, 100, true);
  plant(ctx, 282, 140);
}

function drawPiso(ctx: Ctx, t: number) {
  // Papel crema con rombos y friso de madera
  px(ctx, '#e6cf9c', 0, 0, W, FLOOR_Y);
  for (let y = 4; y < 34; y += 8) for (let x = (y / 4) % 4 ? 0 : 4; x < W; x += 8) px(ctx, '#d8bd85', x, y, 2, 2);
  px(ctx, P.out, 0, 35, W, 1);
  px(ctx, P.w3, 0, 36, W, FLOOR_Y - 36);
  for (let x = 4; x < W; x += 24) box(ctx, x, 39, 20, 15, P.w3, P.w2);
  px(ctx, P.w4, 0, 36, W, 1);
  baseboard(ctx, P.w1, P.w2);
  planks(ctx, '#c79a62', '#dcb27a', '#a87b48', 7);

  // Ventanal con la ciudad al atardecer
  box(ctx, 12, 3, 74, 30, P.c2);
  skyline(ctx, 14, 5, 70, 26, 7, t, ['#3b2a5c', '#6b3a6b', '#b5546b', '#e88a5a']);
  px(ctx, P.c2, 48, 4, 2, 28);
  curtains(ctx, 12, 3, 34, 74, P.b2, P.b1);

  // Cuadros y estante
  frame(ctx, 228, 6, 20, 16, (ix, iy) => {
    px(ctx, P.b3, ix, iy, 16, 12);
    px(ctx, P.g2, ix, iy + 7, 16, 5);
    ellipse(ctx, ix + 11, iy + 3, 2, 2, P.y2);
  });
  frame(ctx, 252, 10, 14, 12, (ix, iy) => {
    px(ctx, P.r2, ix, iy, 10, 8);
    sprite(ctx, SPADE, ix + 2, iy, { x: P.c2 }, null);
  });
  block(ctx, 274, 22, 36, 4, 2, { top: P.w4, topLight: P.w5, front: P.w2, frontDark: P.w1 });
  plant(ctx, 278, 11);
  px(ctx, P.r1, 294, 16, 3, 6);
  px(ctx, P.b2, 297, 15, 3, 7);
  px(ctx, P.y1, 300, 17, 3, 5);

  // Sofá y mesa de centro
  sofa(ctx, 6, 40, 82, P.r1, P.r2, P.r0);
  shadow(ctx, 46, 120, 26, 3);
  block(ctx, 22, 100, 48, 18, 8, { top: P.w4, topLight: P.w5, front: P.w2, frontDark: P.w1 });
  box(ctx, 30, 102, 12, 4, P.b2);
  box(ctx, 52, 101, 5, 5, P.c2);

  rugRect(ctx, 96, 118, 140, 40, P.b2, P.c1, P.b1);
  bigPlant(ctx, 292, 94);
  floorLamp(ctx, 248, 104, true);
}

function drawEstudio(ctx: Ctx, t: number) {
  // Pared de troncos
  for (let y = 0; y < FLOOR_Y; y += 8) {
    px(ctx, P.w2, 0, y, W, 8);
    px(ctx, P.w3, 0, y + 1, W, 2);
    px(ctx, P.w1, 0, y + 7, W, 1);
    const rnd = lcg(y + 1);
    for (let i = 0; i < 5; i++) {
      const kx = Math.floor(rnd() * W);
      px(ctx, P.w1, kx, y + 3, 3, 2);
      px(ctx, P.w0, kx + 1, y + 4, 1, 1);
    }
  }
  baseboard(ctx, P.w0, P.w1);
  planks(ctx, P.w2, P.w3, P.w1, 13);

  // Chimenea de piedra con fuego
  shadow(ctx, 44, 66, 36, 3);
  px(ctx, P.out, 10, 8, 68, 56);
  const rnd = lcg(9);
  for (let y = 9; y < 63; y += 5) {
    for (let x = 11 + ((y / 5) % 2 ? 3 : 0); x < 77; x += 7) {
      const c = rnd() > 0.5 ? P.k3 : P.k2;
      px(ctx, c, x, y, Math.min(6, 77 - x), 4);
      px(ctx, P.k4, x, y, Math.min(6, 77 - x), 1);
    }
  }
  block(ctx, 6, 20, 76, 7, 3, { top: P.w3, topLight: P.w4, front: P.w1, frontDark: P.w0 }); // repisa
  px(ctx, P.out, 24, 32, 40, 31);
  px(ctx, '#1a0f0c', 25, 33, 38, 30);
  // Fuego animado
  const f = Math.floor(t / 120);
  for (let i = 0; i < 9; i++) {
    const hgt = 8 + ((i * 7 + f * 3) % 9);
    const fx = 28 + i * 4;
    px(ctx, P.r2, fx, 62 - hgt, 4, hgt);
    px(ctx, P.y1, fx + 1, 62 - hgt + 3, 2, hgt - 3);
    if (hgt > 12) px(ctx, P.y3, fx + 1, 62 - hgt + 6, 2, 3);
  }
  px(ctx, P.w1, 28, 59, 32, 3);
  px(ctx, P.w0, 30, 61, 28, 2);
  // Trofeos sobre la repisa
  sprite(ctx, TROPHY, 16, 10, TROPHY_PAL, TROPHY_OUT);
  sprite(ctx, TROPHY, 62, 10, TROPHY_PAL, TROPHY_OUT);
  px(ctx, P.c2, 40, 13, 3, 7);
  px(ctx, Math.floor(t / 200) % 2 ? P.y3 : P.y2, 41, 11, 1, 2);

  // Banderín con la pica de la sala
  px(ctx, P.w0, 89, 5, 30, 1);
  px(ctx, P.out, 92, 6, 24, 14);
  px(ctx, P.r1, 93, 7, 22, 12);
  px(ctx, P.out, 96, 20, 16, 2);
  px(ctx, P.r1, 97, 19, 14, 2);
  px(ctx, P.out, 100, 22, 8, 2);
  sprite(ctx, SPADE, 101, 8, { x: P.y2 }, null);

  bookshelf(ctx, 236, 2, 60, 62, 21);
  sprite(ctx, TROPHY, 300, 40, TROPHY_PAL, TROPHY_OUT);

  // Sillón de terciopelo frente a la chimenea
  shadow(ctx, 40, 128, 22, 3);
  block(ctx, 22, 88, 38, 14, 3, { top: P.r2, topLight: P.r3, front: P.r1, frontDark: P.r0 });
  block(ctx, 22, 100, 38, 26, 14, { top: P.r2, topLight: P.r3, front: P.r1, frontDark: P.r0 });
  block(ctx, 18, 94, 7, 32, 4, { top: P.r2, topLight: P.r3, front: P.r1, frontDark: P.r0 });
  block(ctx, 57, 94, 7, 32, 4, { top: P.r2, topLight: P.r3, front: P.r1, frontDark: P.r0 });

  rugRect(ctx, 90, 118, 150, 42, P.r1, P.y1, P.r0);
  plant(ctx, 70, 126);
}

function drawAtico(ctx: Ctx, t: number) {
  // Ventanal de pared a pared
  skyline(ctx, 0, 0, W, FLOOR_Y - 6, 42, t, ['#070b1f', '#0b1230', '#121a42', '#1d2758']);
  ellipse(ctx, 250, 10, 4, 4, P.y3);
  ellipse(ctx, 252, 9, 3, 3, '#070b1f');
  for (let x = 0; x <= W; x += 64) {
    px(ctx, P.out, x - 2, 0, 5, FLOOR_Y - 6);
    px(ctx, P.k1, x - 1, 0, 3, FLOOR_Y - 6);
    px(ctx, P.y1, x, 0, 1, FLOOR_Y - 6);
  }
  px(ctx, P.k1, 0, 20, W, 2);
  px(ctx, P.y1, 0, 20, W, 1);
  ctx.fillStyle = 'rgba(180, 210, 255, 0.05)';
  ctx.fillRect(0, 0, W, FLOOR_Y - 6);
  baseboard(ctx, P.k1, P.y1);

  // Parqué en espiga oscuro
  px(ctx, P.w1, 0, FLOOR_Y + 1, W, H - FLOOR_Y);
  for (let y = FLOOR_Y + 1; y < H; y += 4) {
    for (let x = ((y - FLOOR_Y) / 4) % 2 ? 0 : 6; x < W; x += 12) {
      px(ctx, P.w2, x, y, 6, 2);
      px(ctx, P.w0, x, y + 3, 6, 1);
    }
  }
  ctx.fillStyle = 'rgba(30, 15, 10, 0.25)';
  ctx.fillRect(0, FLOOR_Y + 1, W, 3);

  // Sofá blanco
  sofa(ctx, 6, 40, 86, P.c1, P.c2, P.c0);
  box(ctx, 14, 59, 12, 9, P.y1, P.y0);
  box(ctx, 70, 59, 12, 9, '#2c4a30', P.g0);

  // Acuario
  shadow(ctx, 270, 98, 34, 3);
  block(ctx, 238, 60, 64, 36, 6, { top: P.w1, topLight: P.w2, front: P.w0, frontDark: P.out });
  px(ctx, P.y1, 240, 74, 60, 1);
  px(ctx, P.out, 240, 26, 60, 35);
  px(ctx, '#2a6fa0', 241, 27, 58, 33);
  px(ctx, '#3d8fc4', 241, 27, 58, 4);
  px(ctx, '#c9b27a', 241, 55, 58, 5);
  for (let i = 0; i < 4; i++) {
    const hh = 8 + i * 3;
    px(ctx, P.g2, 246 + i * 13, 55 - hh, 2, hh);
    px(ctx, P.g3, 247 + i * 13, 55 - hh, 1, hh - 2);
  }
  const fishes = [
    { y: 36, speed: 0.02, c: P.r3 },
    { y: 44, speed: 0.013, c: P.y2 },
    { y: 50, speed: 0.017, c: P.b4 },
  ];
  fishes.forEach((fh, i) => {
    const phase = (t * fh.speed + i * 40) % 100;
    const right = phase < 50;
    const fx = 242 + Math.round((right ? phase : 100 - phase) * 1.0);
    px(ctx, fh.c, fx, fh.y, 4, 2);
    px(ctx, fh.c, right ? fx - 1 : fx + 4, fh.y - 1 + (Math.floor(t / 200) % 2), 1, 3);
    px(ctx, P.out, right ? fx + 3 : fx, fh.y, 1, 1);
  });
  const by = 55 - Math.floor((t / 60) % 26);
  px(ctx, P.b4, 290, by, 1, 1);
  px(ctx, P.b4, 288, (by + 13) % 26 + 29, 1, 1);
  px(ctx, 'rgba(255,255,255,0.35)', 242, 28, 1, 30);

  rugOval(ctx, 168, 138, 78, 22, P.c2, P.y1, P.c1);
  bigPlant(ctx, 298, 108);
  bigPlant(ctx, 92, 110);
}

const BACKGROUNDS: Record<HomeId, (ctx: Ctx, t: number) => void> = {
  habitacion: drawHabitacion,
  piso: drawPiso,
  estudio: drawEstudio,
  atico: drawAtico,
};

// ── Mesa, pantallas y setup ───────────────────────────────────

function deskBounds(monitors: number): [number, number] {
  return monitors >= 2 ? [100, 220] : [114, 206];
}

function drawDesk(ctx: Ctx, home: HomeId, monitors: number) {
  const [x0, x1] = deskBounds(monitors);
  const w = x1 - x0;
  const lux = home === 'atico';
  const top = lux ? P.k1 : home === 'estudio' ? P.w1 : P.w3;
  const topLight = lux ? P.k2 : home === 'estudio' ? P.w2 : P.w4;
  const front = lux ? P.k0 : home === 'estudio' ? P.w0 : P.w2;
  const frontDark = lux ? P.out : home === 'estudio' ? P.out : P.w1;
  shadow(ctx, (x0 + x1) / 2, 92, w / 2 + 4, 4);
  // Patas
  px(ctx, P.out, x0 + 3, 78, 5, 14);
  px(ctx, front, x0 + 4, 78, 3, 13);
  px(ctx, P.out, x1 - 8, 78, 5, 14);
  px(ctx, front, x1 - 7, 78, 3, 13);
  block(ctx, x0, 54, w, 26, 14, { top, topLight, front, frontDark });
  // Veta y cajón
  for (let i = x0 + 6; i < x1 - 6; i += 17) px(ctx, frontDark, i, 58 + ((i / 17) % 3) * 3, 8, 1);
  box(ctx, x1 - 34, 70, 26, 8, front, P.out);
  px(ctx, lux ? P.y1 : P.y2, x1 - 22, 73, 3, 2);
}

function drawScreen(ctx: Ctx, x: number, y: number, w: number, h: number, activity: Activity, tables: number, t: number) {
  if (activity === 'rest') {
    px(ctx, P.k0, x, y, w, h);
    px(ctx, 'rgba(255,255,255,0.06)', x, y, w, 2);
    return;
  }
  if (activity === 'coach') {
    px(ctx, '#2a3a52', x, y, w, h);
    const cx = x + Math.floor(w / 2);
    ellipse(ctx, cx, y + Math.floor(h * 0.45), 5, 5, P.h1);
    ellipse(ctx, cx, y + Math.floor(h * 0.5), 4, 4, P.s1);
    px(ctx, P.h0, cx - 2, y + Math.floor(h * 0.5) - 1, 1, 1);
    px(ctx, P.h0, cx + 1, y + Math.floor(h * 0.5) - 1, 1, 1);
    if (Math.floor(t / 220) % 2) px(ctx, P.r0, cx - 1, y + Math.floor(h * 0.5) + 2, 2, 1);
    px(ctx, P.g2, cx - 7, y + h - 6, 14, 6);
    box(ctx, x + w - 10, y + h - 8, 9, 7, '#1f6b4a');
    return;
  }
  if (activity === 'study') {
    px(ctx, P.c2, x, y, w, h);
    px(ctx, P.b2, x, y, w, 3);
    for (let ly = y + 5; ly < y + h - 2; ly += 3) px(ctx, P.k3, x + 3, ly, Math.min(w - 6, 6 + ((ly * 7) % (w - 8))), 1);
    ellipse(ctx, x + w - 8, y + h - 8, 4, 4, P.g2);
    const sc = Math.floor(t / 400) % Math.max(1, h - 6);
    px(ctx, P.r1, x + w - 2, y + 3 + sc, 1, 3);
    return;
  }
  if (activity === 'play' || activity === 'stream') {
    px(ctx, P.g0, x, y, w, h);
    let tw = w;
    if (activity === 'stream') {
      // Chat del directo
      tw = w - 8;
      px(ctx, '#1e1430', x + tw, y, 8, h);
      for (let ly = 0; ly < h - 2; ly += 3) {
        if ((Math.floor(t / 180) + ly) % 4 !== 0) {
          px(ctx, ly % 6 === 0 ? P.m2 : P.c1, x + tw + 1, y + h - 3 - ly, 2 + ((ly * 5) % 4), 1);
        }
      }
    }
    if (tables <= 0) return;
    const n = Math.min(4, tables);
    const cols = n === 1 ? 1 : 2;
    const rows = n <= 2 ? 1 : 2;
    const cw = Math.floor(tw / cols);
    const ch = Math.floor(h / rows);
    for (let i = 0; i < n; i++) {
      const tx = x + (i % cols) * cw;
      const ty = y + Math.floor(i / cols) * ch;
      const rx = Math.floor(cw / 2) - 2;
      const ry = Math.floor(ch / 2) - 2;
      ellipse(ctx, tx + cw / 2, ty + ch / 2, rx, ry, P.w2);
      ellipse(ctx, tx + cw / 2, ty + ch / 2, rx - 1, ry - 1, '#2f8a55');
      const phase = Math.floor(t / 250 + i * 3) % 5;
      for (let c = 0; c < Math.min(phase, 3); c++) px(ctx, P.white, tx + cw / 2 - 4 + c * 3, ty + ch / 2 - 1, 2, 3);
      if (phase === 4) px(ctx, P.y2, tx + cw / 2 + 4, ty + ch / 2 + 2, 2, 2);
    }
    return;
  }
  // Escritorio del sistema
  px(ctx, P.b1, x, y, w, h);
  px(ctx, P.b2, x, y + Math.floor(h / 2), w, h - Math.floor(h / 2));
  dither(ctx, x, y + Math.floor(h / 2) - 1, w, 2, P.b2);
  sprite(ctx, SPADE, x + Math.floor(w / 2) - 3, y + Math.floor(h / 2) - 4, { x: P.y2 }, null);
}

/** Devuelve el centro superior de la pantalla principal (para la webcam) */
function drawMonitors(ctx: Ctx, level: number, activity: Activity, tables: number, t: number): [number, number] {
  if (level === 0) {
    // Portátil sobre la mesa
    px(ctx, P.out, 140, 28, 40, 28);
    px(ctx, P.k1, 141, 29, 38, 26);
    drawScreen(ctx, 143, 31, 34, 22, activity, tables, t);
    block(ctx, 136, 55, 48, 7, 5, { top: P.k3, topLight: P.k4, front: P.k2, frontDark: P.k1 });
    for (let i = 139; i < 181; i += 3) px(ctx, P.k2, i, 57, 2, 1);
    for (let i = 141; i < 179; i += 3) px(ctx, P.k2, i, 59, 2, 1);
    return [160, 28];
  }
  const screens: [number, number, number, number][] =
    level === 1
      ? [[132, 16, 56, 34]]
      : level === 2
        ? [[106, 18, 52, 32], [162, 18, 52, 32]]
        : [[96, 22, 40, 28], [138, 12, 44, 38], [184, 22, 40, 28]];
  let left = tables;
  screens.forEach(([x, y, w, h], i) => {
    const per = Math.ceil(left / (screens.length - i));
    left -= per;
    const cx = x + Math.floor(w / 2);
    // Pie
    px(ctx, P.out, cx - 3, y + h, 6, 56 - (y + h));
    px(ctx, P.k1, cx - 2, y + h, 4, 56 - (y + h));
    box(ctx, cx - 9, 55, 18, 4, P.k1);
    // Marco
    px(ctx, P.out, x - 2, y - 2, w + 4, h + 4);
    px(ctx, P.k1, x - 1, y - 1, w + 2, h + 2);
    drawScreen(ctx, x, y, w, h, activity, per, t);
    px(ctx, activity === 'rest' ? P.r2 : P.g3, x + w - 2, y + h, 1, 1);
  });
  // Teclado y ratón
  block(ctx, 140, 58, 40, 6, 4, { top: P.k2, topLight: P.k3, front: P.k1, frontDark: P.k0 });
  for (let i = 142; i < 178; i += 3) px(ctx, P.k1, i, 60, 2, 1);
  box(ctx, 184, 59, 5, 6, P.k2);
  const main = level === 3 ? screens[1] : level === 2 ? screens[0] : screens[0];
  return [main[0] + Math.floor(main[2] / 2), main[1] - 2];
}

function drawPC(ctx: Ctx, level: number, monitors: number, t: number) {
  if (level <= 0) return;
  const [, x1] = deskBounds(monitors);
  const x = x1 + 4;
  const tall = level === 3 ? 34 : level === 2 ? 30 : 26;
  shadow(ctx, x + 8, 96, 10, 3);
  const glow = level === 2 ? `hsl(${(t / 15) % 360}, 85%, 60%)` : level === 3 ? P.b3 : P.g3;
  block(ctx, x, 96 - tall, 16, tall, 5, { top: P.k2, topLight: P.k3, front: P.k0, frontDark: P.out });
  px(ctx, P.k1, x + 3, 96 - tall + 8, 10, tall - 13);
  if (level >= 2) {
    px(ctx, glow, x + 2, 96 - tall + 7, 1, tall - 11);
    ellipse(ctx, x + 8, 96 - tall + 14, 3, 3, glow);
    ellipse(ctx, x + 8, 96 - tall + 14, 1, 1, P.k0);
  }
  px(ctx, glow, x + 12, 96 - tall + 8, 1, 1);
}

function drawDeskItems(ctx: Ctx, monitors: number, gear: StreamGear, activity: Activity, t: number, cam: [number, number]) {
  const [x0, x1] = deskBounds(monitors);
  const live = activity === 'stream';
  // Taza humeante
  const mx = x1 - 14;
  box(ctx, mx, 53, 6, 7, P.c2);
  px(ctx, P.r2, mx + 1, 55, 4, 1);
  px(ctx, P.out, mx + 6, 55, 2, 3);
  if (activity !== 'idle' && activity !== 'rest') {
    const s = Math.floor(t / 300) % 2;
    px(ctx, 'rgba(255,255,255,0.55)', mx + 2 + s, 48, 1, 3);
    px(ctx, 'rgba(255,255,255,0.4)', mx + 3 - s, 45, 1, 2);
  }
  // Micro con brazo
  if (gear.micro > 0) {
    const bx = x0 + 8;
    px(ctx, P.out, bx, 40, 2, 20);
    px(ctx, P.k2, bx, 40, 1, 19);
    px(ctx, P.out, bx, 38, 12, 2);
    box(ctx, bx + 10, 34, 6, 9, gear.micro === 2 ? P.y1 : P.k1);
    px(ctx, P.k3, bx + 11, 36, 4, 1);
    px(ctx, P.k3, bx + 11, 38, 4, 1);
  }
  // Webcam sobre la pantalla principal
  if (gear.camara > 0) {
    const [cx, cy] = cam;
    box(ctx, cx - 4, cy - 4, 8, 5, P.k0);
    px(ctx, P.k3, cx - 1, cy - 3, 2, 2);
    px(ctx, live && Math.floor(t / 500) % 2 ? '#ff4a4a' : P.k2, cx + 2, cy - 3, 1, 1);
  }
}

function drawRingLight(ctx: Ctx, gear: StreamGear, activity: Activity) {
  if (gear.luz <= 0) return;
  const on = activity === 'stream' || activity === 'coach';
  shadow(ctx, 94, 101, 8, 2);
  px(ctx, P.out, 93, 46, 3, 56);
  px(ctx, P.k2, 94, 46, 1, 55);
  box(ctx, 88, 99, 13, 3, P.k1);
  const c = on ? P.y3 : P.k3;
  if (gear.luz === 1) {
    // Aro: anillo de píxeles con contorno
    for (let a = 0; a < 360; a += 6) {
      const r = (a * Math.PI) / 180;
      for (const [rad, col] of [
        [10, P.out],
        [9, c],
        [8, c],
        [7, P.out],
      ] as [number, string][]) {
        px(ctx, col, Math.round(94 + Math.cos(r) * rad), Math.round(38 + Math.sin(r) * rad), 1, 1);
      }
    }
  } else {
    block(ctx, 84, 28, 20, 18, 3, { top: P.k1, topLight: P.k2, front: P.k0, frontDark: P.out });
    px(ctx, c, 86, 32, 16, 12);
  }
}

function drawDiploma(ctx: Ctx, home: HomeId) {
  // Diploma de la escuela: en un hueco libre de la pared de cada vivienda
  const [x, y] = home === 'habitacion' ? [226, 26] : home === 'estudio' ? [122, 4] : [104, 2];
  frame(ctx, x, y, 18, 14, (ix, iy) => {
    px(ctx, P.c2, ix, iy, 14, 10);
    sprite(ctx, SPADE.slice(0, 6), ix + 4, iy + 1, { x: P.g1 }, null);
    px(ctx, P.r1, ix + 3, iy + 8, 8, 1);
  });
}

// ── Silla y personaje ─────────────────────────────────────────

function chairBase(ctx: Ctx, level: number) {
  if (level === 0) {
    // Patas cruzadas de silla plegable
    px(ctx, P.out, 147, 92, 3, 14);
    px(ctx, P.out, 170, 92, 3, 14);
    px(ctx, P.w2, 148, 92, 1, 13);
    px(ctx, P.w2, 171, 92, 1, 13);
    return;
  }
  px(ctx, P.out, 157, 94, 6, 8);
  px(ctx, P.k2, 158, 94, 4, 7);
  px(ctx, P.out, 144, 101, 32, 3);
  px(ctx, P.k1, 145, 102, 30, 1);
  for (const wx of [144, 158, 172]) box(ctx, wx, 103, 4, 3, P.k0);
}

function chairSeat(ctx: Ctx, level: number) {
  const c =
    level === 0
      ? { top: P.w3, topLight: P.w4, front: P.w2, frontDark: P.w1 }
      : level === 2
        ? { top: P.r1, topLight: P.r2, front: P.k0, frontDark: P.out }
        : level === 3
          ? { top: P.k2, topLight: P.k3, front: P.k1, frontDark: P.k0 }
          : { top: P.k1, topLight: P.k2, front: P.k0, frontDark: P.out };
  block(ctx, 144, 86, 32, 9, 4, c);
}

function chairBack(ctx: Ctx, level: number) {
  if (level === 0) {
    px(ctx, P.out, 148, 64, 4, 26);
    px(ctx, P.out, 168, 64, 4, 26);
    px(ctx, P.w2, 149, 64, 2, 25);
    px(ctx, P.w2, 169, 64, 2, 25);
    block(ctx, 147, 66, 26, 8, 2, { top: P.w4, topLight: P.w5, front: P.w3, frontDark: P.w2 });
    block(ctx, 147, 78, 26, 5, 2, { top: P.w4, topLight: P.w5, front: P.w3, frontDark: P.w2 });
    return;
  }
  if (level === 1) {
    px(ctx, P.out, 148, 64, 24, 26);
    px(ctx, P.k1, 149, 65, 22, 24);
    px(ctx, P.k2, 150, 66, 3, 20);
    px(ctx, P.k0, 149, 85, 22, 3);
    px(ctx, P.out, 148, 64, 1, 1);
    px(ctx, P.out, 171, 64, 1, 1);
    return;
  }
  if (level === 2) {
    px(ctx, P.out, 146, 56, 28, 34);
    px(ctx, P.k0, 147, 57, 26, 32);
    px(ctx, P.r1, 149, 60, 3, 28);
    px(ctx, P.r1, 168, 60, 3, 28);
    px(ctx, P.r2, 149, 60, 1, 28);
    px(ctx, P.k1, 153, 70, 14, 10);
    px(ctx, P.r1, 155, 73, 10, 3);
    // Orejas del respaldo
    px(ctx, P.out, 144, 56, 4, 10);
    px(ctx, P.out, 172, 56, 4, 10);
    return;
  }
  // Ergonómica de malla
  px(ctx, P.out, 147, 58, 26, 32);
  px(ctx, P.k1, 148, 59, 24, 30);
  dither(ctx, 150, 61, 20, 26, P.k3);
  px(ctx, P.k2, 148, 59, 24, 2);
  px(ctx, P.k0, 148, 87, 24, 2);
}

function drawSeated(ctx: Ctx, activity: Activity, chair: number, t: number) {
  const typing = activity === 'play' || activity === 'stream' || activity === 'study' || activity === 'coach';
  const fast = activity === 'play' || activity === 'stream';
  const frame = typing ? Math.floor(t / (fast ? 110 : 420)) % 2 : 0;
  const breathe = !typing && Math.floor(t / 1200) % 2 ? 1 : 0;

  chairBase(ctx, chair);
  chairSeat(ctx, chair);
  // Manos sobre el teclado (por detrás de los brazos)
  const liftL = frame;
  const liftR = 1 - frame;
  sprite(ctx, HAND, CX - 12, 54 - liftL, SKIN, HEAD_OUT);
  sprite(ctx, HAND, CX + 9, 54 - liftR, SKIN, HEAD_OUT, true);
  // Antebrazos apoyados en la mesa; el derecho queda en sombra
  sprite(ctx, ARM, CX - 22, 56, HOODIE, HOODIE_OUT);
  sprite(ctx, ARM, CX + 11, 56, ARM_SHADE_PAL, HOODIE_OUT, true);
  // Espalda (detrás del respaldo)
  sprite(ctx, TORSO_BACK, CX - 14, 59 + breathe, HOODIE, HOODIE_OUT);
  chairBack(ctx, chair);
  // Cabeza
  const hy = 47 + breathe;
  sprite(ctx, HEAD_BACK, CX - 8, hy, HEAD_PAL, HEAD_OUT);
  if (activity === 'stream' || activity === 'coach') {
    // Auriculares: diadema sobre el pelo y cascos a los lados
    px(ctx, P.k0, CX - 6, hy - 1, 12, 1);
    px(ctx, P.k0, CX - 8, hy, 2, 2);
    px(ctx, P.k0, CX + 6, hy, 2, 2);
    px(ctx, P.k2, CX - 5, hy, 10, 1);
    px(ctx, P.k3, CX - 4, hy, 3, 1);
    box(ctx, CX - 11, hy + 5, 4, 6, P.k2, P.k0);
    px(ctx, P.k3, CX - 10, hy + 6, 1, 3);
    box(ctx, CX + 7, hy + 5, 4, 6, P.k1, P.k0);
  }
}

function drawSleeping(ctx: Ctx, home: HomeId, t: number) {
  const z = Math.floor(t / 600) % 3;
  let fx = 20;
  let fy = 57;
  if (home === 'habitacion') {
    sprite(ctx, FACE_SLEEP, 20, 57, FACE_PAL, FACE_OUT);
    // Manta hasta la barbilla
    px(ctx, P.out, 10, 66, 34, 2);
  } else if (home === 'estudio') {
    fx = 34;
    fy = 90;
    sprite(ctx, FACE_SLEEP, fx, fy, FACE_PAL, FACE_OUT);
    block(ctx, 26, 98, 30, 16, 3, { top: P.b3, topLight: P.b4, front: P.b2, frontDark: P.b1 });
  } else {
    fx = 14;
    fy = 56;
    sprite(ctx, FACE_SLEEP, fx, fy, FACE_PAL, FACE_OUT);
    block(ctx, 26, 58, 52, 12, 4, { top: P.b3, topLight: P.b4, front: P.b2, frontDark: P.b1 });
  }
  ctx.fillStyle = P.white;
  ctx.font = '7px monospace';
  ctx.fillText('z', fx + 16 + z * 3, fy - 2 - z * 3);
  if (z > 0) ctx.fillText('z', fx + 12 + z * 2, fy + 2 - z * 2);
}

function drawCat(ctx: Ctx, activity: Activity, t: number) {
  const x = 214;
  const y = 120;
  if (activity === 'rest') {
    shadow(ctx, x + 8, y + 14, 9, 2);
    sprite(ctx, CAT_SLEEP, x, y + 7, CAT_PAL, CAT_OUT);
    return;
  }
  shadow(ctx, x + 8, y + 14, 8, 2);
  // Punta de la cola que se levanta de vez en cuando
  if (Math.floor(t / 700) % 3 === 0) sprite(ctx, CAT_TAIL_UP, x + 13, y + 8, CAT_PAL, CAT_OUT);
  const blink = t % 4200 < 160;
  sprite(ctx, CAT_SIT, x, y, blink ? { ...CAT_PAL, k: CAT_PAL.d } : CAT_PAL, CAT_OUT);
}

// ── Luz ───────────────────────────────────────────────────────

function sceneLights(home: HomeId, activity: Activity, t: number) {
  const lights: { x: number; y: number; r: number; color: string }[] = [];
  const flicker = 0.9 + 0.1 * Math.sin(t / 90) * Math.sin(t / 37);
  const screenOn = activity !== 'rest';
  const screenColor =
    activity === 'play'
      ? 'rgba(90, 200, 130, 0.30)'
      : activity === 'stream'
        ? 'rgba(170, 120, 255, 0.30)'
        : activity === 'idle'
          ? 'rgba(110, 150, 230, 0.22)'
          : 'rgba(200, 220, 255, 0.28)';
  if (screenOn) lights.push({ x: 160, y: 40, r: 70, color: screenColor });
  if (home === 'habitacion') {
    lights.push({ x: 300, y: 40, r: 80, color: 'rgba(255, 200, 120, 0.35)' });
    lights.push({ x: 46, y: 22, r: 50, color: 'rgba(140, 170, 255, 0.18)' });
  } else if (home === 'piso') {
    lights.push({ x: 250, y: 44, r: 85, color: 'rgba(255, 200, 120, 0.35)' });
    lights.push({ x: 48, y: 18, r: 60, color: 'rgba(255, 140, 120, 0.18)' });
  } else if (home === 'estudio') {
    lights.push({ x: 44, y: 50, r: 95 * flicker, color: `rgba(255, 150, 70, ${0.42 * flicker})` });
  } else {
    lights.push({ x: 270, y: 44, r: 60, color: 'rgba(90, 170, 240, 0.28)' });
    lights.push({ x: 160, y: 20, r: 160, color: 'rgba(120, 140, 220, 0.12)' });
  }
  const darkness = activity === 'rest' ? 'rgba(10, 8, 30, 0.42)' : 'rgba(14, 10, 36, 0.24)';
  return { lights, darkness };
}

/** Rayo de luz de luna que entra por la ventana */
function moonbeam(ctx: Ctx, x: number, w: number) {
  ctx.fillStyle = 'rgba(160, 190, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(x, FLOOR_Y);
  ctx.lineTo(x + w, FLOOR_Y);
  ctx.lineTo(x + w + 30, H);
  ctx.lineTo(x + 30, H);
  ctx.fill();
}

export default function Scene({ activity, tables, home, setup, gear, schoolOpen }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ activity, tables, home, setup, gear, schoolOpen });
  props.current = { activity, tables, home, setup, gear, schoolOpen };

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 33) return; // ~30 fps es suficiente para pixel art
      last = t;
      const { activity, tables, home, setup, gear, schoolOpen } = props.current;
      ctx.clearRect(0, 0, W, H);
      BACKGROUNDS[home](ctx, t);
      if (home === 'habitacion') moonbeam(ctx, 30, 36);
      if (schoolOpen) drawDiploma(ctx, home);
      drawRingLight(ctx, gear, activity);
      drawDesk(ctx, home, setup.monitores);
      const cam = drawMonitors(ctx, setup.monitores, activity, tables, t);
      drawDeskItems(ctx, setup.monitores, gear, activity, t, cam);
      drawPC(ctx, setup.pc, setup.monitores, t);
      if (activity === 'rest') {
        chairBase(ctx, setup.silla);
        chairSeat(ctx, setup.silla);
        chairBack(ctx, setup.silla);
        drawSleeping(ctx, home, t);
      } else {
        drawSeated(ctx, activity, setup.silla, t);
      }
      drawCat(ctx, activity, t);
      const { lights, darkness } = sceneLights(home, activity, t);
      lighting(ctx, W, H, darkness, lights);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={ref}
      width={SCENE_W}
      height={SCENE_H}
      className="scene-canvas"
      aria-label="Escenario: el jugador frente a su ordenador"
    />
  );
}
