// Radar: tipos da API e funções puras (testadas em __tests__/radar.test.ts).
// O servidor (nexo-api) busca as empresas no mapa (OpenStreetMap ou Google), confere cada uma, e aqui só mostramos, filtramos e editamos.
export type SiteStatus = 'pendente' | 'sem_site' | 'so_redes' | 'fora_do_ar' | 'ultrapassado' | 'ok';
export type Status = 'novo' | 'preparando' | 'pronto' | 'enviado' | 'respondeu' | 'negociando' | 'fechou' | 'perdido' | 'descartado' | 'nao_contatar';
export type PillTone = 'ia' | 'gold' | 'mute' | 'red' | 'green';

/** O quanto a empresa combina com o pedido da busca. "conferir" = o servidor não conseguiu confirmar. */
export type Fit = { match: 'sim' | 'conferir' | 'nao'; score: number; reasons: string[]; offer?: string | null; pedido?: string | null };
export type ProspectSummary = {
  fit?: Fit | null; instagram?: string | null; logo?: string | null; siteOffer?: boolean;
  id: string; name: string; nicho?: string | null; bairro?: string | null; cidade?: string | null; address?: string | null;
  phone?: string | null; whatsapp?: string | null; website?: string | null; rating?: number | null; reviews: number; inBairro: boolean;
  siteStatus: SiteStatus; siteScore: number; siteIssues: string[]; status: Status; searchId?: string; photo?: string | null; photoCount: number;
  prepared: boolean; error?: string | null; createdAt: number; updatedAt: number; sentAt?: number; repliedAt?: number;
};
export type Service = { name: string; price?: string | null };
export type PhotoView = { url: string; source: 'site' | 'google-empresa' | 'google'; author?: string | null };
export type ConvMsg = { w: 'c' | 's' | 'h'; text: string; at: number };
export type Prospect = ProspectSummary & {
  mapsUrl?: string | null; hours?: string | null; summary?: string | null; headline?: string | null; subheadline?: string | null; about?: string | null;
  highlights: string[]; services: Service[]; facebook?: string | null; email?: string | null; message?: string | null; notes?: string | null;
  researchedAt: number; agentId?: string | null; convId?: string | null; prototypeUrl?: string | null; photos: PhotoView[];
  conversation?: { id: string; handoff: boolean; msgs: ConvMsg[] };
};
export type RadarConfig = { offer?: string };
export type Search = { id: string; cidade: string; bairro?: string | null; nicho?: string | null; status: 'running' | 'done' | 'error'; error?: string | null; found: number; added: number; noSite: number; outdated: number; ok: number; skipped: number; at: number; doneAt?: number;
  pedido?: string | null; oferta?: string | null; igMode?: string; criterios?: string[]; avisos?: string[]; match?: number; maybe?: number; no?: number };
/** Chamadas ao Google Places no mês e o teto (abaixo da cota gratuita): text = páginas de busca, photo = fotos, details = atualização de fotos. */
export type GoogleUsage = { month: string; text: { used: number; limit: number }; photo: { used: number; limit: number }; details: { used: number; limit: number } };
export const usageLeft = (u: { used: number; limit: number }) => (u.limit > 0 ? Math.max(0, u.limit - u.used) : Infinity);
/** "12 de 900" */
export const usageText = (u: { used: number; limit: number }) => (u.limit > 0 ? `${u.used} de ${u.limit}` : `${u.used} (sem teto)`);
export type RadarOverview = {
  provider: { search: string; simulated: boolean; ai: string; instagram?: string; googleUsage?: GoogleUsage };
  config: RadarConfig;
  limits: { planPerDay: number; sentToday: number }; // primeiros contatos do dia (planPerDay 0 = sem limite)
  searches: Search[];
  prospects: ProspectSummary[];
  logosPending?: boolean; // o servidor ainda está buscando logos das empresas antigas
};

/** Bairro para a lista. O endereço sem bairro termina em "rua, número, cidade": número não é bairro. */
export function district(p: Pick<ProspectSummary, 'bairro' | 'inBairro' | 'address' | 'cidade'>): string {
  if (p.bairro && p.inBairro) return p.bairro;
  const part = p.address?.split(',').slice(-2, -1)[0]?.split(' - ').slice(1).pop()?.trim() ?? '';
  return /[a-zà-ú]{3}/i.test(part) ? part : p.cidade ?? '';
}

export const SITE_LABEL: Record<SiteStatus, [string, PillTone]> = {
  pendente: ['Conferindo o site…', 'mute'], sem_site: ['Sem site', 'red'], so_redes: ['Só redes sociais', 'red'], fora_do_ar: ['Site fora do ar', 'red'],
  ultrapassado: ['Site ultrapassado', 'gold'], ok: ['Site em dia', 'green'],
};
export const STATUS_LABEL: Record<Status, [string, PillTone]> = {
  novo: ['Nova', 'mute'], preparando: ['Preparando…', 'ia'], pronto: ['Mensagem pronta', 'ia'], enviado: ['Contato feito', 'ia'], respondeu: ['Respondeu', 'green'],
  negociando: ['Em negociação', 'green'], fechou: ['Fechou', 'green'], perdido: ['Perdida', 'mute'], descartado: ['Descartada', 'mute'], nao_contatar: ['Não contatar', 'red'],
};

