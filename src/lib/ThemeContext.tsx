import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { nativeVeil, themeShift } from './transition';
import { applyScheme, color, palettes, type Scheme } from './theme';

// Modo de aparência: claro (padrão), escuro ou o do sistema. A escolha fica guardada no aparelho.
export type Mode = 'system' | 'light' | 'dark';
type Ctx = { mode: Mode; scheme: Scheme; setMode: (m: Mode) => void; toggle: () => void };
const ThemeCtx = createContext<Ctx>({ mode: 'light', scheme: 'light', setMode: () => {}, toggle: () => {} });
export const useTheme = () => useContext(ThemeCtx);
const KEY = 'nexo.theme.v3';   // v3: o painel abre no claro

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<Mode>('light');
  const [loaded, setLoaded] = useState(false);
  const scheme: Scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  applyScheme(scheme); // antes de os filhos desenharem, para já pegarem as cores certas

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'light' || v === 'dark' || v === 'system') setModeState(v); }).catch(() => {}).finally(() => setLoaded(true));
  }, []);
  useEffect(() => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.body.style.backgroundColor = loaded ? palettes[scheme].page : '#0A2A40'; }, [scheme, loaded]);

  const veil = useSharedValue(0);
  const [veilColor, setVeilColor] = useState('transparent'); // celular: a cor antiga cobre a tela e se desfaz
  const setMode = useCallback((m: Mode) => {
    if (nativeVeil) { setVeilColor(color.page); veil.set(1); veil.set(withTiming(0, { duration: 520 })); }
    themeShift(() => setModeState(m));
    AsyncStorage.setItem(KEY, m).catch(() => {});
  }, [veil]);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const toggle = useCallback(() => setMode(scheme === 'dark' ? 'light' : 'dark'), [scheme, setMode]);
  const value = useMemo(() => ({ mode, scheme, setMode, toggle }), [mode, scheme, setMode, toggle]);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#0A2A40' }} />; // a cor da abertura
  return (
    <ThemeCtx.Provider value={value}>
      {children}
      {nativeVeil ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: veilColor }, veilStyle]} /> : null}
    </ThemeCtx.Provider>
  );
}
