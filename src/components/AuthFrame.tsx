import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../lib/layout';
import { useTheme } from '../lib/ThemeContext';
import ThemeToggle from './ThemeToggle';
import { color } from '../lib/theme';
import { Logo } from './Logo';
import { Reveal, T } from './ui';

// Computador: tela dividida (painel de marca à esquerda, formulário à direita). Celular: só o formulário.
// Arte: o disco de um cofre em fios dourados, girando bem devagar (para quem pede menos movimento, fica parado).
const TICKS = Array.from({ length: 60 }, (_, i) => i);
function Dial() {
  const reduced = useReducedMotion();
  const r = useSharedValue(0);
  useEffect(() => { if (!reduced) r.set(withRepeat(withTiming(1, { duration: 90000, easing: Easing.linear }), -1, false)); }, [reduced, r]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.get() * 360}deg` }] }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[{ position: 'absolute', width: 760, height: 760, right: -380, bottom: -440 }, spin]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Circle cx={100} cy={100} r={96} stroke="#E8B84C" strokeOpacity={0.22} strokeWidth={0.4} fill="none" />
          <Circle cx={100} cy={100} r={78} stroke="#E8B84C" strokeOpacity={0.16} strokeWidth={0.4} fill="none" />
          <Circle cx={100} cy={100} r={52} stroke="#5EA8F0" strokeOpacity={0.14} strokeWidth={0.4} fill="none" />
          {TICKS.map((i) => {
            const a = (i / 60) * Math.PI * 2, long = i % 5 === 0;
            const r1 = long ? 84 : 88, r2 = 94;
            return <Path key={i} d={`M${100 + r1 * Math.cos(a)} ${100 + r1 * Math.sin(a)} L${100 + r2 * Math.cos(a)} ${100 + r2 * Math.sin(a)}`} stroke="#E8B84C" strokeOpacity={long ? 0.4 : 0.18} strokeWidth={long ? 0.6 : 0.35} />;
          })}
        </Svg>
      </Animated.View>
    </View>
  );
}

export default function AuthFrame({ children }: { children: React.ReactNode }) {
  const { wide } = useLayout();
  useTheme();
  const insets = useSafeAreaInsets();
  if (!wide) {
    // celular: faixa azul-marinho com a marca e uma folha branca arredondada com o formulário
    return (
      <View style={{ flex: 1, backgroundColor: color.navy }}>
        <StatusBar style="light" />
        <View style={{ paddingTop: insets.top + 24, paddingBottom: 36, paddingHorizontal: 24, gap: 14, overflow: 'hidden' }}>
          <Dial />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Logo size={40} animate inverse /><ThemeToggle onNavy /></View>
          <Reveal i={3}><T v="display" c="onNavy" style={{ fontSize: 30, lineHeight: 34 }}>Suas vendas, reuniões e a IA num só lugar.</T></Reveal>
        </View>
        <View style={{ flex: 1, backgroundColor: color.page, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' }}>{children}</View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.page }}>
      <View style={{ flex: 1, maxWidth: 640, minWidth: 440, backgroundColor: color.navy, overflow: 'hidden', padding: 56, justifyContent: 'space-between', borderRightWidth: 1, borderRightColor: 'rgba(232,184,76,0.12)' }}>
        <Dial />
        <Logo size={48} animate inverse />
        <View style={{ gap: 20, maxWidth: 460 }}>
          <Reveal i={3}><T v="display" c="onNavy" style={{ fontSize: 52, lineHeight: 54, letterSpacing: -1.2 }}>Suas vendas, reuniões e a IA num só lugar.</T></Reveal>
          <Reveal i={4}><T c="onNavyMuted" style={{ fontSize: 17, lineHeight: 26 }}>A IA prospecta, negocia e cobra pelo WhatsApp. Aqui você confere os comprovantes, acompanha as reuniões e vê o que entrou no mês.</T></Reveal>
        </View>
        <View />
      </View>
      <View style={{ flex: 1 }}>{children}<View style={{ position: 'absolute', top: 16, right: 16 }}><ThemeToggle /></View></View>
    </View>
  );
}
