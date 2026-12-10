import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import { router, usePathname } from 'expo-router';
import { useAuth } from '../lib/auth';
import { live } from '../lib/api';
import { useApp } from '../lib/store';
import { useNotifs } from '../lib/notifs';
import { color, radius, themed } from '../lib/theme';
import { Logo } from './Logo';
import { Icon, T, Tap } from './ui';
import UserAvatar from './UserAvatar';
import ThemeToggle from './ThemeToggle';
import { MOD_KEY, usePalette } from './CommandPalette';
import { useTheme } from '../lib/ThemeContext';

type IconName = React.ComponentProps<typeof Icon>['name'];
type Item = { label: string; path: string; icon: IconName; match: (p: string) => boolean; group: string; radar?: boolean };
// Agrupado pelo que o dono faz: o dinheiro primeiro, depois a IA, depois a conta.
const ITEMS: Item[] = [
  { group: 'Negócios', label: 'Início', path: '/', icon: 'home', match: (p) => p === '/' || p.startsWith('/detalhes') },
  { group: 'Negócios', label: 'Vendas', path: '/vendas', icon: 'dollar-sign', match: (p) => p.startsWith('/vendas'), radar: true },
  { group: 'Negócios', label: 'Radar', path: '/radar', icon: 'target', match: (p) => p.startsWith('/radar'), radar: true },
  { group: 'Negócios', label: 'Agenda', path: '/agenda', icon: 'calendar', match: (p) => p.startsWith('/agenda') },
  { group: 'Inteligência artificial', label: 'Agentes', path: '/agentes', icon: 'cpu', match: (p) => p.startsWith('/agente') },
  { group: 'Inteligência artificial', label: 'Avisos', path: '/avisos', icon: 'bell', match: (p) => p.startsWith('/avisos') },
  { group: 'Inteligência artificial', label: 'Registros', path: '/registros', icon: 'list', match: (p) => p.startsWith('/registros') },
  { group: 'Inteligência artificial', label: 'Relatórios', path: '/relatorios', icon: 'bar-chart-2', match: (p) => p.startsWith('/relatorios') },
];
const ROW = 42, GAP = 2, HEAD = 34;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);

