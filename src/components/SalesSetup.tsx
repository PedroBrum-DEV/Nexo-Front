import { View } from 'react-native';
import { money, parsePrice, type RadarConfig } from '../lib/radar';
import { color } from '../lib/theme';
import { Button, T, TextField } from './ui';

// O que a IA de vendas precisa saber: os serviços com preço (e o preço para fechar hoje) e a chave Pix.
// O resto (só responder empresas do Radar, limite diário, horário comercial) já vem pronto.
export type SalesRow = { name: string; price: string; today: string };
export type SalesForm = { rows: SalesRow[]; pixKey: string; pixCity: string };

export const DEFAULT_SALES: SalesForm = {
  rows: [{ name: 'Site profissional', price: '450', today: '400' }, { name: 'Automação de atendimento no WhatsApp', price: '450', today: '400' }],
  pixKey: '', pixCity: '',
};

export function salesFrom(c: RadarConfig | null | undefined): SalesForm {
  if (!c) return DEFAULT_SALES;
  return {
    rows: c.prices.length ? c.prices.map((p) => ({ name: p.name, price: money(p.cents).replace('R$ ', ''), today: p.todayCents ? money(p.todayCents).replace('R$ ', '') : '' })) : DEFAULT_SALES.rows,
    pixKey: c.pixKey ?? '', pixCity: c.pixCity ?? '',
  };
}

/** Erro em palavras, ou '' se está tudo certo. */
export function salesError(f: SalesForm): string {
  const rows = f.rows.filter((r) => r.name.trim() || r.price.trim());
  if (!rows.length) return 'Cadastre pelo menos um serviço com preço.';
  for (const r of rows) {
    if (!r.name.trim()) return 'Dê um nome a cada serviço.';
    const p = parsePrice(r.price);
    if (p == null) return `Preço inválido em ${r.name}: use, por exemplo, 450 ou 450,00.`;
    if (r.today.trim()) { const t = parsePrice(r.today); if (t == null || t >= p) return `O preço para fechar hoje de ${r.name} precisa ser menor que ${money(p)}.`; }
  }
  return '';
}

/** Corpo para PUT /api/radar/config. */
export function salesBody(f: SalesForm, agency: string, sender: string) {
  const fmt = (c: number) => (c / 100).toFixed(2).replace('.', ',');
  return {
    agency, sender, paymentMethods: ['Pix'], onlyRadar: true,
    pixKey: f.pixKey.trim(), pixName: agency.slice(0, 25), pixCity: f.pixCity.trim(),
    prices: f.rows.filter((r) => r.name.trim() || r.price.trim()).map((r) => ({ name: r.name.trim(), price: fmt(parsePrice(r.price)!), todayPrice: r.today.trim() ? fmt(parsePrice(r.today)!) : '', description: '' })),
  };
}

export default function SalesSetup({ value, onChange }: { value: SalesForm; onChange: (f: SalesForm) => void }) {
  const setRow = (i: number, p: Partial<SalesRow>) => onChange({ ...value, rows: value.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) });
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 10 }}>
        <T v="label">Serviços e preços</T>
        {value.rows.map((r, i) => (
          <View key={i} style={{ gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.line }}>
            <TextField label="Serviço" value={r.name} onChangeText={(v) => setRow(i, { name: v })} placeholder="Site profissional" maxLength={60} />
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}><TextField label="Preço" value={r.price} onChangeText={(v) => setRow(i, { price: v })} placeholder="450" keyboardType="decimal-pad" maxLength={14} /></View>
              <View style={{ flex: 1 }}><TextField label="Fechando hoje" value={r.today} onChangeText={(v) => setRow(i, { today: v })} placeholder="400" keyboardType="decimal-pad" maxLength={14} /></View>
              {value.rows.length > 1 && <Button label="Remover" variant="ghost" small full={false} onPress={() => onChange({ ...value, rows: value.rows.filter((_, j) => j !== i) })} />}
            </View>
          </View>
        ))}
        {value.rows.length < 6 && <Button label="Adicionar serviço" icon="plus" variant="ghost" small full={false} onPress={() => onChange({ ...value, rows: [...value.rows, { name: '', price: '', today: '' }] })} />}
      </View>
      <View style={{ gap: 10 }}>
        <T v="label">Pix para receber</T>
        <TextField label="Chave Pix" value={value.pixKey} onChangeText={(v) => onChange({ ...value, pixKey: v })} placeholder="CPF, CNPJ, e-mail ou celular" autoCapitalize="none" maxLength={80} />
        <TextField label="Cidade da conta" value={value.pixCity} onChangeText={(v) => onChange({ ...value, pixCity: v })} placeholder="Curitiba" maxLength={15} />
      </View>
    </View>
  );
}
