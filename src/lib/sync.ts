import { live, remote } from './api';
import { DAY, ymd } from './agenda';
import { canSync, syncMeetings, type SyncResult } from './calendar';

/** Início do período que a agenda carrega: 30 dias atrás, à meia-noite. */
export const windowStart = () => { const d = new Date(Date.now() - 30 * DAY); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const fetchMeetings = () => remote.meetings(ymd(windowStart()));
/** Busca as reuniões e copia para o calendário do aparelho. Falha em silêncio: a agenda do Nexo continua valendo. */
export async function refreshCalendar(doc: string, ask: boolean): Promise<SyncResult> {
  if (!live || !canSync || !doc) return 'indisponivel';
  try {
    // com o Google conectado as reuniões já chegam por lá: copiar também para o aparelho mostraria cada uma duas vezes
    const day = ymd(Date.now()), { google } = await remote.agenda(day, day);
    return await syncMeetings(doc, google.connected ? [] : await fetchMeetings(), windowStart(), ask && !google.connected);
  } catch { return 'indisponivel'; }
}