// Menu lateral do computador: azul-noite, grupos por assunto, o destaque dourado desliza até o item ativo.
export default function Sidebar() {
  useTheme(); // redesenha ao trocar o tema
  const pathname = usePathname();
  const palette = usePalette();
  const { requests } = useApp();
  const { user, logout } = useAuth();
  const open = requests.filter((r) => r.status === 'open').length;
  const { unread } = useNotifs();
  const shown = user?.type === 'cnpj' ? user.company || user.name : user?.name || '';
  // com a API, Radar e Vendas só aparecem para as contas liberadas no servidor (RADAR_ACCOUNTS)
  const items = ITEMS.filter((it) => !it.radar || !live || !!user?.features?.radar);
  // posição de cada item (os títulos dos grupos ocupam espaço)
  const tops: number[] = [];
  let yy = 0, last = '';
  items.forEach((it) => { if (it.group !== last) { yy += HEAD; last = it.group; } tops.push(yy); yy += ROW + GAP; });
  const onConta = pathname.startsWith('/conta') || pathname.startsWith('/privacidade') || pathname.startsWith('/sessoes');
  const idx = items.findIndex((it) => it.match(pathname));
  const y = useSharedValue(tops[Math.max(idx, 0)] ?? 0);
  const vis = useSharedValue(idx >= 0 ? 1 : 0);
  useEffect(() => {
    if (idx >= 0) y.set(withTiming(tops[idx]!, { duration: 460, easing: OUT }));
    vis.set(withTiming(idx >= 0 ? 1 : 0, { duration: 220 }));
  }, [idx, y, vis]); // eslint-disable-line react-hooks/exhaustive-deps
  const hl = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }], opacity: vis.get() }));
  let prev = '';
  return (
    <View style={s.side}>
      <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" accessibilityLabel="Nexo, início" style={s.brand}>
        <Logo size={32} animate inverse />
      </Pressable>
      <Pressable onPress={palette.show} accessibilityRole="search" accessibilityLabel={`Buscar. Atalho: ${MOD_KEY} K`} style={(st) => [s.search, (st as { hovered?: boolean }).hovered ? { borderColor: color.borderHover } : null]}>
        <Icon name="search" size={16} c="onNavyMuted" />
        <T v="small" c="onNavyMuted" style={{ flex: 1 }}>Buscar…</T>
        <View style={s.kbd}><T v="caption" c="onNavyMuted">{MOD_KEY} K</T></View>
      </Pressable>
      <View accessibilityRole="navigation" accessibilityLabel="Menu principal">
        <Animated.View style={[s.hl, hl]} pointerEvents="none" importantForAccessibility="no-hide-descendants" aria-hidden><View style={s.bar} /></Animated.View>
        {items.map((it, i) => {
          const on = i === idx;
          const head = it.group !== prev ? it.group : null;
          prev = it.group;
          return (
            <View key={it.path}>
              {head && <View style={{ height: HEAD, justifyContent: 'flex-end', paddingHorizontal: 14, paddingBottom: 8 }}><T v="caption" c="onNavyMuted" style={{ opacity: 0.8 }}>{head}</T></View>}
              <Pressable onPress={() => router.navigate(it.path as never)} accessibilityRole="link" accessibilityState={{ selected: on }} accessibilityLabel={it.label} {...({ 'aria-current': on ? 'page' : undefined } as object)}
                style={(st) => [s.item, { marginBottom: GAP }, !on && (st as { hovered?: boolean }).hovered ? { backgroundColor: 'rgba(255,255,255,0.04)' } : null]}>
                <Icon name={it.icon} size={18} c={on ? 'gold' : 'onNavyMuted'} />
                <T v="label" c={on ? 'onNavy' : 'onNavyMuted'} style={{ flex: 1, fontSize: 14.5 }}>{it.label}</T>
                {it.path === '/registros' && open > 0 && <View style={s.badge}><T v="caption" c="onPrimary" num>{open}</T></View>}
                {it.path === '/avisos' && unread > 0 && <View style={s.badge} accessibilityLabel={`${unread} não lidos`}><T v="caption" c="onPrimary" num>{unread > 99 ? '99+' : unread}</T></View>}
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={s.acct}>
        <Pressable onPress={() => router.navigate('/conta')} accessibilityRole="link" accessibilityLabel="Minha conta" style={(st) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0, borderRadius: 12, padding: 6, marginLeft: -6 }, onConta || (st as { hovered?: boolean }).hovered ? { backgroundColor: 'rgba(255,255,255,0.05)' } : null]}>
          <UserAvatar size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T v="label" c="onNavy" numberOfLines={1}>{shown}</T>
            <T v="caption" c="onNavyMuted">Minha conta</T>
          </View>
        </Pressable>
        <ThemeToggle onNavy />
        <Tap onPress={logout} accessibilityRole="button" accessibilityLabel="Sair da conta" style={s.out} scale={0.9}><Icon name="log-out" size={18} c="onNavyMuted" /></Tap>
      </View>
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  side: { width: 248, paddingHorizontal: 14, paddingVertical: 22, gap: 22, backgroundColor: color.navy, borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.05)' },
  search: { minHeight: 40, borderRadius: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  kbd: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  brand: { paddingHorizontal: 8, minHeight: 40, justifyContent: 'center' },
  hl: { position: 'absolute', left: 0, right: 0, top: 0, height: ROW, borderRadius: 11, backgroundColor: color.navySoft, overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, top: 11, bottom: 11, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: color.gold },
  item: { height: ROW, borderRadius: 11, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { minWidth: 20, height: 20, borderRadius: radius.pill, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  acct: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)' },
  out: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
}));
