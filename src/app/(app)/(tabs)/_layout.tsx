import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Tabs, router } from 'expo-router';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../../lib/store';
import { useLayout } from '../../../lib/layout';
import { useTheme } from '../../../lib/ThemeContext';
import { color, font, TABBAR } from '../../../lib/theme';
import { useAuth } from '../../../lib/auth';
import { live } from '../../../lib/api';

type IconName = React.ComponentProps<typeof Feather>['name'];
// Aba ativa: o ícone fica dourado e ganha uma pílula de fundo que cresce (resposta ao toque, não enfeite).
function TabIcon({ name, c, focused }: { name: IconName; c: string; focused: boolean }) {
  const p = useSharedValue(focused ? 1 : 0);
  useEffect(() => { p.set(withTiming(focused ? 1 : 0, { duration: 260, easing: Easing.bezier(0.16, 1, 0.3, 1) })); }, [focused, p]);
  const pill = useAnimatedStyle(() => ({ opacity: p.get(), transform: [{ scaleX: 0.6 + 0.4 * p.get() }] }));
  return (
    <View style={{ width: 52, height: 30, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 15, backgroundColor: 'rgba(232,184,76,0.14)' }, pill]} />
      <Feather name={name} size={20} color={focused ? color.gold : c} />
    </View>
  );
}
const icon = (name: IconName) => ({ color: c, focused }: { color: unknown; focused: boolean }) => <TabIcon name={name} c={c as string} focused={focused} />;
const hidden = { tabBarItemStyle: { display: 'none' as const }, tabBarButton: () => null };

// Celular: cinco atalhos do dia a dia (dinheiro, prospecção, agenda e a IA). Conta, Registros e Relatórios abrem pelo topo e pelo Início.
export default function TabsLayout() {
  const { requests } = useApp();
  const { user } = useAuth();
  const open = requests.filter((r) => r.status === 'open').length;
  const { bottom } = useSafeAreaInsets();
  const { wide } = useLayout();
  useTheme(); // redesenha ao trocar o tema
  const radar = !live || !!user?.features?.radar;
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: color.onNavy, tabBarInactiveTintColor: color.onNavyMuted,
      tabBarStyle: wide ? { display: 'none' } : { backgroundColor: color.navy, borderTopColor: 'rgba(255,255,255,0.06)', elevation: 0, shadowOpacity: 0, height: TABBAR + 12 + bottom, paddingTop: 8, paddingBottom: bottom + 6 },
      tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontFamily: font.semibold, marginTop: 2 }, sceneStyle: { backgroundColor: color.page },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="vendas" options={radar ? { title: 'Vendas', tabBarIcon: icon('dollar-sign') } : { title: 'Vendas', ...hidden }} />
      <Tabs.Screen name="radar-atalho" options={radar ? { title: 'Radar', tabBarIcon: icon('target') } : { title: 'Radar', ...hidden }} listeners={{ tabPress: (e) => { e.preventDefault(); router.push('/radar'); } }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="agentes" options={{ title: 'IA', tabBarIcon: icon('cpu') }} />
      <Tabs.Screen name="registros" options={{ title: 'Registros', ...hidden, tabBarBadge: open > 0 ? open : undefined }} />
      <Tabs.Screen name="relatorios" options={{ title: 'Relatórios', ...hidden }} />
      <Tabs.Screen name="conta" options={{ title: 'Conta', ...hidden }} />
    </Tabs>
  );
}
