import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop as Mark } from 'react-native-svg';
import { color, font } from '../../lib/theme';
import { Logo } from '../Logo';
import OnScroll, { Appear } from '../OnScroll';
import { Button, Icon, T, Tap } from '../ui';
import { FAQ } from './data';
import { Lead, MAX, Title, useSite } from './kit';
import type { Stop } from './Nav';

export function Questions() {
  const { wide } = useSite();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 80 : 28 }}>
      <OnScroll style={{ flex: wide ? 1 : undefined }}><Title>Antes de{'\n'}começar.</Title></OnScroll>
      <View style={{ flex: wide ? 1.5 : undefined, gap: 10 }}>
        {FAQ.map(([q, a], i) => {
          const on = open === i;
          return (
            <OnScroll key={q} delay={i * 70}><View style={{ backgroundColor: color.bg, borderRadius: 22, paddingHorizontal: wide ? 26 : 18 }}>
              <Tap onPress={() => setOpen(on ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: on }} scale={1} style={{ minHeight: wide ? 72 : 62, flexDirection: 'row', alignItems: 'center', gap: 12 }}><T style={{ flex: 1, fontFamily: font.medium, fontSize: wide ? 18 : 16, lineHeight: 23, letterSpacing: -0.3 }}>{q}</T><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: on ? color.primary : color.page, alignItems: 'center', justifyContent: 'center' }}><Icon name={on ? 'minus' : 'plus'} size={16} c={on ? 'onPrimary' : 'ink'} /></View></Tap>
              {on ? <Appear on><T c="muted" style={{ paddingBottom: 24, maxWidth: 620 }}>{a}</T></Appear> : null}
            </View></OnScroll>
          );
        })}
      </View>
    </View>
  );
}

/** Convite final e rodapé. */
export default function Closing({ cta, onPress, onLogin, goTo }: { cta: string; onPress: () => void; onLogin: () => void; goTo: (s: Stop) => void }) {
  const { wide, pad } = useSite();
  const link = (label: string, go: () => void) => <Tap key={label} accessibilityRole="link" onPress={go} scale={0.98} style={{ minHeight: 40, justifyContent: 'center' }}><T c="onNavyMuted" style={{ fontSize: 15 }}>{label}</T></Tap>;
  return (
    <View style={{ backgroundColor: color.navy, paddingHorizontal: pad, paddingTop: wide ? 128 : 72, paddingBottom: wide ? 40 : 28, overflow: 'hidden' }}>
      <Image source={wide ? require('../../img/cidade-noite.webp') : require('../../img/cidade-noite-alta.webp')} resizeMode="cover" accessible={false} style={{ position: 'absolute', top: 0, left: 0, right: 0, width: '100%', height: wide ? '100%' : 520, opacity: 0.75 }} />
      <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id="fecho" x1="0" y1="0" x2={wide ? '1' : '0'} y2={wide ? '0' : '1'}><Mark offset="0" stopColor={color.navy} stopOpacity={wide ? 0.97 : 0.72} /><Mark offset={wide ? 0.45 : 0.52} stopColor={color.navy} stopOpacity={wide ? 0.72 : 1} /><Mark offset="1" stopColor={color.navy} stopOpacity={wide ? 0.25 : 1} /></LinearGradient>
          <LinearGradient id="base" x1="0" y1="0" x2="0" y2="1"><Mark offset="0" stopColor={color.navy} stopOpacity={0.75} /><Mark offset="0.3" stopColor={color.navy} stopOpacity={0} /><Mark offset="0.62" stopColor={color.navy} stopOpacity={0.1} /><Mark offset="0.86" stopColor={color.navy} stopOpacity={1} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#fecho)" />{wide ? <Rect width="100%" height="100%" fill="url(#base)" /> : null}
      </Svg>
      <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', gap: wide ? 110 : 64 }}>
        <View style={{ gap: wide ? 28 : 20, alignItems: 'flex-start' }}>
          <OnScroll><Title c="onNavy" size={wide ? 84 : 44}>Quem é o seu{'\n'}próximo cliente?</Title></OnScroll>
          <OnScroll delay={120} style={{ maxWidth: 480 }}><Lead c="onNavyMuted">Descreva a empresa que você quer atender e veja quem o Radar encontra.</Lead></OnScroll>
          <OnScroll delay={220}><Button label={cta} variant="gold" full={false} arrow onPress={onPress} /></OnScroll>
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)', paddingTop: 26, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', justifyContent: 'space-between', gap: 14 }}>
          <Logo size={28} inverse />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 26 }}>{link('Como funciona', () => goTo('como'))}{link('Recursos', () => goTo('recursos'))}{link('Planos', () => goTo('planos'))}{link('Dúvidas', () => goTo('duvidas'))}{link('Entrar', onLogin)}</View>
          <T v="small" c="onNavyMuted">Guiando seu negócio para o sucesso.</T>
        </View>
      </View>
    </View>
  );
}
