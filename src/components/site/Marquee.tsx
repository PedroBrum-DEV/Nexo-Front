import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

/** Fila que anda sozinha e não acaba. Desacelera com o mouse em cima; parada se a pessoa pediu menos movimento. */
export default function Marquee({ children, speed = 40, gap = 0 }: { children: ReactNode; speed?: number; gap?: number }) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0), pace = useSharedValue(1);
  useFrameCallback((f) => {
    if (reduced || !w) return;
    x.set((x.get() + (speed * pace.get() * Math.min(64, f.timeSincePreviousFrame ?? 16)) / 1000) % w);
  });
  useEffect(() => () => cancelAnimation(pace), [pace]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: -x.get() }] }));
  const slow = (v: number) => pace.set(withTiming(v, { duration: 500, easing: Easing.out(Easing.quad) }));
  const row = (k: number) => <View key={k} onLayout={k ? undefined : (e) => setW(e.nativeEvent.layout.width)} aria-hidden={k > 0} importantForAccessibility={k ? 'no-hide-descendants' : 'auto'} style={{ flexDirection: 'row', gap, paddingRight: gap, flexShrink: 0 }}>{children}</View>;
  return (
    <View onPointerEnter={() => slow(0.12)} onPointerLeave={() => slow(1)} style={{ overflow: 'visible' }}>
      <Animated.View style={[{ flexDirection: 'row', alignSelf: 'flex-start' }, a]}>{[0, 1, 2].map(row)}</Animated.View>
    </View>
  );
}
