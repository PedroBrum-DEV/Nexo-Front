// Íris: a assistente do Nexo. Tipos da API e funções puras (testadas em __tests__/iris.test.ts).
export type IrisLink = { type: 'doc' | 'empresa' | 'reuniao'; id: string; label: string };
export type IrisMsg = { at: number; w: 'u' | 'i'; text: string; links: IrisLink[]; failed?: boolean };
export type IrisChat = { companyId?: string | null; company?: string | null; logo?: string | null; msgs: IrisMsg[]; working: boolean; step?: string | null; used: number; limit: number; ai: boolean };
/** Uma linha da lista de conversas. companyId vazio = conversa geral. */
export type IrisChatRow = { companyId?: string | null; company?: string | null; logo?: string | null; who?: 'u' | 'i'; working?: boolean; last: string; updatedAt: number };
export type IrisDoc = { id: string; title: string; kind: 'modelo' | 'documento'; companyId?: string | null; company?: string | null; word: boolean; at: number; updatedAt: number };
export type IrisDocFull = IrisDoc & { content: string; changes: string[]; source?: string | null };

/** Pedidos prontos. Com reticências, o texto vai para o campo e a pessoa completa; os outros são enviados na hora. */
export const ASK_COMPANY: string[] = ['Estude esta empresa e escreva uma abordagem', 'Qual o CNPJ e o endereço da empresa?', 'O que ela vende e para quem?', 'Crie uma proposta para esta empresa'];
export const ASK_GENERAL: string[] = ['Quais empresas do Radar devo abordar primeiro?', 'Crie um modelo de proposta', 'Marque uma reunião com …'];
export const ASK_DOC: string[] = ['Faça um igual, mas para a empresa …', 'Mude no documento: …', 'Resuma os pontos principais'];
export const STUDY = ASK_COMPANY[0]!;

/** A resposta não saiu: a conversa oferece tentar de novo. O texto cobre as falhas gravadas antes de existir a marca. */
export const didFail = (m: Pick<IrisMsg, 'w' | 'text' | 'failed'>) => m.w === 'i' && (!!m.failed || m.text.startsWith('Tive um problema para responder agora'));
/** Pedido que fala "esta empresa": a mensagem mostra o logo e o nome dela. */
export const aboutCompany = (m: Pick<IrisMsg, 'w' | 'text'>) => m.w === 'u' && /\besta empresa\b/i.test(m.text);
/** O que aparece no lugar de "digitando". */
export const stepText = (step?: string | null) => (step ? `${step[0]!.toUpperCase()}${step.slice(1)}…` : 'digitando…');
export const clock = (at: number) => new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const days = (at: number, now: number) => Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
export function dayLabel(at: number, now = Date.now()) {
  const n = days(at, now);
  return n <= 0 ? 'Hoje' : n === 1 ? 'Ontem' : new Date(at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }) });
}
/** Hora de hoje, "Ontem" ou a data curta. */
export function shortWhen(at: number, now = Date.now()) {
  const n = days(at, now);
  return n <= 0 ? clock(at) : n === 1 ? 'Ontem' : new Date(at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

/** Quebra a resposta em linhas simples: a IA às vezes usa marcas de Markdown que o chat não desenha. */
export function lines(text: string): { text: string; kind: 'p' | 'li' | 'h' }[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const kind = /^#{1,4}\s/.test(l) ? 'h' as const : /^([-*•]|\d+[.)])\s/.test(l) ? 'li' as const : 'p' as const;
    const t = kind === 'h' ? l.replace(/^#+\s*/, '') : kind === 'li' ? l.replace(/^[-*•]\s+/, '• ') : l;
    return { kind, text: t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1') };
  });
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Documento em HTML para imprimir ou virar PDF. */
export const docHtml = (title: string, content: string) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  @page{margin:22mm}body{font-family:Georgia,"Times New Roman",serif;font-size:12pt;line-height:1.5;color:#111;margin:0;padding:32px}h1{font-size:18pt;margin:0 0 18pt}h2{font-size:13pt;margin:16pt 0 6pt}p{margin:0 0 8pt}@media print{body{padding:0}}
  </style></head><body><h1>${esc(title)}</h1>${content.split('\n').map((l) => (/^#+\s/.test(l) ? `<h2>${esc(l.replace(/^#+\s*/, ''))}</h2>` : l.trim() ? `<p>${esc(l)}</p>` : '')).join('')}</body></html>`;
/** Nome de arquivo sem acentos nem símbolos. */
export const fileName = (title: string) => title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]+/g, '').trim().slice(0, 80) || 'documento';
