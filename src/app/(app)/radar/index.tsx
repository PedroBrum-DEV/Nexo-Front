import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../../../lib/api';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { useLayout } from '../../../lib/layout';
import { norm } from '../../../lib/format';
import { color } from '../../../lib/theme';
import { FILTERS, NICHOS, SITE_LABEL, STATUS_LABEL, count, matches, ratingText, searchError, searchLabel, usageLeft, usageText, when, type Filter, type ProspectSummary, type RadarOverview } from '../../../lib/radar';
import { Button, Card, Chip, Chips, Empty, ErrorState, ErrorText, Icon, Notice, Pill, Reveal, SectionTitle, Skeleton, T, Tap, TextField } from '../../../components/ui';
import { Screen } from '../../../components/Screen';

const PAGE = 30;

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'red' | 'green' }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flexGrow: 1, flexBasis: 120, backgroundColor: color.subtle, borderRadius: 12, padding: 14, gap: 2 }}>
      <T v="title" num c={tone === 'red' ? 'danger' : tone === 'green' ? 'success' : 'ink'}>{value}</T>
      <T v="caption" c="muted">{label}</T>
    </View>
  );
}

function ProspectCard({ p, i, busy, onPrepare, onDiscard }: { p: ProspectSummary; i: number; busy: boolean; onPrepare: () => void; onDiscard: () => void }) {
  const [site, siteTone] = SITE_LABEL[p.siteStatus];
  const [st, stTone] = STATUS_LABEL[p.status];
  const open = () => router.push({ pathname: '/radar/[id]', params: { id: p.id } });
  return (
    <Reveal i={Math.min(i, 8)}>
      <Card style={{ gap: 12 }}>
        <Tap onPress={open} accessibilityRole="button" accessibilityLabel={`${p.name}. ${site}. ${st}`} scale={0.99} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
          {p.photo ? <Image source={{ uri: p.photo }} style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: color.subtle }} accessibilityIgnoresInvertColors />
            : <View style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: color.subtle, alignItems: 'center', justifyContent: 'center' }}><Icon name="image" size={22} c="muted" /></View>}
          <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
            <T v="title" style={{ fontSize: 17 }} numberOfLines={1}>{p.name}</T>
            <T v="small" c="muted" numberOfLines={1}>{[p.nicho, p.bairro && p.inBairro ? p.bairro : p.address?.split(',').slice(-2, -1)[0]?.split(' - ').pop(), ratingText(p.rating, p.reviews)].filter(Boolean).join(' · ')}</T>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
              <Pill tone={siteTone}>{site}{p.siteStatus === 'ultrapassado' ? ` · ${p.siteScore}` : ''}</Pill>
              {p.status !== 'novo' && <Pill tone={stTone}>{st}</Pill>}
              {!p.inBairro && <Pill tone="mute">Fora do bairro</Pill>}
              {!p.whatsapp && <Pill tone="mute">Sem WhatsApp</Pill>}
            </View>
            {p.error ? <T v="small" c="danger">{p.error}</T> : null}
          </View>
        </Tap>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {p.status === 'novo' && <Button label="Preparar proposta" icon="zap" small full={false} loading={busy} onPress={onPrepare} hint="A IA pesquisa a empresa, monta o protótipo e escreve a mensagem" />}
          {p.status === 'preparando' && <Button label="Preparando…" small full={false} loading disabled />}
          {p.status === 'pronto' && <Button label="Revisar e enviar" icon="send" small full={false} onPress={open} />}
          {(p.status === 'respondeu' || p.status === 'negociando') && <Button label="Ver a conversa" icon="message-circle" small full={false} onPress={open} />}
          {!['novo', 'preparando', 'pronto', 'respondeu', 'negociando'].includes(p.status) && <Button label="Abrir" variant="secondary" small full={false} onPress={open} />}
          {(p.status === 'novo' || p.status === 'pronto') && <Button label="Descartar" variant="ghost" small full={false} disabled={busy} onPress={onDiscard} />}
        </View>
      </Card>
    </Reveal>
  );
}

