import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, TextInput, useWindowDimensions, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { live, remote } from '../../lib/api';
import { useLayout } from '../../lib/layout';
import { PLANS, priceLine, reais, usable, type Billing, type PlanInfo } from '../../lib/plans';
import { pageShift } from '../../lib/transition';
import { useIntro } from '../../lib/intro';
import { keepRequest } from '../../lib/pedido';
import { color, font, radius } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import CityMap from '../../components/CityMap';
import OnScroll, { Appear, ScrollCtx, Words, type Box } from '../../components/OnScroll';
import { Logo } from '../../components/Logo';
import ThemeToggle from '../../components/ThemeToggle';
import { Button, Icon, LinkButton, Pill, Reveal, Segmented, T, Tap, useCountUp } from '../../components/ui';

// Página de vendas (/inicio). O texto descreve o que o Nexo faz hoje: se o produto mudar, mude aqui também.
const FEATURES = [
  { key: 'radar', name: 'Radar', title: 'Encontra as empresas que você descreve', text: 'Diga a cidade e que tipo de empresa procura. O Radar confere cada uma e mostra o motivo de combinar.' },
  { key: 'iris', name: 'Íris', title: 'Estuda a empresa e escreve a abordagem', text: 'A inteligência artificial do Nexo pesquisa a empresa, diz de onde veio cada dado e escreve a primeira mensagem.' },
  { key: 'documentos', name: 'Documentos', title: 'Faz um contrato igual para outra empresa', text: 'Mande o seu contrato em Word. A Íris troca só os dados, mantém a formatação e lista cada troca.' },
  { key: 'agenda', name: 'Agenda', title: 'Leva a reunião para o seu celular', text: 'Marque na agenda ou peça para a Íris. A reunião vai para o calendário do celular, com lembrete.' },
] as const;
// Pedidos de exemplo da abertura e as empresas (fictícias) que acendem no mapa.
const ASKS: { ask: string; found: [string, string][] }[] = [
  { ask: 'Academias com Instagram parado', found: [['Academia Corpo Leve', 'Sem postar há 94 dias'], ['Studio Move', 'Sem postar há 71 dias'], ['Fit Batel', 'Sem postar há 63 dias']] },
  { ask: 'Especialistas para um podcast', found: [['Lima Advocacia', 'Escreve sobre família'], ['Passo Leve', 'Dá dicas de saúde no site'], ['Estúdio Postura', 'Publica aulas em vídeo']] },
  { ask: 'Clínicas sem site', found: [['Sorriso Sul', 'Só tem Instagram'], ['Vida Fisio', 'Não tem site'], ['Odonto Praça', 'Site fora do ar']] },
];
type Feature = (typeof FEATURES)[number];
const FAQ: [string, string][] = [
  ['Preciso informar CPF ou CNPJ?', 'Não para começar. O documento só é pedido na hora de contratar.'],
  ['A IA fala com as empresas por mim?', 'Não. A Íris estuda e escreve. Quem envia é você, pelo seu WhatsApp, e a resposta chega para você.'],
  ['Que tipo de empresa posso pedir?', 'Empresas com endereço no mapa. O Nexo confere o site, o ramo, as avaliações (quando existem) e o que a empresa diz sobre si. Dados como faturamento não são públicos, e o Nexo avisa quando não dá para conferir.'],
  ['Que documentos a Íris lê?', 'Word (.docx) e texto (.txt), até 2 MB. O documento pronto é baixado em Word; os criados do zero também saem em PDF. Antes de assinar um contrato, vale pedir a revisão de um advogado.'],
  ['O que acontece se eu passar do limite?', 'Os contatos voltam no dia seguinte e as mensagens à Íris, no mês seguinte. Suas empresas, seus documentos e sua agenda continuam abertos.'],
  ['Toda empresa vira cliente?', 'Não dá para prometer isso. O Nexo mostra quem combina e ajuda você a começar a conversa.'],
];
function Band({ children, bg, onLayout }: { children: ReactNode; bg: string; onLayout?: (e: LayoutChangeEvent) => void }) {
  const { wide } = useLayout();
  return <View onLayout={onLayout} style={{ backgroundColor: bg, paddingVertical: wide ? 88 : 40, paddingHorizontal: wide ? 40 : 18 }}><View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center' }}>{children}</View></View>;
}
function H({ children }: { children: ReactNode }) {
  const { wide } = useLayout();
  const size = wide ? 42 : 28;
  return <T v="display" accessibilityRole="header" style={{ fontSize: size, lineHeight: size * 1.12, letterSpacing: -size * 0.032 }}>{children}</T>;
}

