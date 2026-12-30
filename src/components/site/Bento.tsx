import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { color, font, getScheme } from '../../lib/theme';
import CityMap from '../CityMap';
import OnScroll from '../OnScroll';
import { Icon, Pill, T, type IconName } from '../ui';
import { Lead, surface, Title, useSite } from './kit';

const EASE = Easing.bezier(0.22, 0.8, 0.26, 1);
const ACircle = Animated.createAnimatedComponent(Circle);
type P = [number, number];
/** Curva suave de a até b, em pontos, para a linha e para o ponto que anda sobre ela. */
const curve = (a: P, b: P, tall?: boolean, n = 32): P[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t, c: P = tall ? [a[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, a[1]], d: P = tall ? [b[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, b[1]];
  return [0, 1].map((k) => u * u * u * a[k]! + 3 * u * u * t * c[k]! + 3 * u * t * t * d[k]! + t * t * t * b[k]!) as P;
});
const path = (p: P[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
function Runner({ pts, t, from, to }: { pts: P[]; t: SharedValue<number>; from: number; to: number }) {
  const props = useAnimatedProps(() => {
    const v = (t.get() - from) / (to - from), n = pts.length - 1, x = Math.min(0.9999, Math.max(0, v)) * n, i = Math.floor(x), q = x - i;
    return { cx: pts[i]![0] + (pts[i + 1]![0] - pts[i]![0]) * q, cy: pts[i]![1] + (pts[i + 1]![1] - pts[i]![1]) * q, opacity: v > 0 && v < 1 ? 1 : 0 };
  }, [pts, from, to]);
  return <ACircle r={4.5} fill="#E8B84C" animatedProps={props} />;
}

// 1. Do pedido à conversa: três informações entram, passam pelo Radar e pela Íris e chegam na pessoa.
function Flow({ on }: { on: boolean }) {
  const { wide } = useSite();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => { if (on && !reduced) t.set(withRepeat(withTiming(1, { duration: 5200, easing: Easing.linear }), -1)); }, [on, reduced, t]);
  const W = wide ? 760 : 330, H = wide ? 290 : 404;
  const ins: P[] = wide ? [[196, 48], [196, 145], [196, 242]] : [[52, 44], [165, 44], [278, 44]];
  const hub: P[] = wide ? [[430, 145], [566, 145], [700, 145]] : [[165, 200], [165, 284], [165, 368]];
  const lines = ins.map((p) => curve(wide ? p : [p[0], p[1] + 74], hub[0]!, !wide)) /* no celular a linha sai de baixo do nome */, mid = curve(hub[0]!, hub[1]!, !wide), end = curve(hub[1]!, hub[2]!, !wide);
  const IN: [string, string, IconName][] = [['Região', 'Curitiba', 'map-pin'], ['Nicho', 'Academias', 'tag'], ['Produto', 'Gestão de Instagram', 'package']];
  const OUT: [string, string, IconName][] = [['Radar', 'acha e confere', 'target'], ['Íris', 'estuda e escreve', 'iris'], ['Você', 'lê e envia', 'send']];
  const node = (p: P, name: string, sub: string, icon: IconName, big: boolean, side: 'left' | 'below' | 'right' | 'above') => {
    const r = big ? 27 : 22, w = side === 'below' ? 130 : side === 'above' ? 108 : 150;
    const at = side === 'left' ? { left: p[0] - r - 12 - w, top: p[1] - 20, alignItems: 'flex-end' as const } : side === 'right' ? { left: p[0] + r + 12, top: p[1] - 20 } : side === 'above' ? { left: p[0] - w / 2, top: p[1] + r + 6, alignItems: 'center' as const } : { left: p[0] - w / 2, top: p[1] + r + 10, alignItems: 'center' as const };
    return (
      <View key={name} style={StyleSheet.absoluteFill}>
        <View style={{ position: 'absolute', left: p[0] - r - 5, top: p[1] - r - 5, width: (r + 5) * 2, height: (r + 5) * 2, borderRadius: r + 5, backgroundColor: big ? color.soft : color.page, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: r * 2, height: r * 2, borderRadius: r, backgroundColor: big ? color.primary : color.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={big ? 22 : 18} c={big ? 'onPrimary' : 'primary'} /></View></View>
        <View style={{ position: 'absolute', width: w, ...at }}><T v="label" numberOfLines={1} style={{ fontSize: wide ? 14 : 13 }}>{name}</T><T v="caption" c="muted" numberOfLines={side === 'above' ? 2 : 1} style={{ textAlign: side === 'left' ? 'right' : side === 'right' ? 'left' : 'center' }}>{sub}</T></View>
      </View>
    );
  };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Região, nicho e produto passam pelo Radar, depois pela Íris, e chegam em você" style={{ width: W, height: H, alignSelf: 'center' }}>
      <Svg width={W} height={H}>
        {[...lines, mid, end].map((p, i) => <Path key={i} d={path(p)} stroke={color.borderHover} strokeWidth={1.6} strokeDasharray="5 6" strokeLinecap="round" fill="none" />)}
        {reduced ? null : <G>{lines.map((p, i) => <Runner key={i} pts={p} t={t} from={0.02 + i * 0.05} to={0.38 + i * 0.05} />)}<Runner pts={mid} t={t} from={0.5} to={0.7} /><Runner pts={end} t={t} from={0.74} to={0.94} /></G>}
      </Svg>
      {IN.map(([a, b, c], i) => node(ins[i]!, a, b, c, false, wide ? 'left' : 'above'))}
      {OUT.map(([a, b, c], i) => node(hub[i]!, a, b, c, true, wide ? 'below' : 'right'))}
    </View>
  );
}

// 2. Selo que gira devagar: nada sai sem a pessoa ler.
function Seal() {
  const reduced = useReducedMotion();
  const r = useSharedValue(0);
  useEffect(() => { if (!reduced) r.set(withRepeat(withTiming(360, { duration: 26000, easing: Easing.linear }), -1)); }, [reduced, r]);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.get()}deg` }] }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Você lê antes de enviar" style={{ width: 216, height: 216, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute' }, a]}>
        <Svg width={216} height={216} viewBox="0 0 216 216">
          <Defs><Path id="volta" d="M108 108m-90 0a90 90 0 1 1 180 0a90 90 0 1 1 -180 0" /></Defs>
          <Circle cx={108} cy={108} r={104} stroke={color.line} strokeWidth={1.2} fill="none" /><Circle cx={108} cy={108} r={76} stroke={color.line} strokeWidth={1.2} fill="none" />
          <SvgText fill={color.muted} fontFamily={font.semibold} fontSize={13.6} letterSpacing={2.5}><TextPath href="#volta">Você lê antes de enviar  •  Você ajusta o que quiser  •  Você decide  •</TextPath></SvgText>
        </Svg>
      </Animated.View>
      <View style={{ width: 124, height: 124, borderRadius: 62, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={54} c="onPrimary" /></View>
    </View>
  );
}

// 3. Mapa com as empresas que acendem.
function Pulse({ x, y, i, on }: { x: `${number}%`; y: `${number}%`; i: number; on: boolean }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(0), s = useSharedValue(0);
  useEffect(() => { if (!on) return; s.set(withDelay(300 + i * 220, withTiming(1, { duration: 600, easing: EASE }))); if (!reduced) p.set(withDelay(900 + i * 500, withRepeat(withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }), -1))); }, [on, i, reduced, p, s]);
  const halo = useAnimatedStyle(() => ({ opacity: 0.45 * (1 - p.get()), transform: [{ scale: 0.3 + 1.2 * p.get() }] }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return <View style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}><Animated.View style={[{ position: 'absolute', left: -34, top: -34, width: 68, height: 68, borderRadius: 34, backgroundColor: '#E8B84C' }, halo]} /><Animated.View style={[{ position: 'absolute', left: -7, top: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: '#E8B84C', borderWidth: 2.5, borderColor: '#FFFFFF' }, dot]} /></View>;
}

// 4. Camadas: os documentos de uma empresa, um sobre o outro.
function Layers({ on }: { on: boolean }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => { if (on && !reduced) p.set(withDelay(250, withTiming(1, { duration: 1300, easing: EASE }))); }, [on, reduced, p]);
  const L: [string, string, string][] = [['Contrato', '#E8B84C', '#C4932A'], ['Proposta', '#2F86BF', '#1F6897'], ['Mensagem', '#0B5C8E', '#083F63']];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Contrato, proposta e mensagem de cada empresa" style={{ width: 290, height: 214, alignSelf: 'center' }}>
      {L.map((x, i) => <Layer key={x[0]} i={i} p={p} name={x[0]} top={x[1]} side={x[2]} />)}
    </View>
  );
}
function Layer({ i, p, name, top, side }: { i: number; p: SharedValue<number>; name: string; top: string; side: string }) {
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: 58 + (i - 1) * 56 * p.get() }] }));
  const l = useAnimatedStyle(() => ({ opacity: Math.max(0, p.get() * 3 - 2) }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, zIndex: 3 - i }, a]}>
      <Svg width={184} height={100} viewBox="0 0 184 100"><Path d="M0 44l92 46 92-46v9l-92 46-92-46z" fill={side} /><Path d="M92 0l92 44-92 46L0 44z" fill={top} fillOpacity={0.96} /><Path d="M56 40l38-18M68 47l46-22M80 54l30-14.500" stroke="#fff" strokeOpacity={0.62} strokeWidth={4} strokeLinecap="round" /></Svg>
      <Animated.View style={[{ position: 'absolute', left: 178, top: 34, flexDirection: 'row', alignItems: 'center', gap: 8, width: 112 }, l]}><View style={{ width: 22, height: 1.2, backgroundColor: color.borderHover }} /><T v="label" style={{ fontSize: 13.5 }}>{name}</T></Animated.View>
    </Animated.View>
  );
}

// 5. Cada dado com a fonte ao lado.
const FACTS: [string, string, IconName][] = [['Abriu turma de pilates', 'Site da empresa', 'globe'], ['Nota 4,7 em 203 avaliações', 'Mapa', 'map-pin'], ['Último post há 71 dias', 'Instagram', 'instagram'], ['Sem loja virtual', 'Site da empresa', 'globe']];
function Sources() {
  return <View accessible accessibilityRole="image" accessibilityLabel="Cada dado aparece com a fonte" style={{ gap: 8 }}>{FACTS.map(([f, s, icon]) => (
    <View key={f} style={{ backgroundColor: color.page, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10 }}><T v="label" numberOfLines={1} style={{ flex: 1, fontSize: 13.5 }}>{f}</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name={icon} size={13} c="muted" /><T v="caption" c="muted">{s}</T></View></View>
  ))}</View>;
}

function Box({ title, text, children, flex, h, dark, delay = 0, onEnter }: { title: string; text: string; children: ReactNode; flex?: number; h: number; dark?: boolean; delay?: number; onEnter?: () => void }) {
  const { wide } = useSite();
  return (
    <OnScroll delay={delay} onEnter={onEnter} style={{ flex: wide ? flex : undefined }}>
      <View style={[surface(), dark ? { backgroundColor: '#0A2A40' } : null, { minHeight: h, justifyContent: 'space-between' }]}>
        {children}
        <View style={{ padding: wide ? 30 : 22, paddingTop: 0, gap: 6 }}>
          <T c={dark ? 'white' : 'ink'} style={{ fontFamily: font.medium, fontSize: wide ? 23 : 20, lineHeight: wide ? 29 : 26, letterSpacing: -0.7 }}>{title}</T>
          <T c={dark ? 'white' : 'muted'} style={{ fontSize: 15.5, lineHeight: 23, maxWidth: 460, opacity: dark ? 0.76 : 1 }}>{text}</T>
        </View>
      </View>
    </OnScroll>
  );
}

/** Como funciona, em cinco quadros. */
export default function Bento() {
  const { wide } = useSite();
  const [flow, setFlow] = useState(false), [map, setMap] = useState(false), [lay, setLay] = useState(false);
  const a = useCallback(() => setFlow(true), []), b = useCallback(() => setMap(true), []), c = useCallback(() => setLay(true), []);
  const art = (node: ReactNode) => <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: wide ? 30 : 12, paddingTop: wide ? 40 : 28, paddingBottom: wide ? 30 : 22 }}>{node}</View>;
  const row = { flexDirection: wide ? 'row' : 'column', gap: wide ? 20 : 14 } as const;
  return (
    <View style={{ gap: wide ? 56 : 32 }}>
      <View style={{ flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', alignItems: wide ? 'flex-end' : 'flex-start', gap: 16 }}>
        <OnScroll><Title>Da busca{'\n'}à conversa.</Title></OnScroll>
        <OnScroll delay={150} style={{ maxWidth: 400 }}><Lead>Você dá três informações. O resto do trabalho chato fica com o Nexo.</Lead></OnScroll>
      </View>
      <View style={{ gap: wide ? 20 : 14 }}>
        <View style={row}>
          <Box flex={2} h={wide ? 470 : 0} title="Um pedido, do seu jeito" text="Diga a região, o nicho e o que você vende. O Radar acha as empresas e a Íris prepara a conversa." onEnter={a}>{art(<Flow on={flow} />)}</Box>
          <Box flex={1} h={wide ? 470 : 0} delay={140} title="Nada sai sem você" text="A Íris escreve, mas quem envia é você, pelo seu WhatsApp.">{art(<Seal />)}</Box>
        </View>
        <View style={row}>
          <Box flex={1} h={wide ? 440 : 0} dark title="Conferida uma a uma" text="Site, ramo, redes e avaliações. Você vê por que cada empresa combina." onEnter={b}>
            <View style={{ height: wide ? 270 : 230, overflow: 'hidden' }}><CityMap bg="#0A2A40" clear />{([['24%', '34%'], ['58%', '58%'], ['78%', '26%'], ['38%', '74%']] as [`${number}%`, `${number}%`][]).map(([x, y], i) => <Pulse key={i} x={x} y={y} i={i} on={map} />)}</View>
          </Box>
          <Box flex={1} h={wide ? 440 : 0} delay={120} title="Tudo da empresa junto" text="Contrato, proposta e mensagem no mesmo lugar. Os documentos você baixa em Word." onEnter={c}>{art(<Layers on={lay} />)}</Box>
          <Box flex={1} h={wide ? 440 : 0} delay={240} title="De onde veio cada dado" text="A Íris mostra a fonte. O que ela não acha, ela avisa.">{art(<Sources />)}</Box>
        </View>
      </View>
    </View>
  );
}