export default function Radar() {
  useTheme(); // a página se redesenha ao trocar o tema
  const { say } = useApp();
  const { wide } = useLayout();
  const params = useLocalSearchParams<{ empresa?: string }>();
  const [data, setData] = useState<RadarOverview | null>(null);
  const [error, setError] = useState('');
  const [cidade, setCidade] = useState('');
  const [bairro, setBairro] = useState('');
  const [nicho, setNicho] = useState('');
  const [formErr, setFormErr] = useState('');
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState<Filter>('oportunidades');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);
  const hydrated = useRef(false);

  // aviso "Empresa respondeu" abre direto a empresa
  useEffect(() => { if (params.empresa) router.push({ pathname: '/radar/[id]', params: { id: params.empresa } }); }, [params.empresa]);

  const load = useCallback(() => {
    if (!live) return;
    remote.radar().then((d) => {
      setData(d); setError('');
      if (!hydrated.current) {
        hydrated.current = true;
        const s = d.searches[0];
        if (s) { setCidade(s.cidade); setBairro(s.bairro ?? ''); setNicho(s.nicho); }
      }
    }).catch((e: Error) => setError(e.message));
  }, []);
  // atualiza sozinho: rápido enquanto há busca ou pesquisa em andamento, devagar no resto do tempo
  const busy = !!data && (data.searches.some((s) => s.status === 'running') || data.prospects.some((p) => p.status === 'preparando'));
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, busy ? 3000 : 20000);
    return () => clearInterval(t);
  }, [load, busy]));

  const search = async () => {
    const e = searchError(cidade, nicho);
    setFormErr(e);
    if (e) return;
    setSearching(true);
    try { await remote.radarSearch({ cidade: cidade.trim(), bairro: bairro.trim(), nicho: nicho.trim() }); setFilter('oportunidades'); setLimit(PAGE); load(); say('Buscando empresas. A lista atualiza sozinha.'); }
    catch (er) { setFormErr((er as Error).message); }
    setSearching(false);
  };
  const act = async (p: ProspectSummary, fn: () => Promise<unknown>, ok: string) => {
    setBusyId(p.id);
    try { await fn(); say(ok); load(); } catch (e) { say((e as Error).message); }
    setBusyId(null);
  };

  if (!live) {
    return (
      <Screen back onBack={() => router.navigate('/')} title="Radar de sites" width={1100}>
        <Empty title="O Radar procura empresas de verdade" text="Ligue o app ao servidor (EXPO_PUBLIC_API_URL). O servidor busca empresas no mapa (OpenStreetMap, grátis, ou Google) por cidade, bairro e nicho, confere o site de cada uma e a IA de vendas monta um protótipo e a mensagem." />
      </Screen>
    );
  }

  const list = (data?.prospects ?? []).filter((p) => matches(p, filter) && (!q.trim() || norm(`${p.name} ${p.nicho ?? ''} ${p.bairro ?? ''}`).includes(norm(q))));
  const shown = list.slice(0, limit);
  const running = data?.searches.find((s) => s.status === 'running');
  const last = data?.searches.find((s) => s.status !== 'running');
  const gu = data?.provider.googleUsage;
  const noQuota = !!gu && usageLeft(gu.text) === 0;

  const status = running ? `Buscando ${searchLabel(running)}…`
    : last?.status === 'error' ? last.error
    : last ? `${last.added} ${last.added === 1 ? 'empresa nova' : 'empresas novas'} · ${last.noSite} sem site · ${last.outdated} com site ruim` : '';

  return (
    <Screen back onBack={() => router.navigate('/')} title="Radar" width={1100}>
      {error && !data ? <ErrorState text={error} onRetry={load} /> : null}
      {!data && !error ? <Skeleton h={120} /> : null}
      {data ? (
        <>
          <Card style={{ gap: wide ? 14 : 10 }}>
            <View style={{ flexDirection: 'row', flexWrap: wide ? 'nowrap' : 'wrap', gap: wide ? 12 : 10, alignItems: 'flex-end' }}>
              <View style={{ flexGrow: 1, flexBasis: wide ? 0 : '100%' }}><TextField label="Cidade" value={cidade} onChangeText={setCidade} placeholder="Curitiba" autoCapitalize="words" returnKeyType="next" /></View>
              <View style={{ flexGrow: 1, flexBasis: wide ? 0 : '40%' }}><TextField label="Bairro" value={bairro} onChangeText={setBairro} placeholder="Opcional" autoCapitalize="words" returnKeyType="next" /></View>
              <View style={{ flexGrow: 1, flexBasis: wide ? 0 : '40%' }}><TextField label="Nicho" value={nicho} onChangeText={setNicho} placeholder="Barbearia" returnKeyType="search" onSubmitEditing={search} /></View>
              <View style={{ flexBasis: wide ? 'auto' : '100%' }}><Button label={running ? 'Buscando…' : 'Buscar'} icon="search" full={!wide} loading={searching || !!running} disabled={!!running || noQuota} onPress={search} /></View>
            </View>
            <Chips>{NICHOS.slice(0, 8).map((n) => <Chip key={n} label={n} on={norm(nicho) === norm(n)} onPress={() => setNicho(n)} />)}</Chips>
            <ErrorText>{formErr}</ErrorText>
            {status ? <T v="small" c={last?.status === 'error' && !running ? 'danger' : 'muted'}>{status}</T> : null}
          </Card>

          {!data.agent && data.prospects.length > 0 && (
            <Tap onPress={() => router.push('/agente/novo')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="info" size={16} c="muted" /><T v="small" c="muted">Para enviar propostas pelo WhatsApp, <T v="small" c="primary" style={{ fontWeight: '600' }}>crie o agente de vendas</T>.</T>
            </Tap>
          )}

          <View style={{ gap: 12 }}>
            {data.prospects.length > 0 && <Chips>{FILTERS.map(([k, label]) => <Chip key={k} label={`${label} (${count(data.prospects, k)})`} on={filter === k} onPress={() => { setFilter(k); setLimit(PAGE); }} />)}</Chips>}
            {data.prospects.length > 20 && <TextField label="Filtrar pelo nome" value={q} onChangeText={setQ} placeholder="Nome ou bairro" autoCorrect={false} />}
            {!list.length ? <Empty title={data.prospects.length ? 'Nenhuma empresa neste filtro' : 'Comece pela cidade e o nicho'} text={data.prospects.length ? 'Troque o filtro para ver as outras.' : 'O Radar mostra quem não tem site ou tem um site ruim.'} /> : null}
            <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 16 } : { gap: 12 }}>
              {shown.map((p, i) => (
                <View key={p.id} style={wide ? { flexBasis: '48%', flexGrow: 1, minWidth: 380 } : undefined}>
                  <ProspectCard p={p} i={i} busy={busyId === p.id}
                    onPrepare={() => act(p, () => remote.prospectPrepare(p.id), 'Preparando a proposta.')}
                    onDiscard={() => act(p, () => remote.prospectUpdate(p.id, { status: 'descartado' }), 'Empresa descartada.')} />
                </View>
              ))}
            </View>
            {list.length > shown.length ? <Button label={`Mostrar mais (${list.length - shown.length})`} variant="secondary" small full={false} onPress={() => setLimit((l) => l + PAGE)} /> : null}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
