import { describe, expect, it } from 'vitest';
import { ageFrom, dateToISO, isCNPJ, isCPF, isDoc, isEmail, isLogin, maskAuto, maskLogin, maskDate, passwordOk, validateQuick } from '../validators';

describe('CPF e CNPJ', () => {
  it('aceita documentos válidos, com ou sem máscara', () => {
    expect(isCPF('529.982.247-25')).toBe(true);
    expect(isCPF('52998224725')).toBe(true);
    expect(isCNPJ('11.222.333/0001-81')).toBe(true);
  });
  it('aceita o CNPJ alfanumérico', () => expect(isCNPJ('12.ABC.345/01DE-35')).toBe(true));
  it('recusa dígito errado, repetidos e tamanho errado', () => {
    expect(isCPF('529.982.247-24')).toBe(false);
    expect(isCPF('111.111.111-11')).toBe(false);
    expect(isCPF('123')).toBe(false);
    expect(isCNPJ('11.222.333/0001-82')).toBe(false);
    expect(isCNPJ('00000000000000')).toBe(false);
  });
  it('isDoc escolhe CPF ou CNPJ pelo tamanho', () => {
    expect(isDoc('52998224725')).toBe(true);
    expect(isDoc('11222333000181')).toBe(true);
    expect(isDoc('5299822472')).toBe(false);
  });
  it('a máscara se ajusta ao que a pessoa digita', () => {
    expect(maskAuto('52998224725')).toBe('529.982.247-25');
    expect(maskAuto('11222333000181')).toBe('11.222.333/0001-81');
  });
});

describe('data de nascimento e idade', () => {
  it('máscara e conversão DD/MM/AAAA → ISO', () => {
    expect(maskDate('10051990')).toBe('10/05/1990');
    expect(dateToISO('10/05/1990')).toBe('1990-05-10');
    expect(ageFrom(dateToISO('31/02/1990')!)).toBeNull(); // data que não existe
  });
  it('calcula a idade completa', () => {
    // data LOCAL (toISOString usaria UTC e o teste falharia das 21h à meia-noite no horário de Brasília)
    const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    const d = new Date(); d.setFullYear(d.getFullYear() - 18); d.setDate(d.getDate() + 1);
    expect(ageFrom(iso(d))).toBe(17);
    d.setDate(d.getDate() - 1);
    expect(ageFrom(iso(d))).toBe(18);
  });
  it('não depende do fuso nem da hora do dia', () => {
    const real = Date;
    try {
      // 23h30 em Brasília = 02h30 do dia seguinte em UTC
      const fixed = new real('2026-12-10T02:30:00Z');
      (globalThis as any).Date = class extends real { constructor(...a: any[]) { super(...(a.length ? a : [fixed.getTime()]) as []); } static now() { return fixed.getTime(); } };
      const now = new Date();
      const birth = `${now.getFullYear() - 18}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      expect(ageFrom(birth)).toBe(18);
    } finally { (globalThis as any).Date = real; }
  });
});

describe('senha e e-mail', () => {
  it('senha: 8+ caracteres com letra e número', () => {
    expect(passwordOk('abc12345')).toBe(true);
    expect(passwordOk('abcdefgh')).toBe(false);
    expect(passwordOk('12345678')).toBe(false);
    expect(passwordOk('ab12')).toBe(false);
  });
  it('e-mail', () => {
    expect(isEmail('maria@exemplo.com')).toBe(true);
    expect(isEmail('maria@exemplo')).toBe(false);
    expect(isEmail('maria exemplo@x.com')).toBe(false);
  });
});

describe('login com CPF, CNPJ ou e-mail', () => {
  it('põe a máscara só no documento completo', () => {
    expect(maskLogin('52998224725')).toBe('529.982.247-25');
    expect(maskLogin('11222333000181')).toBe('11.222.333/0001-81');
    expect(maskLogin('5299')).toBe('5299');
  });
  it('não mexe no e-mail, nem quando começa com números', () => {
    expect(maskLogin('123ana@x.com')).toBe('123ana@x.com');
    expect(maskLogin('529.982.247-25@x.com')).toBe('52998224725@x.com');
  });
  it('valida os três formatos', () => {
    expect(isLogin('529.982.247-25')).toBe(true);
    expect(isLogin('ana@x.com')).toBe(true);
    expect(isLogin('ana@x')).toBe(false);
    expect(isLogin('123')).toBe(false);
  });
});

describe('cadastro rápido', () => {
  it('exige nome, e-mail, senha e 18 anos', () => {
    expect(Object.keys(validateQuick({ name: '', email: '', password: '', adult: false })).sort()).toEqual(['adult', 'email', 'name', 'password']);
    expect(validateQuick({ name: 'Bia', email: 'bia@x.com', password: 'senha1234', adult: true })).toEqual({});
  });
});
