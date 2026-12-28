import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../../../lib/api';
import { DAY, dayLabel, dmy, googleUrl, groupByDay, hhmm, icsFile, maskDate, maskTime, parseWhen, range, type Meeting } from '../../../lib/agenda';
import { useAuth } from '../../../lib/auth';
import { canSync, syncMeetings, type SyncResult } from '../../../lib/calendar';
import { saveFile } from '../../../lib/export';
import { useLayout } from '../../../lib/layout';
import { useApp } from '../../../lib/store';
import { fetchMeetings, windowStart } from '../../../lib/sync';
import { useTheme } from '../../../lib/ThemeContext';
import { color } from '../../../lib/theme';
import CompanyPicker from '../../../components/CompanyPicker';
import { Button, Card, Chip, Chips, Empty, ErrorState, ErrorText, Icon, LinkButton, Pill, Segmented, SectionTitle, Skeleton, T, Tap, TextField } from '../../../components/ui';
import { Screen } from '../../../components/Screen';

const APPLE = typeof navigator !== 'undefined' && /iPhone|iPad|Macintosh/i.test(navigator.userAgent || '');
/** Navegador: abre a reunião no Google Agenda ou, no iPhone, no Calendário. */
const addToPhone = (m: Meeting) => (APPLE ? saveFile('reuniao.ics', icsFile(m), 'text/calendar') : Linking.openURL(googleUrl(m)));

type Draft = { id?: string; title: string; date: string; time: string; min: number; place: string; notes: string; companyId: string | null; company: string | null };
const blank = (): Draft => ({ title: '', date: '', time: '', min: 60, place: '', notes: '', companyId: null, company: null });

function Form({ start, onClose, onSaved }: { start: Draft; onClose: () => void; onSaved: (m: Meeting) => void }) {
  const { wide } = useLayout();
  const [f, setF] = useState(start);
  const [picking, setPicking] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Draft>) => { setF((x) => ({ ...x, ...p })); setErr(''); };
  const days = useMemo(() => Array.from({ length: 6 }, (_, i) => Date.now() + i * DAY), []);
  const save = async () => {
    const at = parseWhen(f.date, f.time);
    if (!f.title.trim()) return setErr('Diga o assunto da reunião.');
    if (!at) return setErr('Confira o dia (05/01/2027) e a hora (14:30).');
    setBusy(true);
    const b = { title: f.title.trim(), start: at, durationMin: f.min, place: f.place.trim(), notes: f.notes.trim(), companyId: f.companyId };
    try { onSaved(f.id ? await remote.meetingUpdate(f.id, b) : await remote.meetingCreate(b)); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  if (picking) return <CompanyPicker none={['Sem empresa', 'Reunião avulsa']} onPick={(id, name) => { set({ companyId: id, company: id ? name : null }); setPicking(false); }} />;
  return (
    <Card style={{ gap: 14 }}>
      <SectionTitle>{f.id ? 'Editar reunião' : 'Nova reunião'}</SectionTitle>
      <TextField label="Assunto" value={f.title} onChangeText={(title) => set({ title })} placeholder="Ex.: apresentação da proposta" maxLength={120} />
      <Tap onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={`Empresa: ${f.company ?? 'nenhuma'}. Trocar`} scale={0.99} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: color.subtle }}>
        <Icon name="briefcase" size={18} c="muted" /><T v="label" numberOfLines={1} style={{ flex: 1 }}>{f.company ?? 'Escolher a empresa (opcional)'}</T><Icon name="chevron-right" size={18} c="muted" />
      </Tap>
      <Chips>{days.map((d) => <Chip key={d} label={dayLabel(d)} on={f.date === dmy(d)} onPress={() => set({ date: dmy(d) })} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1.4 }}><TextField label="Dia" value={f.date} onChangeText={(v) => set({ date: maskDate(v) })} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} /></View>
        <View style={{ flex: 1 }}><TextField label="Hora" value={f.time} onChangeText={(v) => set({ time: maskTime(v) })} placeholder="14:30" keyboardType="number-pad" maxLength={5} /></View>
      </View>
      <View style={{ gap: 8 }}><T v="label">Duração</T><Chips>{([[30, '30 min'], [60, '1 hora'], [90, '1h30'], [120, '2 horas']] as [number, string][]).map(([n, l]) => <Chip key={n} label={l} on={f.min === n} onPress={() => set({ min: n })} />)}</Chips></View>
      <TextField label="Local ou link" value={f.place} onChangeText={(place) => set({ place })} placeholder="Opcional" maxLength={300} autoCapitalize="none" />
      <TextField label="Anotações" value={f.notes} onChangeText={(notes) => set({ notes })} multiline style={{ minHeight: 72 }} maxLength={2000} placeholder="Opcional" />
      <ErrorText>{err}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button label="Cancelar" variant="secondary" onPress={onClose} /></View>
        <View style={{ flex: wide ? 1 : 1.4 }}><Button label={f.id ? 'Salvar' : 'Marcar reunião'} loading={busy} onPress={save} /></View>
      </View>
    </Card>
  );
}

