import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../../../lib/layout';
import { useTheme } from '../../../lib/ThemeContext';
import { color, font, getScheme, TABBAR } from '../../../lib/theme';
import { Icon } from '../../../components/ui';

type IconName = React.ComponentProps<typeof Icon>['name'];
// Aba ativa: o ícone fica azul e ganha uma pílula de fundo que cresce (resposta ao toque, não enfeite).
function TabIcon({ name, c, focused }: { name: IconName; c: string; focused: boolean }) {
  const p = useSharedValue(focused ? 1 : 0);
  useEffect(() => { p.set(withTiming(focused ? 1 : 0, { duration: 260, easing: Easing.bezier(0.16, 1, 0.3, 1) })); }, [focused, p]);
  const pill = useAnimatedStyle(() => ({ opacity: p.get(), transform: [{ scaleX: 0.6 + 0.4 * p.get() }] }));
  return (
    <View style={{ width: 56, height: 30, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 15, backgroundColor: color.primary }, pill]} />
      <Icon name={name} size={name === 'iris' ? 23 : 20} tint={focused ? color.onPrimary : c} />
    </View>
  );
}
const icon = (name: IconName) => ({ color: c, focused }: { color: unknown; focused: boolean }) => <TabIcon name={name} c={c as string} focused={focused} />;
const hidden = { tabBarItemStyle: { display: 'none' as const }, tabBarButton: () => null };

// Só o que o Nexo faz: achar empresas (Radar), estudar e escrever (Íris) e organizar as reuniões (Agenda). A conta abre pela foto no topo.
export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const { wide } = useLayout();
  useTheme(); // redesenha ao trocar o tema
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: color.primary, tabBarInactiveTintColor: color.muted,
      tabBarStyle: wide ? { display: 'none' } : { position: 'absolute', left: 16, right: 16, bottom: Math.max(bottom, 12), height: TABBAR, paddingTop: 5, paddingBottom: 7, borderRadius: TABBAR / 2, borderTopWidth: 0, elevation: 10, shadowColor: '#0A2A40', shadowOpacity: 0.2, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, backgroundColor: Platform.OS !== 'web' ? color.bg : getScheme() === 'dark' ? 'rgba(20,32,58,0.86)' : 'rgba(255,255,255,0.86)', ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(18px) saturate(1.4)' } as object) : null) },
      tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontFamily: font.semibold, marginTop: 1 }, sceneStyle: { backgroundColor: color.page },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Nexo', ...hidden }} />
      <Tabs.Screen name="radar" options={{ title: 'Radar', tabBarIcon: icon('target') }} />
      <Tabs.Screen name="iris" options={{ title: 'Íris', tabBarIcon: icon('iris') }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="conta" options={{ title: 'Conta', ...hidden }} />
    </Tabs>
  );
}
