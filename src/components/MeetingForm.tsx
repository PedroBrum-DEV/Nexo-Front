import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { remote } from '../lib/api';
import { DAY, dayLabel, dmy, hhmm, maskDate, maskTime, parseWhen, type Meeting } from '../lib/agenda';
import { color } from '../lib/theme';
import CompanyPicker from './CompanyPicker';
import { Button, Card, Chip, Chips, ErrorText, Icon, T, Tap, TextField } from './ui';

export type Draft = { id?: string; title: string; date: string; time: string; min: number; place: string; notes: string; companyId: string | null; company: string | null };
export const blank = (p: Partial<Draft> = {}): Draft => ({ title: '', date: '', time: '', min: 60, place: '', notes: '', companyId: null, company: null, ...p });
export const toDraft = (m: Meeting): Draft => ({ id: m.id, title: m.title, date: dmy(m.start), time: hhmm(m.start), min: m.durationMin, place: m.place ?? '', notes: m.notes ?? '', companyId: m.companyId ?? null, company: m.company ?? null });

export default function MeetingForm({ start, bare, onClose, onSaved }: { start: Draft; bare?: boolean; onClose: () => void; onSaved: (m: Meeting) => void }) {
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
  const Box = bare ? View : Card; // no painel do computador o formulário já está sobre uma superfície
  if (picking) return <CompanyPicker none={['Sem empresa', 'Reunião avulsa']} onPick={(id, name) => { set({ companyId: id, company: id ? name : null }); setPicking(false); }} />;
  return (
    <Box style={{ gap: 14 }}>
      <TextField label="Assunto" value={f.title} onChangeText={(title) => set({ title })} placeholder="Ex.: apresentação da proposta" maxLength={120} />
      <Tap onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={`Empresa: ${f.company ?? 'nenhuma'}. Trocar`} scale={0.99} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: color.subtle }}>
        <Icon name="briefcase" size={18} c="muted" /><T v="label" numberOfLines={1} style={{ flex: 1 }}>{f.company ?? 'Escolher a empresa (opcional)'}</T><Icon name="chevron-right" size={18} c="muted" />
      </Tap>
      <Chips>{days.map((d) => <Chip key={d} label={dayLabel(d)} on={f.date === dmy(d)} onPress={() => set({ date: dmy(d) })} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1.4 }}><TextField label="Dia" value={f.date} onChangeText={(v) => set({ date: maskDate(v) })} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} /></View>
        <View style={{ flex: 1 }}><TextField label="Hora" value={f.time} onChangeText={(v) => set({ time: maskTime(v) })} placeholder="14:30" keyboardType="number-pad" maxLength={5} /></View>
      </View>
      <View style={{ gap: 8 }}><T v="label">Duração</T><Chips>{([[30, '30 min'], [60, '1 hora'], [90, '1h30'], [120, '2 horas'], ...([30, 60, 90, 120].includes(start.min) ? [] : [[start.min, `${start.min} min`]])] as [number, string][]).map(([n, l]) => <Chip key={n} label={l} on={f.min === n} onPress={() => set({ min: n })} />)}</Chips></View>
      <TextField label="Local ou link" value={f.place} onChangeText={(place) => set({ place })} placeholder="Opcional" maxLength={300} autoCapitalize="none" />
      <TextField label="Anotações" value={f.notes} onChangeText={(notes) => set({ notes })} multiline style={{ minHeight: 72 }} maxLength={2000} placeholder="Opcional" />
      <ErrorText>{err}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button label="Cancelar" variant="secondary" onPress={onClose} /></View>
        <View style={{ flex: 1.4 }}><Button label={f.id ? 'Salvar' : 'Marcar reunião'} loading={busy} onPress={save} /></View>
      </View>
    </Box>
  );
}
