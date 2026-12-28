import type { Meeting } from './agenda';
// Navegador: um site não pode escrever no calendário do aparelho. A tela usa a assinatura do calendário e o botão de cada reunião.
export type SyncResult = 'ok' | 'sem_permissao' | 'indisponivel';
export const canSync: boolean = false;
export async function syncMeetings(_doc: string, _list: Meeting[], _from: number, _ask: boolean): Promise<SyncResult> { return 'indisponivel'; }
