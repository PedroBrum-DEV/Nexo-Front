import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { font } from '../../lib/theme';
import OnScroll, { useTravel } from '../OnScroll';
import { T } from '../ui';
import { MAX, useSite } from './kit';

/** A mesma cidade de dia. A imagem se abre até as bordas conforme a página rola. */
export default function Banner() {
  const { wide, width, pad } = useSite();
  const reduced = useReducedMotion();
  const { box, onLayout, top, h, vh, y } = useTravel();
  const H = wide ? Math.min(820, width * 0.52) : 520;
  const open = useAnimatedStyle(() => {
    const v = !y || top.get() < 0 || reduced ? 1 : Math.min(1, Math.max(0, (y.get() + vh - top.get()) / (h.get() * 0.85)));
    const e = 1 - (1 - v) * (1 - v);
    return { left: (1 - e) * (wide ? 110 : 28), right: (1 - e) * (wide ? 110 : 28), borderRadius: 36 * (1 - e) };
  }, [y, vh, wide, reduced]);
  const slide = useAnimatedStyle(() => {
    const v = !y || top.get() < 0 || reduced ? 0.5 : Math.min(1, Math.max(0, (y.get() + vh - top.get()) / (vh + h.get())));
    return { transform: [{ translateY: (v - 0.5) * H * 0.16 }, { scale: 1.18 }] };
  }, [y, vh, H, reduced]);
  const z = wide ? Math.min(84, width * 0.058) : 44;
  return (
    <View ref={box} onLayout={onLayout} style={{ height: H }}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, overflow: 'hidden', backgroundColor: '#9CC7E2' }, open]}>
        <Animated.View style={[StyleSheet.absoluteFill, slide]}><Image source={require('../../img/cidade-dia.webp')} resizeMode="cover" accessible={false} style={{ width: '100%', height: '100%' }} /></Animated.View>
        <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
          <Defs><LinearGradient id="chao" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.25" stopColor="#062338" stopOpacity={0} /><Stop offset="1" stopColor="#062338" stopOpacity={0.88} /></LinearGradient></Defs>
          <Rect width="100%" height="100%" fill="url(#chao)" />
        </Svg>
        <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: pad, paddingBottom: wide ? 56 : 30 }}><View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
          {[['Acha a empresa.', '#FFFFFF'], ['Estuda o caso.', '#FFFFFF'], ['Abre a conversa.', '#F3CF7D']].map(([t, c], i) => <OnScroll key={t} delay={i * 180}><T style={{ color: c, fontFamily: font.medium, fontSize: z, lineHeight: z * 1.04, letterSpacing: -z * 0.045 }}>{t}</T></OnScroll>)}
        </View></View>
      </Animated.View>
    </View>
  );
}
