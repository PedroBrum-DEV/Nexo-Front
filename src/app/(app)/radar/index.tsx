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
import RadarSettings from '../../../components/RadarSettings';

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
            {p.siteIssues[0] ? <T v="small" numberOfLines={2}>{p.siteIssues[0]}</T> : null}
            {p.error ? <T v="small" c="danger">{p.error}</T> : null}
          </View>
        </Tap>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {p.status === 'novo' && <Button label="Mandar para a IA de vendas" icon="zap" small full={false} loading={busy} onPress={onPrepare} hint="Pesquisa a empresa, monta o protótipo com fotos reais e escreve a mensagem" />}
          {p.status === 'preparando' && <Button label="IA pesquisando…" small full={false} loading disabled />}
          {p.status === 'pronto' && <Button label="Revisar e enviar" icon="send" small full={false} onPress={open} />}
          {(p.status === 'respondeu' || p.status === 'negociando') && <Button label="Ver a conversa" icon="message-circle" small full={false} onPress={open} />}
          {!['novo', 'preparando', 'pronto', 'respondeu', 'negociando'].includes(p.status) && <Button label="Abrir" variant="secondary" small full={false} onPress={open} />}
          {(p.status === 'novo' || p.status === 'pronto') && <Button label="Descartar" variant="ghost" small full={false} disabled={busy} onPress={onDiscard} />}
          {p.sentAt ? <T v="caption" c="muted" style={{ alignSelf: 'center' }}>Enviada em {when(p.sentAt)}</T> : null}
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
  const [settings, setSettings] = useState(false);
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
  const setupMissing = data && (!data.agent || !data.config.agency || !data.config.prices.length);
  const gu = data?.provider.googleUsage;
  const noQuota = !!gu && usageLeft(gu.text) === 0;

  const searchCard = (
    <Card style={{ gap: 14, flex: wide ? 1 : undefined }}>
      <SectionTitle>Buscar empresas</SectionTitle>
      <T v="small" c="muted">O Radar procura no mapa e separa quem não tem site, só tem Instagram, está com o site fora do ar ou ultrapassado.</T>
      <View style={wide ? { flexDirection: 'row', gap: 12 } : { gap: 12 }}>
        <View style={{ flex: 1 }}><TextField label="Cidade" value={cidade} onChangeText={setCidade} placeholder="Curitiba" autoCapitalize="words" returnKeyType="next" /></View>
        <View style={{ flex: 1 }}><TextField label="Bairro (opcional)" value={bairro} onChangeText={setBairro} placeholder="Batel" autoCapitalize="words" returnKeyType="next" /></View>
      </View>
      <TextField label="Nicho" value={nicho} onChangeText={setNicho} placeholder="Barbearia, dentista, pizzaria…" returnKeyType="search" onSubmitEditing={search} />
      <Chips>{NICHOS.map((n) => <Chip key={n} label={n} on={norm(nicho) === norm(n)} onPress={() => setNicho(n)} />)}</Chips>
      <ErrorText>{formErr}</ErrorText>
      <Button label={running ? 'Buscando…' : 'Buscar empresas'} icon="search" loading={searching || !!running} disabled={!!running || noQuota} onPress={search} />
      {gu ? <T v="caption" c={noQuota ? 'danger' : 'muted'}>{noQuota ? 'A cota gratuita do Google deste mês acabou: o Radar volta a buscar no dia 1º, sem cobrança.' : `Cota gratuita do Google neste mês: ${usageText(gu.text)} páginas de busca (cada página traz até 20 empresas) · ${usageText(gu.photo)} fotos.`}</T> : null}
      {running ? <T v="small" c="muted">Buscando {searchLabel(running)} e conferindo os sites…</T>
        : last ? <T v="small" c={last.status === 'error' ? 'danger' : 'muted'}>{last.status === 'error' ? last.error : `Última busca (${searchLabel(last)}, ${when(last.doneAt)}): ${last.added} novas, ${last.noSite} sem site, ${last.outdated} com site ruim${last.skipped ? `, ${last.skipped} ignoradas (repetidas, fechadas ou que pediram para sair)` : ''}.`}</T> : null}
    </Card>
  );

  return (
    <Screen back onBack={() => router.navigate('/')} title="Radar de sites" width={1100}
      right={data && wide ? <Button label="Configurar IA de vendas" icon="settings" variant="secondary" small full={false} onPress={() => setSettings((v) => !v)} /> : undefined}>
      <T c="muted" style={{ marginTop: wide ? -12 : -4 }}>Ache empresas que precisam de um site novo, mande para a IA de vendas e aprove a mensagem antes de ela sair pelo WhatsApp.</T>
      {error && !data ? <ErrorState text={error} onRetry={load} /> : null}
      {!data && !error ? <View style={{ gap: 12 }}><Skeleton h={22} w="40%" /><Skeleton h={16} w="80%" /><Skeleton h={16} w="60%" /></View> : null}
      {data ? (
        <>
          {data.provider.simulated && <Notice title="Busca em modo simulado">As empresas são fictícias. Para buscar empresas de verdade sem custo e sem cadastro, defina RADAR_PROVIDER=openstreetmap no servidor.</Notice>}
          {data.provider.search === 'openstreetmap' && <Notice title="Busca no mapa aberto (grátis)">As empresas vêm do OpenStreetMap, um mapa feito por voluntários: nem todas estão lá e muitas não têm telefone. Quando faltar, o WhatsApp é procurado no site da empresa ao preparar; se não achar, informe o número na página da empresa.</Notice>}
          {gu && usageLeft(gu.photo) === 0 ? <Notice title="Fotos do Google do mês esgotadas">Os protótipos continuam com as fotos do site da empresa; as do Google voltam no dia 1º. Nada é cobrado.</Notice> : null}
          {data.provider.ai === 'regras' && <Notice title="IA de vendas sem modelo de linguagem">Sem chave de IA no servidor, a pesquisa usa só o que está escrito no site e as respostas das empresas vão direto para você.</Notice>}
          {setupMissing && !settings && (
            <Notice title="Antes de enviar, configure a IA de vendas">
              <T v="small" c="goldDeep">Falta {[!data.agent && 'escolher o agente (número) que envia', !data.config.agency && 'o nome da sua empresa', !data.config.prices.length && 'a tabela de preços'].filter(Boolean).join(', ')}.</T>
              <View style={{ marginTop: 8 }}><Button label="Configurar agora" small full={false} onPress={() => setSettings(true)} /></View>
            </Notice>
          )}
          {!wide && <Button label={settings ? 'Fechar configuração' : 'Configurar IA de vendas'} icon="settings" variant="secondary" small full={false} onPress={() => setSettings((v) => !v)} />}
          {settings && <Card><RadarSettings data={data} onClose={() => setSettings(false)} onSaved={(o) => { setData(o); setSettings(false); say('Configuração salva.'); }} /></Card>}

          <View style={wide ? { flexDirection: 'row', gap: 24, alignItems: 'flex-start' } : { gap: 16 }}>
            {searchCard}
            <Card style={{ gap: 14, flex: wide ? 1 : undefined }}>
              <SectionTitle>Funil</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Stat label="Sem site ou só redes" value={data.stats.sem_site + data.stats.so_redes} tone="red" />
                <Stat label="Site ruim ou fora do ar" value={data.stats.ultrapassado + data.stats.fora_do_ar} tone="red" />
                <Stat label="Prontas para enviar" value={data.stats.pronto} />
                <Stat label="Mensagens enviadas" value={data.stats.enviado} />
                <Stat label="Responderam" value={data.stats.respondeu + data.stats.negociando} tone="green" />
                <Stat label="Fecharam" value={data.stats.fechou} tone="green" />
              </View>
              <T v="small" c="muted">Hoje: {data.limits.sentToday} de {data.limits.perDay} primeiros contatos · {data.limits.window}{data.limits.openNow ? '' : ' (fora do horário agora)'}</T>
              <T v="caption" c="muted">O WhatsApp por QR code é uma via não oficial: mensagens para quem nunca falou com você podem levar ao bloqueio do número. Toda mensagem leva a opção de responder SAIR, e quem pede para sair nunca mais é contatado.</T>
            </Card>
          </View>

          <View style={{ gap: 12 }}>
            <SectionTitle>Empresas</SectionTitle>
            <Chips>{FILTERS.map(([k, label]) => <Chip key={k} label={`${label} (${count(data.prospects, k)})`} on={filter === k} onPress={() => { setFilter(k); setLimit(PAGE); }} />)}</Chips>
            {data.prospects.length > 8 && <TextField label="Filtrar pelo nome" value={q} onChangeText={setQ} placeholder="Nome, nicho ou bairro…" autoCorrect={false} />}
            {!list.length ? <Empty title={data.prospects.length ? 'Nenhuma empresa neste filtro' : 'Nenhuma empresa ainda'} text={data.prospects.length ? 'Troque o filtro para ver as outras.' : 'Informe a cidade, o bairro e o nicho e toque em Buscar empresas.'} /> : null}
            <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 16 } : { gap: 12 }}>
              {shown.map((p, i) => (
                <View key={p.id} style={wide ? { flexBasis: '48%', flexGrow: 1, minWidth: 380 } : undefined}>
                  <ProspectCard p={p} i={i} busy={busyId === p.id}
                    onPrepare={() => act(p, () => remote.prospectPrepare(p.id), 'A IA de vendas está pesquisando a empresa.')}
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
