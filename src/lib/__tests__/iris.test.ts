import { describe, expect, it } from 'vitest';
import { aboutCompany, dayLabel, didFail, docHtml, fileName, lines, shortWhen, stepText } from '../iris';

describe('Íris', () => {
  it('limpa as marcas que o chat não desenha', () => expect(lines('## Resumo\n\n- **CNPJ:** 11.222\n1. Ligar\nVeja `isto`')).toEqual([
    { kind: 'h', text: 'Resumo' }, { kind: 'li', text: '• CNPJ: 11.222' }, { kind: 'li', text: '1. Ligar' }, { kind: 'p', text: 'Veja isto' }]));
  it('documento em HTML não executa o que está no texto', () => { const h = docHtml('A & B', '# Objeto\n<script>x</script>'); expect(h).toContain('<h1>A &amp; B</h1><h2>Objeto</h2><p>&lt;script&gt;'); });
  it('nome de arquivo simples', () => { expect(fileName('Contrato: Padaria São José / 2027')).toBe('Contrato Padaria Sao Jose  2027'); expect(fileName('???')).toBe('documento'); });
});

describe('conversa', () => {
  const now = new Date(2026, 11, 28, 10, 0).getTime();
  it('dias e horas da lista', () => {
    expect(dayLabel(now - 3_600_000, now)).toBe('Hoje');
    expect(dayLabel(new Date(2026, 11, 27, 23, 59).getTime(), now)).toBe('Ontem');
    expect(dayLabel(new Date(2026, 11, 3).getTime(), now)).toBe('3 de dezembro');
    expect(shortWhen(new Date(2026, 11, 28, 9, 5).getTime(), now)).toBe('09:05');
    expect(shortWhen(new Date(2026, 11, 3).getTime(), now)).toBe('03/12');
  });
  it('falha antiga ou marcada oferece tentar de novo', () => {
    expect(didFail({ w: 'i', text: 'Tive um problema para responder agora. Tente de novo em instantes.' })).toBe(true);
    expect(didFail({ w: 'i', text: 'x', failed: true })).toBe(true);
    expect(didFail({ w: 'u', text: 'x', failed: true })).toBe(false);
  });
  it('mostra a empresa no pedido de estudo', () => { expect(aboutCompany({ w: 'u', text: 'Estude esta empresa e escreva uma abordagem' })).toBe(true); expect(aboutCompany({ w: 'u', text: 'Qual o CNPJ?' })).toBe(false); expect(aboutCompany({ w: 'i', text: 'esta empresa' })).toBe(false); });
  it('etapa no lugar de digitando', () => { expect(stepText('lendo o site da empresa')).toBe('Lendo o site da empresa…'); expect(stepText(null)).toBe('digitando…'); });
});
