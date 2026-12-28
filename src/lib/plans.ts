// Planos mostrados na página de vendas. A API (GET /api/plans) é quem manda; esta cópia aparece enquanto ela responde ou na demonstração.
export type PlanInfo = { id: string; name: string; priceCents: number; introCents: number; introMonths: number; yearCents: number; contactsPerDay: number; irisPerMonth: number };
export type Billing = 'mensal' | 'anual';
export const PLANS: PlanInfo[] = [
  { id: 'basico', name: 'Essencial', priceCents: 10000, introCents: 5000, introMonths: 3, yearCents: 90000, contactsPerDay: 5, irisPerMonth: 100 },
  { id: 'profissional', name: 'Profissional', priceCents: 20000, introCents: 10000, introMonths: 3, yearCents: 180000, contactsPerDay: 10, irisPerMonth: 300 },
  { id: 'empresa', name: 'Empresarial', priceCents: 40000, introCents: 20000, introMonths: 3, yearCents: 360000, contactsPerDay: 25, irisPerMonth: 1000 },
];
/** Só troca a cópia local se a API já devolver os campos novos (uma API antiga não tem o preço anual nem a Íris). */
export const usable = (l: unknown): l is PlanInfo[] => Array.isArray(l) && l.length > 0 && l.every((p) => p && p.yearCents > 0 && p.introCents > 0 && p.contactsPerDay > 0 && p.irisPerMonth > 0);
export const reais = (cents: number) => {
  const [i, d] = (cents / 100).toFixed(2).split('.') as [string, string];
  return `R$ ${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${d === '00' ? '' : `,${d}`}`;
};
export const priceLine = (p: PlanInfo, b: Billing) => (b === 'anual'
  ? { price: reais(p.yearCents / 12), note: `${reais(p.yearCents)} pagos uma vez por ano.` }
  : { price: reais(p.introCents), note: `nos ${p.introMonths} primeiros meses. Depois, ${reais(p.priceCents)} por mês.` });