export const MATCH_LABEL: Record<Fit['match'], [string, PillTone]> = { sim: ['Combina', 'green'], conferir: ['Conferir', 'gold'], nao: ['Não combina', 'mute'] };

export type Filter = 'oportunidades' | 'combina' | 'conferir' | 'sem_site' | 'ultrapassado' | 'prontas' | 'enviadas' | 'responderam' | 'fechadas' | 'descartadas' | 'todas';
export const FILTERS: [Filter, string][] = [
  ['oportunidades', 'Oportunidades'], ['combina', 'Combinam'], ['conferir', 'Conferir'], ['sem_site', 'Sem site'], ['ultrapassado', 'Site ruim'], ['prontas', 'Prontas'], ['enviadas', 'Enviadas'],
  ['responderam', 'Responderam'], ['fechadas', 'Fechadas'], ['descartadas', 'Descartadas'], ['todas', 'Todas'],
];
const SENT: Status[] = ['enviado', 'respondeu', 'negociando', 'fechou', 'perdido'];
const OUT: Status[] = ['descartado', 'nao_contatar'];
/** Vale trabalhar? Com pedido, vale o que combina ou falta conferir; nas buscas antigas, quem precisa de site. */
export const isLead = (p: Pick<ProspectSummary, 'siteStatus' | 'fit'>) => (p.fit ? p.fit.match !== 'nao' : needsSite(p));
/** Precisa de site novo? (sem site, só redes, fora do ar ou ultrapassado) */
export const needsSite = (p: Pick<ProspectSummary, 'siteStatus'>) => p.siteStatus !== 'ok' && p.siteStatus !== 'pendente';

export function matches(p: ProspectSummary, f: Filter): boolean {
  switch (f) {
    case 'combina': return p.fit?.match === 'sim' && !OUT.includes(p.status);
    case 'conferir': return p.fit?.match === 'conferir' && !OUT.includes(p.status);
    case 'oportunidades': return isLead(p) && !OUT.includes(p.status) && !SENT.includes(p.status);
    case 'sem_site': return (p.siteStatus === 'sem_site' || p.siteStatus === 'so_redes') && !OUT.includes(p.status);
    case 'ultrapassado': return (p.siteStatus === 'ultrapassado' || p.siteStatus === 'fora_do_ar') && !OUT.includes(p.status);
    case 'prontas': return p.status === 'pronto';
    case 'enviadas': return SENT.includes(p.status);
    case 'responderam': return p.status === 'respondeu' || p.status === 'negociando';
    case 'fechadas': return p.status === 'fechou';
    case 'descartadas': return OUT.includes(p.status) || p.status === 'perdido';
    default: return true;
  }
}
export const count = (list: ProspectSummary[], f: Filter) => list.filter((p) => matches(p, f)).length;
export const alreadySent = (s: Status) => SENT.includes(s) || s === 'nao_contatar';

/** Texto de erro do formulário de busca, ou '' se está tudo certo. */
export function searchError(cidade: string, pedido: string): string {
  if (pedido.trim().length < 5) return 'Conte que empresas você procura (por exemplo: academias com Instagram parado).';
  if (cidade.trim().length < 2) return 'Informe a cidade.';
  return '';
}

/** Pedidos de exemplo: [o que procura, o que oferece]. */
export const IDEAS: [string, string][] = [
  ['Academias com Instagram parado', 'Gestão de Instagram'], ['Especialistas que combinam com podcast', 'Produção de podcast'], ['Lojas de roupa com site antigo', 'Loja virtual'], ['Clínicas sem site ou com site ruim', 'Criação de sites'],
];

/** Resultado da última busca em uma frase. */
export function searchResult(s: Search): string {
  if (!s.pedido) return `${s.added} ${s.added === 1 ? 'empresa nova' : 'empresas novas'} · ${s.noSite} sem site · ${s.outdated} com site ruim`;
  return `${s.match ?? 0} ${s.match === 1 ? 'combina' : 'combinam'} · ${s.maybe ?? 0} para conferir · ${s.no ?? 0} não ${s.no === 1 ? 'combina' : 'combinam'}`;
}

/** "Barbearia em Batel, Curitiba" */
export const searchLabel = (s: Pick<Search, 'nicho' | 'bairro' | 'cidade' | 'pedido'>) => `${s.nicho || s.pedido} em ${s.bairro ? `${s.bairro}, ` : ''}${s.cidade}`;

/** Nota do Google: "4,8 ★ (213)" ou ''. */
export const ratingText = (r?: number | null, n = 0) => (r ? `${r.toFixed(1).replace('.', ',')} ★${n ? ` (${n})` : ''}` : '');

/** Por que ainda não dá para fazer o primeiro contato ('' = pode). */
export function blocker(p: Pick<Prospect, 'whatsapp'>, message: string, limits: RadarOverview['limits']): string {
  if (!message.trim()) return 'Escreva a mensagem ou peça à Íris.';
  if (!p.whatsapp) return 'Informe o WhatsApp da empresa para enviar.';
  if (limits.planPerDay > 0 && limits.sentToday >= limits.planPerDay) return `Você já fez os ${limits.planPerDay} primeiros contatos de hoje. Amanhã libera de novo.`;
  return '';
}
/** Abre o WhatsApp do usuário com a mensagem pronta para a empresa. */
export const waLink = (phone: string, message: string) => `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

/** Data e hora curtas, no fuso do aparelho: "03/03, 10:00". */
export const when = (ms?: number) => (ms ? new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
