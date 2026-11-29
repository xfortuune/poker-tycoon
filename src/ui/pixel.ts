/**
 * Utilidades de dibujo pixel art para el estilo acogedor del juego.
 * Paleta propia cálida, contornos marrón oscuro y sombreado en varios tonos.
 */

export type Ctx = CanvasRenderingContext2D;

/** Paleta del juego (original) */
export const P = {
  out: '#2e1d1a',
  // Madera
  w0: '#3f251a',
  w1: '#5e3a26',
  w2: '#86552f',
  w3: '#b0783f',
  w4: '#d6a15f',
  w5: '#ecc68a',
  // Crema / pergamino
  c0: '#d9bd8a',
  c1: '#ecd8a8',
  c2: '#f8ecc8',
  // Verdes
  g0: '#263f24',
  g1: '#3c6130',
  g2: '#5b8a3c',
  g3: '#86b450',
  g4: '#b8d878',
  // Rojos
  r0: '#5e1f1d',
  r1: '#93352b',
  r2: '#c55a3c',
  r3: '#e88f5e',
  // Azules
  b0: '#18203d',
  b1: '#26386a',
  b2: '#3f62a3',
  b3: '#6f98cf',
  b4: '#b4d0ec',
  // Piel y pelo
  s0: '#b86f4a',
  s1: '#e3a57c',
  s2: '#f5cba2',
  h0: '#2f1b12',
  h1: '#53301e',
  h2: '#7b4a2c',
  // Dorados
  y0: '#9a6418',
  y1: '#d8992f',
  y2: '#f2cf6a',
  y3: '#fff1b0',
  // Grises
  k0: '#26252b',
  k1: '#3d3c44',
  k2: '#5f5e68',
  k3: '#8f8d98',
  k4: '#c7c4cc',
  // Morados (neón, noche)
  m1: '#5b3a7a',
  m2: '#9a6cd0',
  white: '#fffaf0',
} as const;

export function px(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Rectángulo con contorno de 1 px */
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, outline: string = P.out) {
  px(ctx, outline, x, y, w, h);
  px(ctx, fill, x + 1, y + 1, w - 2, h - 2);
}

/**
 * Bloque visto en 3/4: cara superior de alto `top` y cara frontal debajo.
 * Incluye contorno, brillo en el borde superior y sombra en la base.
 */
export function block(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  top: number,
  c: { top: string; topLight: string; front: string; frontDark: string },
) {
  px(ctx, P.out, x, y, w, h);
  px(ctx, c.top, x + 1, y + 1, w - 2, top - 1);
  px(ctx, c.topLight, x + 1, y + 1, w - 2, 1);
  px(ctx, P.out, x + 1, y + top, w - 2, 1);
  px(ctx, c.front, x + 1, y + top + 1, w - 2, h - top - 2);
  px(ctx, c.frontDark, x + 1, y + h - 2, w - 2, 1);
}

/** Elipse rellena pixelada */
export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2, 1);
  }
}

/** Sombra suave en el suelo */
export function shadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.28) {
  ellipse(ctx, cx, cy, rx, ry, `rgba(30, 15, 10, ${alpha})`);
}

/** Patrón de tablero de ajedrez (para degradados pixelados) */
export function dither(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, phase = 0) {
  ctx.fillStyle = color;
  for (let j = 0; j < h; j++) {
    for (let i = (j + phase) % 2; i < w; i += 2) ctx.fillRect(x + i, y + j, 1, 1);
  }
}

// ── Sprites con contorno automático ──────────────────────────

export type Sprite = string[];
/** Píxel de contorno: posición y carácter del vecino que lo genera */
const outlineCache = new Map<Sprite, [number, number, string][]>();

function outlinePixels(sprite: Sprite): [number, number, string][] {
  const cached = outlineCache.get(sprite);
  if (cached) return cached;
  const h = sprite.length;
  const w = Math.max(...sprite.map((r) => r.length));
  const raw = (x: number, y: number) => (y >= 0 && y < h && x >= 0 ? (sprite[y][x] ?? '.') : '.');
  const at = (x: number, y: number) => {
    const c = raw(x, y);
    return c === '.' || c === ',' ? null : c;
  };
  // Solo se contornean los huecos conectados con el exterior. ',' es un hueco
  // "interior" (flequillos, melenas abiertas): deja ver lo de debajo y no lleva línea.
  const outside = new Set<string>();
  const stack: [number, number][] = [[-1, -1]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    const k = `${x},${y}`;
    if (x < -1 || y < -1 || x > w || y > h || outside.has(k) || raw(x, y) !== '.') continue;
    outside.add(k);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const out: [number, number, string][] = [];
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (!outside.has(`${x},${y}`)) continue;
      const n = at(x, y - 1) ?? at(x, y + 1) ?? at(x - 1, y) ?? at(x + 1, y);
      if (n) out.push([x, y, n]);
    }
  }
  outlineCache.set(sprite, out);
  return out;
}

/**
 * Contorno de un sprite: un color único, o un mapa carácter → color para
 * contornos de color (el tono más oscuro de cada material). '*' es el color por defecto.
 */
export type Outline = string | Record<string, string> | null;

/** Dibuja un sprite de caracteres; `outline` añade un contorno de 1 px alrededor */
export function sprite(
  ctx: Ctx,
  s: Sprite,
  x: number,
  y: number,
  pal: Record<string, string>,
  outline: Outline = P.out,
  flip = false,
) {
  const w = Math.max(...s.map((r) => r.length));
  if (outline) {
    for (const [ox, oy, n] of outlinePixels(s)) {
      ctx.fillStyle = typeof outline === 'string' ? outline : (outline[n] ?? outline['*'] ?? P.out);
      ctx.fillRect(x + (flip ? w - 1 - ox : ox), y + oy, 1, 1);
    }
  }
  for (let row = 0; row < s.length; row++) {
    const line = s[row];
    for (let col = 0; col < line.length; col++) {
      const c = line[col];
      if (c === '.' || c === ',') continue;
      ctx.fillStyle = pal[c] ?? '#ff00ff';
      ctx.fillRect(x + (flip ? w - 1 - col : col), y + row, 1, 1);
    }
  }
}

/** Luz: oscurece la escena y suma focos de color (lámparas, pantallas, fuego) */
export function lighting(
  ctx: Ctx,
  w: number,
  h: number,
  darkness: string,
  lights: { x: number; y: number; r: number; color: string }[],
) {
  ctx.fillStyle = darkness;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
    g.addColorStop(0, l.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Pseudoaleatorio determinista para decorados */
export function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
