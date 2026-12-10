// Radar de sites: tipos da API e funções puras (testadas em __tests__/radar.test.ts).
// O servidor (nexo-api) busca as empresas no mapa (OpenStreetMap ou Google), confere o site, pesquisa, monta o protótipo e envia; aqui só mostramos, filtramos e editamos.
export type SiteStatus = 'pendente' | 'sem_site' | 'so_redes' | 'fora_do_ar' | 'ultrapassado' | 'ok';
export type Status = 'novo' | 'preparando' | 'pronto' | 'enviado' | 'respondeu' | 'negociando' | 'fechou' | 'perdido' | 'descartado' | 'nao_contatar';
export type PillTone = 'ia' | 'gold' | 'mute' | 'red' | 'green';

export type ProspectSummary = {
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
  highlights: string[]; services: Service[]; instagram?: string | null; facebook?: string | null; email?: string | null; message?: string | null; notes?: string | null;
  researchedAt: number; agentId?: string | null; convId?: string | null; prototypeUrl?: string | null; photos: PhotoView[];
  conversation?: { id: string; handoff: boolean; msgs: ConvMsg[] };
  deal?: Deal | null;
};
/** Negociação: a melhor oferta feita pela IA de vendas (conferida pelo servidor) e o fechamento. */
export type Deal = { text: string; item: string; cents: number; fullCents: number; discountPct: number; installments: number; bonus?: string | null; validUntil: number; offers: number; acceptedAt?: number | null; buyer?: string | null; email?: string | null;
  payMethod?: 'pix' | 'boleto' | null; payLink?: string | null; payCode?: string | null; payLine?: string | null; payCents?: number; payAt?: number | null; paidAt?: number | null; receiptAt?: number | null; receiptKind?: string | null };
export type PracticeReply = { reply: string; handoff?: boolean; notes: string[]; deal?: Deal | null };
export type PriceItem = { name: string; description: string; cents: number; price: string; todayCents?: number; todayPrice?: string | null };
export type RadarConfig = {
  agentId?: string | null; agency: string; sender: string; prices: PriceItem[]; pitch: string; priceInFirstMessage: boolean;
  dailyLimit: number; startHour: number; endHour: number; days: number[];
  maxDiscountPct: number; discountCashOnly: boolean; installments: number; deliveryDays: number; bonuses: string[]; offerValidDays: number; paymentMethods: string[];
  pixKey?: string | null; pixName?: string | null; pixCity?: string | null; onlyRadar: boolean;
  charging?: { asaas: boolean; sandbox: boolean; pix: boolean; boleto: boolean };
};
export type AgentView = { id: string; name: string; connected: boolean; active: boolean; phone?: string | null };
export type Search = { id: string; cidade: string; bairro?: string | null; nicho: string; status: 'running' | 'done' | 'error'; error?: string | null; found: number; added: number; noSite: number; outdated: number; ok: number; skipped: number; at: number; doneAt?: number };
/** Chamadas ao Google Places no mês e o teto (abaixo da cota gratuita): text = páginas de busca, photo = fotos, details = atualização de fotos. */
export type GoogleUsage = { month: string; text: { used: number; limit: number }; photo: { used: number; limit: number }; details: { used: number; limit: number } };
export const usageLeft = (u: { used: number; limit: number }) => (u.limit > 0 ? Math.max(0, u.limit - u.used) : Infinity);
/** "12 de 900" */
export const usageText = (u: { used: number; limit: number }) => (u.limit > 0 ? `${u.used} de ${u.limit}` : `${u.used} (sem teto)`);
export type RadarOverview = {
  provider: { search: string; simulated: boolean; ai: 'claude' | 'groq' | 'regras'; whatsapp: string; googleUsage?: GoogleUsage };
  config: RadarConfig; agents: AgentView[]; agent: AgentView | null;
  limits: { perDay: number; sentToday: number; window: string; openNow: boolean };
  searches: Search[];
  stats: Record<'total' | 'sem_site' | 'so_redes' | 'fora_do_ar' | 'ultrapassado' | 'ok' | 'pronto' | 'enviado' | 'respondeu' | 'negociando' | 'fechou', number>;
  prospects: ProspectSummary[];
};

export const SITE_LABEL: Record<SiteStatus, [string, PillTone]> = {
  pendente: ['Conferindo o site…', 'mute'], sem_site: ['Sem site', 'red'], so_redes: ['Só redes sociais', 'red'], fora_do_ar: ['Site fora do ar', 'red'],
  ultrapassado: ['Site ultrapassado', 'gold'], ok: ['Site em dia', 'green'],
};
export const STATUS_LABEL: Record<Status, [string, PillTone]> = {
  novo: ['Nova', 'mute'], preparando: ['IA pesquisando…', 'ia'], pronto: ['Pronta para enviar', 'ia'], enviado: ['Mensagem enviada', 'ia'], respondeu: ['Respondeu', 'green'],
  negociando: ['Em negociação', 'green'], fechou: ['Fechou', 'green'], perdido: ['Perdida', 'mute'], descartado: ['Descartada', 'mute'], nao_contatar: ['Não contatar', 'red'],
};

