import { describe, expect, it } from 'vitest';
import { PLANS, priceLine, reais, usable } from '../plans';

describe('planos', () => {
  it('formata em reais', () => { expect(reais(5000)).toBe('R$ 50'); expect(reais(360000)).toBe('R$ 3.600'); expect(reais(9990)).toBe('R$ 99,90'); });
  it('mensal mostra o preço de entrada e o normal', () => expect(priceLine(PLANS[0]!, 'mensal')).toEqual({ price: 'R$ 50', note: 'nos 3 primeiros meses. Depois, R$ 100 por mês.' }));
  it('anual mostra o equivalente por mês e o total', () => expect(priceLine(PLANS[2]!, 'anual')).toEqual({ price: 'R$ 300', note: 'R$ 3.600 pagos uma vez por ano.' }));
  it('cada plano tem limites maiores que o anterior', () => PLANS.slice(1).forEach((p, i) => {
    const a = PLANS[i]!; expect(p.contactsPerDay > a.contactsPerDay && p.irisPerMonth > a.irisPerMonth && p.priceCents > a.priceCents).toBe(true);
  }));
  it('ignora a resposta de uma API antiga', () => { expect(usable([{ id: 'basico', priceCents: 9900 }])).toBe(false); expect(usable(PLANS)).toBe(true); });
});
