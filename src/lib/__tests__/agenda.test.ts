import { describe, expect, it } from 'vitest';
import { dayLabel, dmy, eventTitle, googleUrl, groupByDay, icsFile, maskDate, maskTime, parseWhen, range, syncPlan, ymd, type Meeting } from '../agenda';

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
