import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyScheme, palettes, type Scheme } from './theme';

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

  const setMode = useCallback((m: Mode) => { setModeState(m); AsyncStorage.setItem(KEY, m).catch(() => {}); }, []);
  const toggle = useCallback(() => setMode(scheme === 'dark' ? 'light' : 'dark'), [scheme, setMode]);
  const value = useMemo(() => ({ mode, scheme, setMode, toggle }), [mode, scheme, setMode, toggle]);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#0A2A40' }} />; // a cor da abertura
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
