import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../lib/layout';
import { useTheme } from '../lib/ThemeContext';
import ThemeToggle from './ThemeToggle';
import { color, font } from '../lib/theme';
import { byTab } from '../lib/transition';
import Compass from './Compass';
import { Logo } from './Logo';
import { Reveal, T } from './ui';

// O que a marca faz, em uma frase.
const BRAND = 'O Nexo encontra clientes para a sua empresa e prepara a primeira conversa.';

/** A cidade de noite, a mesma da página de apresentação, com a bússola por cima. */
function Night({ wide }: { wide: boolean }) {
  return (
    <>
      <Image source={require('../img/cidade-noite-alta.webp')} resizeMode="cover" accessible={false} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
      <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id="noite" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#071421" stopOpacity={wide ? 0.55 : 0.62} /><Stop offset={wide ? 0.3 : 0.4} stopColor="#071421" stopOpacity={wide ? 0.08 : 0.5} /><Stop offset={wide ? 0.66 : 1} stopColor="#071421" stopOpacity={wide ? 0.86 : 0.9} /><Stop offset="1" stopColor="#071421" stopOpacity={0.97} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#noite)" />
      </Svg>
      <Compass size={wide ? 430 : 190} style={{ position: 'absolute', right: wide ? -120 : -70, bottom: wide ? -190 : undefined, top: wide ? undefined : 58 }} />
    </>
  );
}

// Computador: a cidade à esquerda e o formulário à direita. Celular: a cidade no topo e uma folha com o formulário.
export default function AuthFrame({ children }: { children: React.ReactNode }) {
  const { wide } = useLayout();
  useTheme();
  const insets = useSafeAreaInsets();
  if (!wide) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0B1826' }}>
        <StatusBar style="light" />
        <View style={{ paddingTop: insets.top + 16, paddingBottom: 48, paddingHorizontal: 20, gap: 10, overflow: 'hidden' }}>
          <Night wide={false} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}><Logo size={32} animate={!byTab()} inverse /><ThemeToggle onNavy /></View>
          <Reveal i={3} style={{ maxWidth: '78%' }}><T c="white" accessibilityRole="header" style={{ fontFamily: font.medium, fontSize: 28, lineHeight: 30, letterSpacing: -1.2 }}>Guiando seu negócio para o sucesso.</T></Reveal>
          <Reveal i={4} style={{ maxWidth: '72%' }}><T c="white" style={{ fontSize: 14, lineHeight: 19, opacity: 0.8 }}>{BRAND}</T></Reveal>
        </View>
        <View style={{ flex: 1, marginTop: -26, backgroundColor: color.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' }}><View id="nexo-form" style={{ flex: 1 }}>{children}</View></View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.bg }}>
      <View style={{ flex: 1, maxWidth: 720, minWidth: 440, padding: 16 }}>
        <View style={{ flex: 1, borderRadius: 32, overflow: 'hidden', backgroundColor: '#0B1826', padding: 44, justifyContent: 'space-between' }}>
          <Night wide />
          <Logo size={40} animate={!byTab()} inverse />
          <View style={{ gap: 18, maxWidth: 480 }}>
            <Reveal i={3}><T c="white" accessibilityRole="header" style={{ fontFamily: font.medium, fontSize: 56, lineHeight: 57, letterSpacing: -2.6 }}>Guiando seu negócio para o sucesso.</T></Reveal>
            <Reveal i={4} style={{ maxWidth: 380 }}><T c="white" style={{ fontSize: 18, lineHeight: 27, opacity: 0.84 }}>{BRAND}</T></Reveal>
          </View>
        </View>
      </View>
      <View style={{ flex: 1 }}><View id="nexo-form" style={{ flex: 1 }}>{children}</View><View style={{ position: 'absolute', top: 20, right: 24 }}><ThemeToggle /></View></View>
    </View>
  );
}
