// Planos da página de vendas e do app. A API (GET /api/plans) é quem manda; esta cópia aparece enquanto ela responde ou na demonstração.
export type PlanInfo = { id: string; name: string; priceCents: number; introCents: number; introMonths: number; yearCents: number; contactsPerDay: number; irisPerMonth: number; searchesPerMonth?: number }; // 0 = sem limite
export type Billing = 'mensal' | 'anual';
export const PLANS: PlanInfo[] = [
  { id: 'free', name: 'Free', priceCents: 0, introCents: 0, introMonths: 0, yearCents: 0, contactsPerDay: 2, irisPerMonth: 15, searchesPerMonth: 5 },
  { id: 'basico', name: 'Essencial', priceCents: 10000, introCents: 5000, introMonths: 3, yearCents: 90000, contactsPerDay: 5, irisPerMonth: 100, searchesPerMonth: 0 },
  { id: 'profissional', name: 'Profissional', priceCents: 20000, introCents: 10000, introMonths: 3, yearCents: 180000, contactsPerDay: 10, irisPerMonth: 300, searchesPerMonth: 0 },
  { id: 'empresa', name: 'Empresarial', priceCents: 40000, introCents: 20000, introMonths: 3, yearCents: 360000, contactsPerDay: 25, irisPerMonth: 1000, searchesPerMonth: 0 },
];
export const isFree = (p: { priceCents: number }) => p.priceCents === 0;
/** Só troca a cópia local se a API já devolver os campos novos (uma API antiga não tem o preço anual nem a Íris). */
export const usable = (l: unknown): l is PlanInfo[] => Array.isArray(l) && l.length > 0 && l.every((p) => p && p.contactsPerDay > 0 && p.irisPerMonth > 0 && (p.priceCents === 0 || (p.yearCents > 0 && p.introCents > 0)));
/** Mantém “R$ 100” na mesma linha. */
export const keep = (s: string) => s.replace(/R\$ /g, 'R$\u00A0');
export const reais = (cents: number) => {
  const [i, d] = (cents / 100).toFixed(2).split('.') as [string, string];
  return `R$ ${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${d === '00' ? '' : `,${d}`}`;
};
/** introUsed = mensalidades que a conta já pagou: o preço de entrada vale só para as primeiras. */
export const priceLine = (p: PlanInfo, b: Billing, introUsed = 0) => {
  if (isFree(p)) return { cents: 0, price: 'R$ 0', note: 'Sem cartão e sem prazo para acabar.' };
  if (b === 'anual') return { cents: p.yearCents / 12, price: reais(p.yearCents / 12), note: `${reais(p.yearCents)} pagos uma vez por ano.` };
  const left = p.introCents > 0 ? Math.max(0, p.introMonths - introUsed) : 0;
  if (!left) return { cents: p.priceCents, price: reais(p.priceCents), note: 'cobrados todo mês. Cancele quando quiser.' };
  return { cents: p.introCents, price: reais(p.introCents), note: `${left === 1 ? 'no próximo mês' : introUsed ? `nos próximos ${left} meses` : `nos ${left} primeiros meses`}. Depois, ${reais(p.priceCents)} por mês.` };
};
/** O que muda de um plano para o outro, em frases curtas. */
export const planRows = (p: PlanInfo) => [
  p.searchesPerMonth ? `${p.searchesPerMonth} buscas no Radar por mês` : 'Buscas sem limite mensal',
  `${p.contactsPerDay} primeiros contatos por dia`,
  `${p.irisPerMonth.toLocaleString('pt-BR')} mensagens à Íris por mês`,
];

// ---------------------------------------------------------------- plano da conta e uso
export type MeterKey = 'contatos' | 'iris' | 'buscas';
export type Meter = { key: MeterKey; used: number; limit: number; percent: number; period: 'dia' | 'mes'; resetsAt: number };
export type Subscription = { billing: Billing; until: number | null; cents: number; cancelled: boolean; auto: boolean; next: string | null; nextName: string | null; payUrl: string | null; late: boolean };
export type Pending = { plan: string; name: string; billing: Billing; at: number; cents: number; firstCents: number; url: string };
export type MyPlan = PlanInfo & { free: boolean; usage: Meter[]; introUsed: number; needsDocument: boolean; changeMode: 'checkout' | 'self' | 'admin'; subscription: Subscription | null; pending: Pending | null; old: boolean };