function Row({ m, past, onEdit, onCancel }: { m: Meeting; past: boolean; onEdit: () => void; onCancel: () => void }) {
  const off = m.status === 'cancelada', link = /^https?:\/\/\S+$/i.test(m.place ?? '');
  return (
    <Card style={{ gap: 12, opacity: off ? 0.7 : 1 }}>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <View style={{ width: 58 }}><T v="title" num>{hhmm(m.start)}</T><T v="caption" c="muted" num>até {range(m).split('–')[1]}</T></View>
        <View style={{ flex: 1, gap: 4 }}>
          {off ? <Pill tone="red">Cancelada</Pill> : null}
          <T v="title" style={{ fontSize: 17 }}>{m.title}</T>
          {m.company ? <LinkButton label={m.company} onPress={() => router.push({ pathname: '/radar/[id]', params: { id: m.companyId! } })} /> : null}
          {m.place && !link ? <T v="small" c="muted">{m.place}</T> : null}
          {m.notes ? <T v="small" c="muted">{m.notes}</T> : null}
        </View>
      </View>
      {off || past ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {link ? <Button label="Entrar" icon="video" small full={false} onPress={() => { Linking.openURL(m.place!); }} /> : null}
          {canSync ? null : <Button label="Pôr no celular" variant="secondary" small full={false} onPress={() => { addToPhone(m); }} hint="Abre o calendário com a reunião preenchida" />}
          <Button label="Editar" variant="secondary" small full={false} onPress={onEdit} />
          <Button label="Cancelar" variant="ghost" small full={false} onPress={onCancel} />
        </View>
      )}
    </Card>
  );
}

/** Navegador: liga o calendário do celular ao Nexo uma vez, e as reuniões passam a chegar sozinhas. */
function Subscribe() {
  const { say } = useApp();
  const [url, setUrl] = useState('');
  useEffect(() => { remote.icsLink().then((r) => setUrl(r.url)).catch(() => {}); }, []);
  if (!url) return null;
  const webcal = url.replace(/^https?:/, 'webcal:');
  const go = () => { Linking.openURL(APPLE ? webcal : `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`).catch(() => say('Não consegui abrir o calendário.')); };
  return (
    <Card style={{ gap: 10 }}>
      <SectionTitle>Calendário do celular</SectionTitle>
      <T c="muted">{APPLE ? 'Ligue uma vez e as reuniões aparecem sozinhas no Calendário.' : 'Ligue uma vez e as reuniões aparecem no Google Agenda. No Android, faça esta etapa por um computador, com a mesma conta Google. O Google pode levar horas para atualizar; para aparecer na hora, use “Pôr no celular” na reunião.'}</T>
      <Button label={APPLE ? 'Ligar ao Calendário' : 'Ligar ao Google Agenda'} icon="link" variant="secondary" small full={false} onPress={go} />
    </Card>
  );
}

