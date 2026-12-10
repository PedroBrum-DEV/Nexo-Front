import { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';
import { remote } from '../lib/api';
import { useNotifs } from '../lib/notifs';
import { color } from '../lib/theme';
import { money, monthLabel, type Sales } from '../lib/radar';
import { Button, Card, Icon, LinkButton, SectionTitle, Skeleton, T, useCountUp } from './ui';

type Meeting = { id: string; start: number; name?: string | null; topic?: string | null; meetUrl?: string | null };

const when = (ms: number) => {
  const d = new Date(ms), today = new Date(), tm = new Date(Date.now() + 86_400_000);
  const day = d.toDateString() === today.toDateString() ? 'Hoje' : d.toDateString() === tm.toDateString() ? 'Amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return `${day}, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};
const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'agora'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); if (h < 24) return `há ${h} h`;
  return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};
const EVENT: Record<string, { icon: React.ComponentProps<typeof Icon>['name']; c: 'gold' | 'success' | 'primary' | 'muted' }> = {
  'Pagamento recebido': { icon: 'check-circle', c: 'success' },
  'Comprovante recebido': { icon: 'file-text', c: 'gold' },
  'Venda fechada pelo Radar': { icon: 'award', c: 'gold' },
  'Cobrança enviada': { icon: 'send', c: 'primary' },
  'Empresa respondeu': { icon: 'message-circle', c: 'primary' },
};

// Faixa do cofre: quanto do que foi fechado já entrou, quanto espera você conferir e quanto ainda falta pagar.
function VaultBar({ paid, check, wait }: { paid: number; check: number; wait: number }) {
  const total = Math.max(1, paid + check + wait);
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => { if (!reduced) p.set(withDelay(250, withTiming(1, { duration: 1100, easing: Easing.bezier(0.16, 1, 0.3, 1) }))); }, [reduced, p, paid, check, wait]);
  const grow = useAnimatedStyle(() => ({ transform: [{ scaleX: p.get() }] }));
  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: color.subtle, overflow: 'hidden' }}>
      <Animated.View style={[{ flexDirection: 'row', height: '100%', transformOrigin: 'left' } as object, grow]}>
        <View style={{ flex: paid / total, backgroundColor: color.gold }} />
        <View style={{ flex: check / total, backgroundColor: color.gold, opacity: 0.45 }} />
        <View style={{ flex: wait / total, backgroundColor: color.primary, opacity: 0.35 }} />
      </Animated.View>
    </View>
  );
}