const nextMonth = (now: Date) => new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
/** Resposta de GET /api/plan. Um servidor de antes do Free não manda as barras prontas: monta com o que ele tem. */
export function readPlan(r: any, now = new Date()): MyPlan { // eslint-disable-line @typescript-eslint/no-explicit-any
  const base = { introUsed: 0, needsDocument: false, subscription: null, pending: null, ...r, free: r.free ?? r.priceCents === 0, old: !Array.isArray(r.usage) } as MyPlan;
  if (base.old) base.usage = r.irisPerMonth > 0 ? [{ key: 'iris', used: r.irisUsed ?? 0, limit: r.irisPerMonth, percent: Math.min(100, Math.round(((r.irisUsed ?? 0) * 100) / r.irisPerMonth)), period: 'mes', resetsAt: nextMonth(now) }] : [];
  return base;
}
export const demoPlan = (now = new Date()): MyPlan => ({
  ...PLANS[0]!, free: true, introUsed: 0, needsDocument: false, changeMode: 'admin', subscription: null, pending: null, old: false,
  usage: [
    { key: 'contatos', used: 1, limit: 2, percent: 50, period: 'dia', resetsAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() },
    { key: 'iris', used: 6, limit: 15, percent: 40, period: 'mes', resetsAt: nextMonth(now) },
    { key: 'buscas', used: 4, limit: 5, percent: 80, period: 'mes', resetsAt: nextMonth(now) },
  ],
});
export const METER: Record<MeterKey, { name: string; full: (m: Meter) => string }> = {
  contatos: { name: 'Primeiros contatos de hoje', full: (m) => `Você usou os ${m.limit} primeiros contatos de hoje` },
  iris: { name: 'Mensagens à Íris', full: (m) => `Você usou as ${m.limit} mensagens à Íris deste mês` },
  buscas: { name: 'Buscas no Radar', full: (m) => `Você usou as ${m.limit} buscas deste mês` },
};
export const meterOf = (p: { usage: Meter[] } | null | undefined, k: MeterKey) => p?.usage.find((m) => m.key === k) ?? null;
export const isFull = (m: Meter | null | undefined) => !!m && m.used >= m.limit;
/** O limite mais perto de acabar. */
export const tightest = (p: { usage: Meter[] } | null | undefined) => (p?.usage ?? []).reduce<Meter | null>((a, m) => (!a || m.percent > a.percent ? m : a), null);
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** Quando o limite volta: em horas para o do dia, com a data para o do mês. */
export function resetText(m: Pick<Meter, 'resetsAt' | 'period'>, now = Date.now()) {
  if (m.period === 'mes') { const d = new Date(m.resetsAt + 12 * 3_600_000); return `volta em 1º de ${MONTHS[d.getMonth()]}`; } // meio-dia: não muda de mês por causa do fuso do aparelho
  const min = Math.max(1, Math.round((m.resetsAt - now) / 60_000));
  return min < 60 ? `volta em ${min} min` : `volta em ${Math.floor(min / 60)} h${min % 60 && min < 600 ? ` ${min % 60} min` : ''}`;
}
export const dateBR = (ms: number) => new Date(ms).toLocaleDateString('pt-BR');
/** Situação da assinatura em uma frase. */
export function planStatus(p: MyPlan) {
  const s = p.subscription;
  if (p.free) return 'Grátis, sem prazo para acabar.';
  if (!s) return 'Liberado pela equipe do Nexo.';
  const until = s.until ? dateBR(s.until) : '';
  if (s.cancelled) return `Vale até ${until} e não renova. Depois a conta passa para o Free.`;
  if (s.late) return `A renovação venceu em ${until}. Pague para continuar no ${p.name}.`;
  if (s.nextName) return `Vale até ${until}. Depois passa para o ${s.nextName}, por ${reais(s.cents)} por ${s.billing === 'anual' ? 'ano' : 'mês'}.`;
  return `${reais(s.cents)} por ${s.billing === 'anual' ? 'ano' : 'mês'}. Renova em ${until}.`;
}