export default function Agenda() {
  useTheme();
  const { say } = useApp();
  const { wide } = useLayout();
  const { user } = useAuth();
  const doc = user?.document ?? '';
  const params = useLocalSearchParams<{ empresa?: string; nome?: string }>();
  const [tab, setTab] = useState<'next' | 'past'>('next');
  const [list, setList] = useState<Meeting[] | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Draft | null>(null);
  const [fresh, setFresh] = useState<Meeting | null>(null); // acabou de ser marcada (no navegador, falta pôr no celular)
  const [phone, setPhone] = useState<SyncResult>('ok');

  const load = useCallback(async (ask = false) => {
    if (!live) return;
    try {
      const l = await fetchMeetings();
      setList(l); setError('');
      if (canSync) setPhone(await syncMeetings(doc, l, windowStart(), ask).catch((): SyncResult => 'indisponivel'));
    } catch (e) { setError((e as Error).message); }
  }, [doc]);
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, [load]));
  // "Marcar reunião" na empresa abre o formulário já com ela
  useEffect(() => { if (params.empresa) { setForm({ ...blank(), companyId: params.empresa, company: params.nome ?? null }); router.setParams({ empresa: undefined, nome: undefined }); } }, [params.empresa, params.nome]);

  const saved = (m: Meeting) => { say(form?.id ? 'Reunião atualizada.' : 'Reunião marcada.'); if (!form?.id && !canSync) setFresh(m); setForm(null); setTab('next'); setList((l) => [...(l ?? []).filter((x) => x.id !== m.id), m].sort((a, b) => a.start - b.start)); load(true); };
  const setStatus = async (m: Meeting, status: Meeting['status']) => {
    try { await remote.meetingUpdate(m.id, { status }); if (fresh?.id === m.id) setFresh(null); await load(); if (status === 'cancelada') say('Reunião cancelada.', () => setStatus(m, 'marcada')); } catch (e) { say((e as Error).message); }
  };
  const edit = (m: Meeting) => setForm({ id: m.id, title: m.title, date: dmy(m.start), time: hhmm(m.start), min: m.durationMin, place: m.place ?? '', notes: m.notes ?? '', companyId: m.companyId ?? null, company: m.company ?? null });

  if (!live) return <Screen tabbed title="Agenda" width={820}><Empty title="A agenda fica no servidor" text="Ligue o app à API (EXPO_PUBLIC_API_URL) para marcar reuniões." /></Screen>;
  const now = Date.now();
  const next = (list ?? []).filter((m) => m.status === 'marcada' && m.end >= now), past = (list ?? []).filter((m) => m.status !== 'marcada' || m.end < now).reverse();
  const items = tab === 'next' ? next : past;
  return (
    <Screen tabbed title="Agenda" width={820} right={form || !list?.length ? undefined : <Button label={wide ? 'Nova reunião' : 'Nova'} icon="plus" small full={false} hint="Marca uma reunião" onPress={() => setForm(blank())} />}>
      {form ? <Form key={form.id ?? form.companyId ?? 'nova'} start={form} onClose={() => setForm(null)} onSaved={saved} /> : (
        <>
          {fresh ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', padding: 14, borderRadius: 14, backgroundColor: color.soft }}>
              <T v="label" c="deep" style={{ flexGrow: 1, flexShrink: 1 }}>Pôr “{fresh.title}” no calendário do celular?</T>
              <Button label="Pôr no celular" icon="calendar" small full={false} onPress={() => { addToPhone(fresh); setFresh(null); }} />
              <Button label="Agora não" variant="ghost" small full={false} onPress={() => setFresh(null)} />
            </View>
          ) : null}
          {phone === 'sem_permissao' && list?.length ? (
            <View style={{ gap: 10, padding: 14, borderRadius: 14, backgroundColor: color.goldSoft }}>
              <T c="goldDeep">Permita o acesso ao calendário para as reuniões aparecerem no celular.</T>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Button label="Permitir" small full={false} onPress={() => load(true)} /><Button label="Abrir ajustes" variant="ghost" small full={false} onPress={() => { Linking.openSettings(); }} /></View>
            </View>
          ) : null}
          {list?.length ? <Segmented value={tab} onChange={setTab} options={[['next', 'Próximas'], ['past', 'Anteriores']]} /> : null}
          {error && !list ? <ErrorState text={error} onRetry={() => load()} /> : null}
          {!list && !error ? <Skeleton h={120} /> : null}
          {list && !items.length ? <Empty title={tab === 'next' ? 'Nenhuma reunião marcada' : 'Nada por aqui ainda'} text={tab === 'next' ? 'Marque aqui ou peça à Íris: “marque com a empresa na terça às 15h”.' : 'As reuniões passadas e canceladas ficam aqui por 30 dias.'} action={tab === 'next' ? <Button label="Marcar reunião" icon="plus" full={false} onPress={() => setForm(blank())} /> : undefined} /> : null}
          {groupByDay(items).map((g) => (
            <View key={g.key} style={{ gap: 10 }}>
              <T v="label" c="muted" accessibilityRole="header">{g.label}</T>
              {g.items.map((m) => <Row key={m.id} m={m} past={tab === 'past'} onEdit={() => edit(m)} onCancel={() => setStatus(m, 'cancelada')} />)}
            </View>
          ))}
          {canSync || !list ? null : <Subscribe />}
        </>
      )}
    </Screen>
  );
}
