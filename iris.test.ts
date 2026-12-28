import { describe, expect, it } from 'vitest';
import { docHtml, fileName, lines } from '../iris';

describe('Íris', () => {
  it('limpa as marcas que o chat não desenha', () => expect(lines('## Resumo\n\n- **CNPJ:** 11.222\n1. Ligar\nVeja `isto`')).toEqual([
    { kind: 'h', text: 'Resumo' }, { kind: 'li', text: '• CNPJ: 11.222' }, { kind: 'li', text: '1. Ligar' }, { kind: 'p', text: 'Veja isto' }]));
  it('documento em HTML não executa o que está no texto', () => { const h = docHtml('A & B', '# Objeto\n<script>x</script>'); expect(h).toContain('<h1>A &amp; B</h1><h2>Objeto</h2><p>&lt;script&gt;'); });
  it('nome de arquivo simples', () => { expect(fileName('Contrato: Padaria São José / 2027')).toBe('Contrato Padaria Sao Jose  2027'); expect(fileName('???')).toBe('documento'); });
});
