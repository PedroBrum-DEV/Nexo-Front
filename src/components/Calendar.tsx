import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { addDays, hhmm, itemsOn, lanes, longDay, monthDays, startOfDay, WEEK, weekDays, ymd, type CalItem } from '../lib/agenda';
import { useTheme } from '../lib/ThemeContext';
import { color } from '../lib/theme';
import { T, Tap } from './ui';

// Nexo = azul cheio; Google = dourado claro. A mesma regra no mês, na semana e nos pontos do celular.
const tone = (i: CalItem) => (i.meeting ? { bg: color.primary, fg: 'onPrimary' as const, dot: color.primary } : { bg: color.goldSoft, fg: 'goldDeep' as const, dot: color.gold });
const spoken = (i: CalItem) => `${i.title}, ${i.allDay ? 'dia inteiro' : `${hhmm(i.start)} às ${hhmm(i.end)}`}${i.meeting ? '' : ', do Google Agenda'}`;

/** Redesenha a cada minuto: a linha da hora e o dia de hoje andam sozinhos. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t); }, []);
  return now;
}

function DayNumber({ day, now, on, size = 28 }: { day: number; now: number; on?: boolean; size?: number }) {
  const today = ymd(day) === ymd(now);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: today ? color.primary : on ? color.soft : 'transparent' }}>
      <T v="label" num c={today ? 'onPrimary' : on ? 'deep' : 'ink'} style={{ fontSize: 13.5 }}>{new Date(day).getDate()}</T>
    </View>
  );
}

/** Mês do computador: cada dia mostra o que cabe e diz quanto falta. */
export function MonthGrid({ month, items, selected, onDay, onItem }: { month: number; items: CalItem[]; selected?: number | null; onDay: (day: number) => void; onItem: (i: CalItem) => void }) {
  useTheme();
  const now = useNow();
  const days = useMemo(() => monthDays(month), [month]);
  const [h, setH] = useState(0);
  const rows = days.length / 7, cell = h / rows, fit = Math.max(1, Math.floor((cell - 42) / 25));
  return (
    <View style={{ flex: 1, minHeight: 420, borderRadius: 26, borderWidth: 1, borderColor: color.line, backgroundColor: color.bg, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: color.line }}>{WEEK.map((w) => <View key={w} style={{ flex: 1, paddingVertical: 9, alignItems: 'center' }}><T v="caption" c="muted">{w}</T></View>)}</View>
      <View style={{ flex: 1 }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {Array.from({ length: rows }, (_, r) => (
          <View key={days[r * 7]} style={{ flex: 1, flexDirection: 'row', borderTopWidth: r ? 1 : 0, borderTopColor: color.line }}>
            {days.slice(r * 7, r * 7 + 7).map((d, c) => {
              const list = itemsOn(items, d), show = list.length > fit ? list.slice(0, Math.max(0, fit - 1)) : list, more = list.length - show.length;
              const out = new Date(d).getMonth() !== new Date(month).getMonth(), on = selected === d;
              return (
                <View key={d} style={{ flex: 1, minWidth: 0, borderLeftWidth: c ? 1 : 0, borderLeftColor: color.line, padding: 5, gap: 3, backgroundColor: on ? color.subtle : out ? color.page : 'transparent' }}>
                  <Pressable onPress={() => onDay(d)} accessibilityRole="button" accessibilityLabel={`${longDay(d)}, ${list.length === 1 ? '1 compromisso' : `${list.length} compromissos`}`} style={StyleSheet.absoluteFill} />
                  <View pointerEvents="none" style={{ opacity: out ? 0.5 : 1 }}><DayNumber day={d} now={now} on={on} /></View>
                  {show.map((i) => {
                    const t = tone(i), past = i.end < now;
                    return (
                      <Tap key={i.key} onPress={() => onItem(i)} accessibilityRole="button" accessibilityLabel={spoken(i)} hitSlop={0} scale={0.98} style={{ height: 22, justifyContent: 'center', paddingHorizontal: 7, borderRadius: 6, backgroundColor: t.bg, opacity: past ? 0.6 : 1 }}>
                        <T v="caption" c={t.fg} num numberOfLines={1}>{i.allDay || i.start < d ? i.title : `${hhmm(i.start)} ${i.title}`}</T>
                      </Tap>
                    );
                  })}
                  {more > 0 ? <View pointerEvents="none" style={{ height: 20, justifyContent: 'center', paddingHorizontal: 7 }}><T v="caption" c="muted">{show.length ? `mais ${more}` : `${more} compromissos`}</T></View> : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const HOUR = 52, GUTTER = 54;
/** Semana do computador: grade de horas. Tocar num espaço livre marca naquele horário. */
export function WeekGrid({ week, items, onSlot, onItem }: { week: number; items: CalItem[]; onSlot: (at: number) => void; onItem: (i: CalItem) => void }) {
  useTheme();
  const now = useNow();
  const days = useMemo(() => weekDays(week), [week]);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const placed = useRef(false);
  const start = () => { if (placed.current) return; placed.current = true; const h = days.some((d) => ymd(d) === ymd(Date.now())) ? new Date().getHours() - 2 : 7; scroll.current?.scrollTo({ y: Math.max(0, Math.min(h, 14)) * HOUR, animated: false }); };
  const whole = days.map((d) => itemsOn(items, d).filter((i) => i.allDay));
  const slot = (d: number, e: GestureResponderEvent) => {
    const n = e.nativeEvent as unknown as { offsetY?: number; locationY: number };
    const half = Math.floor((n.offsetY ?? n.locationY) / (HOUR / 2)), day = new Date(d);
    onSlot(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.max(0, Math.min(47, half)) * 30).getTime());
  };
  return (
    <View style={{ flex: 1, minHeight: 420, borderRadius: 26, borderWidth: 1, borderColor: color.line, backgroundColor: color.bg, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', paddingLeft: GUTTER, borderBottomWidth: 1, borderBottomColor: color.line }}>
        {days.map((d, i) => <View key={d} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2 }}><T v="caption" c="muted">{WEEK[i]}</T><DayNumber day={d} now={now} size={32} /></View>)}
      </View>
      {whole.some((l) => l.length) ? (
        <View style={{ flexDirection: 'row', paddingLeft: GUTTER, borderBottomWidth: 1, borderBottomColor: color.line }}>
          {whole.map((l, k) => <View key={days[k]} style={{ flex: 1, minWidth: 0, padding: 3, gap: 3 }}>{l.slice(0, 3).map((i) => <Tap key={i.key} onPress={() => onItem(i)} accessibilityRole="button" accessibilityLabel={spoken(i)} hitSlop={0} style={{ height: 22, justifyContent: 'center', paddingHorizontal: 6, borderRadius: 6, backgroundColor: tone(i).bg }}><T v="caption" c={tone(i).fg} numberOfLines={1}>{i.title}</T></Tap>)}</View>)}
        </View>
      ) : null}
      <ScrollView ref={scroll} onContentSizeChange={start} style={{ flex: 1 }}>
        <View style={{ height: HOUR * 24, flexDirection: 'row' }}>
          <View style={{ width: GUTTER }}>{Array.from({ length: 23 }, (_, h) => <View key={h} style={{ position: 'absolute', top: (h + 1) * HOUR - 8, right: 8 }}><T v="caption" c="muted" num>{`${h + 1}:00`}</T></View>)}</View>
          {days.map((d) => {
            const today = ymd(d) === ymd(now), end = addDays(d, 1), y = (ms: number) => (Math.min(Math.max(ms, d), end) - d) / 3_600_000 * HOUR;
            return (
              <View key={d} style={{ flex: 1, minWidth: 0, borderLeftWidth: 1, borderLeftColor: color.line }}>
                {Array.from({ length: 23 }, (_, h) => <View key={h} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: (h + 1) * HOUR, height: 1, backgroundColor: color.line, opacity: 0.7 }} />)}
                <Pressable onPress={(e) => slot(d, e)} accessible={false} focusable={false} style={[StyleSheet.absoluteFill, { zIndex: 0 }]} />
                {lanes(itemsOn(items, d).filter((i) => !i.allDay)).map(({ item: i, lane, of }) => {
                  const t = tone(i), top = y(i.start), h = Math.max(24, y(i.end) - top - 2);
                  return (
                    <View key={i.key} style={{ position: 'absolute', top: top + 1, height: h, left: `${(lane / of) * 100}%`, width: `${100 / of}%`, paddingHorizontal: 2 }}>
                      <Tap onPress={() => onItem(i)} accessibilityRole="button" accessibilityLabel={spoken(i)} hitSlop={0} scale={0.98} style={{ flex: 1, overflow: 'hidden', borderRadius: 8, paddingHorizontal: 7, paddingVertical: h < 34 ? 3 : 5, backgroundColor: t.bg, opacity: i.end < now ? 0.6 : 1 }}>
                        <T v="caption" c={t.fg} numberOfLines={h < 62 ? 1 : 2} style={{ fontSize: 12.5 }}>{i.title}</T>
                        {h >= 40 ? <T v="caption" c={t.fg} num numberOfLines={1}>{`${hhmm(i.start)} – ${hhmm(i.end)}`}</T> : null}
                      </Tap>
                    </View>
                  );
                })}
                {today ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: y(now) - 1, height: 2, backgroundColor: color.danger }}><View style={{ position: 'absolute', left: -5, top: -4, width: 10, height: 10, borderRadius: 5, backgroundColor: color.danger }} /></View> : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

/** Mês do celular: pontos mostram onde há compromisso; o dia tocado abre a lista embaixo. */
export function MonthMini({ month, items, selected, onDay }: { month: number; items: CalItem[]; selected: number; onDay: (day: number) => void }) {
  useTheme();
  const now = useNow();
  const days = useMemo(() => monthDays(month), [month]);
  return (
    <View style={{ borderRadius: 24, backgroundColor: color.bg, padding: 10 }}>
      <View style={{ flexDirection: 'row' }}>{WEEK.map((w) => <View key={w} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}><T v="caption" c="muted">{w}</T></View>)}</View>
      {Array.from({ length: days.length / 7 }, (_, r) => (
        <View key={days[r * 7]} style={{ flexDirection: 'row' }}>
          {days.slice(r * 7, r * 7 + 7).map((d) => {
            const list = itemsOn(items, d), out = new Date(d).getMonth() !== new Date(month).getMonth();
            return (
              <Tap key={d} onPress={() => onDay(startOfDay(d))} accessibilityRole="button" accessibilityLabel={`${longDay(d)}, ${list.length === 1 ? '1 compromisso' : `${list.length} compromissos`}`} accessibilityState={{ selected: d === selected }} hitSlop={0} scale={0.92} style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', gap: 2, opacity: out ? 0.4 : 1 }}>
                <DayNumber day={d} now={now} on={d === selected} size={32} />
                <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>{list.slice(0, 3).map((i) => <View key={i.key} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: tone(i).dot }} />)}</View>
              </Tap>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Uma linha da lista do dia. */
export function DayRow({ i, onPress }: { i: CalItem; onPress: () => void }) {
  useTheme();
  const sub = i.meeting ? i.meeting.place : i.event?.place;
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={spoken(i)} hitSlop={0} scale={0.985} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, backgroundColor: color.bg, borderWidth: 1, borderColor: color.line, opacity: i.end < Date.now() ? 0.65 : 1 }}>
      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: tone(i).dot }} />
      <View style={{ width: 50 }}>{i.allDay ? <T v="caption" c="muted">dia inteiro</T> : <><T v="label" num>{hhmm(i.start)}</T><T v="caption" c="muted" num>{hhmm(i.end)}</T></>}</View>
      <View style={{ flex: 1, minWidth: 0 }}><T v="label" numberOfLines={2}>{i.title}</T>{sub ? <T v="small" c="muted" numberOfLines={1}>{sub}</T> : i.meeting ? null : <T v="small" c="muted">Google Agenda</T>}</View>
    </Tap>
  );
}
