import { describe, expect, it } from 'vitest';
import { addDays, calItems, dayLabel, itemsOn, lanes, monthDays, monthTitle, suggestTime, weekDays, dmy, eventTitle, googleUrl, groupByDay, icsFile, maskDate, maskTime, parseWhen, range, syncPlan, ymd, type Meeting } from '../agenda';

const at = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const NOW = at(2026, 11, 20, 9);
const mt = (o: Partial<Meeting> = {}): Meeting => ({ id: 'a', title: 'Proposta', start: at(2026, 11, 20, 10), end: at(2026, 11, 20, 10, 30), durationMin: 30, status: 'marcada', updatedAt: 1, ...o });

describe('agenda', () => {
  it('rotula os dias', () => {
    expect([20, 21, 19, 25].map((d) => dayLabel(at(2026, 11, d, 8), NOW))).toEqual(['Hoje', 'Amanhã', 'Ontem', 'qua, 25/11']);
    expect(ymd(NOW)).toBe('2026-11-20'); expect(dmy(NOW)).toBe('20/11/2026');
  });
  it('agrupa por dia mantendo a ordem', () => {
    const g = groupByDay([mt({ id: '1' }), mt({ id: '2', start: at(2026, 11, 20, 14) }), mt({ id: '3', start: at(2026, 11, 22, 9) })], NOW);
    expect(g.map((x) => x.items.length)).toEqual([2, 1]);
    expect(range(mt())).toBe('10:00–10:30');
  });
  it('lê dia e hora digitados e recusa o que não existe', () => {
    expect(maskDate('05012027')).toBe('05/01/2027'); expect(maskDate('050')).toBe('05/0'); expect(maskTime('1430')).toBe('14:30');
    expect(parseWhen('05/01/2027', '14:30')).toBe(at(2027, 1, 5, 14, 30));
    for (const [d, h] of [['31/02/2027', '10:00'], ['05/01/2027', '25:00'], ['05/01/27', '10:00'], ['05/01/2027', '']] as const) expect(parseWhen(d, h)).toBeNull();
  });
  it('leva a reunião para o calendário', () => {
    const m = mt({ company: 'Studio Lua', place: 'Rua A, 10', start: Date.UTC(2027, 0, 5, 17, 30), end: Date.UTC(2027, 0, 5, 18) });
    expect(eventTitle(m)).toBe('Proposta - Studio Lua'); expect(eventTitle(mt({ title: 'Visita Studio Lua', company: 'Studio Lua' }))).toBe('Visita Studio Lua');
    expect(googleUrl(m)).toContain('dates=20270105T173000Z%2F20270105T180000Z');
    const f = icsFile(m); expect(f).toContain('LOCATION:Rua A\\, 10\r\n'); expect(f).toContain('TRIGGER:-PT30M');
  });
});

describe('cópia para o calendário do aparelho', () => {
  const ev = (o = {}) => ({ event: 'e', at: 1, start: at(2026, 11, 20, 10), ...o }), from = at(2026, 10, 21);
  it('cria só o que está por vir e ainda não foi copiado', () => {
    const p = syncPlan([mt({ id: 'nova' }), mt({ id: 'ja' }), mt({ id: 'velha', end: NOW - 1 }), mt({ id: 'canc', status: 'cancelada' })], { ja: ev() }, from, NOW);
    expect(p.create.map((x) => x.id)).toEqual(['nova']); expect(p.update).toEqual([]); expect(p.remove).toEqual([]);
  });
  it('atualiza a remarcada e apaga a cancelada ou excluída', () => {
    const p = syncPlan([mt({ id: 'mudou', updatedAt: 2 }), mt({ id: 'canc', status: 'cancelada' })], { mudou: ev(), canc: ev(), sumiu: ev(), antiga: ev({ start: from - 1 }) }, from, NOW);
    expect(p.update.map((x) => x.id)).toEqual(['mudou']); expect(p.remove).toEqual(['canc', 'sumiu']); expect(p.create).toEqual([]);
  });
});

describe('calendário', () => {
  it('monta o mês em semanas inteiras', () => {
    const d = monthDays(at(2026, 12, 29, 8));
    expect(d.length).toBe(35); expect(dmy(d[0]!)).toBe('29/11/2026'); expect(dmy(d[34]!)).toBe('02/01/2027'); expect(monthTitle(NOW)).toBe('Novembro de 2026');
    expect(monthDays(at(2026, 2, 10)).length).toBe(28); expect(monthDays(at(2026, 8, 10)).length).toBe(42);
    expect(weekDays(at(2026, 12, 31)).map(dmy)[0]).toBe('27/12/2026');
  });
  const ev = (id: string, h: number, e: number) => ({ id, title: id, start: at(2026, 11, 20, h), end: at(2026, 11, 20, e) });
  it('junta Nexo e Google, sem as canceladas', () => {
    const l = calItems({ meetings: [mt(), mt({ id: 'x', status: 'cancelada' })], events: [ev('dentista', 8, 9), { id: 'f', title: 'Viagem', day: '2026-11-19', until: '2026-11-21' }] });
    expect(l.map((i) => i.title)).toEqual(['Viagem', 'dentista', 'Proposta']);
    expect([18, 19, 20, 21].map((d) => itemsOn(l, at(2026, 11, d)).length)).toEqual([0, 1, 3, 0]);
  });
  it('põe lado a lado só quem se cruza', () => {
    const l = lanes(calItems({ meetings: [], events: [ev('a', 9, 11), ev('b', 10, 12), ev('c', 11, 12), ev('d', 14, 15)] }));
    expect(l.map((x) => [x.item.title, x.lane, x.of])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1]]);
  });
  it('sugere a hora', () => { expect(suggestTime(NOW, NOW)).toBe('10:00'); expect(suggestTime(addDays(NOW, 1), NOW)).toBe('09:00'); });
});
