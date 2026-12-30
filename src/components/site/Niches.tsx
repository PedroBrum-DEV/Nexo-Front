import { Image, ScrollView, View } from 'react-native';
import { font } from '../../lib/theme';
import OnScroll from '../OnScroll';
import { ArrowDot, T, Tap } from '../ui';
import { NICHES, type Niche } from './data';
import { Lead, MAX, Title, useSite, web } from './kit';
import Marquee from './Marquee';

const TILT = [-1.6, 1.2, -0.8, 1.8, -1.2, 0.9], DROP = [0, 26, 6, 34, 12, 22];
/** Versão pequena, para dentro do app. */
export function NicheTile({ n, onPress }: { n: Niche; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={`Procurar ${n.ask}`} scale={0.98} hitSlop={0} style={{ width: '100%', aspectRatio: 0.86, borderRadius: 24, overflow: 'hidden', backgroundColor: n.bg }}>
      <Image source={n.img} resizeMode="cover" accessible={false} style={{ position: 'absolute', top: '-9%', left: 0, width: '100%', height: '102%' }} />
      <View style={[{ position: 'absolute', left: 8, right: 8, bottom: 8, borderRadius: 17, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: 'rgba(10,42,64,0.62)' }, web({ backdropFilter: 'blur(14px)' })]}>
        <T c="white" numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 14, lineHeight: 18, letterSpacing: -0.2 }}>{n.name}</T><T c="white" numberOfLines={1} style={{ fontSize: 12, lineHeight: 15, opacity: 0.84 }}>{n.why}</T>
      </View>
    </Tap>
  );
}
export function NicheCard({ n, w, onPress, tilt = 0, drop = 0 }: { n: Niche; w: number; onPress: () => void; tilt?: number; drop?: number }) {
  return (
    <View style={{ marginTop: drop, transform: [{ rotate: `${tilt}deg` }] }}>
      <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={`Procurar ${n.ask}`} scale={0.98} hitSlop={0} style={{ width: w, height: w * 1.25, borderRadius: 30, overflow: 'hidden', backgroundColor: n.bg }}>
        <Image source={n.img} resizeMode="cover" accessible={false} style={{ position: 'absolute', width: w, height: w * 1.25 }} />
        <View style={[{ position: 'absolute', left: 10, right: 10, bottom: 10, borderRadius: 22, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(10,42,64,0.62)' }, web({ backdropFilter: 'blur(14px)' })]}>
          <View style={{ flex: 1 }}><T c="white" style={{ fontFamily: font.semibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.3 }}>{n.name}</T><T c="white" style={{ fontSize: 12.5, lineHeight: 16, opacity: 0.84 }}>{n.why}</T></View>
          <ArrowDot size={38} bg="#FFFFFF" fg="#0A2A40" />
        </View>
      </Tap>
    </View>
  );
}

/** Os ramos em cartões que passam devagar; tocar em um começa a busca com ele. */
export default function Niches({ onPick }: { onPick: (ask: string) => void }) {
  const { wide, pad } = useSite();
  const card = (n: Niche, i: number) => <NicheCard key={n.key} n={n} w={wide ? 300 : 232} tilt={TILT[i]} drop={wide ? DROP[i] : (i % 2) * 14} onPress={() => onPick(n.ask)} />;
  return (
    <View style={{ paddingVertical: wide ? 128 : 72, gap: wide ? 56 : 32, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: pad }}><View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', alignItems: wide ? 'flex-end' : 'flex-start', gap: 16 }}>
        <OnScroll><Title>Para quem{'\n'}você vende?</Title></OnScroll>
        <OnScroll delay={150} style={{ maxWidth: 400 }}><Lead>Escolha um ramo ou escreva do seu jeito. O Radar confere site, redes e avaliações de cada empresa.</Lead></OnScroll>
      </View></View>
      {wide ? <Marquee speed={34} gap={26}>{NICHES.map(card)}</Marquee>
        : <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={246} contentContainerStyle={{ paddingHorizontal: pad, gap: 14, paddingBottom: 6 }}>{NICHES.map(card)}</ScrollView>}
    </View>
  );
}
