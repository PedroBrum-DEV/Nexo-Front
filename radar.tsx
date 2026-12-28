import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../../../lib/api';
import { STUDY } from '../../../lib/iris';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { useLayout } from '../../../lib/layout';
import { takeRequest } from '../../../lib/pedido';
import { norm } from '../../../lib/format';
import { color } from '../../../lib/theme';
import { FILTERS, IDEAS, MATCH_LABEL, SITE_LABEL, STATUS_LABEL, count, matches, ratingText, searchError, searchLabel, searchResult, usageLeft, type Filter, type ProspectSummary, type RadarOverview } from '../../../lib/radar';
import { Button, Card, Check, Chip, Chips, Empty, ErrorState, ErrorText, Icon, Pill, Reveal, Skeleton, T, Tap, TextField } from '../../../components/ui';
import { Screen } from '../../../components/Screen';

const PAGE = 30;

function ProspectCard({ p, i, busy, onStudy, onDiscard }: { p: ProspectSummary; i: number; busy: boolean; onStudy: () => void; onDiscard: () => void }) {
  const [broken, setBroken] = useState(false); // foto que não abre: o cartão fica sem ela
  const [site, siteTone] = SITE_LABEL[p.siteStatus];
  const [st, stTone] = STATUS_LABEL[p.status];
  const open = () => router.push({ pathname: '/radar/[id]', params: { id: p.id } });
  return (
    <Reveal i={Math.min(i, 8)}>
      <Card style={{ gap: 12 }}>
        <Tap onPress={open} accessibilityRole="button" accessibilityLabel={`${p.name}. ${site}. ${st}`} scale={0.99} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
          {p.photo && !broken ? <Image source={{ uri: p.photo }} style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: color.subtle }} onError={() => setBroken(true)} accessibilityIgnoresInvertColors />
            : null}
          <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
            <T v="title" style={{ fontSize: 17 }} numberOfLines={2}>{p.name}</T>
            <T v="small" c="muted" numberOfLines={1}>{[p.nicho, p.bairro && p.inBairro ? p.bairro : p.address?.split(',').slice(-2, -1)[0]?.split(' - ').pop(), ratingText(p.rating, p.reviews)].filter(Boolean).join(' · ')}</T>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
              {p.fit ? <Pill tone={MATCH_LABEL[p.fit.match][1]}>{MATCH_LABEL[p.fit.match][0]}</Pill> : null}
              {(!p.fit || p.siteOffer) && <Pill tone={siteTone}>{site}{p.siteStatus === 'ultrapassado' ? ` · ${p.siteScore}` : ''}</Pill>}
              {p.status !== 'novo' && <Pill tone={stTone}>{st}</Pill>}
              {!p.inBairro && <Pill tone="mute">Fora do bairro</Pill>}
              {!p.whatsapp && <Pill tone="mute">Sem WhatsApp</Pill>}
            </View>
            {p.fit?.reasons.length ? <T v="small" numberOfLines={3}>{p.fit.reasons.slice(0, 2).join('. ')}</T> : null}
            {p.error ? <T v="small" c="danger">{p.error}</T> : null}
          </View>
        </Tap>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {p.status === 'pronto' ? <Button label="Ver a mensagem" icon="send" small full={false} onPress={open} /> : p.status === 'novo' ? <Button label="Estudar com a Íris" icon="message-circle" small full={false} loading={busy} onPress={onStudy} hint="A Íris pesquisa a empresa e escreve a abordagem" /> : <Button label="Abrir" variant="secondary" small full={false} onPress={open} />}
          {p.fit?.match === 'conferir' && p.instagram ? <Button label="Ver Instagram" icon="instagram" variant="secondary" small full={false} onPress={() => { Linking.openURL(p.instagram!).catch(() => {}); }} /> : null}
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
  const [pedido, setPedido] = useState('');
  const [oferta, setOferta] = useState('');
  const [onlyLast, setOnlyLast] = useState(true); // mostra só o resultado da última busca por pedido
  const [formErr, setFormErr] = useState('');
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState<Filter>('oportunidades');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState(false); // celular: com uma busca feita, o formulário vira um resumo
  const hydrated = useRef(false);

  // link com ?empresa= abre direto a empresa
  useEffect(() => { if (params.empresa) router.push({ pathname: '/radar/[id]', params: { id: params.empresa } }); }, [params.empresa]);

  const load = useCallback(() => {
    if (!live) return;
    remote.radar().then((d) => {
      setData(d); setError('');
      if (!hydrated.current) {
        hydrated.current = true;
        const s = d.searches[0];
        if (s) { setCidade(s.cidade); setBairro(s.bairro ?? ''); setPedido(s.pedido ?? ''); }
        setOferta(s?.oferta ?? d.config.offer ?? '');
        takeRequest().then((t) => { if (t) { setPedido(t); setForm(true); } }); // veio da página de apresentação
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
    const e = searchError(cidade, pedido);
    setFormErr(e);
    if (e) return;
    setSearching(true);
    try { await remote.radarSearch({ cidade: cidade.trim(), bairro: bairro.trim(), pedido: pedido.trim(), oferta: oferta.trim() }); setFilter('oportunidades'); setOnlyLast(true); setLimit(PAGE); setForm(false); load(); say('Procurando empresas. A lista atualiza sozinha.'); }
    catch (er) { setFormErr((er as Error).message); }
    setSearching(false);
  };
  const act = async (p: ProspectSummary, fn: () => Promise<unknown>, ok: string) => {
    setBusyId(p.id);
    try { await fn(); say(ok); load(); } catch (e) { say((e as Error).message); }
    setBusyId(null);
  };

  const study = async (p: ProspectSummary) => {
    setBusyId(p.id);
    try { await remote.irisSay(STUDY, p.id); router.navigate({ pathname: '/iris', params: { empresa: p.id } }); } catch (e) { say((e as Error).message); }
    setBusyId(null);
  };

  if (!live) {
    return (
      <Screen tabbed title="Radar" width={1100}>
        <Empty title="O Radar procura empresas de verdade" text="Ligue o app ao servidor (EXPO_PUBLIC_API_URL). Você diz que empresas procura e o que oferece. O servidor busca no mapa e confere cada uma." />
      </Screen>
    );
  }

  const current = data?.searches[0];
  const scoped = onlyLast && current?.pedido && current.status !== 'error' ? (data?.prospects ?? []).filter((p) => p.searchId === current.id) : data?.prospects ?? [];
  const list = scoped.filter((p) => matches(p, filter) && (!q.trim() || norm(`${p.name} ${p.nicho ?? ''} ${p.bairro ?? ''}`).includes(norm(q))));
  const shown = list.slice(0, limit);
  const running = data?.searches.find((s) => s.status === 'running');
  const last = data?.searches.find((s) => s.status !== 'running');
  const editing = wide || form || !current;
  const gu = data?.provider.googleUsage;
  const noQuota = !!gu && usageLeft(gu.text) === 0;

  const chips = FILTERS.filter(([k]) => k === filter || k === 'oportunidades' || k === 'todas' || count(scoped, k) > 0);
  const status = running ? `Procurando ${searchLabel(running)}…`
    : last?.status === 'error' ? last.error
    : last ? searchResult(last) : '';

  return (
    <Screen tabbed title="Radar" width={1100}>
      {error && !data ? <ErrorState text={error} onRetry={load} /> : null}
      {!data && !error ? <Skeleton h={120} /> : null}
      {data ? (
        <>
          {!editing && current ? (
            <Card style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}><T v="title" numberOfLines={2}>{current.pedido || current.nicho}</T><T v="small" c="muted" numberOfLines={1}>{[current.bairro, current.cidade].filter(Boolean).join(', ')}</T></View>
                <Button label="Nova busca" icon="search" small full={false} disabled={!!running} onPress={() => setForm(true)} />
              </View>
              {status ? <T v="small" c={last?.status === 'error' && !running ? 'danger' : 'muted'}>{status}</T> : null}
              {!running && last?.avisos?.map((a) => <T key={a} v="small" c="goldDeep">{a}</T>)}
            </Card>
          ) : <Card style={{ gap: wide ? 14 : 12 }}>
            <TextField label="Que empresas você procura?" value={pedido} onChangeText={setPedido} placeholder="Ex.: academias com Instagram parado" multiline maxLength={300} style={{ minHeight: wide ? 72 : 56 }} />
            <Chips>{IDEAS.map(([a, b]) => <Chip key={a} label={a} on={pedido === a} onPress={() => { setPedido(a); setOferta(b); }} />)}</Chips>
            <TextField label="O que você oferece?" value={oferta} onChangeText={setOferta} placeholder="Ex.: gestão de Instagram, produção de podcast" maxLength={80} hint="A Íris usa isto para escrever a abordagem." returnKeyType="next" />
            <View style={{ flexDirection: 'row', flexWrap: wide ? 'nowrap' : 'wrap', gap: wide ? 12 : 10, alignItems: 'flex-end' }}>
              <View style={{ flexGrow: 1, flexBasis: wide ? 0 : '40%' }}><TextField label="Cidade" value={cidade} onChangeText={setCidade} placeholder="Curitiba" autoCapitalize="words" returnKeyType="next" /></View>
              <View style={{ flexGrow: 1, flexBasis: wide ? 0 : '40%' }}><TextField label="Bairro" value={bairro} onChangeText={setBairro} placeholder="Opcional" autoCapitalize="words" returnKeyType="search" onSubmitEditing={search} /></View>
              <View style={{ flexBasis: wide ? 'auto' : '100%' }}><Button label={running ? 'Buscando…' : 'Buscar'} icon="search" full={!wide} loading={searching || !!running} disabled={!!running || noQuota} onPress={search} /></View>
            </View>
            <ErrorText>{formErr}</ErrorText>
            {status ? <T v="small" c={last?.status === 'error' && !running ? 'danger' : 'muted'}>{status}</T> : null}
            {last?.pedido && !running && last.status !== 'error' ? (
              <View style={{ gap: 4 }}>
                <T v="small" c="muted">Ramos: {last.nicho}{last.criterios?.length ? `. Procurei: ${last.criterios.join('; ')}` : ''}</T>
                {last.avisos?.map((a) => <T key={a} v="small" c="goldDeep">{a}</T>)}
              </View>
            ) : null}
            {!wide && current ? <Button label="Fechar" variant="ghost" small onPress={() => { setForm(false); setFormErr(''); }} /> : null}
          </Card>}

          <View style={{ gap: 12 }}>
            {data.prospects.length > 0 && <Chips>{chips.map(([k, label]) => <Chip key={k} label={`${label} (${count(scoped, k)})`} on={filter === k} onPress={() => { setFilter(k); setLimit(PAGE); }} />)}</Chips>}
            {current?.pedido && current.status !== 'error' && data.prospects.some((p) => p.searchId !== current.id) ? <Check checked={onlyLast} onChange={(v) => { setOnlyLast(v); setLimit(PAGE); }} label="Só as empresas da última busca" /> : null}
            {scoped.length > 20 && <TextField label="Filtrar pelo nome" value={q} onChangeText={setQ} placeholder="Nome ou bairro" autoCorrect={false} />}
            {!list.length && (wide || !editing || data.prospects.length > 0) ? <Empty title={running ? 'Procurando empresas' : data.prospects.length ? 'Nenhuma empresa neste filtro' : 'Conte quem você procura'} text={running ? 'Isso pode levar um ou dois minutos.' : data.prospects.length ? 'Troque o filtro para ver as outras.' : 'Escreva do seu jeito. O Radar busca as empresas, confere cada uma e mostra o motivo.'} /> : null}
            <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 16 } : { gap: 12 }}>
              {shown.map((p, i) => (
                <View key={p.id} style={wide ? { flexBasis: '48%', flexGrow: 1, minWidth: 380 } : undefined}>
                  <ProspectCard p={p} i={i} busy={busyId === p.id}
                    onStudy={() => study(p)}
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