// ---------- uma amostra de cada funcionalidade (empresas fictícias) ----------
const FOUND: [string, string, boolean][] = [['Academia Corpo Leve', 'Último post há 94 dias', true], ['Studio Move', 'Último post há 71 dias', true], ['Fit Batel', 'Não achei o Instagram', false]];
function Demo({ of, on }: { of: Feature['key']; on: boolean }) {
  const step = (i: number, node: ReactNode, style?: StyleProp<ViewStyle>) => <Appear key={`${of}-${i}`} on={on} delay={300 + i * 260} style={style}>{node}</Appear>;
  if (of === 'radar') return (
    <View style={{ gap: 14 }}>
      {step(0, <View style={{ backgroundColor: color.bg, borderRadius: 14, padding: 16, gap: 4 }}><T v="small" c="muted">Que empresas você procura?</T><T v="title">Academias com Instagram parado</T></View>)}
      <View>{FOUND.map(([n, why, ok], i) => step(i + 1,
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: color.borderHover }}>
          <View style={{ flex: 1 }}><T v="label" style={{ fontSize: 15 }}>{n}</T><T v="small" c="muted">{why}</T></View>
          <Pill tone={ok ? 'green' : 'gold'}>{ok ? 'Combina' : 'Conferir'}</Pill>
        </View>,
      ))}</View>
    </View>
  );
  if (of === 'iris') return (
    <View style={{ gap: 12 }}>
      {step(0, <View style={{ backgroundColor: color.primary, borderRadius: 18, borderBottomRightRadius: 5, paddingHorizontal: 16, paddingVertical: 12 }}><T c="onPrimary">Estude a Studio Move e escreva uma abordagem</T></View>, { alignSelf: 'flex-end', maxWidth: '85%' })}
      {step(2, <View style={{ backgroundColor: color.bg, borderRadius: 18, borderBottomLeftRadius: 5, paddingHorizontal: 16, paddingVertical: 14, gap: 8 }}>
        <T>Ela abriu uma turma de pilates e não divulgou no Instagram. Vi no site da empresa.</T>
        <T>Sugestão: “Oi! Vi que vocês abriram uma turma de pilates. Posso mostrar uma ideia para divulgar?”</T>
      </View>, { alignSelf: 'flex-start', maxWidth: '92%' })}
    </View>
  );
  if (of === 'documentos') return (
    <View style={{ backgroundColor: color.bg, borderRadius: 6, padding: 24, gap: 14 }}>
      {step(0, <T v="title">Contrato de prestação de serviços</T>)}
      {step(1, <T>Contratante: <T c="muted" style={{ textDecorationLine: 'line-through' }}>Padaria Sol Ltda</T> <T style={{ backgroundColor: color.goldSoft }} c="goldDeep"> Studio Move Ltda </T></T>)}
      {step(2, <T>CNPJ: <T c="muted" style={{ textDecorationLine: 'line-through' }}>11.222.333/0001-81</T> <T style={{ backgroundColor: color.goldSoft }} c="goldDeep"> [falta preencher] </T></T>)}
      {step(3, <T c="muted">Cláusula 1. O valor mensal é de R$ 500,00.</T>)}
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      <T v="title">Terça, 5 de janeiro</T>
      {([['14:00', null], ['15:00', 'Apresentação da proposta'], ['16:00', null]] as [string, string | null][]).map(([h, t], i) => step(i + 1,
        <View style={{ flexDirection: 'row', gap: 14, minHeight: t ? 74 : 34 }}>
          <T v="small" c="muted" num style={{ width: 42 }}>{h}</T>
          <View style={{ flex: 1, borderTopWidth: 1, borderTopColor: color.borderHover }}>
            {t ? <View style={{ backgroundColor: color.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, marginTop: 4 }}><T v="label" c="onPrimary" style={{ fontSize: 15 }}>{t}</T><T v="small" c="onPrimary">Studio Move, com lembrete 30 min antes</T></View> : null}
          </View>
        </View>,
      ))}
    </View>
  );
}

