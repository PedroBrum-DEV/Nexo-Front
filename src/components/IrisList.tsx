import { useCallback, useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { remote } from '../lib/api';
import { norm } from '../lib/format';
import { shortWhen, type IrisChatRow, type IrisDoc } from '../lib/iris';
import type { ProspectSummary } from '../lib/radar';
import { useTheme } from '../lib/ThemeContext';
import { color, font } from '../lib/theme';
import CompanyLogo from './CompanyLogo';
import { IrisAvatar } from './IrisMark';
import { Button, Empty, ErrorState, Icon, Segmented, Skeleton, T, Tap } from './ui';
import type { Attached } from './IrisChat';

function Row({ photo, name, line, time, on, busy, label, onPress }: { photo: React.ReactNode; name: string; line: string; time?: string; on?: boolean; busy?: boolean; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} scale={0.99} hitSlop={0} style={{ minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 14, backgroundColor: on ? color.soft : 'transparent' }}>
      {photo}
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><T v="label" numberOfLines={1} style={{ flex: 1, fontSize: 15.5 }}>{name}</T>{time ? <T v="caption" c="muted" num>{time}</T> : null}</View>
        <T v="small" c={busy ? 'primary' : 'muted'} numberOfLines={1}>{busy ? 'digitando…' : line}</T>
      </View>
    </Tap>
  );
}

/** Lista de conversas: a geral fica no topo, depois as empresas por ordem da última mensagem e, embaixo, quem ainda não tem conversa. */
export default function IrisList({ active, stamp, onOpen, onUse }: { active?: string | null; stamp?: number; onOpen: (company: string) => void; onUse: (d: Attached) => void }) {
  useTheme();
  const [tab, setTab] = useState<'conversas' | 'documentos'>('conversas');
  const [q, setQ] = useState('');
  const [chats, setChats] = useState<IrisChatRow[] | null>(null);
  const [cos, setCos] = useState<ProspectSummary[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    remote.irisChats().then((l) => { setChats(l); setError(''); }).catch((e: Error) => setError(e.message));
  }, []);
  const busy = !!chats?.some((c) => c.working);
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, busy ? 3000 : 30000); return () => clearInterval(t); }, [load, busy]));
  useFocusEffect(useCallback(() => { remote.radar().then((r) => setCos(r.prospects.filter((p) => p.status !== 'descartado' && p.fit?.match !== 'nao'))).catch(() => {}); }, []));
  useEffect(() => { if (stamp) load(); }, [stamp, load]);

  const hit = (s?: string | null) => norm(s ?? '').includes(norm(q));
  const main = chats?.find((c) => !c.companyId);
  const rows = (chats ?? []).filter((c) => c.companyId && c.company && hit(c.company));
  const used = new Set((chats ?? []).map((c) => c.companyId));
  const rest = cos.filter((p) => !used.has(p.id) && hit(p.name));
  const line = (c: IrisChatRow) => `${c.who === 'u' ? 'Você: ' : ''}${c.last.replace(/[*#`]/g, '').replace(/\s+/g, ' ')}`;

  return (
    <View style={{ gap: 12 }}>
      <Segmented value={tab} onChange={setTab} options={[['conversas', 'Conversas'], ['documentos', 'Documentos']]} />
      {tab === 'documentos' ? <Docs onUse={onUse} /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: color.subtle, borderWidth: 1, borderColor: color.line }}>
            <Icon name="search" size={17} c="muted" />
            <TextInput value={q} onChangeText={setQ} accessibilityLabel="Buscar empresa" placeholder="Buscar empresa" placeholderTextColor={color.placeholder} autoCorrect={false} style={[{ flex: 1, minWidth: 0, height: 42, fontSize: 16, fontFamily: font.regular, color: color.ink }, { outlineStyle: 'none' } as object]} />
            {q ? <Tap onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Limpar a busca"><Icon name="x" size={17} c="muted" /></Tap> : null}
          </View>
          {error && !chats ? <ErrorState text={error} onRetry={load} /> : null}
          <View style={{ marginHorizontal: -4, gap: 2 }}>
            {hit('Íris conversa geral') ? <Row photo={<IrisAvatar size={50} working={!!main?.working} />} name="Íris" line={main ? line(main) : 'Documentos, dúvidas e várias empresas'} time={main ? shortWhen(main.updatedAt) : ''} busy={main?.working} on={active === 'geral'} label="Conversa geral com a Íris" onPress={() => onOpen('geral')} /> : null}
            {!chats && !error ? <Skeleton h={60} /> : null}
            {rows.map((c) => <Row key={c.companyId} photo={<CompanyLogo name={c.company!} logo={c.logo ?? cos.find((p) => p.id === c.companyId)?.logo} size={50} round />} name={c.company!} line={line(c)} time={shortWhen(c.updatedAt)} busy={c.working} on={active === c.companyId} label={`Conversa sobre ${c.company}`} onPress={() => onOpen(c.companyId!)} />)}
          </View>
          {rest.length ? (
            <View style={{ marginHorizontal: -4, gap: 2 }}>
              <T v="small" c="muted" style={{ paddingHorizontal: 10, paddingTop: 4, paddingBottom: 2 }}>Começar a estudar uma empresa</T>
              {rest.slice(0, q ? 20 : 8).map((p) => <Row key={p.id} photo={<CompanyLogo name={p.name} logo={p.logo} photo={p.photo} size={50} round />} name={p.name} line={[p.nicho, p.cidade].filter(Boolean).join(', ')} on={active === p.id} label={`Conversar sobre ${p.name}`} onPress={() => onOpen(p.id)} />)}
            </View>
          ) : null}
          {q && !rows.length && !rest.length ? <T v="small" c="muted" style={{ paddingHorizontal: 6 }}>Nenhuma empresa do Radar com esse nome.</T> : null}
        </>
      )}
    </View>
  );
}

function Docs({ onUse }: { onUse: (d: Attached) => void }) {
  const [list, setList] = useState<IrisDoc[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { remote.irisDocs().then((l) => { setList(l); setError(''); }).catch((e: Error) => setError(e.message)); }, []);
  useFocusEffect(load);
  if (error && !list) return <ErrorState text={error} onRetry={load} />;
  if (!list) return <Skeleton h={120} />;
  if (!list.length) return <Empty title="Nenhum documento ainda" text="Na conversa, toque no clipe para enviar um contrato em Word, ou peça à Íris um documento novo." />;
  return (
    <View style={{ marginHorizontal: -4 }}>
      {list.map((d) => (
        <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Tap onPress={() => router.push({ pathname: '/iris/[id]', params: { id: d.id } })} accessibilityRole="button" accessibilityLabel={`Abrir ${d.title}`} scale={0.99} hitSlop={0} style={{ flex: 1, minWidth: 0, minHeight: 66, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: color.soft }}><Icon name="file-text" size={20} c="deep" /></View>
            <View style={{ flex: 1, minWidth: 0 }}><T v="label" numberOfLines={1}>{d.title}</T><T v="small" c="muted" numberOfLines={1}>{[d.kind === 'modelo' ? 'Enviado por você' : 'Feito pela Íris', d.company].filter(Boolean).join(', ')}</T></View>
          </Tap>
          <Button label="Usar" variant="ghost" small full={false} onPress={() => onUse({ id: d.id, title: d.title })} hint="Anexa o documento ao próximo pedido" />
        </View>
      ))}
    </View>
  );
}
