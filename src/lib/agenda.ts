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

// ------------------------------------------------------------------ calendário na tela
/** Compromisso que veio do Google. Com hora: start e end. Dia inteiro: day até until (que não entra). */
export type GoogleEvent = { id: string; title: string; place?: string | null; url?: string | null; meet?: string | null; start?: number; end?: number; day?: string; until?: string };
export type GoogleStatus = { available: boolean; connected: boolean; broken: boolean; email?: string | null; error?: string };
export type AgendaData = { meetings: Meeting[]; events: GoogleEvent[]; google: GoogleStatus };
export type CalItem = { key: string; title: string; start: number; end: number; allDay: boolean; meeting?: Meeting; event?: GoogleEvent };

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const startOfDay = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
/** Soma dias pelo calendário (e não de 24 em 24 horas, que erra na mudança de horário de verão). */
export const addDays = (ms: number, n: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
export const addMonths = (ms: number, n: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
export const monthTitle = (ms: number) => { const d = new Date(ms), m = MONTHS[d.getMonth()]!; return `${m[0]!.toUpperCase()}${m.slice(1)} de ${d.getFullYear()}`; };
export const longDay = (ms: number) => { const d = new Date(ms); return `${['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'][d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
export const weekDays = (ms: number) => { const s = addDays(ms, -new Date(ms).getDay()); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
/** Semanas inteiras que cobrem o mês (4 a 6 linhas), começando no domingo. */
export function monthDays(ms: number): number[] {
  const first = addMonths(ms, 0), s = addDays(first, -new Date(first).getDay()), next = addMonths(ms, 1);
  const out: number[] = [];
  for (let i = 0; i < 42; i++) { const d = addDays(s, i); if (i % 7 === 0 && d >= next) break; out.push(d); }
  return out;
}
const dayMs = (iso: string) => { const [y, m, d] = iso.split('-').map(Number) as [number, number, number]; return new Date(y, m - 1, d).getTime(); };

/** Junta reuniões do Nexo e compromissos do Google numa lista só, em ordem. Reunião cancelada sai do calendário. */
export function calItems(d: Pick<AgendaData, 'meetings' | 'events'>): CalItem[] {
  return [
    ...d.meetings.filter((m) => m.status === 'marcada').map((m) => ({ key: m.id, title: eventTitle(m), start: m.start, end: m.end, allDay: false, meeting: m })),
    ...d.events.flatMap((e): CalItem[] => (e.day && e.until ? [{ key: `g${e.id}`, title: e.title, start: dayMs(e.day), end: dayMs(e.until), allDay: true, event: e }]
      : e.start != null && e.end != null ? [{ key: `g${e.id}`, title: e.title, start: e.start, end: e.end, allDay: e.end - e.start >= DAY, event: e }] : [])),
  ].sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start || b.end - a.end);
}
export const itemsOn = (items: CalItem[], day: number) => { const next = addDays(day, 1); return items.filter((i) => i.start < next && (i.end > day || i.start >= day)); };

/** Lado a lado quando os horários se cruzam: em que coluna cada um fica e quantas colunas o grupo tem. */
export function lanes(items: CalItem[]): { item: CalItem; lane: number; of: number }[] {
  const out: { item: CalItem; lane: number; of: number }[] = [];
  let group: typeof out = [], ends: number[] = [], until = 0;
  const close = () => { for (const g of group) g.of = ends.length; out.push(...group); group = []; ends = []; };
  for (const item of [...items].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (group.length && item.start >= until) close();
    let lane = ends.findIndex((e) => e <= item.start);
    if (lane < 0) lane = ends.length;
    ends[lane] = item.end; until = group.length ? Math.max(until, item.end) : item.end;
    group.push({ item, lane, of: 1 });
  }
  close();
  return out;
}
/** Horário sugerido ao tocar num dia: a próxima hora cheia, se for hoje; senão, 9h. */
export function suggestTime(day: number, now = Date.now()): string {
  if (ymd(day) !== ymd(now)) return '09:00';
  const h = new Date(now).getHours() + 1;
  return h > 22 ? '' : `${pad(h)}:00`;
}
