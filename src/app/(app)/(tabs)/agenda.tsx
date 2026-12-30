import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../../../lib/api';
import { addDays, addMonths, calItems, dmy, googleUrl, hhmm, icsFile, itemsOn, longDay, monthDays, monthTitle, range, startOfDay, suggestTime, weekDays, ymd, type AgendaData, type CalItem, type Meeting } from '../../../lib/agenda';
import { useAuth } from '../../../lib/auth';
import { canSync, type SyncResult } from '../../../lib/calendar';
import { saveFile } from '../../../lib/export';
import { useLayout } from '../../../lib/layout';
import { useApp } from '../../../lib/store';
import { fetchMeetings, refreshCalendar } from '../../../lib/sync';
import { useTheme } from '../../../lib/ThemeContext';
import { color } from '../../../lib/theme';
import { DayRow, MonthGrid, MonthMini, WeekGrid } from '../../../components/Calendar';
import MeetingForm, { blank, toDraft, type Draft } from '../../../components/MeetingForm';
import { Button, Empty, ErrorState, Icon, LinkButton, Segmented, Skeleton, T, Tap } from '../../../components/ui';
import { Screen } from '../../../components/Screen';

const APPLE = typeof navigator !== 'undefined' && /iPhone|iPad|Macintosh/i.test(navigator.userAgent || '');
/** Navegador sem o Google conectado: leva uma reunião por vez para o calendário da pessoa. */
const addToPhone = (m: Meeting) => (APPLE ? saveFile('reuniao.ics', icsFile(m), 'text/calendar') : Linking.openURL(googleUrl(m)));
const isLink = (s?: string | null) => /^https?:\/\/\S+$/i.test(s ?? '');

type Panel = { kind: 'day'; day: number } | { kind: 'item'; item: CalItem } | { kind: 'form'; draft: Draft } | { kind: 'google' } | null;

function Line({ icon, children }: { icon: React.ComponentProps<typeof Icon>['name']; children: ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}><View style={{ paddingTop: 2 }}><Icon name={icon} size={17} c="muted" /></View><View style={{ flex: 1, minWidth: 0 }}>{children}</View></View>;
}

function Detail({ i, connected, onEdit, onCancel }: { i: CalItem; connected: boolean; onEdit: () => void; onCancel: () => void }) {
  const m = i.meeting, e = i.event, place = m ? m.place : e?.place, join = isLink(m?.place) ? m!.place! : e?.meet ?? null, past = i.end < Date.now();
  return (
    <View style={{ gap: 14 }}>
      <T v="title">{m ? m.title : i.title}</T>
      <Line icon="clock"><T>{longDay(i.start)}</T><T c="muted" num>{i.allDay ? 'Dia inteiro' : range(i)}</T></Line>
      {m?.company ? <Line icon="briefcase"><Tap onPress={() => router.push({ pathname: '/radar/[id]', params: { id: m.companyId! } })} accessibilityRole="link" accessibilityLabel={`Ver a empresa ${m.company}`}><T v="label" c="primary" style={{ lineHeight: 22 }}>{m.company}</T></Tap></Line> : null}
      {place && !isLink(place) ? <Line icon="map-pin"><T selectable>{place}</T></Line> : null}
      {m?.notes ? <Line icon="file-text"><T selectable>{m.notes}</T></Line> : null}
      {e ? <Line icon="calendar"><T c="muted">Do seu Google Agenda. Para mudar, abra por lá.</T></Line> : null}
      <View style={{ gap: 8, paddingTop: 4 }}>
        {join && !past ? <Button label="Entrar na reunião" icon="video" onPress={() => { Linking.openURL(join); }} /> : null}
        {m && !past ? <Button label="Editar" icon="edit-2" variant="secondary" onPress={onEdit} /> : null}
        {m && !past && !canSync && !connected ? <Button label="Pôr no calendário" icon="calendar" variant="secondary" onPress={() => { addToPhone(m); }} hint="Abre o seu calendário com a reunião preenchida" /> : null}
        {e?.url ? <Button label="Abrir no Google Agenda" icon="external-link" variant="secondary" onPress={() => { Linking.openURL(e.url!); }} /> : null}
        {m && !past ? <Button label="Cancelar reunião" variant="ghost" onPress={onCancel} /> : null}
      </View>
    </View>
  );
}

