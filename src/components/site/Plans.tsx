import { useCallback, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { isFree, keep, planRows, priceLine, reais, type Billing, type PlanInfo } from '../../lib/plans';
import { color, font } from '../../lib/theme';
import OnScroll, { Appear } from '../OnScroll';
import { Button, Chip, Chips, Icon, Segmented, T, useCountUp } from '../ui';
import { Lead, Title, useSite, web } from './kit';

// O cartão surge no lugar; depois o preço conta até o valor e os itens surgem um a um. No computador ele sobe sob o mouse.
function PlanCard({ p, billing, best, cta, onPress, delay = 0, slim }: { p: PlanInfo; billing: Billing; best: boolean; cta: string; onPress: () => void; delay?: number; slim?: boolean }) {
  const { wide } = useSite();
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  const show = useCallback(() => setOn(true), []);
  const { note, cents: raw } = priceLine(p, billing);
  const cents = Math.round(raw), free = isFree(p);
  const v = useCountUp(on ? cents : 0, 1500);
  const price = reais(v === cents ? cents : Math.round(v / 100) * 100);
  const rows = [...planRows(p), 'Documentos e agenda'];
  const over = useSharedValue(0);
  const hover = (x: number) => { if (!reduced && wide) over.set(withSpring(x, { mass: 1, damping: 16, stiffness: 190 })); };
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * over.get() }] }));
  const ink = best ? ({ color: '#FFFFFF' } as const) : undefined, soft = best ? ({ color: '#A9C1D2' } as const) : undefined, line = best ? 'rgba(255,255,255,0.14)' : color.line;
  return (
    <OnScroll delay={delay} onEnter={show}>
      <Animated.View onPointerEnter={() => hover(1)} onPointerLeave={() => hover(0)} style={[{ borderRadius: 30, backgroundColor: best ? '#0A2A40' : color.bg, padding: slim ? 24 : wide ? 32 : 24, gap: 20 }, best ? web({ boxShadow: '0 40px 80px -44px rgba(10,42,64,0.8)' }) : null, lift]}>
        <T accessibilityRole="header" style={[{ fontFamily: font.medium, fontSize: 21, lineHeight: 27, letterSpacing: -0.6 }, ink]}>{p.name}</T>
        <View style={{ gap: 4 }}>
          <View accessible accessibilityLabel={free ? 'Grátis' : `${reais(cents)} por mês`} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><T num style={[{ fontFamily: font.medium, fontSize: slim ? 42 : 54, lineHeight: slim ? 50 : 60, letterSpacing: slim ? -2 : -2.8 }, ink]}>{price}</T>{free ? null : <T c="muted" style={soft}>por mês</T>}</View>
          <T v="small" c="muted" style={[{ minHeight: slim ? 60 : wide ? 40 : 0 }, soft]}>{keep(note)}</T>
        </View>
        <View>{rows.map((r, i) => <Appear key={p.id + i} on={on} delay={delay + 650 + i * 200}><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: line }}><Icon name="check" size={17} tint={best ? '#E8B84C' : color.primary} /><T style={[{ flex: 1 }, ink]}>{r}</T></View></Appear>)}</View>
        <Appear on={on} delay={delay + 1300}><Button label={free && cta === 'Criar conta' ? 'Começar grátis' : cta} variant={best ? 'gold' : 'secondary'} arrow={best} onPress={onPress} hint={`Plano ${p.name}`} /></Appear>
      </Animated.View>
    </OnScroll>
  );
}

export default function Plans({ plans, billing, setBilling, cta, onPress }: { plans: PlanInfo[]; billing: Billing; setBilling: (b: Billing) => void; cta: string; onPress: () => void }) {
  const { wide } = useSite();
  const { width } = useWindowDimensions();
  const [pick, setPick] = useState(0);
  const four = plans.length > 3, best = Math.min(plans.length - 1, four ? 2 : 1), rows = four && width < 1180 ? 2 : 1; // tela média: duas fileiras de dois
  return (
    <View style={{ gap: wide ? 56 : 28 }}>
      <View style={{ flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', alignItems: wide ? 'flex-end' : 'stretch', gap: 20 }}>
        <OnScroll style={wide ? { flexShrink: 1 } : undefined}><View style={{ gap: 14 }}><Title>Planos</Title><Lead>Comece no Free, sem cartão. Todos têm os mesmos recursos; o que muda é o limite.</Lead></View></OnScroll>
        <OnScroll delay={120} style={{ width: wide ? 380 : '100%', flexShrink: 0 }}><Segmented value={billing} onChange={setBilling} options={[['mensal', 'Mensal'], ['anual', 'Anual, 25% menos']]} /></OnScroll>
      </View>
      {wide ? <View style={{ flexDirection: 'row', flexWrap: rows > 1 ? 'wrap' : 'nowrap', gap: four && rows === 1 ? 16 : 20 }}>{plans.map((p, i) => <View key={p.id} style={rows > 1 ? { width: '48.5%' } : { flex: 1, minWidth: 0 }}><PlanCard p={p} billing={billing} best={i === best} cta={cta} onPress={onPress} delay={i * 160} slim={four && rows === 1} /></View>)}</View> : (
        <View style={{ gap: 14 }}>
          <Chips>{plans.map((p, i) => <Chip key={p.id} label={p.name} on={i === pick} onPress={() => setPick(i)} />)}</Chips>
          {plans[pick] ? <PlanCard p={plans[pick]!} billing={billing} best cta={cta} onPress={onPress} /> : null}
        </View>
      )}
    </View>
  );
}