// A abertura: a pessoa escreve quem procura, e as empresas do exemplo acendem no mapa da cidade.
function Hero({ signup, onStart }: { signup: boolean; onStart: (ask: string) => void }) {
  const { wide } = useLayout();
  const { height } = useWindowDimensions();
  const hold = useIntro().phase !== 'done'; // o texto entra quando o logo pousa no topo
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false); // ao trocar o exemplo, as empresas entram rápido
  const [text, setText] = useState('');
  const [focus, setFocus] = useState(false);
  const go = () => onStart(text || ASKS[at]!.ask);
  const spots = wide ? [{ left: '7%', top: '30%' }, { right: '6%', top: '22%' }, { right: '10%', top: '66%' }] : [{ left: 0, top: 0 }, { right: 0, top: 58 }, { left: 14, top: 118 }];
  const pins = ASKS[at]!.found.map(([name, why], i) => (
    <View key={`${at}-${i}`} style={{ position: 'absolute', ...spots[i] } as object}>
      <Reveal hold={hold} slow={!touched} i={touched ? i * 2 : 8 + i * 2} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(232,184,76,0.28)', alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#E8B84C' }} /></View>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}><T v="label" style={{ color: '#0A2A40' }}>{name}</T><T v="caption" style={{ color: '#4F6B80' }}>{why}</T></View>
      </Reveal>
    </View>
  ));
  return (
    <View style={{ backgroundColor: color.navy, minHeight: wide ? Math.max(660, height) : height, justifyContent: 'center', overflow: 'hidden' }}>
      <Reveal hold={hold} slow i={0} style={StyleSheet.absoluteFill}><CityMap bg={color.navy} /></Reveal>
      {wide ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, maxWidth: 1440, width: '100%', marginHorizontal: 'auto' }}>{pins}</View> : null}
      <View style={{ width: '100%', maxWidth: 680, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 18, paddingTop: wide ? 90 : 88, paddingBottom: wide ? 80 : 0 }}>
        <OnScroll first><Reveal hold={hold} slow i={1}><T c="onNavy" accessibilityRole="header" style={{ fontFamily: font.bold, fontSize: wide ? 124 : 76, lineHeight: wide ? 124 : 78, letterSpacing: wide ? -7 : -4, textAlign: 'center' }}>Nexo</T></Reveal></OnScroll>
        <OnScroll first><Reveal hold={hold} slow i={3}><T c="onNavy" style={{ fontFamily: font.medium, fontSize: wide ? 36 : 24, lineHeight: wide ? 42 : 30, letterSpacing: -0.8, marginTop: wide ? 10 : 6, textAlign: 'center' }}>Te guiando para o sucesso.</T></Reveal></OnScroll>
        <OnScroll first style={{ width: '100%', marginTop: wide ? 36 : 26 }}><Reveal hold={hold} slow i={5}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 8, paddingLeft: 18, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderColor: focus ? '#E8B84C' : '#FFFFFF' }}>
            <TextInput value={text} onChangeText={setText} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onSubmitEditing={go} returnKeyType="go" maxLength={300} accessibilityLabel="Que clientes você procura?" placeholder={ASKS[at]!.ask} placeholderTextColor="#5F7889" selectionColor="#0B5C8E"
              style={[{ flex: 1, minWidth: 0, height: 48, fontSize: 16, fontFamily: font.medium, color: '#0A2A40' }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]} />
            {wide ? <Button label={signup ? 'Encontrar empresas' : 'Entrar'} variant="gold" full={false} onPress={go} />
              : <Tap onPress={go} accessibilityRole="button" accessibilityLabel={signup ? 'Encontrar empresas' : 'Entrar'} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#E8B84C', alignItems: 'center', justifyContent: 'center' }}><Icon name="search" size={20} c="onGold" /></Tap>}
          </View>
        </Reveal></OnScroll>
        <OnScroll first style={{ width: '100%', marginTop: 14 }}><Reveal hold={hold} slow i={7} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          {ASKS.map((x, i) => (
            <Tap key={x.ask} onPress={() => { setTouched(true); setAt(i); setText(''); }} accessibilityRole="button" accessibilityState={{ selected: i === at }} hitSlop={0} style={{ minHeight: 38, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, borderColor: i === at ? '#E8B84C' : 'rgba(255,255,255,0.22)', backgroundColor: i === at ? 'rgba(232,184,76,0.16)' : 'rgba(255,255,255,0.05)' }}><T v="small" c="onNavy" style={{ fontFamily: font.medium }}>{x.ask}</T></Tap>
          ))}
        </Reveal></OnScroll>
        {wide ? null : <OnScroll first style={{ width: '100%', height: 176, marginTop: 30 }}><View style={{ width: '100%', height: 176 }}>{pins}</View></OnScroll>}
        <Reveal hold={hold} slow i={14}><T v="caption" c="onNavyMuted" style={{ marginTop: wide ? 26 : 14, marginBottom: wide ? 0 : 26, textAlign: 'center' }}>{signup ? 'Comece só com o e-mail. Empresas do exemplo são fictícias.' : 'O cadastro de novas contas está fechado no momento.'}</T></Reveal>
      </View>
    </View>
  );
}

