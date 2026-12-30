import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useIntro } from '../../lib/intro';
import { font } from '../../lib/theme';
import { ArrowDot, Button, Reveal, T, Tap } from '../ui';
import { ASKS } from './data';
import { MAX, useSite, web } from './kit';

// A cidade de noite, com três pinos. pins: onde cada pino está na imagem (0 a 1), para a etiqueta nascer dele.
const NIGHT = {
  wide: { src: require('../../img/cidade-noite.webp'), w: 2400, h: 1350, ax: 0.62, ay: 0.5, pins: [[0.7119, 0.5098], [0.5984, 0.4098], [0.8467, 0.3949]] },
  tall: { src: require('../../img/cidade-noite-alta.webp'), w: 1080, h: 1800, ax: 0.5, ay: 0, pins: [[0.3243, 0.5166], [0.6961, 0.4499], [0.4273, 0.415]] },
};

export default function Hero({ signup, offset, onStart, onHow }: { signup: boolean; offset: SharedValue<number>; onStart: (ask: string) => void; onHow: () => void }) {
  const { wide, width, pad } = useSite();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const hold = useIntro().phase !== 'done'; // o texto entra quando o logo pousa no topo
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false);
  const [text, setText] = useState('');
  const [focus, setFocus] = useState(false);
  const go = () => onStart(text || ASKS[at]!.ask);
  const H = wide ? Math.max(680, height) : Math.max(680, height);
  // a imagem cobre a área toda; ax/ay dizem que parte dela fica à vista quando sobra
  const im = wide ? NIGHT.wide : NIGHT.tall;
  const k = Math.max(width / im.w, (H * (wide ? 1.08 : 0.84)) / im.h), iw = im.w * k, ih = im.h * k;
  const left = (width - iw) * im.ax, top = (H - ih) * im.ay;
  const zoom = useSharedValue(reduced ? 1 : 1.12);
  useEffect(() => { if (!hold) zoom.set(withDelay(100, withTiming(1, { duration: 2600, easing: Easing.bezier(0.16, 1, 0.3, 1) }))); }, [hold, zoom]);
  const drift = useAnimatedStyle(() => ({ transform: [{ translateY: reduced ? 0 : Math.max(0, offset.get()) * 0.22 }, { scale: zoom.get() }] }));
  const tags = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.max(0, offset.get()) / (wide ? 360 : 90)) }), [wide]); // somem ao rolar, antes de passar sobre o texto
  const pins = ASKS[at]!.found.slice(0, wide ? 3 : H >= 760 ? 2 : 0).map(([name, why], i) => { // no celular, duas etiquetas: três se cobririam; em tela baixa, nenhuma
    const [px, py] = im.pins[i]!; const x = left + px * iw, y = top + py * ih; const flip = x > width - (wide ? 230 : 200);
    return (
      <View key={`${at}-${i}`} pointerEvents="none" style={{ position: 'absolute', top: y - (wide ? 62 : 52), ...(flip ? { right: width - x - 14 } : { left: x - 14 }) }}>
        <Reveal hold={hold} slow={!touched} i={touched ? i * 2 : 9 + i * 2}>
          <View style={[{ backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 14, paddingHorizontal: wide ? 14 : 11, paddingVertical: wide ? 8 : 6 }, web({ boxShadow: '0 14px 40px -12px rgba(3,10,20,0.6)' })]}>
            <T v="label" style={{ color: '#0A2A40', fontSize: wide ? 14 : 12.5, lineHeight: wide ? 19 : 16 }}>{name}</T><T v="caption" style={{ color: '#4F6B80', fontSize: wide ? 12.5 : 11 }}>{why}</T>
          </View>
        </Reveal>
      </View>
    );
  });
  const chips = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {ASKS.map((x, i) => (
        <Tap key={x.ask} onPress={() => { setTouched(true); setAt(i); setText(''); }} accessibilityRole="button" accessibilityState={{ selected: i === at }} hitSlop={0} style={{ minHeight: 38, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 19, borderWidth: 1, borderColor: i === at ? '#E8B84C' : 'rgba(255,255,255,0.28)', backgroundColor: i === at ? 'rgba(232,184,76,0.2)' : 'rgba(10,24,38,0.35)' }}><T v="small" c="white" style={{ fontFamily: font.medium }}>{x.ask}</T></Tap>
      ))}
    </View>
  );
  const z = wide ? Math.min(92, width * 0.062) : Math.min(50, width * 0.123);
  return (
    <View style={{ height: H, backgroundColor: '#0B1826', overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, drift]}><Image source={im.src} accessible={false} style={{ position: 'absolute', left, top, width: iw, height: ih }} /></Animated.View>
      <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="up" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#071421" stopOpacity={wide ? 0.62 : 0.5} /><Stop offset="0.22" stopColor="#071421" stopOpacity={0} /><Stop offset={wide ? 0.5 : 0.36} stopColor="#071421" stopOpacity={0} /><Stop offset={wide ? 1 : 0.62} stopColor="#071421" stopOpacity={wide ? 0.78 : 0.9} /><Stop offset="1" stopColor="#071421" stopOpacity={wide ? 0.78 : 0.97} /></LinearGradient>
          <LinearGradient id="side" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#071421" stopOpacity={0.82} /><Stop offset="0.42" stopColor="#071421" stopOpacity={0.36} /><Stop offset="0.66" stopColor="#071421" stopOpacity={0} /></LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#up)" />{wide ? <Rect width="100%" height="100%" fill="url(#side)" /> : null}
      </Svg>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, drift, tags]}>{pins}</Animated.View>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: pad, paddingBottom: wide ? 56 : 28 }}>
        <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center' }}>
          <View style={{ maxWidth: 760, gap: wide ? 20 : 14 }}>
            <Reveal hold={hold} slow i={1}><T c="white" accessibilityRole="header" style={{ fontFamily: font.medium, fontSize: z, lineHeight: z * 0.98, letterSpacing: -z * 0.05 }}>Nexo, te guiando{'\n'}para o sucesso.</T></Reveal>
            <Reveal hold={hold} slow i={3}><T c="white" style={{ fontSize: wide ? 19 : 16, lineHeight: wide ? 28 : 23, maxWidth: 520, opacity: 0.86 }}>Diga que empresas você procura. O Nexo encontra, estuda cada uma e deixa a primeira conversa pronta.</T></Reveal>
            <Reveal hold={hold} slow i={5} style={{ maxWidth: 600, marginTop: wide ? 10 : 6 }}>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 999, padding: 6, paddingLeft: wide ? 24 : 18, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderColor: focus ? '#E8B84C' : '#FFFFFF' }}>
                <TextInput value={text} onChangeText={setText} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onSubmitEditing={go} returnKeyType="go" maxLength={300} accessibilityLabel="Que clientes você procura?" placeholder={ASKS[at]!.ask} placeholderTextColor="#5F7889" selectionColor="#0B5C8E"
                  style={[{ flex: 1, minWidth: 0, height: 48, fontSize: 16, fontFamily: font.medium, color: '#0A2A40' }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]} />
                {wide ? <Button label={signup ? 'Encontrar empresas' : 'Entrar'} variant="gold" full={false} arrow onPress={go} />
                  : <Tap onPress={go} accessibilityRole="button" accessibilityLabel={signup ? 'Encontrar empresas' : 'Entrar'}><ArrowDot size={48} bg="#E8B84C" fg="#0A2A40" /></Tap>}
              </View>
            </Reveal>
            <Reveal hold={hold} slow i={7}>{chips}</Reveal>
          </View>
          <Reveal hold={hold} slow i={12} style={{ marginTop: wide ? 30 : 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <T v="caption" c="white" style={{ opacity: 0.66, flexShrink: 1 }}>{signup ? 'Comece só com o e-mail. Empresas do exemplo são fictícias.' : 'O cadastro de novas contas está fechado no momento.'}</T>
            {wide ? <Tap accessibilityRole="link" onPress={onHow} style={{ minHeight: 46, paddingHorizontal: 20, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', justifyContent: 'center', backgroundColor: 'rgba(10,24,38,0.3)' }}><T v="label" c="white">Ver como funciona</T></Tap> : null}
          </Reveal>
        </View>
      </View>
    </View>
  );
}
