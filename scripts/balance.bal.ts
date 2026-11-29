/**
 * Juega muchas partidas completas con el bot y resume el balance.
 * Uso: npm run balance  →  balance-report.md
 * Variables: SEEDS (número de partidas, 40 por defecto).
 */
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { finalScore } from '../src/game/achievements';
import { botAction, botEvent, botShop } from '../src/game/autoplay';
import * as C from '../src/game/config';
import { defaultProfile, newGame } from '../src/game/state';
import type { GameState } from '../src/game/types';
import { runWeek } from '../src/game/week';

const SEEDS = Number(process.env.SEEDS ?? 40);
const FORMAT = (process.env.FORMAT ?? 'cash') as C.FormatId;
const BACKGROUND = (process.env.BACKGROUND ?? 'ninguno') as C.BackgroundId;
const WEEKS = C.GAME_YEARS * C.WEEKS_PER_YEAR;

interface Run {
  years: { bankroll: number; limit: number; followers: number; fame: number; skill: number }[];
  final: GameState;
  score: number;
  title: string;
  firstBustWeek: number;
  reachNL100: number;
  reachNL500: number;
}

function play(seed: number): Run {
  let s: GameState = { ...newGame(seed, { ...defaultProfile(), format: FORMAT, background: BACKGROUND }), tutorial: -1 };
  const years: Run['years'] = [];
  let firstBustWeek = -1;
  let reachNL100 = -1;
  let reachNL500 = -1;
  while (s.week < WEEKS) {
    if (s.pendingEvent) {
      const ev = botEvent(s);
      s = ev.state;
      if (ev.followUp) {
        const r = runWeek(s, ev.followUp);
        s = r.after;
        if (r.busted && firstBustWeek < 0) firstBustWeek = r.before.week;
        continue;
      }
    }
    s = botShop(s);
    const r = runWeek(s, botAction(s));
    if (r.busted && firstBustWeek < 0) firstBustWeek = r.before.week;
    s = r.after;
    if (reachNL100 < 0 && s.career.maxLimitIndex >= 5) reachNL100 = s.week;
    if (reachNL500 < 0 && s.career.maxLimitIndex >= 7) reachNL500 = s.week;
    if (s.week % C.WEEKS_PER_YEAR === 0) {
      years.push({
        bankroll: s.bankroll,
        limit: s.career.maxLimitIndex,
        followers: s.followers,
        fame: s.fame,
        skill: (s.skills.preflop + s.skills.postflop + s.skills.lectura) / 3,
      });
    }
  }
  const sc = finalScore(s);
  return { years, final: s, score: sc.total, title: sc.title, firstBustWeek, reachNL100, reachNL500 };
}

const median = (xs: number[]) => {
  const a = [...xs].sort((x, y) => x - y);
  return a.length ? a[Math.floor(a.length / 2)] : 0;
};
const eur = (v: number) => `${Math.round(v).toLocaleString('es-ES')} €`;
const yr = (w: number) => (w < 0 ? '—' : (w / C.WEEKS_PER_YEAR).toFixed(1));

it('balance', () => {
  const runs = Array.from({ length: SEEDS }, (_, i) => play(i + 1));
  const lines: string[] = [];
  lines.push(`# Informe de balance (${SEEDS} partidas de ${C.GAME_YEARS} años con el bot · ${FORMAT} · ${BACKGROUND})`, '');
  lines.push('| Año | Bankroll (mediana) | Límite máx. (mediana) | Seguidores | Fama | Habilidad |', '|---|---|---|---|---|---|');
  for (let y = 0; y < C.GAME_YEARS; y++) {
    const ys = runs.map((r) => r.years[y]).filter(Boolean);
    lines.push(
      `| ${y + 1} | ${eur(median(ys.map((v) => v.bankroll)))} | ${C.LIMITS[median(ys.map((v) => v.limit))]?.id ?? '—'} | ${Math.round(median(ys.map((v) => v.followers))).toLocaleString('es-ES')} | ${Math.round(median(ys.map((v) => v.fame)))} | ${Math.round(median(ys.map((v) => v.skill)))} |`,
    );
  }
  const busted1 = runs.filter((r) => r.firstBustWeek >= 0 && r.firstBustWeek < C.WEEKS_PER_YEAR).length;
  const bustedAny = runs.filter((r) => r.firstBustWeek >= 0).length;
  lines.push('', '## Hitos', '');
  lines.push(`- Bancarrota en el primer año: ${busted1}/${SEEDS} · alguna vez: ${bustedAny}/${SEEDS}`);
  lines.push(`- Años hasta NL100 (mediana): ${yr(median(runs.map((r) => (r.reachNL100 < 0 ? 1e9 : r.reachNL100))))}`);
  lines.push(`- Años hasta NL500 (mediana): ${yr(median(runs.map((r) => (r.reachNL500 < 0 ? 1e9 : r.reachNL500))))}`);
  lines.push(`- Partidas que llegan a NL500: ${runs.filter((r) => r.reachNL500 >= 0).length}/${SEEDS}`);
  lines.push(`- Escuela abierta al final: ${runs.filter((r) => r.final.school.open).length}/${SEEDS}`);
  lines.push(`- Patrocinio conseguido: ${runs.filter((r) => r.final.sponsor.totalEarned > 0 || r.final.sponsor.active).length}/${SEEDS}`);
  lines.push('', '## Ingresos acumulados al final (mediana)', '');
  const f = runs.map((r) => r.final);
  lines.push(`- Mesas: ${eur(median(f.map((s) => s.career.netEur)))} · rakeback: ${eur(median(f.map((s) => s.career.rakebackEur)))}`);
  lines.push(`- Streaming: ${eur(median(f.map((s) => s.stream.incomeEur)))} · patrocinio: ${eur(median(f.map((s) => s.sponsor.totalEarned)))}`);
  lines.push(`- Coaching: ${eur(median(f.map((s) => s.coaching.incomeEur)))} · escuela: ${eur(median(f.map((s) => s.school.incomeEur)))}`);
  lines.push(`- Staking (para ti): ${eur(median(f.map((s) => s.staking.paidToPlayer)))}`);
  lines.push(`- Gastos fijos: ${eur(median(f.map((s) => s.career.expensesEur)))} · compras: ${eur(median(f.map((s) => s.career.spentEur)))}`);
  lines.push('', '## Puntuación final', '');
  lines.push(`- Mediana: ${median(runs.map((r) => r.score))} · mínimo ${Math.min(...runs.map((r) => r.score))} · máximo ${Math.max(...runs.map((r) => r.score))}`);
  const titles = new Map<string, number>();
  for (const r of runs) titles.set(r.title, (titles.get(r.title) ?? 0) + 1);
  for (const t of C.FINAL_TITLES) if (titles.get(t.title)) lines.push(`- ${t.title}: ${titles.get(t.title)}`);
  const report = lines.join('\n') + '\n';
  writeFileSync('balance-report.md', report);
  process.stdout.write('\n' + report);
});