// Uma funcionalidade por vez: abas no celular, lista ao lado da amostra no computador.
function Features() {
  const { wide } = useLayout();
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(false); // a amostra se monta quando aparece
  const show = useCallback(() => setOn(true), []);
  const f = FEATURES[at]!;
  const demo = <View accessible accessibilityRole="image" accessibilityLabel={`Exemplo de ${f.name}`} style={{ backgroundColor: color.soft, borderRadius: wide ? 32 : 22, padding: wide ? 44 : 18, minHeight: wide ? 420 : 300, justifyContent: 'center' }}><Demo key={f.key} of={f.key} on={on} /></View>;
  if (!wide) return (
    <View style={{ gap: 18 }}>
      <OnScroll><H>O que ele faz por você</H></OnScroll>
      <OnScroll><View accessibilityRole="tablist" style={{ flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: color.line }}>
        {FEATURES.map((x, i) => <Tap key={x.key} onPress={() => setAt(i)} accessibilityRole="tab" accessibilityState={{ selected: i === at }} hitSlop={0} scale={0.98} style={{ minHeight: 46, justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: i === at ? color.primary : 'transparent', marginBottom: -1 }}><T v="label" c={i === at ? 'primary' : 'muted'} style={{ fontSize: 15 }}>{x.name}</T></Tap>)}
      </View></OnScroll>
      <OnScroll onEnter={show}>{demo}</OnScroll>
      <OnScroll><View style={{ gap: 6, minHeight: 116 }}><T v="title" style={{ fontSize: 19, lineHeight: 25 }}>{f.title}</T><T c="muted">{f.text}</T></View></OnScroll>
    </View>
  );
  return (
    <View style={{ gap: 40 }}>
      <OnScroll><H>O que ele faz por você</H></OnScroll>
      <View style={{ flexDirection: 'row', gap: 56, alignItems: 'center' }}>
        <View style={{ flex: 1 }}><View accessibilityRole="tablist">
          {FEATURES.map((x, i) => (
            <OnScroll key={x.key} delay={i * 140}><Tap onPress={() => setAt(i)} accessibilityRole="tab" accessibilityState={{ selected: i === at }} accessibilityLabel={x.name} hitSlop={0} scale={0.99} style={{ paddingVertical: 20, paddingLeft: 22, borderLeftWidth: 3, borderLeftColor: i === at ? color.primary : color.line, gap: 6 }}>
              <T v="title" c={i === at ? 'primary' : 'muted'} style={i === at ? undefined : { fontSize: 22, lineHeight: 28 }}>{x.name}</T>
              {i === at ? <T v="title" style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.5 }}>{x.title}</T> : null}
              {i === at ? <T c="muted" style={{ fontSize: 17, lineHeight: 26 }}>{x.text}</T> : null}
            </Tap></OnScroll>
          ))}
        </View></View>
        <OnScroll onEnter={show} style={{ flex: 1.15 }}>{demo}</OnScroll>
      </View>
    </View>
  );
}

