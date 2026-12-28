import { useCallback, useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../../../lib/api';
import { ASK_COMPANY, ASK_DOC, ASK_GENERAL, lines, type IrisChat, type IrisDoc, type IrisLink, type IrisMsg } from '../../../lib/iris';
import { pickDocument } from '../../../lib/pick';
import { refreshCalendar } from '../../../lib/sync';
import { useAuth } from '../../../lib/auth';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { color, font } from '../../../lib/theme';
import { Button, Card, Chip, Empty, ErrorState, haptic, Icon, Pill, Segmented, Skeleton, T, Tap } from '../../../components/ui';
import CompanyPicker from '../../../components/CompanyPicker';
import { Screen } from '../../../components/Screen';

const LINK: Record<IrisLink['type'], [React.ComponentProps<typeof Icon>['name'], string]> = { doc: ['file-text', 'Abrir documento'], empresa: ['send', 'Revisar e enviar'], reuniao: ['calendar', 'Ver na agenda'] };
const openLink = (l: IrisLink) => (l.type === 'doc' ? router.push({ pathname: '/iris/[id]', params: { id: l.id } }) : l.type === 'empresa' ? router.push({ pathname: '/radar/[id]', params: { id: l.id } }) : router.navigate('/agenda'));

function Bubble({ m }: { m: IrisMsg }) {
  const me = m.w === 'u';
  return (
    <View style={{ alignItems: me ? 'flex-end' : 'flex-start', gap: 6 }}>
      <View style={{ maxWidth: '92%', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18, borderBottomRightRadius: me ? 6 : 18, borderBottomLeftRadius: me ? 18 : 6, backgroundColor: me ? color.primary : color.bg, borderWidth: me ? 0 : 1, borderColor: color.line, gap: 6 }}>
        {lines(m.text).map((l, i) => <T key={i} selectable c={me ? 'onPrimary' : 'ink'} v={l.kind === 'h' ? 'label' : 'body'} style={l.kind === 'li' ? { paddingLeft: 10 } : undefined}>{l.text}</T>)}
        {me ? m.links.map((l) => <View key={l.id} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="paperclip" size={14} c="onPrimary" /><T v="small" c="onPrimary" numberOfLines={1} style={{ flexShrink: 1 }}>{l.label}</T></View>) : null}
      </View>
      {me ? null : m.links.map((l) => (
        <Tap key={l.type + l.id} onPress={() => openLink(l)} accessibilityRole="button" accessibilityLabel={`${LINK[l.type][1]}: ${l.label}`} scale={0.98} style={{ maxWidth: '92%', minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: color.soft }}>
          <Icon name={LINK[l.type][0]} size={20} c="deep" />
          <View style={{ flexShrink: 1 }}><T v="label" c="deep" numberOfLines={1}>{l.label}</T><T v="small" c="deep">{LINK[l.type][1]}</T></View>
          <Icon name="chevron-right" size={18} c="deep" />
        </Tap>
      ))}
    </View>
  );
}

function Docs({ onUse, onUpload, uploading }: { onUse: (d: IrisDoc) => void; onUpload: () => void; uploading: boolean }) {
  const [list, setList] = useState<IrisDoc[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { remote.irisDocs().then((l) => { setList(l); setError(''); }).catch((e: Error) => setError(e.message)); }, []);
  useFocusEffect(load);
  useEffect(() => { if (!uploading) load(); }, [uploading, load]);
  if (error && !list) return <ErrorState text={error} onRetry={load} />;
  if (!list) return <Skeleton h={120} />;
  const up = <Button label="Enviar documento" icon="upload" variant="secondary" small full={false} loading={uploading} onPress={onUpload} />;
  if (!list.length) return <Empty title="Nenhum documento ainda" text="Envie um contrato em Word e peça à Íris um igual para outra empresa, ou peça um documento novo." action={up} />;
  return (
    <View style={{ gap: 12 }}>
      {up}
      <Card style={{ gap: 0 }}>
        {list.map((d, i) => (
          <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
            <Tap onPress={() => router.push({ pathname: '/iris/[id]', params: { id: d.id } })} accessibilityRole="button" accessibilityLabel={`Abrir ${d.title}`} scale={0.99} hitSlop={0} style={{ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="file-text" size={20} c="muted" />
              <View style={{ flex: 1 }}><T v="label" numberOfLines={1}>{d.title}</T><T v="small" c="muted" numberOfLines={1}>{[d.kind === 'modelo' ? 'Enviado por você' : 'Feito pela Íris', d.company, new Date(d.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })].filter(Boolean).join(' · ')}</T></View>
            </Tap>
            <Button label="Usar" variant="ghost" small full={false} onPress={() => onUse(d)} hint="Anexa o documento ao próximo pedido" />
          </View>
        ))}
      </Card>
    </View>
  );
}

export default function Iris() {
  useTheme();
  const { say } = useApp();
  const params = useLocalSearchParams<{ empresa?: string; doc?: string; titulo?: string }>();
  const company = params.empresa || null;
  const [tab, setTab] = useState<'conversa' | 'documentos'>('conversa');
  const [chat, setChat] = useState<IrisChat | null>(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [files, setFiles] = useState<{ id: string; title: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [picking, setPicking] = useState(false);
  const [h, setH] = useState(48);

  const attach = useCallback((d: { id: string; title: string }) => { setFiles((l) => (l.some((x) => x.id === d.id) ? l : [...l, { id: d.id, title: d.title }].slice(-5))); setTab('conversa'); }, []);
  // o botão "Pedir mudança" de um documento abre a conversa com ele anexado
  useEffect(() => { if (params.doc) { attach({ id: params.doc, title: params.titulo || 'Documento' }); router.setParams({ doc: undefined, titulo: undefined }); } }, [params.doc, params.titulo, attach]);
  useEffect(() => { setChat(null); setPicking(false); }, [company]);

  const load = useCallback(() => {
    if (!live) return;
    let off = false;
    remote.iris(company).then((c) => { if (!off) { setChat((old) => (old && !old.working && !c.working && old.msgs.length === c.msgs.length ? old : c)); setError(''); } }).catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, [company]);
  const working = !!chat?.working;
  useFocusEffect(useCallback(() => {
    let stop = load();
    const t = setInterval(() => { stop?.(); stop = load(); }, working ? 2000 : 30000);
    return () => { clearInterval(t); stop?.(); };
  }, [load, working]));

  // a Íris marcou uma reunião: ela vai para o calendário do aparelho na hora
  const { user } = useAuth();
  const waiting = useRef(false);
  useEffect(() => {
    if (!chat) return;
    if (waiting.current && !chat.working && chat.msgs[chat.msgs.length - 1]?.links.some((l) => l.type === 'reuniao')) refreshCalendar(user?.document ?? '', true);
    waiting.current = chat.working;
  }, [chat, user]);

  const send = async (msg = text) => {
    if (!msg.trim() || sending || working) return;
    setSending(true);
    try { setChat(await remote.irisSay(msg.trim(), company, files.map((f) => f.id))); setText(''); setFiles([]); setH(48); haptic.select(); }
    catch (e) { say((e as Error).message); }
    setSending(false);
  };
  const upload = async () => {
    try {
      const f = await pickDocument();
      if (!f) return;
      setUploading(true);
      attach(await remote.irisUpload({ ...f, ...(company ? { companyId: company } : {}) }));
    } catch (e) { say((e as Error).message); }
    setUploading(false);
  };
  const suggest = (s: string) => { if (/…/.test(s)) setText(s.replace('…', '')); else send(s); };

  if (!live) return <Screen tabbed title="Íris" width={820}><Empty title="A Íris trabalha com o servidor" text="Ligue o app à API (EXPO_PUBLIC_API_URL) para conversar com ela." /></Screen>;

  const ideas = files.length ? ASK_DOC : company ? ASK_COMPANY : ASK_GENERAL;
  const full = !!chat && chat.limit > 0 && chat.used >= chat.limit;
  const composer = tab === 'conversa' ? (
    <View style={{ flex: 1, gap: 8 }}>
      {files.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {files.map((f) => <Tap key={f.id} onPress={() => setFiles((l) => l.filter((x) => x.id !== f.id))} accessibilityRole="button" accessibilityLabel={`Tirar o anexo ${f.title}`} style={{ minHeight: 36, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 18, backgroundColor: color.soft }}><Icon name="paperclip" size={14} c="deep" /><T v="small" c="deep" numberOfLines={1} style={{ flexShrink: 1 }}>{f.title}</T><Icon name="x" size={14} c="deep" /></Tap>)}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Tap onPress={upload} disabled={uploading} accessibilityRole="button" accessibilityLabel="Anexar documento" accessibilityState={{ busy: uploading }} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.subtle, opacity: uploading ? 0.5 : 1 }}><Icon name="paperclip" size={20} /></Tap>
        <TextInput value={text} onChangeText={setText} multiline maxLength={6000} accessibilityLabel="Pedido para a Íris" placeholder={company ? 'Pergunte sobre a empresa' : 'Peça algo à Íris'} placeholderTextColor={color.placeholder} selectionColor={color.primary}
          onContentSizeChange={(e) => setH(Math.min(140, Math.max(48, e.nativeEvent.contentSize.height)))}
          onKeyPress={(e) => { const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }; if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) { e.preventDefault?.(); send(); } }}
          style={{ flex: 1, height: text ? h : 48, borderRadius: 24, borderWidth: 1, borderColor: color.line, backgroundColor: color.bg, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: color.ink, textAlignVertical: 'top' }} />
        <Tap onPress={() => send()} disabled={!text.trim() || sending || working} accessibilityRole="button" accessibilityLabel="Enviar" style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.primary, opacity: !text.trim() || sending || working ? 0.45 : 1 }}><Icon name="arrow-up" size={22} c="onPrimary" /></Tap>
      </View>
    </View>
  ) : undefined;

  return (
    <Screen tabbed chat={tab === 'conversa' && !picking && (chat?.msgs.length ?? 0) > 0} title="Íris" width={820} footer={composer}
      right={chat && chat.limit > 0 ? <Pill tone={full ? 'red' : 'mute'}>{chat.used} de {chat.limit} no mês</Pill> : undefined}>
      <Segmented value={tab} onChange={setTab} options={[['conversa', 'Conversa'], ['documentos', 'Documentos']]} />
      {tab === 'documentos' ? <Docs onUse={attach} onUpload={upload} uploading={uploading} /> : (
        <>
          <Tap onPress={() => setPicking((v) => !v)} accessibilityRole="button" accessibilityLabel={`Conversa sobre ${chat?.company ?? 'geral'}. Trocar`} accessibilityState={{ expanded: picking }} scale={0.99} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: color.subtle }}>
            <Icon name={company ? 'briefcase' : 'message-circle'} size={18} c="muted" />
            <T v="label" numberOfLines={1} style={{ flex: 1 }}>{company ? chat?.company ?? '…' : 'Conversa geral'}</T>
            <Icon name={picking ? 'chevron-up' : 'chevron-down'} size={18} c="muted" />
          </Tap>
          {picking ? <CompanyPicker none={['Conversa geral', 'Documentos, dúvidas e várias empresas']} onPick={(id) => { setPicking(false); router.setParams({ empresa: id ?? undefined }); }} /> : (
            <>
              {error && !chat ? <ErrorState text={error} onRetry={load} /> : !chat ? <Skeleton h={120} /> : null}
              {chat && !chat.ai ? <T c="goldDeep">A IA ainda não está ligada no servidor. Fale com a equipe do Nexo.</T> : null}
              {chat && !chat.msgs.length && !files.length ? (
                <View style={{ gap: 6, paddingVertical: 12 }}>
                  <T v="title">{company ? `Vamos estudar a ${chat.company}` : 'Oi, eu sou a Íris'}</T>
                  <T c="muted">{company ? 'Peça qualquer dado público da empresa. Eu pesquiso, digo de onde veio e escrevo a abordagem.' : 'Estudo as empresas do Radar, escrevo a abordagem e preparo contratos e propostas. Para copiar um contrato, anexe o Word no clipe.'}</T>
                </View>
              ) : null}
              {chat?.msgs.map((m, i) => <Bubble key={`${m.at}-${i}`} m={m} />)}
              {working ? <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="search" size={16} c="muted" /><T v="small" c="muted">A Íris está trabalhando. Pesquisas podem levar um minuto.</T></View> : null}
              {chat?.ai && !working && !text && (files.length > 0 || !chat.msgs.length) ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ideas.map((s) => <Chip key={s} label={s.replace(' …', '…')} onPress={() => suggest(s)} />)}</View> : null}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
