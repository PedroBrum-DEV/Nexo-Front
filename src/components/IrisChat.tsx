import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { remote } from '../lib/api';
import { aboutCompany, ASK_COMPANY, ASK_DOC, ASK_GENERAL, clock, dayLabel, didFail, lines, stepText, type IrisChat as Chat, type IrisLink, type IrisMsg } from '../lib/iris';
import { pickDocument } from '../lib/pick';
import { refreshCalendar } from '../lib/sync';
import { useAuth } from '../lib/auth';
import { useLayout } from '../lib/layout';
import { useApp } from '../lib/store';
import { usePlan } from '../lib/plan';
import { useTheme } from '../lib/ThemeContext';
import { color, font, getScheme } from '../lib/theme';
import CompanyLogo from './CompanyLogo';
import { LimitNote, openPlan } from './PlanParts';
import { IrisAvatar } from './IrisMark';
import { Button, ErrorState, haptic, Icon, Skeleton, T, Tap } from './ui';

type IconName = React.ComponentProps<typeof Icon>['name'];
const LINK: Record<IrisLink['type'], [IconName, string]> = { doc: ['file-text', 'Abrir documento'], empresa: ['send', 'Revisar e enviar'], reuniao: ['calendar', 'Ver na agenda'] };
const openLink = (l: IrisLink) => (l.type === 'doc' ? router.push({ pathname: '/iris/[id]', params: { id: l.id } }) : l.type === 'empresa' ? router.push({ pathname: '/radar/[id]', params: { id: l.id } }) : router.navigate({ pathname: '/agenda', params: { reuniao: l.id } }));
export type Attached = { id: string; title: string };

// balão da Íris: no escuro, um tom acima do fundo para se destacar
const paper = () => (getScheme() === 'dark' ? color.subtle : color.bg);
const inset = () => (getScheme() === 'dark' ? color.bg : color.subtle);

