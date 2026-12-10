import { describe, expect, it } from 'vitest';
import { blockers, count, matches, money, needsSite, parsePrice, priceOk, ratingText, searchError, searchLabel, type Prospect, type ProspectSummary } from '../radar';

const base: ProspectSummary = { id: 'p', name: 'Barbearia Silva', reviews: 0, inBairro: true, siteStatus: 'sem_site', siteScore: 100, siteIssues: [], status: 'novo', photoCount: 0, prepared: false, createdAt: 0, updatedAt: 0 };
const p = (o: Partial<ProspectSummary>): ProspectSummary => ({ ...base, ...o });

describe('filtros do Radar', () => {
  it('oportunidades = precisa de site e ainda não foi contatada nem descartada', () => {
    expect(matches(p({}), 'oportunidades')).toBe(true);
    expect(matches(p({ siteStatus: 'ok' }), 'oportunidades')).toBe(false);
    expect(matches(p({ status: 'enviado' }), 'oportunidades')).toBe(false);
    expect(matches(p({ status: 'nao_contatar' }), 'oportunidades')).toBe(false);
    expect(matches(p({ siteStatus: 'pendente' }), 'oportunidades')).toBe(false);
  });
  it('sem site inclui só redes; site ruim inclui fora do ar', () => {
    expect(matches(p({ siteStatus: 'so_redes' }), 'sem_site')).toBe(true);
    expect(matches(p({ siteStatus: 'fora_do_ar' }), 'ultrapassado')).toBe(true);
    expect(matches(p({ siteStatus: 'ultrapassado', status: 'descartado' }), 'ultrapassado')).toBe(false);
  });
  it('enviadas, responderam, fechadas e descartadas', () => {
    const l = [p({ status: 'enviado' }), p({ status: 'respondeu' }), p({ status: 'negociando' }), p({ status: 'fechou' }), p({ status: 'perdido' }), p({ status: 'descartado' })];
    expect(count(l, 'enviadas')).toBe(5);
    expect(count(l, 'responderam')).toBe(2);
    expect(count(l, 'fechadas')).toBe(1);
    expect(count(l, 'descartadas')).toBe(2);
    expect(count(l, 'todas')).toBe(6);
  });
  it('precisa de site', () => {
    expect(needsSite({ siteStatus: 'ultrapassado' })).toBe(true);
    expect(needsSite({ siteStatus: 'ok' })).toBe(false);
  });
});

describe('formulário e formatação', () => {
  it('busca exige cidade e nicho', () => {
    expect(searchError('', 'barbearia')).toMatch(/cidade/);
    expect(searchError('Curitiba', ' ')).toMatch(/nicho/);
    expect(searchError('Curitiba', 'barbearia')).toBe('');
  });
  it('rótulos', () => {
    expect(searchLabel({ nicho: 'barbearia', bairro: 'Batel', cidade: 'Curitiba' })).toBe('barbearia em Batel, Curitiba');
    expect(searchLabel({ nicho: 'dentista', bairro: null, cidade: 'Curitiba' })).toBe('dentista em Curitiba');
    expect(ratingText(4.8, 213)).toBe('4,8 ★ (213)');
    expect(ratingText(null)).toBe('');
  });
  it('preços', () => {
    expect(parsePrice('1500')).toBe(150000);
    expect(parsePrice('1.500,00')).toBe(150000);
    expect(parsePrice('R$ 900')).toBe(90000);
    expect(parsePrice('49,9')).toBe(4990);
    expect(parsePrice('barato')).toBeNull();
    expect(money(150000)).toBe('R$ 1.500,00');
    expect(priceOk('R$ 120,00')).toBe(true);
    expect(priceOk('')).toBe(true);
    expect(priceOk('cento e vinte')).toBe(false);
  });
});

describe('o que falta para enviar', () => {
  const full: Prospect = { ...base, prepared: true, whatsapp: '5541999990000', message: 'Oi!', highlights: [], services: [], researchedAt: 1, photos: [] };
  const ok = { agent: { id: 'a', name: 'Comercial', connected: true, active: true }, limits: { perDay: 20, sentToday: 0, window: 'seg a sex, 9h às 18h', openNow: true } };
  it('pronto para enviar', () => { expect(blockers(full, ok)).toEqual([]); });
  it('lista cada pendência', () => {
    const b = blockers({ ...full, prepared: false, whatsapp: null, message: '' }, { agent: null, limits: { ...ok.limits, openNow: false, sentToday: 20 } });
    expect(b.length).toBe(6);
    expect(b.join(' ')).toMatch(/IA de vendas/);
    expect(b.join(' ')).toMatch(/horário comercial/);
  });
  it('agente desconectado ou parado', () => {
    expect(blockers(full, { ...ok, agent: { ...ok.agent, connected: false } })[0]).toMatch(/Conecte/);
    expect(blockers(full, { ...ok, agent: { ...ok.agent, active: false } })[0]).toMatch(/Inicie/);
  });
});
