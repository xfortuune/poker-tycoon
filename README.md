# Poker Tycoon

Juego web de gestión: lleva la carrera de un jugador de póker online desde NL2 en su habitación hasta las high stakes.
No se juegan manos: cada semana eliges qué hacer y el resultado se simula con tus habilidades, el nivel del rival y la varianza.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173/poker-tycoon/
npm test         # tests de la simulación (Vitest)
npm run build    # build de producción en dist/
npm run balance  # juega 40 partidas de 10 años con un bot y escribe balance-report.md
```

## Estructura

- `src/game/`: lógica pura del juego, sin React.
  - `config.ts`: **todos los números de balance** (rake, dificultad, winrates, energía, VIP…).
  - `simulation.ts`: winrate esperado, varianza por tramos, showdown/non-showdown, rakeback.
  - `week.ts`: aplica la acción de la semana (jugar, estudiar, descansar), la moral, los gastos del mes y la bancarrota.
  - `setup.ts`: mejoras del setup (silla, monitores, ordenador, software), viviendas y gastos fijos.
  - `streaming.ts`: fama, equipo de streaming, espectadores, seguidores, subs, donaciones, patrocinios y clips virales.
  - `coaching.ts`: clases particulares (tarifa, demanda, reputación).
  - `school.ts`: escuela de póker (miembros, coaches contratados, cursos con ingresos pasivos).
  - `events.ts`: eventos aleatorios con decisiones y ofertas de patrocinio y de backer.
  - `contracts.ts`: patrocinio de la sala ficticia (sueldo, menos rake, horas de directo) y staking con makeup.
  - `achievements.ts`: logros y puntuación final con título a los 10 años.
  - `save.ts`: guardado en 3 ranuras y exportación/importación JSON.
  - `__tests__/`: tests de Vitest.
- `src/ui/`: componentes React y pixel art (Canvas).
- `src/store.ts`: estado global (Zustand) y bucle de tiempo.

## Fórmula de simulación

```
S      = 0,30·Preflop + 0,40·Postflop + 0,30·Lectura
S_ef   = S + HUD − 3·(mesas − mesas cómodas)⁺ − 0,25·(50 − energía)⁺
E      = S_ef − dificultad del límite
bruto  = 30 · tanh(E / 25)                (bb/100)
neto   = bruto − rake del límite − 0,15·tilt
```

Cada tramo de 200 manos sigue una normal con media `neto·n/100` y desviación `90·√(n/100)` bb.
El winrate se recalcula en cada tramo con el tilt y la energía de ese momento: los bad beats, coolers
(tramos con z ≤ −2), los nuevos mínimos de la sesión y los downswings de 10/20/30 buy-ins suben el tilt,
y eso hace que juegues peor el resto de la sesión. El Mental reduce el tilt que recibes.

### Torneos (MTT y Sit & Go)

Al crear el personaje eliges especialidad. Los torneos usan los mismos 10 niveles (dificultad y rake), con
buy-ins propios (MTT 0,50 € → 530 €, SNG 1 € → 1.000 €). El winrate neto se convierte en ROI con la misma
ganancia esperada por hora que el cash, y cada torneo saca su puesto como `⌈N·u^g⌉` (u uniforme), buscando el
sesgo `g` que da ese premio esperado con la tabla de pagos real (MTT: 15 % cobra, mínimo 1,5 BI y el resto en
curva 1/puesto; SNG: 50/30/20). Resultado: misma media que el cash, mucha más varianza.

## Balance

Todos los números están en `src/game/config.ts`. Para comprobar un cambio, ejecuta `npm run balance`
(`SEEDS=100 npm run balance` para más partidas): un bot con una estrategia razonable (`src/game/autoplay.ts`)
juega partidas completas (`FORMAT=mtt` o `sng` y `BACKGROUND=estudiante`… para probar otras opciones de inicio) y el informe resume por año el bankroll, el límite, los seguidores, las bancarrotas,
los ingresos por fuente y la distribución de títulos finales.

Referencia actual (bot prudente, 40 partidas): ~27 % de bancarrotas en el primer año, NL100 hacia el año 2-3,
NL500 hacia el año 4, NL2000 al final y título «Pro de élite». «Leyenda del póker» exige jugar mejor que el bot.

## Sonido y atajos

Los efectos se sintetizan con Web Audio (sin archivos) y se activan o desactivan con 🔊 o la tecla M.
Atajos: J jugar · E estudiar · D descansar · Espacio pausa · 1/2/3 velocidad · Intro cerrar el resumen.

## Publicación

El workflow `.github/workflows/deploy.yml` publica en GitHub Pages en cada push a `main`.
En el repositorio: *Settings → Pages → Source: GitHub Actions*.
`base` en `vite.config.ts` debe coincidir con el nombre del repositorio (`/poker-tycoon/`).
