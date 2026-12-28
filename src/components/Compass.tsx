import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { font } from '../lib/theme';
import { byTab } from '../lib/transition';

const GOLD = '#E8B84C', BLUE = '#5EA8F0', C = 100, HEADING = 38; // HEADING: para onde a agulha aponta
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`; };
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
/** Ponta da rosa dos ventos em duas metades: uma cheia e outra só no contorno. */
const point = (deg: number, r: number, waist: number) => ({ a: `M${C} ${C} L${at(deg - 45, waist)} L${at(deg, r)} Z`, b: `M${C} ${C} L${at(deg + 45, waist)} L${at(deg, r)} Z` });

// Bússola em fios dourados. A agulha gira até achar o rumo e depois balança de leve; quem pede menos movimento vê a agulha parada.
export default function Compass({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const calm = useRef(byTab()).current; // troca de aba: a agulha já está no rumo
  const r = useSharedValue(reduced || calm ? HEADING : HEADING - 130);
  useEffect(() => {
    if (reduced) return;
    const ease = Easing.inOut(Easing.sin);
    if (calm) { r.set(withRepeat(withSequence(withTiming(HEADING + 4, { duration: 1800, easing: ease }), withTiming(HEADING - 4, { duration: 3600, easing: ease }), withTiming(HEADING, { duration: 1800, easing: ease })), -1)); return; }
    r.set(withDelay(300, withSequence(
      withTiming(HEADING + 16, { duration: 1500, easing: Easing.out(Easing.cubic) }), withTiming(HEADING - 8, { duration: 900, easing: ease }), withTiming(HEADING + 4, { duration: 900, easing: ease }),
      withRepeat(withTiming(HEADING - 4, { duration: 3600, easing: ease }), -1, true),
    )));
  }, [reduced, calm, r]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.get()}deg` }] }));
  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={[{ width: size, height: size }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 200 200">
        <Circle cx={C} cy={C} r={97} stroke={GOLD} strokeOpacity={0.34} strokeWidth={0.7} fill="none" />
        <Circle cx={C} cy={C} r={72} stroke={GOLD} strokeOpacity={0.2} strokeWidth={0.4} fill="none" />
        <Circle cx={C} cy={C} r={40} stroke={BLUE} strokeOpacity={0.22} strokeWidth={0.4} fill="none" />
        {TICKS.map((d) => { const big = d % 45 === 0, mid = d % 15 === 0; return <Path key={d} d={`M${at(d, big ? 89 : mid ? 91 : 93)} L${at(d, 97)}`} stroke={GOLD} strokeOpacity={big ? 0.6 : mid ? 0.36 : 0.2} strokeWidth={big ? 0.9 : 0.45} />; })}
        <G stroke={GOLD} strokeWidth={0.4} strokeLinejoin="round">
          {[45, 135, 225, 315].map((d) => { const p = point(d, 48, 11); return <G key={d}><Path d={p.a} fill={BLUE} fillOpacity={0.14} strokeOpacity={0.22} /><Path d={p.b} fill="none" strokeOpacity={0.22} /></G>; })}
          {[0, 90, 180, 270].map((d) => { const p = point(d, 70, 13); return <G key={d}><Path d={p.a} fill={GOLD} fillOpacity={0.16} strokeOpacity={0.36} /><Path d={p.b} fill="none" strokeOpacity={0.36} /></G>; })}
        </G>
        {['N', 'L', 'S', 'O'].map((l, i) => {
          const [x, y] = at(i * 90, 80.5).split(' ').map(Number) as [number, number];
          return <SvgText key={l} x={x} y={y + 4.2} textAnchor="middle" fontFamily={font.semibold} fontSize={12} fill={GOLD} fillOpacity={l === 'N' ? 0.85 : 0.5}>{l}</SvgText>;
        })}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, turn]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Path d="M100 36 L105.5 100 L94.5 100 Z" fill={GOLD} fillOpacity={0.8} />
          <Path d="M100 164 L105.5 100 L94.5 100 Z" fill="#A9C6DA" fillOpacity={0.26} />
          <Circle cx={C} cy={C} r={4} fill="#0A2A40" stroke={GOLD} strokeWidth={1.2} />
        </Svg>
      </Animated.View>
    </View>
  );
}
