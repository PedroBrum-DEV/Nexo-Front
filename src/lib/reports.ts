import { agents0, totals, weekLabelOf } from './data';
import type { Stats } from './stats';

export type Period = 'sem' | '4' | '8';
export const PERIODS: [Period, string][] = [['sem', 'Esta semana'], ['4', '4 semanas'], ['8', '8 semanas']];
export const PERIOD_LABEL: Record<Period, string> = { sem: 'Esta semana', '4': 'Últimas 4 semanas', '8': 'Últimas 8 semanas' };
export const SAMPLE_AGENT_ID = agents0[0]!.id; // na demonstração só este agente tem números

export type ReportRow = { label: string; conv: number; agend: number; remar: number; cancel: number; rate: number };
const rate = (a: number, c: number) => (c ? Math.round((a / c) * 1000) / 10 : 0);

// Números do período (as últimas semanas de `stats`). Sem dados, tudo zero.
export function buildReport(period: Period, stats: Stats | null) {
  const all = stats?.weeks ?? [];
  const k = period === 'sem' ? 1 : period === '4' ? 4 : 8;
  const last = all.length - 1;
  const idx = all.map((_, i) => i).slice(Math.max(0, all.length - k));
  const has = !!stats?.hasData;
  const rows: ReportRow[] = idx.map((i) => {
    const wk = all[i]!;
    const n = i === last ? wk.days.filter(Boolean).length : 7; // a semana atual ainda está em andamento
    const t = has ? totals(wk, n) : { conv: 0, agend: 0, remar: 0, cancel: 0 };
    return { label: weekLabelOf(wk), conv: t.conv, agend: t.agend, remar: t.remar, cancel: t.cancel, rate: rate(t.agend, t.conv) };
  });
  const sum = rows.reduce((a, r) => ({ conv: a.conv + r.conv, agend: a.agend + r.agend, remar: a.remar + r.remar, cancel: a.cancel + r.cancel }), { conv: 0, agend: 0, remar: 0, cancel: 0 });
  const total: ReportRow = { label: 'Total', ...sum, rate: rate(sum.agend, sum.conv) };
  // serviços: os do período inteiro (o servidor devolve as 8 semanas); proporcionais ao total do período
  const all8 = (stats?.services ?? []).reduce((a, [, v]) => a + v, 0);
  const services: [string, number][] = (stats?.services ?? []).map(([n, v]) => [n, has && all8 ? Math.round((v / all8) * total.agend) : 0]);
  return { rows, total, services };
}
export const pctText = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;
