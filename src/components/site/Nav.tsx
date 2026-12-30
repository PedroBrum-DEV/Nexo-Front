import { useEffect, useState, type RefObject } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIntro } from '../../lib/intro';
import { color, font, getScheme } from '../../lib/theme';
import { Logo } from '../Logo';
import ThemeToggle from '../ThemeToggle';
import { Button, Icon, Reveal, T, Tap } from '../ui';
import { MAX, useSite, web } from './kit';

export type Stop = 'como' | 'recursos' | 'planos' | 'duvidas';
const LINKS: [Stop, string][] = [['como', 'Como funciona'], ['recursos', 'Recursos'], ['planos', 'Planos'], ['duvidas', 'Dúvidas']];

/** Barra fixa: transparente sobre a cidade, clara depois dela. No celular, os atalhos abrem em tela cheia. */
export default function Nav({ solid, moved, signup, goTo, onLogin, onStart }: { solid: boolean; moved: boolean; signup: boolean; goTo: (s: Stop) => void; onLogin: () => void; onStart: () => void }) {
  const intro = useIntro();
  const insets = useSafeAreaInsets();
  const { wide, width, pad } = useSite();
  const tight = wide && width < 1100; // apertado: cada lado ocupa só o que precisa, sem encostar nos atalhos
  const [menu, setMenu] = useState(false);
  const on = solid && !menu;
  const p = useSharedValue(0);
  useEffect(() => { p.set(withTiming(on ? 1 : 0, { duration: 380, easing: Easing.bezier(0.22, 0.8, 0.26, 1) })); }, [on, p]);
  const dark = getScheme() === 'dark';
  const from = dark ? 'rgba(7,13,26,0)' : 'rgba(255,255,255,0)', to = dark ? 'rgba(7,13,26,0.86)' : 'rgba(255,255,255,0.86)';
  const bar = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.get(), [0, 1], [from, to]) }), [from, to]);
  const hold = intro.phase !== 'done';
  const tone = on ? 'ink' : 'onNavy';
  const pick = (s: Stop) => { setMenu(false); goTo(s); };
  return (
    <>
      {menu && !wide ? (
        <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9, backgroundColor: color.navy, paddingTop: insets.top + 96, paddingHorizontal: 20, paddingBottom: 28, justifyContent: 'space-between' }}>
          <View>{LINKS.map(([k, l]) => <Tap key={k} accessibilityRole="link" onPress={() => pick(k)} scale={0.99} style={{ minHeight: 64, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.12)' }}><T c="onNavy" style={{ fontFamily: font.medium, fontSize: 30, lineHeight: 36, letterSpacing: -1 }}>{l}</T></Tap>)}</View>
          <View style={{ gap: 10 }}>
            <Button label="Entrar" variant="secondary" onPress={() => { setMenu(false); onLogin(); }} />
            {signup ? <Button label="Criar conta" variant="gold" arrow onPress={() => { setMenu(false); onStart(); }} /> : null}
          </View>
        </Animated.View>
      ) : null}
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingTop: insets.top + (wide ? 12 : 8), paddingBottom: wide ? 12 : 8, paddingHorizontal: pad }, on || (moved && !menu) ? web({ backdropFilter: 'blur(18px) saturate(1.3)' }) : null, bar]}>
        {moved && !on && !menu ? <Animated.View entering={FadeIn.duration(200)} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(7,20,33,0.46)' }} /> : null}
        <View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
          <View style={{ flexGrow: 1, flexShrink: 0, flexBasis: tight ? 'auto' : 0, alignItems: 'flex-start' }}><View ref={intro.landing as RefObject<React.ComponentRef<typeof View> | null>} collapsable={false} style={{ opacity: hold ? 0 : 1 }}><Logo size={30} inverse={!on} /></View></View>
          {wide ? <Reveal hold={hold} slow i={1} style={{ flexDirection: 'row', gap: tight ? 22 : 32 }}>{LINKS.map(([k, l]) => <Tap key={k} accessibilityRole="link" onPress={() => goTo(k)} scale={0.98} style={{ minHeight: 44, justifyContent: 'center' }}><T c={tone} style={{ fontFamily: font.medium, fontSize: 15, lineHeight: 20 }}>{l}</T></Tap>)}</Reveal> : null}
          <Reveal hold={hold} slow i={1} style={{ flexGrow: wide ? 1 : 0, flexShrink: 0, flexBasis: wide && !tight ? 0 : 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: wide ? 12 : 4 }}>
            <ThemeToggle onNavy={!on} />
            {wide && signup ? <Tap accessibilityRole="link" onPress={onLogin} scale={0.98} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}><T c={tone} style={{ fontFamily: font.medium, fontSize: 15 }}>Entrar</T></Tap> : null}
            {wide ? <Button label={signup ? 'Criar conta' : 'Entrar'} small full={false} arrow variant={on ? 'primary' : 'gold'} onPress={signup ? onStart : onLogin} />
              : <Tap accessibilityRole="button" accessibilityLabel={menu ? 'Fechar menu' : 'Abrir menu'} accessibilityState={{ expanded: menu }} onPress={() => setMenu(!menu)} scale={0.9} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.primary : 'rgba(255,255,255,0.16)' }}><Icon name={menu ? 'x' : 'menu'} size={20} c={on ? 'onPrimary' : 'white'} /></Tap>}
          </Reveal>
        </View>
      </Animated.View>
    </>
  );
}