// O cartão surge no lugar; depois o preço conta até o valor e os itens surgem um a um. No computador ele se destaca sob o mouse.
function PlanCard({ p, billing, best, cta, onPress, delay = 0 }: { p: PlanInfo; billing: Billing; best: boolean; cta: string; onPress: () => void; delay?: number }) {
  const { wide } = useLayout();
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  const show = useCallback(() => setOn(true), []);
  const { note } = priceLine(p, billing);
  const cents = Math.round(billing === 'anual' ? p.yearCents / 12 : p.introCents);
  const v = useCountUp(on ? cents : 0, 1500);
  const price = reais(v === cents ? cents : Math.round(v / 100) * 100);
  const rows = ['Buscas no Radar e agenda', `${p.contactsPerDay} primeiros contatos por dia`, `${p.irisPerMonth.toLocaleString('pt-BR')} mensagens à Íris por mês`];
  const over = useSharedValue(0);
  const hover = (x: number) => { if (!reduced && wide) over.set(withSpring(x, { mass: 1, damping: 16, stiffness: 190 })); };
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * over.get() }], shadowOpacity: 0.22 * over.get() }));
  const card = { borderRadius: radius.xl, borderWidth: 1, borderColor: best ? color.primary : color.line, backgroundColor: best ? color.soft : color.bg, padding: 24, gap: 14, shadowColor: '#0A2A40', shadowRadius: 28, shadowOffset: { width: 0, height: 18 } } as const;
  return (
    <OnScroll delay={delay} onEnter={show}>
      <Animated.View onPointerEnter={() => hover(1)} onPointerLeave={() => hover(0)} style={[card, lift]}>
        <T v="title" accessibilityRole="header">{p.name}</T>
        <View style={{ gap: 4 }}>
          <View accessible accessibilityLabel={`${reais(cents)} por mês`} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><T v="money" num style={{ fontSize: 42, lineHeight: 48, letterSpacing: -1.6 }}>{price}</T><T c="muted">por mês</T></View>
          <T v="small" c="muted" style={{ minHeight: wide ? 40 : 0 }}>{note}</T>
        </View>
        <View>{rows.map((r, i) => <Appear key={p.id + i} on={on} delay={delay + 650 + i * 200}><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: best ? color.borderHover : color.line }}><Icon name="check" size={16} c="primary" /><T style={{ flex: 1 }}>{r}</T></View></Appear>)}</View>
        <Appear on={on} delay={delay + 1300}><Button label={cta} variant={best ? 'primary' : 'secondary'} onPress={onPress} hint={`Plano ${p.name}`} /></Appear>
      </Animated.View>
    </OnScroll>
  );
}

