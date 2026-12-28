import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../lib/layout';
import { useTheme } from '../lib/ThemeContext';
import ThemeToggle from './ThemeToggle';
import { color } from '../lib/theme';
import { byTab } from '../lib/transition';
import Compass from './Compass';
import { Logo } from './Logo';
import { Reveal, T } from './ui';

// O que a marca faz, em uma frase.
const BRAND = 'O Nexo encontra clientes para a sua empresa e prepara a primeira conversa.';

// Computador: tela dividida (painel de marca à esquerda, formulário à direita). Celular: só o formulário.
export default function AuthFrame({ children }: { children: React.ReactNode }) {
  const { wide } = useLayout();
  useTheme();
  const insets = useSafeAreaInsets();
  if (!wide) {
    // celular: faixa azul-marinho com a marca e uma folha branca arredondada com o formulário
    return (
      <View style={{ flex: 1, backgroundColor: color.navy }}>
        <StatusBar style="light" />
        <View style={{ paddingTop: insets.top + 16, paddingBottom: 40, paddingHorizontal: 20, gap: 10, overflow: 'hidden' }}>
          <Compass size={190} style={{ position: 'absolute', right: -70, top: insets.top + 50 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Logo size={32} animate={!byTab()} inverse /><ThemeToggle onNavy /></View>
          <Reveal i={3} style={{ maxWidth: '70%' }}><T v="display" c="onNavy" style={{ fontSize: 23, lineHeight: 27 }}>Guiando seu negócio para o sucesso.</T></Reveal>
          <Reveal i={4} style={{ maxWidth: '66%' }}><T c="onNavyMuted" style={{ fontSize: 14, lineHeight: 19 }}>{BRAND}</T></Reveal>
        </View>
        <View style={{ flex: 1, backgroundColor: color.page, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' }}><View id="nexo-form" style={{ flex: 1 }}>{children}</View></View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.page }}>
      <View style={{ flex: 1, maxWidth: 640, minWidth: 440, backgroundColor: color.navy, overflow: 'hidden', padding: 56, justifyContent: 'space-between', borderRightWidth: 1, borderRightColor: 'rgba(232,184,76,0.12)' }}>
        <Compass size={470} style={{ position: 'absolute', right: -95, bottom: -215 }} />
        <Logo size={48} animate={!byTab()} inverse />
        <View style={{ gap: 20, maxWidth: 460 }}>
          <Reveal i={3}><T v="display" c="onNavy" style={{ fontSize: 46, lineHeight: 50, letterSpacing: -1.6 }}>Guiando seu negócio para o sucesso.</T></Reveal>
          <Reveal i={4}><T c="onNavy" style={{ fontSize: 20, lineHeight: 29 }}>{BRAND}</T></Reveal>
          <Reveal i={5}><T c="onNavyMuted" style={{ fontSize: 16, lineHeight: 24 }}>O Radar acha as empresas que você descreve. A Íris estuda cada uma e escreve a abordagem.</T></Reveal>
        </View>
        <View />
      </View>
      <View style={{ flex: 1 }}><View id="nexo-form" style={{ flex: 1 }}>{children}</View><View style={{ position: 'absolute', top: 16, right: 16 }}><ThemeToggle /></View></View>
    </View>
  );
}
