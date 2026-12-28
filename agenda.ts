// Agenda: reuniões do usuário. Funções puras (testadas em __tests__/agenda.test.ts).
export type Meeting = {
  id: string; title: string; start: number; end: number; durationMin: number; place?: string | null; notes?: string | null;
  status: 'marcada' | 'cancelada'; companyId?: string | null; company?: string | null; updatedAt: number;
};
export type DayGroup = { key: string; label: string; items: Meeting[] };

const pad = (n: number) => String(n).padStart(2, '0');
/** AAAA-MM-DD no fuso do aparelho. */
export const ymd = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const dmy = (ms: number) => { const d = new Date(ms); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const hhmm = (ms: number) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const DAY = 86_400_000;

export function dayLabel(ms: number, now = Date.now()): string {
  const k = ymd(ms);
  if (k === ymd(now)) return 'Hoje';
  if (k === ymd(now + DAY)) return 'Amanhã';
  if (k === ymd(now - DAY)) return 'Ontem';
  const d = new Date(ms);
  const wd = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()]!;
  return `${wd}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/** Agrupa por dia, mantendo a ordem recebida. */
export function groupByDay(items: Meeting[], now = Date.now()): DayGroup[] {
  const out: DayGroup[] = [];
  for (const a of items) {
    const key = ymd(a.start);
    let g = out[out.length - 1];
    if (!g || g.key !== key) { g = { key, label: dayLabel(a.start, now), items: [] }; out.push(g); }
    g.items.push(a);
  }
  return out;
}
export const range = (a: Pick<Meeting, 'start' | 'end'>) => `${hhmm(a.start)}–${hhmm(a.end)}`;

/** Coloca as barras (ou os dois-pontos) enquanto a pessoa digita só números. */
export const maskDate = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); };
export const maskTime = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; };
/** "05/01/2027" + "14:30" em milissegundos; null se o dia ou a hora não existir. */
export function parseWhen(date: string, time: string): number | null {
  const a = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date.trim()), b = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!a || !b) return null;
  const [d, m, y, h, mi] = [a[1], a[2], a[3], b[1], b[2]].map(Number) as [number, number, number, number, number];
  const t = new Date(y, m - 1, d, h, mi);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d && h < 24 && mi < 60 ? t.getTime() : null;
}

export const eventTitle = (m: Meeting) => (m.company && !m.title.includes(m.company) ? `${m.title} - ${m.company}` : m.title);
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
/** Página do Google Agenda com a reunião preenchida (Android e computador). */
export const googleUrl = (m: Meeting) => 'https://calendar.google.com/calendar/render?action=TEMPLATE'
  + Object.entries({ text: eventTitle(m), dates: `${utc(m.start)}/${utc(m.end)}`, location: m.place ?? '', details: m.notes ?? '' }).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('');

const ics = (s: string) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** Arquivo de calendário de uma reunião (iPhone). */
export const icsFile = (m: Meeting) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nexo//Agenda//PT', 'BEGIN:VEVENT', `UID:${m.id}@nexo`, `DTSTAMP:${utc(m.updatedAt)}`, `DTSTART:${utc(m.start)}`, `DTEND:${utc(m.end)}`, `SUMMARY:${ics(eventTitle(m))}`,
  ...(m.place ? [`LOCATION:${ics(m.place)}`] : []), ...(m.notes ? [`DESCRIPTION:${ics(m.notes)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT30M', 'DESCRIPTION:Reunião', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');

// ------------------------------------------------------------------ calendário do celular
/** O que já foi colocado no calendário do aparelho: reunião -> evento. */
export type Synced = Record<string, { event: string; at: number; start: number }>;
/** O que falta criar, mudar e apagar no aparelho. `from` = início do período que a API devolveu: antes dele, sumir da lista não é ter sido apagada. */
export function syncPlan(list: Meeting[], done: Synced, from: number, now = Date.now()): { create: Meeting[]; update: Meeting[]; remove: string[] } {
  const on = list.filter((m) => m.status === 'marcada'), ids = new Set(on.map((m) => m.id));
  return {
    create: on.filter((m) => !done[m.id] && m.end > now),
    update: on.filter((m) => done[m.id] && done[m.id]!.at !== m.updatedAt),
    remove: Object.keys(done).filter((id) => !ids.has(id) && done[id]!.start >= from),
  };
}
