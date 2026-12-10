import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { download, live, remote } from '../../../lib/api';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { useLayout } from '../../../lib/layout';
import { saveFile } from '../../../lib/export';
import { color } from '../../../lib/theme';
import { PAY_LABEL, money, monthLabel, monthShift, when, type PayState, type Sales } from '../../../lib/radar';
import { Button, Card, Chip, Chips, Empty, ErrorState, Icon, Pill, Reveal, SectionTitle, Skeleton, T, Tap, haptic } from '../../../components/ui';
import { Screen } from '../../../components/Screen';

const now = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

function Money({ label, cents, n, tone, hint }: { label: string; cents: number; n: number; tone?: 'success' | 'goldDeep' | 'muted'; hint?: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${money(cents)}, ${n} ${n === 1 ? 'venda' : 'vendas'}`} style={{ flexGrow: 1, flexBasis: 150, backgroundColor: color.subtle, borderRadius: 14, padding: 16, gap: 4 }}>
      <T v="caption" c="muted">{label}</T>
      <T v="money" num c={tone ?? 'ink'}>{money(cents)}</T>
      <T v="caption" c="muted">{n} {n === 1 ? 'venda' : 'vendas'}{hint ? ` · ${hint}` : ''}</T>
    </View>
  );
}

// Negócios fechados pela IA de vendas e o dinheiro de cada um (fechado, recebido, a conferir), mês a mês.
export default function Vendas() {
  useTheme();
  const { say } = useApp();
  const { wide } = useLayout();
  const [month, setMonth] = useState(now());
  const [data, setData] = useState<Sales | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<PayState | 'todas'>('todas');

  const load = useCallback(async () => {
    if (!live) return;
    try { setData(await remote.sales(month)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [month]);
  useFocusEffect(useCallback(() => { setData(null); load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]));

  const exportCsv = async () => {
    try { await saveFile(`vendas-${month}.csv`, await download(`/api/radar/sales?month=${month}&format=csv`), 'text/csv'); haptic.success(); say('Planilha das vendas exportada.'); }
    catch (e) { say((e as Error).message); }
  };

  if (!live) return <Screen tabbed title="Vendas"><Empty title="Precisa do servidor" text="As vendas vêm do Radar, que funciona com o app ligado à API." /></Screen>;

  const nav = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: color.bg, borderRadius: 12, borderWidth: 1, borderColor: color.line, padding: 4 }}>
      <Tap onPress={() => setMonth(monthShift(month, -1))} accessibilityRole="button" accessibilityLabel="Mês anterior" style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center' }} scale={0.9}><Icon name="chevron-left" size={20} /></Tap>
      <T v="label" style={{ minWidth: 150, textAlign: 'center' }}>{monthLabel(month)}</T>
      <Tap disabled={month >= now()} onPress={() => setMonth(monthShift(month, 1))} accessibilityRole="button" accessibilityLabel="Próximo mês" style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center', opacity: month >= now() ? 0.3 : 1 }} scale={0.9}><Icon name="chevron-right" size={20} /></Tap>
    </View>
  );

  const t = data?.totals;
  const items = data ? data.items.filter((x) => filter === 'todas' || x.state === filter) : [];
  const maxM = data ? Math.max(1, ...data.months.map((m) => m.closedCents)) : 1;
  const f = data?.funnel;

  return (
    <Screen tabbed title="Vendas" width={1180} right={wide ? nav : undefined}>
      {!wide && <View style={{ alignItems: 'center' }}>{nav}</View>}
      {error && !data ? <ErrorState text={error} onRetry={load} /> : null}
      {!data && !error ? <Card style={{ gap: 12 }}><Skeleton h={22} w="40%" /><Skeleton h={60} /><Skeleton h={120} /></Card> : null}
      {data && t && (
        <>
          <Reveal i={0}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <Money label="Fechado no mês" cents={t.fechado.cents} n={t.fechado.n} />
              <Money label="Recebido" cents={t.pago.cents} n={t.pago.n} tone="success" />
              <Money label="Comprovantes para conferir" cents={t.conferir.cents} n={t.conferir.n} tone="goldDeep" hint={t.conferir.n ? 'confira e confirme' : undefined} />
              <Money label="Aguardando comprovante" cents={t.aguardando.cents + t.sem_cobranca.cents} n={t.aguardando.n + t.sem_cobranca.n} tone="muted" />
            </View>
          </Reveal>

          <View style={wide ? { flexDirection: 'row', gap: 24, alignItems: 'flex-start' } : { gap: 16 }}>
            <View style={{ flex: 3, gap: 16, minWidth: 0 }}>
              <Card style={{ gap: 12 }}>
                <SectionTitle right={data.items.length ? <Button label="Planilha" icon="download" variant="ghost" small full={false} onPress={exportCsv} /> : undefined}>Negócios fechados</SectionTitle>
                {data.items.length > 0 && (
                  <Chips>
                    <Chip label={`Todas (${data.items.length})`} on={filter === 'todas'} onPress={() => setFilter('todas')} />
                    {(['conferir', 'aguardando', 'pago', 'sem_cobranca'] as PayState[]).filter((s) => data.items.some((x) => x.state === s)).map((s) => (
                      <Chip key={s} label={`${PAY_LABEL[s][0]} (${data.items.filter((x) => x.state === s).length})`} on={filter === s} onPress={() => setFilter(s)} />
                    ))}
                  </Chips>
                )}
                {!data.items.length && <T c="muted">Nenhum negócio fechado em {monthLabel(month)}. Quando uma empresa aceitar a proposta da IA de vendas, ela aparece aqui com o valor.</T>}
                {items.map((x, i) => {
                  const [lbl, tone] = PAY_LABEL[x.state];
                  return (
                    <Reveal key={x.id} i={Math.min(i, 8)}>
                      <Tap onPress={() => router.push({ pathname: '/radar/[id]', params: { id: x.id } })} accessibilityRole="button" accessibilityLabel={`${x.name}, ${x.item}, ${money(x.cents)}, ${lbl}`} scale={0.99}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
                        <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                          <T v="label" numberOfLines={1}>{x.name}</T>
                          <T v="small" c="muted" numberOfLines={1}>{x.item} · fechado {when(x.acceptedAt)}{x.paidAt ? ` · pago ${when(x.paidAt)}` : x.receiptAt ? ` · comprovante ${when(x.receiptAt)}` : ''}</T>
                          <View style={{ flexDirection: 'row' }}><Pill tone={tone}>{lbl}</Pill></View>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 2 }}>
                          <T v="money" num style={{ fontSize: 22, lineHeight: 26 }}>{money(x.cents)}</T>
                          {x.fullCents > x.cents ? <T v="caption" c="muted" num style={{ textDecorationLine: 'line-through' }}>{money(x.fullCents)}</T> : null}
                        </View>
                        <Icon name="chevron-right" size={18} c="muted" />
                      </Tap>
                    </Reveal>
                  );
                })}
              </Card>
            </View>

            <View style={{ flex: 2, gap: 16, minWidth: wide ? 300 : undefined }}>
              <Card style={{ gap: 14 }}>
                <SectionTitle>Últimos 6 meses</SectionTitle>
                {data.months.map((m) => (
                  <Tap key={m.month} onPress={() => setMonth(m.month)} accessibilityRole="button" accessibilityLabel={`${monthLabel(m.month)}: fechado ${money(m.closedCents)}, recebido ${money(m.paidCents)}`} style={{ gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <T v="small" c={m.month === month ? 'ink' : 'muted'} style={{ fontWeight: m.month === month ? '700' : '400' }}>{monthLabel(m.month).replace(/ de \d+$/, '')}</T>
                      <T v="small" num>{money(m.closedCents)}</T>
                    </View>
                    <View style={{ height: 10, borderRadius: 6, backgroundColor: color.subtle, overflow: 'hidden' }}>
                      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(m.closedCents / maxM) * 100}%`, backgroundColor: color.primary, opacity: 0.35 }} />
                      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(m.paidCents / maxM) * 100}%`, backgroundColor: color.success }} />
                    </View>
                  </Tap>
                ))}
                <T v="caption" c="muted">Barra azul: fechado. Verde: recebido.</T>
              </Card>
              {f && (
                <Card style={{ gap: 10 }}>
                  <SectionTitle>Funil de {monthLabel(month).replace(/ de \d+$/, '')}</SectionTitle>
                  {([['Primeiras mensagens', f.sent], ['Responderam', f.replied], ['Negociaram', f.negotiating], ['Fecharam', f.won]] as [string, number][]).map(([l, v]) => (
                    <View key={l} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <T v="small">{l}</T>
                      <T v="label" num>{v}{f.sent && l !== 'Primeiras mensagens' ? <T v="caption" c="muted"> · {Math.round((v / f.sent) * 100)}%</T> : null}</T>
                    </View>
                  ))}
                  <Button label="Abrir o Radar" icon="target" variant="secondary" small full={false} onPress={() => router.push('/radar')} />
                </Card>
              )}
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}
