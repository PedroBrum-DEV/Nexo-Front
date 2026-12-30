import { useEffect } from 'react';
import { Redirect, Stack, usePathname } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { refreshCalendar } from '../../lib/sync';
import { useLayout } from '../../lib/layout';
import { useTheme } from '../../lib/ThemeContext';
import { AppProvider, useApp } from '../../lib/store';
import { PlanProvider } from '../../lib/plan';
import { color, TABBAR } from '../../lib/theme';
import TopBar from '../../components/TopBar';
import { PaletteProvider } from '../../components/CommandPalette';
import { Toast } from '../../components/ui';

// Computador (>= 900 px): barra no topo + conteúdo. Celular: pilha de telas com a barra de abas embaixo.
function Shell() {
  const { toast, dismiss } = useApp();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  useEffect(() => { if (user?.document) refreshCalendar(user.document, false); }, [user?.document]); // reuniões mudadas em outro aparelho
  const { wide } = useLayout();
  const pathname = usePathname(); // na Íris, o aviso fica acima do campo de texto
  useTheme(); // redesenha ao trocar o tema
  return (
    <PaletteProvider>
    <View style={{ flex: 1, backgroundColor: color.page }}>
      {wide && <TopBar />}
      <View style={{ flex: 1, minHeight: 0 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page } }} />
        <Toast toast={toast} onDismiss={dismiss} bottom={(wide ? 24 : insets.bottom + TABBAR + 34) + (pathname === '/iris' || pathname.startsWith('/conversa') ? 72 : 0)} />
      </View>
    </View>
    </PaletteProvider>
  );
}

export default function AppLayout() {
  const { user } = useAuth();
  const pathname = usePathname();
  // na web, quem abre o endereço principal sem conta vê a página de vendas; links internos e o app levam ao login
  if (!user) return <Redirect href={Platform.OS === 'web' && pathname === '/' ? '/inicio' : '/login'} />;
  return <AppProvider><PlanProvider><Shell /></PlanProvider></AppProvider>;
}