const Round = ({ icon, label, onPress }: { icon: 'chevron-left' | 'chevron-right' | 'x'; label: string; onPress: () => void }) => (
  <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={label} scale={0.9} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={20} /></Tap>
);

export default function Agenda() {
  useTheme();
  const { say } = useApp();
  const { wide, width } = useLayout();
  const { user } = useAuth();
  const doc = user?.document ?? '';
  const params = useLocalSearchParams<{ empresa?: string; nome?: string; reuniao?: string }>();
  const [view, setView] = useState<'mes' | 'semana'>('mes');
  const [at, setAt] = useState(() => startOfDay(Date.now())); // dia que orienta o período mostrado (e o dia escolhido, no celular)
  const [data, setData] = useState<AgendaData | null>(null);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<Panel>(null);
  const [linking, setLinking] = useState(false);
  const [phone, setPhone] = useState<SyncResult>('ok');

  const days = view === 'semana' && wide ? weekDays(at) : monthDays(at);
  const from = ymd(days[0]!), to = ymd(days[days.length - 1]!), key = `${from}|${to}`;
  const cache = useRef(new Map<string, AgendaData>());
  const wanted = useRef(key); wanted.current = key;
  const load = useCallback(async () => {
    if (!live) return;
    try {
      const d = await remote.agenda(from, to);
      cache.current.set(`${from}|${to}`, d);
      if (wanted.current === `${from}|${to}`) { setData(d); setError(''); }
    } catch (e) { setError((e as Error).message); }
  }, [from, to]);
  useFocusEffect(useCallback(() => {
    const c = cache.current.get(`${from}|${to}`); if (c) setData(c); // período já visto aparece na hora
    load();
    const t = setInterval(load, 60_000);
    const back = () => { if (document.visibilityState === 'visible') load(); }; // voltou da aba do Google
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', back);
    return () => { clearInterval(t); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', back); };
  }, [load, from, to]));
  const copy = useCallback((ask: boolean) => { if (canSync) refreshCalendar(doc, ask).then(setPhone); }, [doc]);
  useFocusEffect(useCallback(() => { copy(false); }, [copy]));

  // "Marcar reunião" na empresa abre o formulário já com ela
  useEffect(() => { if (params.empresa) { setPanel({ kind: 'form', draft: blank({ companyId: params.empresa, company: params.nome ?? null }) }); router.setParams({ empresa: undefined, nome: undefined }); } }, [params.empresa, params.nome]);

  // "Ver na agenda" na conversa com a Íris abre no dia da reunião
  useEffect(() => {
    if (!params.reuniao || !live) return;
    const id = params.reuniao; router.setParams({ reuniao: undefined });
    fetchMeetings().then((l) => { const m = l.find((x) => x.id === id); if (m) { setAt(startOfDay(m.start)); setPanel(m.status === 'marcada' && wide ? { kind: 'item', item: calItems({ meetings: [m], events: [] })[0]! } : null); } }).catch(() => {});
  }, [params.reuniao, wide]);

  const items = useMemo(() => (data ? calItems(data) : []), [data]);
  const put = (m: Meeting) => { cache.current.clear(); setData((d) => (d ? { ...d, meetings: [...d.meetings.filter((x) => x.id !== m.id), m].sort((a, b) => a.start - b.start) } : d)); };
  const saved = (m: Meeting, edited: boolean) => { put(m); setAt(startOfDay(m.start)); setPanel(wide ? { kind: 'day', day: startOfDay(m.start) } : null); say(edited ? 'Reunião atualizada.' : 'Reunião marcada.'); load(); copy(true); };
  const setStatus = async (m: Meeting, status: Meeting['status']) => {
    try { put(await remote.meetingUpdate(m.id, { status })); setPanel(null); load(); copy(false); if (status === 'cancelada') say('Reunião cancelada.', () => setStatus(m, 'marcada')); } catch (e) { say((e as Error).message); }
  };
  const novo = (day = at, time = suggestTime(day)) => setPanel({ kind: 'form', draft: blank({ date: day < startOfDay(Date.now()) ? '' : dmy(day), time: day < startOfDay(Date.now()) ? '' : time }) });
  const move = (n: number) => { setPanel(null); setAt((x) => { if (view === 'semana' && wide) return addDays(x, 7 * n); const m = addMonths(x, n), t = startOfDay(Date.now()); return ymd(m).slice(0, 7) === ymd(t).slice(0, 7) ? t : m; }); };
  const connect = async () => {
    setLinking(true);
    try { window.location.assign((await remote.googleConnect()).url); } catch (e) { say((e as Error).message); setLinking(false); }
  };
  const off = async () => { try { await remote.googleOff(); cache.current.clear(); setPanel(null); await load(); say('Google desconectado.'); } catch (e) { say((e as Error).message); } };

  if (!live) return <Screen tabbed title="Agenda" width={820}><Empty title="A agenda fica no servidor" text="Ligue o app à API (EXPO_PUBLIC_API_URL) para marcar reuniões." /></Screen>;

  const google = data?.google, connected = !!google?.connected;
  const invite = Platform.OS === 'web' && google?.available && !connected ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: google.broken ? color.goldSoft : color.soft }}>
      <T v="label" c={google.broken ? 'goldDeep' : 'deep'} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 220 }}>{google.broken ? 'O Google pediu para você entrar de novo. Até lá, as reuniões ficam só no Nexo.' : 'Entre com a sua conta Google: seus compromissos aparecem aqui e as reuniões vão para lá sozinhas.'}</T>
      <Button label={google.broken ? 'Entrar de novo' : 'Entrar com o Google'} small full={false} loading={linking} onPress={connect} />
    </View>
  ) : null;
  const permit = phone === 'sem_permissao' && !connected && data?.meetings.length ? (
    <View style={{ gap: 10, padding: 14, borderRadius: 14, backgroundColor: color.goldSoft }}>
      <T c="goldDeep">Permita o acesso ao calendário para as reuniões aparecerem no celular.</T>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Button label="Permitir" small full={false} onPress={() => copy(true)} /><Button label="Abrir ajustes" variant="ghost" small full={false} onPress={() => { Linking.openSettings(); }} /></View>
    </View>
  ) : null;
  const linked = connected ? (
    <Tap onPress={() => setPanel({ kind: 'google' })} accessibilityRole="button" accessibilityLabel={`Google conectado: ${google?.email ?? ''}`} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: google?.error ? color.gold : color.success }} /><T v="small" c="muted" numberOfLines={1} style={{ maxWidth: 240 }}>{google?.error ? 'Google sem resposta' : google?.email ?? 'Google conectado'}</T>
    </Tap>
  ) : null;

  const heading = !panel ? '' : panel.kind === 'form' ? (panel.draft.id ? 'Editar reunião' : 'Nova reunião') : panel.kind === 'day' ? longDay(panel.day) : panel.kind === 'google' ? 'Google Agenda' : panel.item.meeting ? 'Reunião' : 'Compromisso';
  const dayList = (day: number) => {
    const l = itemsOn(items, day);
    return <View style={{ gap: 8 }}>{l.length ? l.map((i) => <DayRow key={i.key} i={i} onPress={() => setPanel({ kind: 'item', item: i })} />) : <T c="muted">Nada marcado neste dia.</T>}</View>;
  };
  const inside = !panel ? null : panel.kind === 'form' ? <MeetingForm key={panel.draft.id ?? `${panel.draft.companyId}${panel.draft.date}${panel.draft.time}`} bare={wide} start={panel.draft} onClose={() => setPanel(null)} onSaved={(m) => saved(m, !!panel.draft.id)} />
    : panel.kind === 'day' ? <View style={{ gap: 14 }}>{dayList(panel.day)}{panel.day >= startOfDay(Date.now()) ? <Button label="Marcar neste dia" icon="plus" variant="secondary" onPress={() => novo(panel.day)} /> : null}</View>
      : panel.kind === 'google' ? (
        <View style={{ gap: 14 }}>
          <T>{google?.email ? `Conectado com ${google.email}.` : 'Conectado.'}</T>
          <T c="muted">As reuniões do Nexo vão para o seu Google Agenda na hora. O que você mudar lá muda aqui.</T>
          {google?.error ? <T c="goldDeep">{google.error}</T> : null}
          <Button label="Desconectar" variant="secondary" onPress={off} />
        </View>
      ) : <Detail i={panel.item} connected={connected} onEdit={() => setPanel({ kind: 'form', draft: toDraft(panel.item.meeting!) })} onCancel={() => setStatus(panel.item.meeting!, 'cancelada')} />;

  const now = startOfDay(Date.now()), tight = !!panel && width < 1500; // com o painel aberto, o cabeçalho fica só com o essencial
  const nav = <View style={{ flexDirection: 'row', alignItems: 'center' }}><Round icon="chevron-left" label={view === 'semana' && wide ? 'Semana anterior' : 'Mês anterior'} onPress={() => move(-1)} /><Round icon="chevron-right" label={view === 'semana' && wide ? 'Próxima semana' : 'Próximo mês'} onPress={() => move(1)} /></View>;

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.page }}>
        <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 24, paddingBottom: 24, paddingTop: 6, gap: 16 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, minHeight: 44 }}>
            <T v="display" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 40, letterSpacing: -1.4 }}>{monthTitle(view === 'semana' ? weekDays(at)[3]! : at)}</T>
            {nav}
            <Button label="Hoje" variant="secondary" small full={false} onPress={() => { setAt(now); setPanel(null); }} />
            <View style={{ flexGrow: 1 }} />
            {tight ? null : linked}
            <View style={{ width: 190 }}><Segmented value={view} onChange={(v) => { setView(v); setPanel(null); }} options={[['mes', 'Mês'], ['semana', 'Semana']]} /></View>
            {tight ? null : <Button label="Nova reunião" icon="plus" small full={false} onPress={() => novo(now)} />}
          </View>
          {invite}
          {error && !data ? <ErrorState text={error} onRetry={load} /> : view === 'semana'
            ? <WeekGrid key={ymd(weekDays(at)[0]!)} week={at} items={items} onSlot={(t) => { if (t >= Date.now() - 30 * 60_000) novo(startOfDay(t), hhmm(t)); }} onItem={(item) => setPanel({ kind: 'item', item })} />
            : <MonthGrid month={at} items={items} selected={panel?.kind === 'day' ? panel.day : null} onDay={(day) => setPanel({ kind: 'day', day })} onItem={(item) => setPanel({ kind: 'item', item })} />}
        </View>
        {panel ? (
          <View style={{ width: 360, marginRight: 24, marginBottom: 24, borderRadius: 28, overflow: 'hidden', backgroundColor: color.bg }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, gap: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T v="label" c="muted" accessibilityRole="header" style={{ flex: 1 }}>{heading}</T><Round icon="x" label="Fechar" onPress={() => setPanel(null)} /></View>
              {inside}
            </ScrollView>
          </View>
        ) : null}
      </View>
    );
  }

  if (panel && panel.kind !== 'day') return <Screen key="painel" back onBack={() => setPanel(null)} title={heading}>{inside}</Screen>;
  return (
    <Screen tabbed title="Agenda" right={<Button label="Nova" icon="plus" small full={false} hint="Marca uma reunião" onPress={() => novo()} />}>
      {invite}
      {permit}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T v="title" style={{ flex: 1, fontSize: 18 }}>{monthTitle(at)}</T>{at !== now ? <LinkButton label="Hoje" onPress={() => setAt(now)} /> : null}{nav}</View>
      {error && !data ? <ErrorState text={error} onRetry={load} /> : <MonthMini month={at} items={items} selected={at} onDay={setAt} />}
      <T v="label" c="muted" accessibilityRole="header" style={{ paddingTop: 4 }}>{longDay(at)}</T>
      {data ? dayList(at) : error ? null : <Skeleton h={60} />}
      {linked}
    </Screen>
  );
}
