import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, planLimit, remote } from '../../../lib/api';
import { usePlan } from '../../../lib/plan';
import { isFull, meterOf } from '../../../lib/plans';
import { STUDY } from '../../../lib/iris';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { openChat } from '../../../lib/nav';
import { useLayout } from '../../../lib/layout';
import { takeRequest } from '../../../lib/pedido';
import { norm } from '../../../lib/format';
import { FILTERS, IDEAS, MATCH_LABEL, SITE_LABEL, STATUS_LABEL, count, district, matches, ratingText, searchError, searchLabel, searchResult, usageLeft, type Filter, type ProspectSummary, type RadarOverview } from '../../../lib/radar';
import { Button, Card, Check, Chip, Chips, Empty, ErrorState, ErrorText, Icon, Pill, Reveal, SectionTitle, Skeleton, SlotField, T, Tap, TextField } from '../../../components/ui';
import { NicheTile } from '../../../components/site/Niches';
import { NICHES, type Niche } from '../../../components/site/data';
import { color, font } from '../../../lib/theme';
import CompanyLogo from '../../../components/CompanyLogo';
import { LimitNote, PlanChip } from '../../../components/PlanParts';
import { Screen } from '../../../components/Screen';

const PAGE = 30;

function ProspectCard({ p, i, busy, wide, onStudy, onDiscard }: { p: ProspectSummary; i: number; busy: boolean; wide: boolean; onStudy: () => void; onDiscard: () => void }) {
  const [site, siteTone] = SITE_LABEL[p.siteStatus];
  const [st, stTone] = STATUS_LABEL[p.status];
  const open = () => router.push({ pathname: '/radar/[id]', params: { id: p.id } });
  const discard = p.status === 'novo' || p.status === 'pronto';
  return (
    <Reveal i={Math.min(i, 8)} style={wide ? { flex: 1 } : undefined}>
      <Card hover={wide} style={wide ? { flex: 1 } : undefined}><View style={{ gap: 16, flexGrow: 1 }}>
        <Tap onPress={open} accessibilityRole="button" accessibilityLabel={`${p.name}. ${site}. ${st}`} scale={0.99} style={{ gap: 14, flexGrow: 1 }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <CompanyLogo name={p.name} logo={p.logo} photo={p.photo} size={wide ? 64 : 58} />
            <View style={{ flex: 1, gap: 3, minWidth: 0, paddingRight: discard ? 34 : 0 }}>
              <T style={{ fontFamily: font.medium, fontSize: wide ? 20 : 18.5, lineHeight: wide ? 25 : 23, letterSpacing: -0.6 }} numberOfLines={2}>{p.name}</T>
              <T v="small" c="muted" numberOfLines={1}>{[p.nicho, district(p), ratingText(p.rating, p.reviews)].filter(Boolean).join(' · ')}</T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {p.fit ? <Pill tone={MATCH_LABEL[p.fit.match][1]}>{MATCH_LABEL[p.fit.match][0]}</Pill> : null}
            {(!p.fit || p.siteOffer) && <Pill tone={siteTone}>{site}{p.siteStatus === 'ultrapassado' ? ` · ${p.siteScore}` : ''}</Pill>}
            {p.status !== 'novo' && <Pill tone={stTone}>{st}</Pill>}
            {!p.inBairro && <Pill tone="mute">Fora do bairro</Pill>}
            {!p.whatsapp && <Pill tone="mute">Sem WhatsApp</Pill>}
          </View>
          {p.fit?.reasons.length ? <T numberOfLines={3} style={{ fontSize: 15, lineHeight: 21 }}>{p.fit.reasons.slice(0, 2).join('. ')}</T> : null}
          {p.error ? <T v="small" c="danger">{p.error}</T> : null}
        </Tap>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <View style={{ flexGrow: 1 }}>{p.status === 'pronto' ? <Button label="Ver a mensagem" arrow small onPress={open} /> : p.status === 'novo' ? <Button label="Estudar com a Íris" arrow small loading={busy} onPress={onStudy} hint="A Íris pesquisa a empresa e escreve a abordagem" /> : <Button label="Abrir" variant="secondary" small onPress={open} />}</View>
          {p.fit?.match === 'conferir' && p.instagram ? <Button label="Ver Instagram" icon="instagram" variant="secondary" small full={false} onPress={() => { Linking.openURL(p.instagram!).catch(() => {}); }} /> : null}
        </View>
        {discard ? <Tap onPress={onDiscard} disabled={busy} accessibilityRole="button" accessibilityLabel="Descartar" scale={0.9} style={{ position: 'absolute', top: wide ? -8 : -4, right: wide ? -8 : -4, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.subtle }}><Icon name="x" size={16} c="muted" /></Tap> : null}
      </View></Card>
    </Reveal>
  );
}

export default function Radar() {
  useTheme(); // a página se redesenha ao trocar o tema
  const { say } = useApp();
  const { plan, reload } = usePlan();
  const { wide, width } = useLayout();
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
  const logos = !!data?.logosPending;
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, busy ? 3000 : logos ? 5000 : 20000);
    return () => clearInterval(t);
  }, [load, busy, logos]));

  const search = async () => {
    const e = searchError(cidade, pedido);
    setFormErr(e);
    if (e) return;
    setSearching(true);
    try { await remote.radarSearch({ cidade: cidade.trim(), bairro: bairro.trim(), pedido: pedido.trim(), oferta: oferta.trim() }); setFilter('oportunidades'); setOnlyLast(true); setLimit(PAGE); setForm(false); load(); say('Procurando empresas. A lista atualiza sozinha.'); }
    catch (er) { if (!planLimit(er)) setFormErr((er as Error).message); }
    reload();
    setSearching(false);
  };
  const act = async (p: ProspectSummary, fn: () => Promise<unknown>, ok: string) => {
    setBusyId(p.id);
    try { await fn(); say(ok); load(); } catch (e) { say((e as Error).message); }
    setBusyId(null);
  };

  const study = async (p: ProspectSummary) => {
    setBusyId(p.id);
    try { await remote.irisSay(STUDY, p.id); openChat(p.id); } catch (e) { say((e as Error).message); }
    reload();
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
  const out = isFull(meterOf(plan, 'buscas')); // acabaram as buscas do plano
  const noQuota = (!!gu && usageLeft(gu.text) === 0) || out;

  const chips = FILTERS.filter(([k]) => k === filter || k === 'oportunidades' || k === 'todas' || count(scoped, k) > 0);
  const fresh = !data?.prospects.length && !running; // ainda sem empresas: os ramos ajudam a começar
  const pickNiche = (n: Niche) => { setPedido(n.ask); setOferta(n.offer); setFormErr(''); };
  const ideas = IDEAS.map(([a, b]) => <Chip key={a} label={a} on={pedido === a} onPress={() => { setPedido(a); setOferta(b); }} />);
  const sep = { width: 1, marginVertical: 14, backgroundColor: color.line } as const;
  const cols = width >= 1240 ? 3 : 2;
  const status = running ? `Procurando ${searchLabel(running)}…`
    : last?.status === 'error' ? last.error
    : last ? searchResult(last) : '';

  return (
    <Screen tabbed title={wide ? 'Quem você quer atender?' : 'Radar'} width={1320} right={wide ? undefined : <PlanChip compact />}>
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
          ) : <Card pad={wide ? 32 : 18} style={{ gap: wide ? 22 : 14, borderRadius: wide ? 32 : 26 }}>
            {wide ? (
              <>
                <SlotField big label="Que empresas você procura?" value={pedido} onChangeText={setPedido} placeholder="Academias com Instagram parado" maxLength={300} returnKeyType="search" onSubmitEditing={search} />
                <Chips>{ideas}</Chips>
                <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 4, padding: 6, borderRadius: 26, backgroundColor: color.subtle }}>
                  <View style={{ flex: 1.5 }}><SlotField label="O que você oferece?" value={oferta} onChangeText={setOferta} placeholder="Gestão de Instagram" maxLength={80} returnKeyType="next" /></View>
                  <View style={sep} />
                  <View style={{ flex: 1 }}><SlotField label="Cidade" value={cidade} onChangeText={setCidade} placeholder="Curitiba" autoCapitalize="words" returnKeyType="next" /></View>
                  <View style={sep} />
                  <View style={{ flex: 1 }}><SlotField label="Bairro" value={bairro} onChangeText={setBairro} placeholder="Opcional" autoCapitalize="words" returnKeyType="search" onSubmitEditing={search} /></View>
                  <View style={{ justifyContent: 'center', paddingHorizontal: 6 }}><Button label={running ? 'Buscando…' : 'Buscar'} arrow full={false} loading={searching || !!running} disabled={!!running || noQuota} onPress={search} /></View>
                </View>
              </>
            ) : (
              <>
                <TextField label="Que empresas você procura?" value={pedido} onChangeText={setPedido} placeholder="Ex.: academias com Instagram parado" multiline maxLength={300} style={{ minHeight: 56 }} />
                {fresh ? null : <Chips>{ideas}</Chips>}
                <TextField label="O que você oferece?" value={oferta} onChangeText={setOferta} placeholder="Ex.: gestão de Instagram" maxLength={80} returnKeyType="next" />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><TextField label="Cidade" value={cidade} onChangeText={setCidade} placeholder="Curitiba" autoCapitalize="words" returnKeyType="next" /></View>
                  <View style={{ flex: 1 }}><TextField label="Bairro" value={bairro} onChangeText={setBairro} placeholder="Opcional" autoCapitalize="words" returnKeyType="search" onSubmitEditing={search} /></View>
                </View>
                <Button label={running ? 'Buscando…' : 'Buscar'} arrow loading={searching || !!running} disabled={!!running || noQuota} onPress={search} />
              </>
            )}
            <ErrorText>{formErr}</ErrorText>
            <LimitNote k="buscas" />
            {status && !(last?.pedido && !running && last.status !== 'error') ? <T v="small" c={last?.status === 'error' && !running ? 'danger' : 'muted'}>{status}</T> : null}
            {last?.pedido && !running && last.status !== 'error' ? (
              <View style={{ gap: 4 }}>
                <T v="small" c="muted">{status}</T>
                <T v="small" c="muted">Ramos: {last.nicho}{last.criterios?.length ? `. Procurei: ${last.criterios.join('; ')}` : ''}</T>
                {last.avisos?.map((a) => <T key={a} v="small" c="goldDeep">{a}</T>)}
              </View>
            ) : null}
            {!wide && current ? <Button label="Fechar" variant="ghost" small onPress={() => { setForm(false); setFormErr(''); }} /> : null}
          </Card>}
          {fresh ? (
            <View style={{ gap: wide ? 18 : 12 }}>
              <SectionTitle>Comece por um ramo</SectionTitle>
              {wide ? <View style={{ flexDirection: 'row', gap: 16 }}>{NICHES.map((n) => <View key={n.key} style={{ flex: 1, minWidth: 0 }}><NicheTile n={n} onPress={() => pickNiche(n)} /></View>)}</View>
                : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>{NICHES.map((n) => <View key={n.key} style={{ width: 156 }}><NicheTile n={n} onPress={() => pickNiche(n)} /></View>)}</ScrollView>}
            </View>
          ) : null}

          <View style={{ gap: 12 }}>
            {data.prospects.length > 0 && <Chips>{chips.map(([k, label]) => <Chip key={k} label={`${label} (${count(scoped, k)})`} on={filter === k} onPress={() => { setFilter(k); setLimit(PAGE); }} />)}</Chips>}
            {current?.pedido && current.status !== 'error' && data.prospects.some((p) => p.searchId !== current.id) ? <Check checked={onlyLast} onChange={(v) => { setOnlyLast(v); setLimit(PAGE); }} label="Só as empresas da última busca" /> : null}
            {scoped.length > 20 && <TextField label="Filtrar pelo nome" value={q} onChangeText={setQ} placeholder="Nome ou bairro" autoCorrect={false} />}
            {!list.length && !fresh && (wide || !editing || data.prospects.length > 0) ? <Empty title={running ? 'Procurando empresas' : data.prospects.length ? 'Nenhuma empresa neste filtro' : 'Conte quem você procura'} text={running ? 'Isso pode levar um ou dois minutos.' : data.prospects.length ? 'Troque o filtro para ver as outras.' : 'Escreva do seu jeito. O Radar busca as empresas, confere cada uma e mostra o motivo.'} /> : null}
            <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 18 } : { gap: 12 }}>
              {shown.map((p, i) => (
                <View key={p.id} style={wide ? { width: cols === 3 ? '32.3%' : '48.7%' } : undefined}>
                  <ProspectCard p={p} i={i} busy={busyId === p.id} wide={wide}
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
