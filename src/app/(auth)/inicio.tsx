import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { live, remote } from '../../lib/api';
import { keepRequest } from '../../lib/pedido';
import { PLANS, usable, type Billing, type PlanInfo } from '../../lib/plans';
import { color, font } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { pageShift } from '../../lib/transition';
import { ScrollCtx, Scrub, type Box } from '../../components/OnScroll';
import { T } from '../../components/ui';
import Banner from '../../components/site/Banner';
import Bento from '../../components/site/Bento';
import Closing, { Questions } from '../../components/site/Closing';
import Features from '../../components/site/Features';
import Hero from '../../components/site/Hero';
import { Section, useSite, web } from '../../components/site/kit';
import Marquee from '../../components/site/Marquee';
import Nav, { type Stop } from '../../components/site/Nav';
import Niches from '../../components/site/Niches';
import Plans from '../../components/site/Plans';

const KINDS = ['Academias', 'Clínicas', 'Restaurantes', 'Salões de beleza', 'Pet shops', 'Oficinas', 'Escolas', 'Lojas de roupa', 'Padarias', 'Escritórios'];

// Página de apresentação (/inicio). Cada parte mora em components/site; os textos ficam em components/site/data.ts.
export default function Inicio() {
  const { scheme } = useTheme(); // a página se redesenha ao trocar o tema
  const { wide } = useSite();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(0);
  const [solid, setSolid] = useState(false); // depois da abertura, a barra do topo fica clara
  const [moved, setMoved] = useState(false); // saiu do topo: a barra embaça o que passa por baixo
  const edge = Math.max(680, height) - 72;
  const onScroll = useAnimatedScrollHandler((e) => { offset.set(e.contentOffset.y); });
  useAnimatedReaction(() => offset.get() > edge, (on, was) => { if (on !== was) scheduleOnRN(setSolid, on); }, [edge]);
  useAnimatedReaction(() => offset.get() > (wide ? 60 : 180), (on, was) => { if (on !== was) scheduleOnRN(setMoved, on); }, [wide]);
  const content = useRef<Box>(null);
  const scroll = useRef<Animated.ScrollView>(null);
  const [total, setTotal] = useState(0);
  const stops = useRef<Partial<Record<Stop, number>>>({});
  const [plans, setPlans] = useState<PlanInfo[]>(PLANS);
  const [billing, setBilling] = useState<Billing>('mensal');
  const [signup, setSignup] = useState(true);
  useEffect(() => {
    if (!live) return;
    remote.plans().then((l) => { if (usable(l)) setPlans(l); }).catch(() => {});
    remote.signup().then((r) => setSignup(r.open)).catch(() => {}); // API antiga ou dormindo: deixa a tela de cadastro responder
  }, []);
  const cta = signup ? 'Criar conta' : 'Entrar';
  const enter = (to: '/login' | '/cadastro') => pageShift(() => router.push(to), to);
  const go = () => enter(signup ? '/cadastro' : '/login');
  const start = (ask: string) => { keepRequest(ask); go(); };
  const goTo = (s: Stop) => scroll.current?.scrollTo({ y: Math.max(0, (stops.current[s] ?? 0) - (s === 'recursos' && wide ? 0 : 40)), animated: true });
  const at = (s: Stop, node: ReactNode) => <View onLayout={(e) => { stops.current[s] = e.nativeEvent.layout.y; }}>{node}</View>;

  return (
    <View style={{ flex: 1, backgroundColor: color.navy }}>
      <StatusBar style={solid && scheme !== 'dark' ? 'dark' : 'light'} />
      <ScrollCtx.Provider value={{ y: offset, content, height: total }}>
        <Animated.ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} onContentSizeChange={(_w, h) => setTotal(h)} contentContainerStyle={{ backgroundColor: color.page }}>
          <View ref={content} collapsable={false} style={web({ overflowX: 'clip' }) ?? { overflow: 'hidden' }}>
            <Hero signup={signup} offset={offset} onStart={start} onHow={() => goTo('como')} />
            <View style={{ backgroundColor: color.bg, borderBottomWidth: 1, borderBottomColor: color.line, paddingVertical: wide ? 20 : 15, overflow: 'hidden' }}>
              <Marquee speed={wide ? 44 : 32}>{KINDS.map((x) => <View key={x} style={{ flexDirection: 'row', alignItems: 'center' }}><T c="muted" style={{ fontFamily: font.medium, fontSize: wide ? 16 : 14.5 }}>{x}</T><View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: '#E8B84C', marginHorizontal: wide ? 28 : 20 }} /></View>)}</Marquee>
            </View>
            <Section bg={color.bg}>
              <View style={{ maxWidth: 1040 }}><Scrub gap={wide ? 13 : 8} style={{ fontFamily: font.medium, fontSize: wide ? 52 : 30, lineHeight: wide ? 60 : 37, letterSpacing: wide ? -2.2 : -1.1 }}
                parts={[{ text: 'O Nexo é o app de quem vende para outras empresas. Ele encontra o cliente, estuda e prepara a primeira conversa.', color: color.ink }, { text: 'Você lê, ajusta e envia pelo seu WhatsApp.', color: color.primary }]} /></View>
            </Section>
            <Niches onPick={start} />
            {at('como', <Section style={{ paddingTop: 0 }}><Bento /></Section>)}
            {at('recursos', <Section bg={color.bg} style={wide ? { paddingVertical: 0 } : undefined}><Features scroll={scroll} /></Section>)}
            <Banner />
            {at('planos', <Section><Plans plans={plans} billing={billing} setBilling={setBilling} cta={cta} onPress={go} /></Section>)}
            {at('duvidas', <Section style={{ paddingTop: 0 }}><Questions /></Section>)}
            <Closing cta={cta} onPress={go} onLogin={() => enter('/login')} goTo={goTo} />
          </View>
        </Animated.ScrollView>
      </ScrollCtx.Provider>
      <Nav solid={solid} moved={moved} signup={signup} goTo={goTo} onLogin={() => enter('/login')} onStart={go} />
    </View>
  );
}