/** Fundo da conversa: ondas, íris e pontos da marca, bem claros. */
function Paper() {
  const id = `papel${useId().replace(/\W/g, '')}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={132} height={132} patternUnits="userSpaceOnUse">
            <Path d="M14 30c5-10 10-10 15 0s10 10 15 0" fill="none" stroke={color.line} strokeWidth={2} strokeLinecap="round" />
            <Circle cx={98} cy={28} r={11} fill="none" stroke={color.line} strokeWidth={2} /><Circle cx={98} cy={28} r={3.5} fill={color.line} />
            <Path d="M20 86h20a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8H30l-8 7 1.5-7.5A8 8 0 0 1 12 100v-6a8 8 0 0 1 8-8z" fill="none" stroke={color.line} strokeWidth={2} strokeLinejoin="round" />
            <Path d="M104 80l6 17-6-3.5-6 3.5z" fill="none" stroke={color.line} strokeWidth={2} strokeLinejoin="round" />
            <Circle cx={68} cy={62} r={2.5} fill={color.line} /><Circle cx={76} cy={118} r={2.5} fill={color.line} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} opacity={0.55} />
      </Svg>
    </View>
  );
}

function Ticks({ read }: { read: boolean }) {
  return (
    <Svg width={18} height={12} viewBox="0 0 18 12" accessibilityLabel={read ? 'Lida' : 'Enviada'}>
      <Path d="M1.5 6.5l3.2 3.3L11 2.5" fill="none" stroke={read ? color.primary : color.muted} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
      {read ? <Path d="M8.7 9.2l.6.6L15.7 2.5" fill="none" stroke={color.primary} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
}

const Tail = ({ me }: { me: boolean }) => (
  <Svg width={9} height={12} viewBox="0 0 9 12" style={{ position: 'absolute', top: 0, ...(me ? { right: -8 } : { left: -8 }) }}>
    <Path d={me ? 'M0 0h7.2c1.4 0 2 1.5 1 2.5L0 11z' : 'M9 0H1.8C.4 0-.2 1.5.8 2.5L9 11z'} fill={me ? color.soft : paper()} />
  </Svg>
);

function Dots() {
  return <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center', height: 20 }}>{[0, 1, 2].map((i) => <Bead key={i} i={i} />)}</View>;
}
function Bead({ i }: { i: number }) {
  const still = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => { if (!still) v.set(withDelay(i * 140, withRepeat(withSequence(withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 320 }), withDelay(280, withTiming(0, { duration: 1 }))), -1))); }, [still, i, v]);
  const a = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * v.get(), transform: [{ translateY: -4 * v.get() }] }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: color.muted }, a]} />;
}

function Bubble({ m, about, first, read, wide, onRetry }: { m: IrisMsg; about?: { id: string; name: string; logo?: string | null } | null; first: boolean; read: boolean; wide: boolean; onRetry?: () => void }) {
  const me = m.w === 'u';
  const failed = didFail(m);
  return (
    <View style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: wide ? '74%' : '86%', marginTop: first ? 10 : 3, marginHorizontal: 8 }}>
      {first ? <Tail me={me} /> : null}
      <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, borderRadius: 14, borderTopRightRadius: me && first ? 0 : 14, borderTopLeftRadius: !me && first ? 0 : 14, backgroundColor: me ? color.soft : paper(), gap: 5 }}>
        {me && about ? (
          <Tap onPress={() => router.push({ pathname: '/radar/[id]', params: { id: about.id } })} accessibilityRole="button" accessibilityLabel={`Ver a empresa ${about.name}`} scale={0.98} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 9, paddingRight: 14, borderRadius: 10, backgroundColor: color.bg }}>
            <CompanyLogo name={about.name} logo={about.logo} size={44} />
            <T v="label" numberOfLines={2} style={{ flexShrink: 1, fontSize: 15.5 }}>{about.name}</T>
          </Tap>
        ) : null}
        {me ? m.links.map((l) => (
          <View key={l.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 9, borderRadius: 9, backgroundColor: color.bg }}><Icon name="file-text" size={20} c="primary" /><T v="label" numberOfLines={1} style={{ flexShrink: 1 }}>{l.label}</T></View>
        )) : null}
        {lines(m.text).map((l, i) => <T key={i} selectable v={l.kind === 'h' ? 'label' : 'body'} style={l.kind === 'li' ? { paddingLeft: 8 } : undefined}>{l.text}</T>)}
        {me ? null : m.links.map((l) => (
          <Tap key={l.type + l.id} onPress={() => openLink(l)} accessibilityRole="button" accessibilityLabel={`${LINK[l.type][1]}: ${l.label}`} scale={0.98} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginTop: 3, backgroundColor: inset() }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.primary }}><Icon name={LINK[l.type][0]} size={17} c="onPrimary" /></View>
            <View style={{ flexShrink: 1, flexGrow: 1, minWidth: 0 }}><T v="label" numberOfLines={1}>{l.label}</T><T v="small" c="primary">{LINK[l.type][1]}</T></View>
            <Icon name="chevron-right" size={18} c="muted" />
          </Tap>
        ))}
        {failed && onRetry ? <View style={{ marginTop: 3 }}><Button label="Tentar de novo" icon="rotate-cw" variant="secondary" small full={false} onPress={onRetry} /></View> : null}
        <View style={{ flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4 }}>
          <T v="caption" c="muted" num style={{ fontSize: 11, lineHeight: 14 }}>{clock(m.at)}</T>
          {me ? <Ticks read={read} /> : null}
        </View>
      </View>
    </View>
  );
}

/** Uma conversa com a Íris, no formato de aplicativo de mensagens. company null = conversa geral. */
export default function IrisChat({ company, doc, onDocTaken, onBack, onChange }: { company: string | null; doc?: Attached | null; onDocTaken?: () => void; onBack?: () => void; onChange?: () => void }) {
  useTheme();
  const { say } = useApp();
  const { reload } = usePlan();
  const { user } = useAuth();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const [chat, setChat] = useState<Chat | null>(null);
  const [mine, setMine] = useState<IrisMsg | null>(null); // aparece na hora, antes de o servidor confirmar
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attached[]>([]);
  const [uploading, setUploading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [h, setH] = useState(24);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const opened = useRef(false);

  const attach = useCallback((d: Attached) => setFiles((l) => (l.some((x) => x.id === d.id) ? l : [...l, d].slice(-5))), []);
  useEffect(() => { if (doc) { attach({ id: doc.id, title: doc.title }); onDocTaken?.(); } }, [doc?.id, doc?.title, attach]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    let off = false;
    remote.iris(company).then((c) => { if (!off) { setChat((old) => (old && old.working === c.working && old.step === c.step && old.msgs.length === c.msgs.length && old.msgs[old.msgs.length - 1]?.at === c.msgs[c.msgs.length - 1]?.at ? old : c)); setError(''); } }).catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, [company]);
  const working = !!chat?.working;
  useFocusEffect(useCallback(() => {
    let stop = load();
    const t = setInterval(() => { stop(); stop = load(); }, working ? 2000 : 30000);
    return () => { clearInterval(t); stop(); };
  }, [load, working]));

  // a Íris marcou uma reunião: ela vai para o calendário do aparelho na hora
  const waiting = useRef(false);
  useEffect(() => {
    if (!chat) return;
    if (waiting.current !== chat.working) onChange?.();
    if (waiting.current && !chat.working) reload(); // a resposta contou no uso do mês
    if (waiting.current && !chat.working && chat.msgs[chat.msgs.length - 1]?.links.some((l) => l.type === 'reuniao')) refreshCalendar(user?.document ?? '', true);
    waiting.current = chat.working;
  }, [chat, user, onChange, reload]);

  const busy = working || !!mine;
  const send = async (msg = text, docs = files) => {
    const t = msg.trim();
    if (!t || busy || !chat?.ai) return;
    haptic.select();
    setMine({ at: Date.now(), w: 'u', text: t, links: docs.map((f) => ({ type: 'doc', id: f.id, label: f.title })) });
    setText(''); setFiles([]); setH(24);
    try { setChat(await remote.irisSay(t, company, docs.map((f) => f.id))); onChange?.(); }
    catch (e) { say((e as Error).message); setText(t); setFiles(docs); }
    setMine(null);
  };
  const upload = async () => {
    try {
      const f = await pickDocument();
      if (!f) return;
      setUploading(true);
      const d = await remote.irisUpload({ ...f, ...(company ? { companyId: company } : {}) });
      attach({ id: d.id, title: d.title });
    } catch (e) { say((e as Error).message); }
    setUploading(false);
  };
  const clear = async () => {
    try { await remote.irisClear(company); setChat((c) => (c ? { ...c, msgs: [] } : c)); onChange?.(); say('Conversa apagada.'); } catch (e) { say((e as Error).message); }
    setClearing(false);
  };
  const suggest = (s: string) => { if (/…/.test(s)) setText(s.replace('…', '')); else send(s); };

  const msgs = useMemo(() => {
    const l = chat?.msgs ?? [];
    // tentando de novo: a pergunta que falhou dá lugar à nova
    const n = l.length;
    const base = mine && n > 1 && didFail(l[n - 1]!) && l[n - 2]!.text === mine.text ? l.slice(0, -2) : l;
    return mine ? [...base, mine] : base;
  }, [chat, mine]);
  const ideas = files.length ? ASK_DOC : company ? ASK_COMPANY : ASK_GENERAL;
  const full = !!chat && chat.limit > 0 && chat.used >= chat.limit;
  const near = !!chat && chat.limit > 0 && !full && chat.used >= chat.limit * 0.8;
  const can = !!text.trim() && !busy && !!chat?.ai && !full;
  const title = company ? chat?.company ?? '…' : 'Íris';
  const status = busy ? stepText(chat?.step) : company ? 'Conversa com a Íris' : 'Sua assistente no Nexo';
  const toEnd = (animated: boolean) => list.current?.scrollToEnd({ animated });

  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingTop: wide ? 10 : insets.top + 8, paddingBottom: wide ? 10 : 8, paddingLeft: onBack ? 6 : 18, paddingRight: 10, backgroundColor: color.bg, borderBottomWidth: 1, borderBottomColor: color.line }}>
      {onBack ? <Tap onPress={onBack} accessibilityRole="button" accessibilityLabel="Voltar" style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="chevron-left" size={26} /></Tap> : null}
      {company ? <CompanyLogo name={title} logo={chat?.logo} size={42} round /> : <IrisAvatar size={42} working={busy} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="title" accessibilityRole="header" numberOfLines={1} style={{ fontSize: 17, lineHeight: 22 }}>{title}</T>
        <View accessibilityLiveRegion="polite"><T v="small" c={busy ? 'primary' : 'muted'} numberOfLines={1}>{status}</T></View>
      </View>
      {company ? <Tap onPress={() => router.push({ pathname: '/radar/[id]', params: { id: company } })} accessibilityRole="button" accessibilityLabel="Ver a empresa" style={st.round}><Icon name="briefcase" size={19} c="muted" /></Tap> : null}
      {chat?.msgs.length && !busy ? <Tap onPress={() => setClearing((v) => !v)} accessibilityRole="button" accessibilityLabel="Apagar conversa" style={st.round}><Icon name="trash-2" size={19} c="muted" /></Tap> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView enabled={Platform.OS !== 'web'} behavior="padding" style={{ flex: 1, minWidth: 0, backgroundColor: color.page }}>
      {head}
      {clearing ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10, backgroundColor: color.subtle, borderBottomWidth: 1, borderBottomColor: color.line }}>
          <T v="small" style={{ flexGrow: 1 }}>Apagar esta conversa? Os documentos continuam salvos.</T>
          <Button label="Cancelar" variant="secondary" small full={false} onPress={() => setClearing(false)} />
          <Button label="Apagar" variant="danger" small full={false} onPress={clear} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Paper />
        <ScrollView ref={list} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" onContentSizeChange={() => { toEnd(opened.current); if (chat) opened.current = true; }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: wide ? 36 : 6, paddingVertical: 14 }}>
          {error && !chat ? <View style={{ padding: 12 }}><ErrorState text={error} onRetry={load} /></View> : !chat ? <View style={{ padding: 12, gap: 10 }}><Skeleton h={54} w="60%" /><View style={{ alignItems: 'flex-end' }}><Skeleton h={54} w="50%" /></View></View> : null}
          {chat && !chat.ai ? <T v="small" c="goldDeep" style={{ alignSelf: 'center', textAlign: 'center', padding: 10 }}>A IA ainda não está ligada no servidor. Fale com a equipe do Nexo.</T> : null}
          {chat && !msgs.length ? (
            <View style={{ alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 22 }}>
              {company ? <CompanyLogo name={title} logo={chat.logo} size={76} round /> : <IrisAvatar size={76} />}
              <T v="title" style={{ textAlign: 'center' }}>{company ? `Vamos estudar a ${chat.company}` : 'Oi, eu sou a Íris'}</T>
              <T c="muted" style={{ textAlign: 'center', maxWidth: 420 }}>{company ? 'Peça qualquer dado público da empresa. Eu pesquiso, digo de onde veio e escrevo a abordagem.' : 'Estudo as empresas do Radar, escrevo a abordagem e preparo contratos e propostas. Para copiar um contrato, anexe o Word no clipe.'}</T>
            </View>
          ) : null}
          {msgs.map((m, i) => {
            const before = msgs[i - 1], day = dayLabel(m.at);
            const newDay = !before || dayLabel(before.at) !== day;
            const last = i === msgs.length - 1;
            return (
              <View key={`${m.at}-${i}`}>
                {newDay ? <View style={{ alignSelf: 'center', marginVertical: 10, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9, backgroundColor: color.bg }}><T v="caption" c="muted">{day}</T></View> : null}
                <Bubble m={m} about={company && chat?.company && aboutCompany(m) ? { id: company, name: chat.company, logo: chat.logo } : null} first={newDay || before!.w !== m.w} read={!last || working} wide={wide} onRetry={last && !busy && before?.w === 'u' ? () => send(before.text, before.links.filter((l) => l.type === 'doc').map((l) => ({ id: l.id, title: l.label }))) : undefined} />
              </View>
            );
          })}
          {busy ? (
            <View style={{ alignSelf: 'flex-start', marginTop: 10, marginHorizontal: 8 }} accessibilityLabel={stepText(chat?.step)}>
              <Tail me={false} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderTopLeftRadius: 0, backgroundColor: paper() }}><Dots />{chat?.step ? <T v="small" c="muted">{stepText(chat.step)}</T> : null}</View>
            </View>
          ) : null}
        </ScrollView>
      </View>
      <View style={{ paddingHorizontal: wide ? 24 : 8, paddingTop: 8, paddingBottom: wide ? 16 : Math.max(insets.bottom, 10), gap: 8, backgroundColor: color.page, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line }}>
        {chat?.ai && !busy && !text && (files.length > 0 || !msgs.length) ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ideas.map((s) => <Tap key={s} onPress={() => suggest(s)} accessibilityRole="button" accessibilityLabel={s.replace(' …', '…')} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20, backgroundColor: color.bg, borderWidth: 1, borderColor: color.line }}><T v="label" c="deep">{s.replace(' …', '…')}</T></Tap>)}
          </View>
        ) : null}
        {files.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {files.map((f) => <Tap key={f.id} onPress={() => setFiles((l) => l.filter((x) => x.id !== f.id))} accessibilityRole="button" accessibilityLabel={`Tirar o anexo ${f.title}`} style={{ minHeight: 38, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: color.soft }}><Icon name="file-text" size={15} c="deep" /><T v="small" c="deep" numberOfLines={1} style={{ flexShrink: 1 }}>{f.title}</T><Icon name="x" size={14} c="deep" /></Tap>)}
          </View>
        ) : null}
        {full ? <LimitNote k="iris" force /> : near ? <Tap onPress={openPlan} accessibilityRole="link" scale={0.99} style={{ paddingHorizontal: 8 }}><T v="small" c="goldDeep">Você usou {chat!.used} de {chat!.limit} mensagens neste mês. <T v="small" c="goldDeep" style={{ fontFamily: font.semibold, textDecorationLine: 'underline' }}>Fazer upgrade</T></T></Tap> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-end', borderRadius: 25, backgroundColor: color.bg, borderWidth: 1, borderColor: color.line, paddingRight: 4 }}>
            <TextInput value={text} onChangeText={setText} multiline maxLength={6000} accessibilityLabel="Pedido para a Íris" placeholder="Mensagem" placeholderTextColor={color.placeholder} selectionColor={color.primary}
              onContentSizeChange={(e) => setH(Math.min(132, Math.max(24, e.nativeEvent.contentSize.height)))}
              onKeyPress={(e) => { const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean }; if (wide && Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey && !k.isComposing) { e.preventDefault?.(); send(); } }}
              style={[{ flex: 1, minWidth: 0, minHeight: 48, height: text ? Math.max(48, h + (Platform.OS === 'web' ? 0 : 24)) : 48, paddingLeft: 18, paddingRight: 6, paddingTop: 12, paddingBottom: 12, fontSize: 16, lineHeight: 23, fontFamily: font.regular, color: color.ink, textAlignVertical: 'top' }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]} />
            <Tap onPress={upload} disabled={uploading} accessibilityRole="button" accessibilityLabel="Anexar documento" accessibilityState={{ busy: uploading }} style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center', opacity: uploading ? 0.4 : 1 }}><Icon name="paperclip" size={20} c="muted" /></Tap>
          </View>
          <Tap onPress={() => send()} disabled={!can} accessibilityRole="button" accessibilityLabel="Enviar" scale={0.9} style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: color.primary, opacity: can ? 1 : 0.4 }}>
            <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M4.2 4.6c-.3-1 .7-1.9 1.7-1.4l15 7.5c1.1.5 1.1 2.1 0 2.6l-15 7.5c-1 .5-2-.4-1.7-1.4L6.3 13l7.2-1-7.2-1z" fill={color.onPrimary} /></Svg>
          </Tap>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({ round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' } });
