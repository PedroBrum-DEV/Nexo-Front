import { useCallback, useEffect, useState } from 'react';
import { live, remote } from './api';
import { SERVICES, WEEKS, totals, type Week } from './data';

// Números do painel: com a API, vêm de GET /api/stats/weekly; na demonstração, dos dados de exemplo.
export type Stats = { weeks: Week[]; services: [string, number][]; hasData: boolean };

const parseDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y!, m! - 1, d!); };

export function fromServer(r: any): Stats {
  const weeks: Week[] = (r.weeks as any[]).map((w) => ({ start: parseDay(w.start), days: w.days, heat: w.heat, conv: w.conversations ?? 0 }));
  const services: [string, number][] = (r.services as any[]).map((x) => [String(x[0]), Number(x[1])]);
  const t = r.totals ?? {};
  return { weeks, services, hasData: (t.booked ?? 0) + (t.cancelled ?? 0) + (t.conversations ?? 0) > 0 };
}

/** Exemplo: os percentuais dos dados de demonstração viram quantidades proporcionais aos agendamentos. */
export function demoStats(): Stats {
  const agend = WEEKS.reduce((a, w) => a + totals(w).agend, 0);
  return { weeks: WEEKS, services: SERVICES.map(([n, p]) => [n, Math.round((agend * p) / 100)]), hasData: true };
}

/** Participação de cada serviço, em %. */
export const sharePct = (s: [string, number][]): [string, number][] => { const tot = s.reduce((a, [, v]) => a + v, 0); return s.map(([n, v]) => [n, tot ? Math.round((v / tot) * 100) : 0]); };

export function useStats(agentId?: string) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loaded, setLoaded] = useState(!live);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    if (!live) return;
    setLoaded(false); setError('');
    remote.stats(`?weeks=8${agentId ? `&agentId=${encodeURIComponent(agentId)}` : ''}`)
      .then((r) => { setStats(fromServer(r)); setLoaded(true); })
      .catch((e: Error) => { setError(e.message); setLoaded(true); });
  }, [agentId]);
  useEffect(() => { reload(); }, [reload]);
  return { stats, loaded, error, reload };
}
