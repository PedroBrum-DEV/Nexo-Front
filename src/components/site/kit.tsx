import type { ReactNode } from 'react';
import { Platform, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useLayout } from '../../lib/layout';
import { color, font } from '../../lib/theme';
import { T } from '../ui';

// Peças comuns da página de apresentação.
export const MAX = 1280;
export const web = (s: object) => (Platform.OS === 'web' ? (s as ViewStyle) : null);
export const useSite = () => { const { wide, width } = useLayout(); return { wide, width, pad: wide ? 40 : 20 }; };

export function Section({ children, bg, onLayout, tight, style }: { children: ReactNode; bg?: string; onLayout?: (e: LayoutChangeEvent) => void; tight?: boolean; style?: StyleProp<ViewStyle> }) {
  const { wide, pad } = useSite();
  const v = tight ? (wide ? 56 : 36) : wide ? 128 : 72;
  return <View onLayout={onLayout} style={[{ backgroundColor: bg, paddingVertical: v, paddingHorizontal: pad }, style]}><View style={{ width: '100%', maxWidth: MAX, alignSelf: 'center' }}>{children}</View></View>;
}
/** Título de seção: grande e leve, com as linhas bem juntas. */
export function Title({ children, c = 'ink', size }: { children: ReactNode; c?: 'ink' | 'onNavy'; size?: number }) {
  const { wide } = useSite();
  const z = size ?? (wide ? 58 : 36);
  return <T c={c} accessibilityRole="header" style={{ fontFamily: font.medium, fontSize: z, lineHeight: z * 1.04, letterSpacing: -z * 0.042 }}>{children}</T>;
}
export function Lead({ children, c = 'muted', style }: { children: ReactNode; c?: 'muted' | 'onNavy' | 'onNavyMuted'; style?: object }) {
  const { wide } = useSite();
  return <T c={c} style={{ fontSize: wide ? 18 : 16, lineHeight: wide ? 27 : 24, ...style }}>{children}</T>;
}
export const surface = (): ViewStyle => ({ backgroundColor: color.bg, borderRadius: 28, overflow: 'hidden' });