export type Filter = 'oportunidades' | 'sem_site' | 'ultrapassado' | 'prontas' | 'enviadas' | 'responderam' | 'fechadas' | 'descartadas' | 'todas';
export const FILTERS: [Filter, string][] = [
  ['oportunidades', 'Oportunidades'], ['sem_site', 'Sem site'], ['ultrapassado', 'Site ruim'], ['prontas', 'Prontas'], ['enviadas', 'Enviadas'],
  ['responderam', 'Responderam'], ['fechadas', 'Fechadas'], ['descartadas', 'Descartadas'], ['todas', 'Todas'],
];
const SENT: Status[] = ['enviado', 'respondeu', 'negociando', 'fechou', 'perdido'];
const OUT: Status[] = ['descartado', 'nao_contatar'];
/** Precisa de site novo? (sem site, só redes, fora do ar ou ultrapassado) */
export const needsSite = (p: Pick<ProspectSummary, 'siteStatus'>) => p.siteStatus !== 'ok' && p.siteStatus !== 'pendente';

export function matches(p: ProspectSummary, f: Filter): boolean {
  switch (f) {
    case 'oportunidades': return needsSite(p) && !OUT.includes(p.status) && !SENT.includes(p.status);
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
export function searchError(cidade: string, nicho: string): string {
  if (cidade.trim().length < 2) return 'Informe a cidade.';
  if (nicho.trim().length < 2) return 'Informe o nicho (por exemplo: barbearia, dentista, pizzaria).';
  return '';
}

export const NICHOS = ['Barbearia', 'Salão de beleza', 'Dentista', 'Clínica de estética', 'Pizzaria', 'Restaurante', 'Academia', 'Oficina mecânica', 'Pet shop', 'Advocacia', 'Contabilidade', 'Imobiliária'];

/** "Barbearia em Batel, Curitiba" */
export const searchLabel = (s: Pick<Search, 'nicho' | 'bairro' | 'cidade'>) => `${s.nicho} em ${s.bairro ? `${s.bairro}, ` : ''}${s.cidade}`;

/** Nota do Google: "4,8 ★ (213)" ou ''. */
export const ratingText = (r?: number | null, n = 0) => (r ? `${r.toFixed(1).replace('.', ',')} ★${n ? ` (${n})` : ''}` : '');

/** Preço digitado ("1500", "1.500,00", "R$ 900") em centavos; null se não for um preço. */
export function parsePrice(v: string): number | null {
  const t = v.replace(/r\$|\s/gi, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return Math.round(parseFloat(t.replace(/\./g, '').replace(',', '.')) * 100);
  if (/^\d+\.\d{1,2}$/.test(t)) return Math.round(parseFloat(t) * 100);
  return null;
}
export const money = (cents: number) => `R$ ${Math.floor(cents / 100).toLocaleString('pt-BR')},${String(cents % 100).padStart(2, '0')}`;
/** Preço de serviço do protótipo: vazio ou no formato R$ 120,00. */
export const priceOk = (v?: string | null) => !v || !v.trim() || /R\$ ?\d{1,3}(\.\d{3})*(,\d{2})?/.test(v);

/** O que falta para poder enviar a primeira mensagem (lista vazia = pode enviar). */
export function blockers(p: Prospect, o: Pick<RadarOverview, 'agent' | 'limits'>): string[] {
  const out: string[] = [];
  if (!p.prepared) out.push('Mande para a IA de vendas: ela pesquisa e monta o protótipo.');
  if (!p.whatsapp) out.push('Esta empresa não tem WhatsApp conhecido. Informe o número, se tiver.');
  if (!o.agent) out.push('Escolha o agente de vendas na configuração do Radar.');
  else if (!o.agent.connected) out.push(`Conecte o WhatsApp do agente ${o.agent.name}.`);
  else if (!o.agent.active) out.push(`Inicie o atendimento do agente ${o.agent.name} (ele responde quando a empresa escrever de volta).`);
  if (!o.limits.openNow) out.push(`Fora do horário comercial (${o.limits.window}).`);
  if (o.limits.sentToday >= o.limits.perDay) out.push(`Limite de ${o.limits.perDay} primeiros contatos por dia atingido.`);
  if (!p.message?.trim()) out.push('Escreva a mensagem.');
  return out;
}

/** Data e hora curtas, no fuso do aparelho: "03/03, 10:00". */
export const when = (ms?: number) => (ms ? new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

// ------------------------------------------------------------------ vendas (negócios fechados e valores)
export type PayState = 'pago' | 'conferir' | 'aguardando' | 'sem_cobranca';
export type SaleItem = { id: string; name: string; item: string; cents: number; fullCents: number; state: PayState; acceptedAt: number; payAt?: number | null; receiptAt?: number | null; paidAt?: number | null; whatsapp?: string | null; buyer?: string | null; cidade?: string | null; bairro?: string | null };
type Sum = { n: number; cents: number };
export type Sales = {
  month: string;
  totals: { fechado: Sum; pago: Sum; conferir: Sum; aguardando: Sum; sem_cobranca: Sum };
  items: SaleItem[];
  months: { month: string; n: number; closedCents: number; paidCents: number }[];
  funnel: { sent: number; replied: number; negotiating: number; won: number };
};
export const PAY_LABEL: Record<PayState, [string, PillTone]> = {
  pago: ['Pago', 'green'], conferir: ['Comprovante a conferir', 'gold'], aguardando: ['Aguardando comprovante', 'ia'], sem_cobranca: ['Sem cobrança', 'mute'],
};
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** "2026-12" → "dezembro de 2026" */
export const monthLabel = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MESES[(m ?? 1) - 1]} de ${y}`; };
export const monthShift = (ym: string, d: number) => { const [y, m] = ym.split('-').map(Number); const t = (y! * 12 + (m! - 1)) + d; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
