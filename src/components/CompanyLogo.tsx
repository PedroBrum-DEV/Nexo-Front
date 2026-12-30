import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { initials } from '../lib/format';
import { color, font, getScheme } from '../lib/theme';
import { useTheme } from '../lib/ThemeContext';

// fundo e letra das iniciais: a mesma empresa tem sempre a mesma cor
const TINTS: Record<'light' | 'dark', [string, string][]> = {
  light: [['#DCEBF6', '#0A4A73'], ['#DDF1E6', '#17613F'], ['#FAEBC8', '#6B4A06'], ['#E6E4F7', '#433A8C'], ['#FBE3DC', '#8A3318'], ['#D9EFEF', '#0E5A5E']],
  dark: [['#14304E', '#A9D1F7'], ['#11352A', '#7BE0B4'], ['#35290F', '#F3CF7D'], ['#26234A', '#C3BCF7'], ['#3B211A', '#F5B39E'], ['#10353A', '#8FDDE2']],
};
const pick = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.light.length;

/** Logo da empresa, tirado do site dela. Sem logo (ou se a imagem não abre), mostra as iniciais. */
export default function CompanyLogo({ name, logo, photo, size = 48, round }: { name: string; logo?: string | null; photo?: string | null; size?: number; round?: boolean }) {
  useTheme();
  const [bad, setBad] = useState<string[]>([]);
  const src = [logo, photo].find((u): u is string => !!u && !bad.includes(u));
  const box = { width: size, height: size, borderRadius: round ? size / 2 : Math.round(size * 0.22), overflow: 'hidden' as const, alignItems: 'center' as const, justifyContent: 'center' as const };
  if (src) {
    const isLogo = src === logo;
    return (
      <View style={[box, { backgroundColor: '#fff', borderWidth: 1, borderColor: color.line }]}>
        <Image source={{ uri: src }} resizeMode={isLogo ? 'contain' : 'cover'} onError={() => setBad((l) => [...l, src])} accessibilityIgnoresInvertColors accessibilityLabel={`${isLogo ? 'Logo' : 'Foto'} de ${name}`}
          style={isLogo ? { width: size * (round ? 0.76 : 0.9), height: size * (round ? 0.76 : 0.9), borderRadius: size * (round ? 0.18 : 0.17) } : { width: size, height: size }} />
      </View>
    );
  }
  const [bg, fg] = TINTS[getScheme()][pick(name)]!;
  return <View style={[box, { backgroundColor: bg }]} accessible={false} importantForAccessibility="no-hide-descendants"><Text style={{ color: fg, fontFamily: font.semibold, fontSize: size * 0.35 }}>{initials(name)}</Text></View>;
}
