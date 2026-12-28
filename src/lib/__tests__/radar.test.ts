import { describe, expect, it } from 'vitest';
import { blocker, count, isLead, matches, searchResult, needsSite, ratingText, searchError, searchLabel, waLink, type ProspectSummary, district } from '../radar';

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
  it('busca exige cidade e pedido', () => {
    expect(searchError('', 'barbearias sem site')).toMatch(/cidade/);
    expect(searchError('Curitiba', ' ')).toMatch(/que empresas/);
    expect(searchError('Curitiba', 'barbearias')).toBe('');
  });
  it('com pedido, vale o que combina ou falta conferir, mesmo com site em dia', () => {
    const f = (match: 'sim' | 'conferir' | 'nao') => p({ siteStatus: 'ok', fit: { match, score: 50, reasons: [] } });
    expect([f('sim'), f('conferir'), f('nao')].map(isLead)).toEqual([true, true, false]);
    expect(count([f('sim'), f('conferir'), f('nao')], 'oportunidades')).toBe(2);
    expect(count([f('sim'), f('conferir'), f('nao')], 'conferir')).toBe(1);
  });
  it('resume a busca', () => {
    const s = { id: 's', cidade: 'Curitiba', status: 'done' as const, found: 9, added: 3, noSite: 1, outdated: 1, ok: 1, skipped: 0, at: 0 };
    expect(searchResult({ ...s, pedido: 'x', match: 1, maybe: 2, no: 4 })).toBe('1 combina · 2 para conferir · 4 não combinam');
    expect(searchResult({ ...s, nicho: 'barbearia' })).toBe('3 empresas novas · 1 sem site · 1 com site ruim');
  });
  it('rótulos', () => {
    expect(searchLabel({ nicho: 'barbearia', bairro: 'Batel', cidade: 'Curitiba' })).toBe('barbearia em Batel, Curitiba');
    expect(searchLabel({ nicho: 'dentista', bairro: null, cidade: 'Curitiba' })).toBe('dentista em Curitiba');
    expect(ratingText(4.8, 213)).toBe('4,8 ★ (213)');
    expect(ratingText(null)).toBe('');
  });
});

describe('primeiro contato pelo WhatsApp do usuário', () => {
  const lim = { planPerDay: 5, sentToday: 0 };
  it('diz o que falta', () => {
    expect(blocker({ whatsapp: '5541999990000' }, 'Oi!', lim)).toBe('');
    expect(blocker({ whatsapp: '5541999990000' }, ' ', lim)).toMatch(/mensagem/);
    expect(blocker({ whatsapp: null }, 'Oi!', lim)).toMatch(/WhatsApp/);
    expect(blocker({ whatsapp: '55' }, 'Oi!', { planPerDay: 5, sentToday: 5 })).toMatch(/5 primeiros contatos/);
    expect(blocker({ whatsapp: '55' }, 'Oi!', { planPerDay: 0, sentToday: 50 })).toBe('');
  });
  it('link com o texto pronto', () => expect(waLink('+55 41 99999-0000', 'Oi, tudo bem?\nSou o Zé & cia')).toBe('https://wa.me/5541999990000?text=Oi%2C%20tudo%20bem%3F%0ASou%20o%20Z%C3%A9%20%26%20cia'));
});

describe('bairro do cartão', () => {
  const b = { inBairro: true, cidade: 'São Paulo' };
  it('número da rua não é bairro', () => {
    expect(district({ ...b, address: 'Rua das Flores, 140, São Paulo' })).toBe('São Paulo');
    expect(district({ ...b, address: 'Rua das Flores, 140 - Pinheiros, São Paulo' })).toBe('Pinheiros');
    expect(district({ ...b, bairro: 'Moema', address: 'Rua X, 1, São Paulo' })).toBe('Moema');
  });
});
