import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

// Símbolo da Íris: o balão do Nexo com uma íris de olho no lugar da onda. Conversa e atenção num desenho só.
const BALLOON = 'M17 4h14c7.2 0 13 5.8 13 13v8c0 7.2-5.8 13-13 13H22.5L11 44.5l2.2-8.6C8 34.5 4 30.2 4 25v-8C4 9.8 9.8 4 17 4z';
const GOLD = '#E8B84C';
const AG = Animated.createAnimatedComponent(G);
const INOUT = Easing.inOut(Easing.cubic);

/** Versão de linha, para menus e botões: acompanha a cor do texto. */
export function IrisIcon({ size = 20, tint, dot = GOLD }: { size?: number; tint: string; dot?: string }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants"><Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d={BALLOON} fill="none" stroke={tint} strokeWidth={4} strokeLinejoin="round" />
      <Circle cx={24} cy={21} r={7.6} fill="none" stroke={tint} strokeWidth={3.6} />
      <Circle cx={24} cy={21} r={2.9} fill={dot} />
    </Svg></View>
  );
}

/** Foto da Íris. Trabalhando, o olho procura de um lado para o outro, como quem lê. */
export function IrisAvatar({ size = 40, working = false }: { size?: number; working?: boolean }) {
  const still = useReducedMotion();
  const sky = `sky${useId().replace(/\W/g, '')}`; // um por avatar: na web, dois iguais na página fariam o fundo sumir
  const x = useSharedValue(0);
  useEffect(() => {
    if (still || !working) { x.set(withTiming(0, { duration: 260, easing: INOUT })); return; }
    x.set(withRepeat(withSequence(withTiming(-3.4, { duration: 520, easing: INOUT }), withDelay(180, withTiming(3.4, { duration: 760, easing: INOUT })), withDelay(180, withTiming(0, { duration: 420, easing: INOUT }))), -1));
  }, [working, still, x]);
  const look = useAnimatedProps(() => ({ transform: [{ translateX: x.get() }] }) as object);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={sky} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#1B7DB8" /><Stop offset="1" stopColor="#083F63" /></LinearGradient>
        </Defs>
        <Rect width={64} height={64} fill={`url(#${sky})`} />
        <G transform="translate(9.4 9.6) scale(0.94)"><Path d={BALLOON} fill="#fff" /></G>
        <AG animatedProps={look}>
          <Circle cx={32} cy={29.4} r={9.6} fill="#0B5C8E" />
          <Circle cx={32} cy={29.4} r={6.7} fill="none" stroke="#6FB6DD" strokeWidth={1.6} strokeDasharray="1.7 1.8" />
          <Circle cx={32} cy={29.4} r={4.1} fill={GOLD} />
          <Circle cx={35} cy={26.2} r={1.7} fill="#fff" />
        </AG>
      </Svg>
    </View>
  );
}
