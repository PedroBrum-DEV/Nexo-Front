import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { eventTitle, syncPlan, type Meeting, type Synced } from './agenda';

// Celular: as reuniões do Nexo viram eventos no calendário do aparelho. Precisa do app instalado (o Expo Go não traz este módulo).
export type SyncResult = 'ok' | 'sem_permissao' | 'indisponivel';
export const canSync: boolean = true;
const KEY = (doc: string) => `nexo.calendar.${doc}`;
let queue: Promise<unknown> = Promise.resolve(); // uma sincronização por vez, para não repetir eventos

export function syncMeetings(doc: string, list: Meeting[], from: number, ask: boolean): Promise<SyncResult> {
  const run = queue.then(() => sync(doc, list, from, ask));
  queue = run.catch(() => {});
  return run;
}

async function sync(doc: string, list: Meeting[], from: number, ask: boolean): Promise<SyncResult> {
  let C: typeof import('expo-calendar');
  try {
    C = await import('expo-calendar');
    let p = await C.getCalendarPermissions();
    if (!p.granted && ask) p = await C.requestCalendarPermissions();
    if (!p.granted) return 'sem_permissao';
  } catch { return 'indisponivel'; }

  let done: Synced = {};
  try { done = JSON.parse((await AsyncStorage.getItem(KEY(doc))) ?? '{}') as Synced; } catch { /* recomeça */ }
  const save = () => AsyncStorage.setItem(KEY(doc), JSON.stringify(done));
  const plan = syncPlan(list, done, from);

  for (const id of plan.remove) {
    try { await (await C.ExpoCalendarEvent.get(done[id]!.event)).delete(); } catch { /* já apagado no aparelho */ }
    delete done[id]; await save();
  }
  const details = (m: Meeting) => ({
    title: eventTitle(m), startDate: new Date(m.start), endDate: new Date(m.end), location: m.place ?? '', notes: m.notes ?? '',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, alarms: [{ relativeOffset: -30 }],
  });
  const create = [...plan.create];
  for (const m of plan.update) {
    try { await (await C.ExpoCalendarEvent.get(done[m.id]!.event)).update(details(m)); done[m.id] = { ...done[m.id]!, at: m.updatedAt, start: m.start }; await save(); }
    catch { if (m.end > Date.now()) create.push(m); else delete done[m.id]; }
  }
  if (!create.length) { await save(); return 'ok'; }
  let cal;
  if (Platform.OS === 'ios') cal = C.getDefaultCalendarSync();
  else { const all = (await C.getCalendars(C.EntityTypes.EVENT)).filter((c) => c.allowsModifications); cal = all.find((c) => c.isPrimary) ?? all[0]; }
  if (!cal) return 'indisponivel';
  for (const m of create) { const e = await cal.createEvent(details(m)); done[m.id] = { event: e.id, at: m.updatedAt, start: m.start }; await save(); }
  return 'ok';
}
