import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { usePlan } from '../lib/plan';
import { isFull, METER, meterOf, resetText, tightest, type Meter, type MeterKey, type MyPlan } from '../lib/plans';
import { useTheme } from '../lib/ThemeContext';
import { color, font } from '../lib/theme';
import { Button, Icon, T, useCountUp } from './ui';

export const openPlan = () => router.push('/plano');

/** Uma barra de uso: quanto já foi, em porcentagem, e quando volta. invert = sobre o fundo azul-noite. */
export function UsageBar({ m, i = 0, invert }: { m: Meter; i?: number; invert?: boolean }) {
  useTheme();
  const reduced = useReducedMotion();
  const w = useSharedValue(reduced ? m.percent : 0);
  const n = useCountUp(m.percent, 900);
  useEffect(() => { w.set(reduced ? m.percent : withDelay(120 + i * 90, withTiming(m.percent, { duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1) }))); }, [m.percent, i, reduced, w]);
  const bar = useAnimatedStyle(() => ({ width: `${Math.max(m.used > 0 ? 2.5 : 0, w.get())}%` }));
  const fill = invert ? (m.percent >= 100 ? '#FF9B8F' : '#E8B84C') : m.percent >= 100 ? color.danger : m.percent >= 80 ? color.gold : color.primary;
  const soft = invert ? ({ color: '#A9C1D2' } as const) : undefined, ink = invert ? ({ color: '#FFFFFF' } as const) : undefined;
  return (
    <View style={{ gap: 9 }} accessible accessibilityRole="progressbar" accessibilityLabel={METER[m.key].name} accessibilityValue={{ min: 0, max: 100, now: m.percent, text: `${m.percent}% usado, ${m.used} de ${m.limit}, ${resetText(m)}` }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <T v="label" style={[{ flexShrink: 1, fontSize: 15 }, ink]}>{METER[m.key].name}</T>
        <T num style={[{ fontFamily: font.medium, fontSize: 15 }, ink]}>{n}% usado</T>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: invert ? 'rgba(255,255,255,0.14)' : color.subtle, overflow: 'hidden' }}><Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: fill }, bar]} /></View>
      <T v="small" num c="muted" style={soft}>{m.used} de {m.limit}, {resetText(m)}</T>
    </View>
  );
}

/** Mostra o atalho para o upgrade no topo? No Free, sempre; nos pagos, só quando um limite está acabando. */
export const showChip = (p: MyPlan | null) => !!p && (p.free || (tightest(p)?.percent ?? 0) >= 80);
export function PlanChip({ compact, tiny }: { compact?: boolean; tiny?: boolean }) { // tiny: só o botão, quando a barra está apertada
  useTheme();
  const { plan } = usePlan();
  const m = tightest(plan);
  if (!plan || !showChip(plan)) return null;
  const hot = (m?.percent ?? 0) >= 80;
  const label = hot ? `${m!.percent}% usado` : compact ? plan.name : `Plano ${plan.name}`;
  return (
    <Pressable onPress={openPlan} accessibilityRole="link" accessibilityLabel={`Plano ${plan.name}. ${hot ? `${METER[m!.key].name}: ${m!.percent}% usado. ` : ''}Ver uso e fazer upgrade`} style={(st) => ({ height: compact ? 36 : 40, borderRadius: 20, paddingLeft: tiny ? 5 : 14, paddingRight: 5, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: (st as { hovered?: boolean }).hovered ? color.goldSoft : color.bg })}>
      {tiny ? null : <T v="small" num c={hot ? 'goldDeep' : 'muted'} style={{ fontFamily: font.medium }}>{label}</T>}
      <View style={{ height: compact ? 26 : 30, borderRadius: 15, paddingHorizontal: 11, justifyContent: 'center', backgroundColor: '#E8B84C' }}><T v="small" c="onGold" style={{ fontFamily: font.semibold }}>Upgrade</T></View>
    </Pressable>
  );
}

/** O limite acabou: diz quando volta e oferece um plano maior. Não aparece enquanto ainda há uso. */
export function LimitNote({ k, force }: { k: MeterKey; force?: boolean }) {
  useTheme();
  const { plan } = usePlan();
  const m = meterOf(plan, k);
  if (!m || (!isFull(m) && !force)) return null;
  const wait = resetText(m);
  return (
    <View accessibilityLiveRegion="polite" style={{ borderRadius: 20, padding: 16, gap: 12, backgroundColor: color.goldSoft }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Icon name="zap" size={18} c="goldDeep" />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="label" c="goldDeep" style={{ fontSize: 15 }}>{METER[k].full(m)}</T>
          <T v="small" c="goldDeep">O limite do plano {plan!.name} {wait}.{plan!.id === 'empresa' ? '' : ' Para continuar agora, suba de plano.'}</T>
        </View>
      </View>
      <Button label={plan!.id === 'empresa' ? 'Ver meu uso' : 'Fazer upgrade'} variant="gold" small full={false} onPress={openPlan} />
    </View>
  );
}