// O topo do Início: o dinheiro do mês (o único número grande da tela), o que mudou e as próximas reuniões.
export default function OwnerPanel({ wide }: { wide: boolean }) {
  const [sales, setSales] = useState<Sales | null>(null);
  const [meet, setMeet] = useState<Meeting[] | null>(null);
  const { items } = useNotifs();
  const load = useCallback(async () => {
    try { setSales(await remote.sales()); } catch { /* o resto da tela segue */ }
    try { setMeet(((await remote.appointments('?kind=reuniao')).items as Meeting[]).slice(0, 4)); } catch { setMeet([]); }
  }, []);
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]));

  const t = sales?.totals;
  const paid = useCountUp(t?.pago.cents ?? 0, 1300);
  const wait = t ? t.aguardando.cents + t.sem_cobranca.cents : 0;
  const feed = items.filter((n) => n.type === 'radar').slice(0, 5);
  const month = sales ? monthLabel(sales.month).replace(/ de \d+$/, '') : '';

  const legend = (label: string, cents: number, swatch: string, opacity = 1) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 150 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: swatch, opacity }} />
      <T v="small" c="muted">{label}</T>
      <T v="label" num>{money(cents)}</T>
    </View>
  );

  return (
    <View style={{ gap: wide ? 24 : 16 }}>
      <Card glow="gold" pad={wide ? 32 : 20}>
        <View style={wide ? { flexDirection: 'row', gap: 40 } : { gap: 24 }}>
          <View style={{ flex: wide ? 3 : undefined, gap: 18 }}>
            <View style={{ gap: 6 }}>
              <T v="label" c="goldDeep">Recebido em {month || 'este mês'}</T>
              {!t ? <Skeleton h={60} w="70%" /> : (
                <T v="hero" c="gold" num accessibilityLabel={`Recebido: ${money(t.pago.cents)}`} style={!wide ? { fontSize: 48, lineHeight: 52 } : undefined}>{money(paid)}</T>
              )}
              {t ? <T c="muted">de <T v="label" c="ink" num>{money(t.fechado.cents)}</T> em {t.fechado.n} {t.fechado.n === 1 ? 'venda fechada' : 'vendas fechadas'}</T> : null}
            </View>
            {t && t.fechado.n > 0 && (
              <View style={{ gap: 12 }}>
                <VaultBar paid={t.pago.cents} check={t.conferir.cents} wait={wait} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 8 }}>
                  {legend('Recebido', t.pago.cents, color.gold)}
                  {legend('A conferir', t.conferir.cents, color.gold, 0.45)}
                  {legend('Aguardando', wait, color.primary, 0.5)}
                </View>
              </View>
            )}
            {t && t.fechado.n === 0 && <T c="muted">Quando uma empresa aceitar a proposta da IA, o valor aparece aqui e acompanha o Pix até cair.</T>}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              {t && t.conferir.n > 0
                ? <Button label={t.conferir.n === 1 ? 'Conferir 1 comprovante' : `Conferir ${t.conferir.n} comprovantes`} icon="file-text" variant="gold" small full={false} onPress={() => router.push('/vendas')} />
                : <Button label="Ver vendas" icon="dollar-sign" variant="secondary" small full={false} onPress={() => router.push('/vendas')} />}
              <Button label="Abrir o Radar" icon="target" variant="ghost" small full={false} onPress={() => router.push('/radar')} />
            </View>
          </View>
          <View style={{ flex: wide ? 2 : undefined, gap: 4, ...(wide ? { borderLeftWidth: 1, borderLeftColor: color.line, paddingLeft: 32 } : { borderTopWidth: 1, borderTopColor: color.line, paddingTop: 18 }) }}>
            <T v="label" c="muted" style={{ marginBottom: 6 }}>Últimos movimentos</T>
            {!feed.length && <T v="small" c="muted">Respostas de empresas, vendas fechadas e comprovantes aparecem aqui.</T>}
            {feed.map((n) => {
              const e = EVENT[n.title] ?? { icon: 'circle' as const, c: 'muted' as const };
              return (
                <View key={n.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, alignItems: 'flex-start' }}>
                  <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: color.subtle, alignItems: 'center', justifyContent: 'center' }}><Icon name={e.icon} size={15} c={e.c} /></View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T v="label" numberOfLines={1}>{n.title.replace(' pelo Radar', '')}</T>
                    <T v="small" c="muted" numberOfLines={2}>{n.text}</T>
                  </View>
                  <T v="caption" c="muted">{ago(n.at)}</T>
                </View>
              );
            })}
          </View>
        </View>
      </Card>

      <View style={wide ? { flexDirection: 'row', gap: 24 } : { gap: 16 }}>
        <Card style={{ flex: wide ? 3 : undefined, gap: 12 }}>
          <SectionTitle right={<LinkButton label="Abrir a agenda" onPress={() => router.push('/agenda')} />}>Próximas reuniões</SectionTitle>
          {!meet ? <Skeleton h={60} /> : !meet.length ? <T v="small" c="muted">Nenhuma reunião marcada. Quando a IA marcar uma conversa por vídeo com uma empresa, ela aparece aqui.</T> : meet.map((m, i) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: i ? 12 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
              <View style={{ width: 52, alignItems: 'center', paddingVertical: 6, borderRadius: 10, backgroundColor: color.subtle }}>
                <T v="caption" c="muted">{new Date(m.start).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</T>
                <T v="money" style={{ fontSize: 22, lineHeight: 26 }}>{new Date(m.start).getDate()}</T>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T v="label" numberOfLines={1}>{m.name || 'Reunião'}</T>
                <T v="small" c="muted" numberOfLines={1}>{when(m.start)}{m.topic ? ` · ${m.topic}` : ''}</T>
              </View>
              {m.meetUrl ? <Button label="Entrar" icon="video" variant="secondary" small full={false} onPress={() => Linking.openURL(m.meetUrl!)} /> : null}
            </View>
          ))}
        </Card>
        <Card style={{ flex: wide ? 2 : undefined, gap: 14 }}>
          <SectionTitle>Radar em {month || 'este mês'}</SectionTitle>
          {!sales ? <Skeleton h={80} /> : (
            ([['Mensagens enviadas', sales.funnel.sent], ['Responderam', sales.funnel.replied], ['Negociaram', sales.funnel.negotiating], ['Fecharam', sales.funnel.won]] as [string, number][]).map(([l, v], i) => (
              <View key={l} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="small" c={i === 3 ? 'ink' : 'muted'}>{l}</T><T v="label" num c={i === 3 ? 'gold' : 'ink'}>{v}</T></View>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: color.subtle }}><View style={{ height: 4, borderRadius: 2, width: `${sales.funnel.sent ? (v / sales.funnel.sent) * 100 : 0}%`, backgroundColor: i === 3 ? color.gold : color.primary, opacity: i === 3 ? 1 : 0.55 }} /></View>
              </View>
            ))
          )}
        </Card>
      </View>
    </View>
  );
}
