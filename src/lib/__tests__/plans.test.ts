import { describe, expect, it } from 'vitest';
import { demoPlan, isFull, meterOf, planRows, PLANS, planStatus, priceLine, readPlan, reais, resetText, tightest, usable, type MyPlan } from '../plans';

const [free, basico, pro, empresa] = PLANS as [typeof PLANS[0], typeof PLANS[0], typeof PLANS[0], typeof PLANS[0]];
const mine = (x: Partial<MyPlan>): MyPlan => ({ ...demoPlan(), ...pro, free: false, ...x });
const sub = { billing: 'mensal' as const, until: new Date(2027, 1, 1, 12).getTime(), cents: 20000, cancelled: false, auto: true, next: null, nextName: null, payUrl: null, late: false };

describe('planos', () => {
  it('formata em reais', () => { expect(reais(5000)).toBe('R$ 50'); expect(reais(360000)).toBe('R$ 3.600'); expect(reais(9990)).toBe('R$ 99,90'); });
  it('mensal mostra o preço de entrada e o normal', () => expect(priceLine(basico, 'mensal')).toEqual({ cents: 5000, price: 'R$ 50', note: 'nos 3 primeiros meses. Depois, R$ 100 por mês.' }));
  it('o preço de entrada acaba junto com as mensalidades já pagas', () => {
    expect(priceLine(pro, 'mensal', 1).note).toBe('nos próximos 2 meses. Depois, R$ 200 por mês.'); expect(priceLine(pro, 'mensal', 2).note).toBe('no próximo mês. Depois, R$ 200 por mês.');
    expect(priceLine(pro, 'mensal', 3)).toEqual({ cents: 20000, price: 'R$ 200', note: 'cobrados todo mês. Cancele quando quiser.' });
  });
  it('anual mostra o equivalente por mês e o total', () => expect(priceLine(empresa, 'anual')).toEqual({ cents: 30000, price: 'R$ 300', note: 'R$ 3.600 pagos uma vez por ano.' }));
  it('o primeiro plano é o Free, igual no mensal e no anual', () => { expect(free.name).toBe('Free'); expect(priceLine(free, 'anual')).toEqual(priceLine(free, 'mensal')); expect(priceLine(free, 'mensal').price).toBe('R$ 0'); });
  it('cada plano tem limites maiores que o anterior', () => PLANS.slice(1).forEach((p, i) => {
    const a = PLANS[i]!; expect(p.contactsPerDay > a.contactsPerDay && p.irisPerMonth > a.irisPerMonth && p.priceCents > a.priceCents).toBe(true);
  }));
  it('só o Free limita as buscas', () => { expect(planRows(free)[0]).toBe('5 buscas no Radar por mês'); expect(planRows(basico)[0]).toBe('Buscas sem limite mensal'); });
  it('ignora a resposta de uma API antiga', () => { expect(usable([{ id: 'basico', priceCents: 9900 }])).toBe(false); expect(usable(PLANS)).toBe(true); });
});

describe('uso do plano', () => {
  const now = new Date(2026, 11, 30, 18, 30).getTime();
  it('diz quando volta', () => {
    expect(resetText({ period: 'dia', resetsAt: new Date(2026, 11, 31).getTime() }, now)).toBe('volta em 5 h 30 min');
    expect(resetText({ period: 'dia', resetsAt: now + 40 * 60_000 }, now)).toBe('volta em 40 min');
    expect(resetText({ period: 'dia', resetsAt: now + 14.5 * 3_600_000 }, now)).toBe('volta em 14 h');
    expect(resetText({ period: 'mes', resetsAt: new Date(2027, 0, 1).getTime() }, now)).toBe('volta em 1º de janeiro');
  });
  it('acha o limite mais apertado e o que acabou', () => {
    const p = demoPlan(); expect(tightest(p)?.key).toBe('buscas'); expect(isFull(meterOf(p, 'buscas'))).toBe(false); expect(isFull({ ...meterOf(p, 'iris')!, used: 15 })).toBe(true); expect(meterOf(null, 'iris')).toBeNull();
  });
  it('lê a resposta de um servidor antigo', () => {
    const p = readPlan({ ...basico, irisUsed: 40, changeMode: 'admin' }); expect(p.old).toBe(true); expect(p.free).toBe(false); expect(p.usage).toHaveLength(1); expect(p.usage[0]!.percent).toBe(40);
  });
  it('resume a assinatura em uma frase', () => {
    expect(planStatus(demoPlan())).toContain('Grátis'); expect(planStatus(mine({}))).toBe('Liberado pela equipe do Nexo.');
    expect(planStatus(mine({ subscription: sub }))).toBe('R$ 200 por mês. Renova em 01/02/2027.');
    expect(planStatus(mine({ subscription: { ...sub, cancelled: true } }))).toContain('não renova');
    expect(planStatus(mine({ subscription: { ...sub, next: 'basico', nextName: 'Essencial', cents: 10000 } }))).toBe('Vale até 01/02/2027. Depois passa para o Essencial, por R$ 100 por mês.');
    expect(planStatus(mine({ subscription: { ...sub, late: true } }))).toContain('venceu');
  });
});
