import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Platform, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export type Box = React.ComponentRef<typeof View>;
/** Rolagem da página: posição atual, o conteúdo (para medir) e a altura dele, que muda quando algo abre ou carrega. */
export type ScrollInfo = { y: SharedValue<number>; content: RefObject<Box | null>; height: number };
export const ScrollCtx = createContext<ScrollInfo | null>(null);

const SOFT = Easing.bezier(0.25, 0.1, 0.25, 1);
const WEB = Platform.OS === 'web';
/** Surgir do nada: parado no lugar, do desfocado e transparente ao nítido. Fora da web, só a transparência e um leve crescer. */
export function useAppear(on: boolean, delay = 0, blur = 12) {
  const reduced = useReducedMotion();
  const p = useSharedValue(on || reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { p.set(1); return; }
    p.set(on ? withDelay(delay, withTiming(1, { duration: 1000, easing: SOFT })) : withTiming(0, { duration: 420, easing: SOFT }));
  }, [on, delay, reduced, p]);
  return useAnimatedStyle(() => {
    const v = p.get();
    return { opacity: v, transform: [{ scale: 0.975 + 0.025 * v }], ...(WEB ? { filter: v > 0.995 ? 'none' : `blur(${(blur * (1 - v)).toFixed(2)}px)` } : null) } as ViewStyle;
  }, [blur]);
}
export function Appear({ on, delay = 0, style, children }: { on: boolean; delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <Animated.View style={[style, useAppear(on, delay)]}>{children}</Animated.View>;
}

/** Diz se o bloco está na tela. Entra um pouco depois de aparecer embaixo e sai quando quase sumiu em cima. */
function useOnScreen(first?: boolean) {
  const info = useContext(ScrollCtx);
  const { height: vh } = useWindowDimensions();
  const box = useRef<Box>(null);
  const top = useSharedValue(-1), h = useSharedValue(0);
  const [on, setOn] = useState(!!first);
  const [laid, setLaid] = useState(0);
  const content = info?.content, total = info?.height ?? 0, scroll = info?.y;
  const measure = useCallback(() => {
    if (content?.current && box.current) box.current.measureLayout(content.current, (_x, y, _w, hh) => { top.set(y); h.set(hh); }, () => setOn(true));
  }, [content, top, h]);
  useEffect(measure, [measure, laid, total]);
  useAnimatedReaction(() => {
    if (!scroll || top.get() < 0 || total === 0) return null; // sem a altura da página, tudo pareceria estar na tela
    const at = top.get() - scroll.get();
    // no fim da página não há mais o que rolar: o que já está lá também conta
    const line = Math.max(vh * 0.86, top.get() - Math.max(0, total - vh) + 4);
    return at < line && at + h.get() > (first ? Math.min(vh * 0.1, (top.get() + h.get()) * 0.5) : vh * 0.06);
  }, (now, was) => { if (now !== null && now !== was) scheduleOnRN(setOn, now); }, [vh, total, first, scroll]);
  const onLayout = (ev: { nativeEvent: { layout: { y: number; height: number } } }) => setLaid(ev.nativeEvent.layout.height + ev.nativeEvent.layout.y);
  return { box, on, onLayout };
}

/** Bloco que surge do nada quando chega à tela e some quando sai. delay (ms): entra depois dos vizinhos. onEnter: avisa na primeira vez. */
export default function OnScroll({ children, style, first, delay = 0, onEnter }: { children: ReactNode; style?: StyleProp<ViewStyle>; first?: boolean; delay?: number; onEnter?: () => void }) {
  const { box, on, onLayout } = useOnScreen(first);
  useEffect(() => { if (on) onEnter?.(); }, [on, onEnter]);
  return <View ref={box} style={style} onLayout={onLayout}><Appear on={on} delay={delay}>{children}</Appear></View>;
}

function Word({ text, on, delay, style }: { text: string; on: boolean; delay: number; style: TextStyle }) {
  return <Animated.Text style={[style, useAppear(on, delay, 8) as TextStyle]}>{text}</Animated.Text>;
}
/** Frase que surge palavra por palavra. */
export function Words({ parts, style, gap }: { parts: { text: string; color: string }[]; style: TextStyle; gap: number }) {
  const { box, on, onLayout } = useOnScreen();
  const words = parts.flatMap((p) => p.text.split(' ').map((text) => ({ text, color: p.color })));
  return (
    <View ref={box} onLayout={onLayout} accessible accessibilityRole="text" accessibilityLabel={parts.map((p) => p.text).join(' ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap }}>
      {words.map((w, i) => <Word key={i} text={w.text} on={on} delay={i * 55} style={{ ...style, color: w.color }} />)}
    </View>
  );
}

/** Onde o bloco está na rolagem: 0 quando o topo dele entra por baixo da tela, 1 quando o fim dele sai por cima. */
export function useTravel() {
  const info = useContext(ScrollCtx);
  const { height: vh } = useWindowDimensions();
  const box = useRef<Box>(null);
  const top = useSharedValue(-1), h = useSharedValue(0);
  const [laid, setLaid] = useState(0);
  const content = info?.content, total = info?.height ?? 0;
  const measure = useCallback(() => {
    if (content?.current && box.current) box.current.measureLayout(content.current, (_x, y, _w, hh) => { top.set(y); h.set(hh); }, () => {});
  }, [content, top, h]);
  useEffect(measure, [measure, laid, total]);
  const onLayout = (ev: { nativeEvent: { layout: { y: number; height: number } } }) => setLaid(ev.nativeEvent.layout.height + ev.nativeEvent.layout.y);
  return { box, onLayout, top, h, vh, y: info?.y ?? null };
}

function Ink({ text, i, n, at, style }: { text: string; i: number; n: number; at: SharedValue<number>; style: TextStyle }) {
  const a = useAnimatedStyle(() => ({ opacity: 0.16 + 0.84 * Math.min(1, Math.max(0, at.get() * (n + 6) - i) / 6) }), [i, n]);
  return <Animated.Text style={[style, a]}>{text}</Animated.Text>;
}
/** Frase que ganha cor palavra por palavra, conforme a pessoa rola a página. */
export function Scrub({ parts, style, gap }: { parts: { text: string; color: string }[]; style: TextStyle; gap: number }) {
  const { box, onLayout, top, h, vh, y } = useTravel();
  const reduced = useReducedMotion();
  const at = useSharedValue(reduced ? 1 : 0);
  useAnimatedReaction(() => {
    if (!y || top.get() < 0 || reduced) return 1;
    return Math.min(1, Math.max(0, (y.get() + vh * 0.86 - top.get()) / (h.get() + vh * 0.4)));
  }, (v) => { at.set(v); }, [y, vh, reduced]);
  const words = parts.flatMap((p) => p.text.split(' ').map((text) => ({ text, color: p.color })));
  return (
    <View ref={box} onLayout={onLayout} accessible accessibilityRole="text" accessibilityLabel={parts.map((p) => p.text).join(' ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap }}>
      {words.map((w, i) => <Ink key={i} text={w.text} i={i} n={words.length} at={at} style={{ ...style, color: w.color }} />)}
    </View>
  );
}
