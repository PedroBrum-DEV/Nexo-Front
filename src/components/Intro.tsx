import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { Easing, interpolate, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { usePathname } from 'expo-router';
import { useAuth } from '../lib/auth';
import { IntroCtx, type IntroPhase } from '../lib/intro';
import { brand, font } from '../lib/theme';
import { BUBBLE, WAVE, WAVE_LEN } from './Logo';

const NAVY = '#0A2A40', AnimPath = Animated.createAnimatedComponent(Path), AnimCircle = Animated.createAnimatedComponent(Circle);
const OUT = Easing.bezier(0.16, 1, 0.3, 1), INOUT = Easing.bezier(0.65, 0, 0.2, 1);
const LEAVE_AT = 2000, LEAVE_MS = 640; // ms

/** Ponto da onda do logo em t (0 a 1); depois do fim, segue até o lugar do ponto dourado. */
function onWave(t: number, axis: 0 | 1) {
  'worklet';
  const [a, b, c, d] = t < 0.5 ? (axis ? [22.5, 16.5, 16.5, 22.5] : [12.5, 15.5, 18.8, 22]) : axis ? [22.5, 28.5, 28.5, 22.5] : [22, 25.2, 28.5, 31.5];
  const u = t < 0.5 ? t * 2 : t * 2 - 1, v = 1 - u;
  return v * v * v * a! + 3 * v * v * u * b! + 3 * v * u * u * c! + u * u * u * d!;
}

// O ponto dourado desenha a onda, o balão se forma em volta, o nome sai de trás dele e o conjunto voa até o logo do topo da página.
function Stage({ leaving, landing, onLeave, onDone }: { leaving: boolean; landing: React.RefObject<React.ComponentRef<typeof View> | null>; onLeave: () => void; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const size = W >= 900 ? 112 : 78, k = size / 30; // o logo do topo tem 30 de altura
  const nameW = 52 * k;
  const dot = useSharedValue(0), wave = useSharedValue(0), fly = useSharedValue(0), bubble = useSharedValue(0), name = useSharedValue(0), out = useSharedValue(0);
  const to = useSharedValue<{ x: number; y: number; s: number } | null>(null);
  useEffect(() => {
    dot.set(withDelay(120, withTiming(1, { duration: 220, easing: OUT })));
    wave.set(withDelay(300, withTiming(1, { duration: 720, easing: INOUT })));
    fly.set(withDelay(980, withTiming(1, { duration: 260, easing: OUT })));
    bubble.set(withDelay(820, withSpring(1, { mass: 1, damping: 15, stiffness: 170 })));
    name.set(withDelay(1230, withTiming(1, { duration: 620, easing: OUT })));
    const t = setTimeout(onLeave, LEAVE_AT);
    return () => clearTimeout(t);
  }, [dot, wave, fly, bubble, name, onLeave]);
  useEffect(() => {
    if (!leaving) return;
    const go = () => out.set(withTiming(1, { duration: LEAVE_MS, easing: INOUT }, (ok) => { if (ok) scheduleOnRN(onDone); }));
    const el = landing.current;
    if (el) el.measureInWindow((x, y, w, h) => { if (w > 0) to.set({ x: x + w / 2 - W / 2, y: y + h / 2 - H / 2, s: 1 / k }); go(); });
    else go();
    const safety = setTimeout(onDone, LEAVE_MS + 400); // nunca deixa a abertura presa por cima da página
    return () => clearTimeout(safety);
  }, [leaving, landing, out, to, onDone, W, H, k]);

  const back = useAnimatedStyle(() => ({ opacity: interpolate(out.get(), [0, 0.15, 0.85], [1, 1, 0], 'clamp') }));
  const lock = useAnimatedStyle(() => {
    const p = out.get(), t = to.get();
    if (t) return { opacity: 1, transform: [{ translateX: t.x * p }, { translateY: t.y * p }, { scale: 1 + (t.s - 1) * p }] };
    return { opacity: 1 - Math.min(1, p * 1.6), transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 + 0.12 * p }] };
  });
  const ball = useAnimatedStyle(() => ({ opacity: Math.min(1, bubble.get() * 3), transform: [{ scale: 0.2 + 0.8 * bubble.get() }] }));
  const pw = useAnimatedProps(() => ({ strokeDashoffset: WAVE_LEN * (1 - wave.get()), opacity: wave.get() > 0.01 ? 1 : 0 }));
  const blue = useAnimatedProps(() => ({ opacity: Math.min(1, bubble.get() * 1.8) })); // dentro do balão branco, a onda fica azul
  const pd = useAnimatedProps(() => {
    const t = wave.get(), f = fly.get();
    return { cx: onWave(t, 0) + 4.5 * f, cy: onWave(t, 1), r: dot.get() * (3.4 - f), opacity: dot.get() };
  });
  // o nome sai de trás do balão enquanto o conjunto se recentra
  const clip = useAnimatedStyle(() => ({ width: nameW * name.get(), marginLeft: 12 * k * name.get() }));
  const word = useAnimatedStyle(() => ({ opacity: name.get(), transform: [{ translateX: -nameW * 0.5 * (1 - name.get()) }] }));
  return (
    <Pressable onPress={onLeave} accessibilityLabel="Pular a abertura" accessibilityRole="button" style={[StyleSheet.absoluteFill, { zIndex: 50, alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: NAVY }, back]} />
      <Animated.View style={[{ flexDirection: 'row', alignItems: 'center' }, lock]}>
        <View style={{ width: size, height: size }}>
          <Animated.View style={[StyleSheet.absoluteFill, ball]}><Svg width={size} height={size} viewBox="0 0 48 48"><Path d={BUBBLE} fill="#FFFFFF" /></Svg></Animated.View>
          <Svg width={size} height={size} viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
            <AnimPath d={WAVE} fill="none" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" strokeDasharray={[WAVE_LEN, WAVE_LEN]} animatedProps={pw} />
            <AnimPath d={WAVE} fill="none" stroke="#0B5C8E" strokeWidth={3.4} strokeLinecap="round" animatedProps={blue} />
            <AnimCircle fill="#E0B040" animatedProps={pd} />
          </Svg>
        </View>
        <Animated.View style={[{ overflow: 'hidden' }, clip]}>
          <Animated.Text style={[{ width: nameW, minWidth: nameW, flexShrink: 0, fontFamily: font.bold, fontSize: 20 * k, lineHeight: 26 * k, letterSpacing: -0.2 * k, color: '#FFFFFF' }, word]}>{brand.name}</Animated.Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const SEEN = 'nexo.abertura';
const seen = () => { try { return Platform.OS === 'web' && sessionStorage.getItem(SEEN) === '1'; } catch { return false; } };

/** Toca ao abrir o app. No navegador: sempre na página de apresentação; nas outras telas, uma vez por visita. */
export default function Intro({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const path = usePathname();
  const { user } = useAuth();
  const landing = useRef<React.ComponentRef<typeof View>>(null);
  const [phase, setPhase] = useState<IntroPhase>(() => (reduced || (seen() && !(!user && (path === '/' || path === '/inicio'))) ? 'done' : 'play'));
  const leave = useCallback(() => setPhase((p) => (p === 'play' ? 'leave' : p)), []);
  const done = useCallback(() => { setPhase('done'); try { if (Platform.OS === 'web') sessionStorage.setItem(SEEN, '1'); } catch { /* navegação privada */ } }, []);
  return (
    <IntroCtx.Provider value={{ phase, landing }}>
      {children}
      {phase === 'done' ? null : <Stage leaving={phase === 'leave'} landing={landing} onLeave={leave} onDone={done} />}
    </IntroCtx.Provider>
  );
}
