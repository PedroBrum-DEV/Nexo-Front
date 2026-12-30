import { useCallback, useState, type RefObject } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import { useAnimatedReaction, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { color, font, getScheme } from '../../lib/theme';
import OnScroll, { Appear, useTravel } from '../OnScroll';
import { T, Tap } from '../ui';
import { FEATURES } from './data';
import Demo from './Demo';
import { MAX, surface, Title, useSite, web } from './kit';

const TONE: Record<'light' | 'dark', string[]> = { light: ['#DCEBF4', '#E4E9F6', '#F6E7C3', '#D8EDE2'], dark: ['#10263C', '#1A2140', '#2B2210', '#0F2A2C'] };

function Stage({ i, on, tall }: { i: number; on: boolean; tall?: boolean }) {
  const { wide } = useSite();
  const f = FEATURES[i]!;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Exemplo de ${f.name}`} style={{ backgroundColor: TONE[getScheme()][i], borderRadius: 28, padding: wide ? 56 : 16, minHeight: tall ? 520 : 0, justifyContent: 'center' }}>
      <View style={[surface(), { borderRadius: 24, padding: wide ? 28 : 18, width: '100%', maxWidth: 520, alignSelf: 'center' }, web({ boxShadow: '0 40px 80px -40px rgba(10,42,64,0.45)' })]}><Demo key={f.key} of={f.key} on={on} /></View>
    </View>
  );
}

/** Computador: a lista fica parada e muda sozinha enquanto a página rola. Celular: um cartão por vez, na ordem. */
export default function Features({ scroll }: { scroll: RefObject<Animated.ScrollView | null> }) {
  const { wide } = useSite();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const pinned = wide && Platform.OS === 'web' && height >= 640 && !reduced;
  const { box, onLayout, top, h, vh, y } = useTravel();
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false);
  const show = useCallback(() => setSeen(true), []);
  const last = FEATURES.length - 1;
  useAnimatedReaction(() => (!pinned || !y || top.get() < 0 ? null : Math.min(last, Math.max(0, Math.floor(((y.get() - top.get()) / Math.max(1, h.get() - vh)) * (last + 1))))), (n, was) => { if (n !== null && n !== was) scheduleOnRN(setAt, n); }, [pinned, vh, y]);
  useAnimatedReaction(() => pinned && !!y && top.get() >= 0 && y.get() > top.get() - vh * 0.6, (v, was) => { if (v && !was) scheduleOnRN(show); }, [pinned, vh, y, show]);
  const jump = (i: number) => { if (pinned) scroll.current?.scrollTo({ y: top.get() + ((h.get() - vh) * (i + 0.5)) / (last + 1), animated: true }); else setAt(i); };

  if (!wide) return (
    <View style={{ gap: 36 }}>
      <OnScroll><Title>O que ele faz{'\n'}por você.</Title></OnScroll>
      {FEATURES.map((f, i) => <Mobile key={f.key} i={i} />)}
    </View>
  );
  const body = (
    <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', flexDirection: 'row', gap: 80, alignItems: 'center' }}>
      <View style={{ flex: 1, gap: 40 }}>
        {pinned ? <Title>O que ele faz{'\n'}por você.</Title> : <OnScroll onEnter={show}><Title>O que ele faz{'\n'}por você.</Title></OnScroll>}
        <View accessibilityRole="tablist">
          {FEATURES.map((x, i) => {
            const on = i === at;
            return (
              <Tap key={x.key} onPress={() => jump(i)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={x.name} hitSlop={0} scale={0.99} style={{ paddingVertical: 14, paddingLeft: 24, borderLeftWidth: 2, borderLeftColor: on ? color.primary : color.line, gap: 8 }}>
                <T c={on ? 'ink' : 'muted'} style={{ fontFamily: font.medium, fontSize: 26, lineHeight: 31, letterSpacing: -0.9, opacity: on ? 1 : 0.62 }}>{x.name}</T>
                {on ? <Appear on key={`t${i}`} style={{ minHeight: 108 }}><T c="muted" style={{ fontSize: 17, lineHeight: 26, maxWidth: 420 }}>{x.title}. {x.text}</T></Appear> : null}
              </Tap>
            );
          })}
        </View>
      </View>
      <View style={{ flex: 1.15 }}><Stage key={at} i={at} on={seen} tall /></View>
    </View>
  );
  if (!pinned) return body;
  return (
    <View ref={box} onLayout={onLayout} style={{ height: vh * 3.4 }}>
      <View style={[{ height: vh, justifyContent: 'center', paddingTop: 40 }, web({ position: 'sticky', top: 0 })]}>{body}</View>
    </View>
  );
}
function Mobile({ i }: { i: number }) {
  const f = FEATURES[i]!;
  const [on, setOn] = useState(false);
  const show = useCallback(() => setOn(true), []);
  return (
    <View style={{ gap: 16 }}>
      <OnScroll onEnter={show}><Stage i={i} on={on} /></OnScroll>
      <OnScroll delay={100}><View style={{ gap: 6 }}>
        <T c="primary" v="label">{f.name}</T>
        <T style={{ fontFamily: font.medium, fontSize: 23, lineHeight: 28, letterSpacing: -0.8 }}>{f.title}</T>
        <T c="muted">{f.text}</T>
      </View></OnScroll>
    </View>
  );
}