export default function Inicio() {
  useTheme(); // a página se redesenha ao trocar o tema
  const intro = useIntro();
  const { wide, width } = useLayout();
  const offset = useSharedValue(0);
  const [stick, setStick] = useState(false); // celular: botão fixo depois da abertura
  const onScroll = useAnimatedScrollHandler((e) => { offset.set(e.contentOffset.y); });
  useAnimatedReaction(() => offset.get() > 520, (on, was) => { if (on !== was) scheduleOnRN(setStick, on); });
  const content = useRef<Box>(null);
  const [total, setTotal] = useState(0);
  const featY = useRef(0);
  const insets = useSafeAreaInsets();
  const scroll = useRef<Animated.ScrollView>(null);
  const plansY = useRef(0);
  const [plans, setPlans] = useState<PlanInfo[]>(PLANS);
  const [billing, setBilling] = useState<Billing>('mensal');
  const [pick, setPick] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [signup, setSignup] = useState(true);
  useEffect(() => {
    if (!live) return;
    remote.plans().then((l) => { if (usable(l)) setPlans(l); }).catch(() => {});
    remote.signup().then((r) => setSignup(r.open)).catch(() => {}); // API antiga ou dormindo: deixa a tela de cadastro responder
  }, []);
  const cta = signup ? 'Criar conta' : 'Entrar';
  const enter = (to: '/login' | '/cadastro') => pageShift(() => router.push(to), to);
  const go = () => enter(signup ? '/cadastro' : '/login');

  return (
    <View style={{ flex: 1, backgroundColor: color.navy, paddingTop: insets.top }}>
      <StatusBar style="light" />
      <ScrollCtx.Provider value={{ y: offset, content, height: total }}>
      <Animated.ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} onContentSizeChange={(_w, h) => setTotal(h)} contentContainerStyle={{ backgroundColor: color.page }}>
      <View ref={content} collapsable={false} style={{ overflow: 'hidden', paddingBottom: wide ? 0 : 76 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, paddingHorizontal: wide ? 40 : 18, paddingVertical: wide ? 14 : 8 }}>
          <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: wide ? 24 : 10 }}>
            <View style={{ flex: 1, alignItems: 'flex-start' }}><View ref={intro.landing} collapsable={false} style={{ opacity: intro.phase === 'done' ? 1 : 0 }}><Logo size={30} inverse /></View></View>
            <Reveal hold={intro.phase !== 'done'} slow i={1} style={{ flexDirection: 'row', alignItems: 'center', gap: wide ? 24 : 10 }}>
            {wide && <LinkButton label="Funcionalidades" c="onNavy" onPress={() => scroll.current?.scrollTo({ y: featY.current, animated: true })} />}
            {wide && <LinkButton label="Planos" c="onNavy" onPress={() => scroll.current?.scrollTo({ y: plansY.current, animated: true })} />}
            <ThemeToggle onNavy />
            <LinkButton label="Entrar" c="onNavy" onPress={() => enter('/login')} />
            </Reveal>
          </View>
        </View>

        <Hero signup={signup} onStart={(ask) => { keepRequest(ask); go(); }} />

        <Band bg={color.bg}>
          <View style={{ maxWidth: 940 }}><Words gap={wide ? 10 : 6} style={{ fontFamily: font.semibold, fontSize: wide ? 40 : 25, lineHeight: wide ? 50 : 33, letterSpacing: wide ? -1.3 : -0.7 }}
            parts={[{ text: 'O Nexo é o app de quem vende para outras empresas. Ele encontra o cliente, estuda e prepara a primeira conversa.', color: color.ink }, { text: 'Você lê, ajusta e envia pelo seu WhatsApp.', color: color.primary }]} /></View>
        </Band>

        <Band bg={color.page} onLayout={(e) => { featY.current = e.nativeEvent.layout.y; }}><Features /></Band>

        <Band bg={color.bg} onLayout={(e) => { plansY.current = e.nativeEvent.layout.y; }}>
          <OnScroll style={{ marginBottom: 24 }}><View style={{ gap: 12 }}>
            <H>Planos</H>
            <T c="muted">Todos têm todos os recursos. O que muda é o limite.</T>
            <View style={{ maxWidth: 380 }}><Segmented value={billing} onChange={setBilling} options={[['mensal', 'Mensal'], ['anual', 'Anual, 25% menos']]} /></View>
          </View></OnScroll>
          {wide ? <View style={{ flexDirection: 'row', gap: 18 }}>{plans.map((p, i) => <View key={p.id} style={{ flex: 1 }}><PlanCard p={p} billing={billing} best={i === 1} cta={cta} onPress={go} delay={i * 220} /></View>)}</View> : (
            <View style={{ gap: 14 }}>
              <Segmented value={plans[pick]?.id ?? ''} onChange={(id) => setPick(plans.findIndex((p) => p.id === id))} options={plans.map((p): [string, string] => [p.id, p.name])} />
              {plans[pick] ? <PlanCard p={plans[pick]!} billing={billing} best cta={cta} onPress={go} /> : null}
            </View>
          )}
        </Band>

        <Band bg={color.page}>
          <OnScroll><H>Antes de começar</H></OnScroll>
          <View style={{ marginTop: 20 }}>
            {FAQ.map(([q, a], i) => (
              <OnScroll key={q} delay={i * 90}><View style={{ borderTopWidth: 1, borderTopColor: color.line }}>
                <Tap onPress={() => setOpen(open === i ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: open === i }} scale={1} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}><T v="label" style={{ flex: 1, fontSize: 16 }}>{q}</T><Icon name={open === i ? 'minus' : 'plus'} size={18} c="muted" /></Tap>
                {open === i ? <T c="muted" style={{ paddingBottom: 16, maxWidth: 720 }}>{a}</T> : null}
              </View></OnScroll>
            ))}
          </View>
        </Band>
      </View>
      </Animated.ScrollView>
      </ScrollCtx.Provider>
      {!wide && stick ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, paddingBottom: Math.max(12, insets.bottom), backgroundColor: color.bg, borderTopWidth: 1, borderTopColor: color.line }}><Button label={cta} onPress={go} /></View> : null}
    </View>
  );
}
