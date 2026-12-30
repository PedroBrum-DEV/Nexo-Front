import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { router, usePathname } from 'expo-router';
import { useAuth } from '../lib/auth';
import { useLayout } from '../lib/layout';
import { usePlan } from '../lib/plan';
import { color, font, radius, themed } from '../lib/theme';
import { useTheme } from '../lib/ThemeContext';
import { MOD_KEY, usePalette } from './CommandPalette';
import { Logo } from './Logo';
import ThemeToggle from './ThemeToggle';
import { PlanChip, showChip } from './PlanParts';
import { Icon, T, Tap } from './ui';
import UserAvatar from './UserAvatar';

const ITEMS: { label: string; path: string; icon: React.ComponentProps<typeof Icon>['name'] }[] = [
  { label: 'Radar', path: '/radar', icon: 'target' }, { label: 'Íris', path: '/iris', icon: 'iris' }, { label: 'Agenda', path: '/agenda', icon: 'calendar' },
];
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const TOPBAR = 80;

/** Barra do computador: marca, as três áreas no centro e a conta à direita. A pílula desliza até a área aberta. */
export default function TopBar() {
  useTheme(); // redesenha ao trocar o tema
  const pathname = usePathname();
  const palette = usePalette();
  const { width } = useLayout();
  const { user, logout } = useAuth();
  const shown = user?.type === 'cnpj' ? user.company || user.name : user?.name || '';
  const onConta = ['/conta', '/plano', '/privacidade', '/sessoes'].some((p) => pathname.startsWith(p));
  const idx = ITEMS.findIndex((it) => pathname.startsWith(it.path) || (it.path === '/iris' && pathname.startsWith('/conversa')));
  const [boxes, setBoxes] = useState<Record<number, number>>({});
  const x = useSharedValue(0), w = useSharedValue(0), vis = useSharedValue(0);
  const placed = useRef(false);
  const own = boxes[idx] ?? 0, before = ITEMS.slice(0, Math.max(0, idx)).reduce((n, _, i) => n + (boxes[i] ?? 0), 5); // a posição vem da soma das larguras: mudar só de lugar não avisa
  useEffect(() => {
    if (!own) { vis.set(withTiming(0, { duration: 200 })); return; }
    const go = (v: number) => (placed.current ? withTiming(v, { duration: 460, easing: OUT }) : v);
    x.set(go(before)); w.set(go(own)); vis.set(withTiming(1, { duration: 220 })); placed.current = true;
  }, [own, before, x, w, vis]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }], width: w.get(), opacity: vis.get() }));
  const chip = showChip(usePlan().plan), slim = width < (chip ? 1360 : 1120);
  const side = width < 1120 ? { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' as const } : { flex: 1 }; // apertado: cada lado ocupa só o que precisa, sem encostar no menu
  const icon = slim || (chip && width < 1660); // com o atalho do plano, a busca vira só o ícone
  return (
    <View style={s.bar}>
      <View style={[side, { alignItems: 'flex-start' }]}>
        <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" accessibilityLabel="Nexo, início"><Logo size={32} animate /></Pressable>
      </View>
      <View accessibilityRole="navigation" accessibilityLabel="Menu principal" style={s.nav}>
        <Animated.View style={[s.pill, pill]} pointerEvents="none" aria-hidden />
        {ITEMS.map((it, i) => {
          const on = i === idx;
          return (
            <Pressable key={it.path} onLayout={(e) => { const lw = e.nativeEvent.layout.width; setBoxes((o) => (o[i] === lw ? o : { ...o, [i]: lw })); }} onPress={() => router.navigate(it.path as never)} accessibilityRole="link" accessibilityState={{ selected: on }} accessibilityLabel={it.label} {...({ 'aria-current': on ? 'page' : undefined } as object)} style={s.item}>
              <Icon name={it.icon} size={it.icon === 'iris' ? 20 : 17} c={on ? 'onPrimary' : 'muted'} />
              <T c={on ? 'onPrimary' : 'muted'} style={{ fontFamily: font.medium, fontSize: 15, lineHeight: 20 }}>{it.label}</T>
            </Pressable>
          );
        })}
      </View>
      <View style={[side, { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }]}>
        <PlanChip tiny={width < 1240} />
        <Pressable onPress={palette.show} accessibilityRole="search" accessibilityLabel={`Buscar. Atalho: ${MOD_KEY} K`} style={(st) => [s.search, icon && { width: 44, paddingHorizontal: 0, justifyContent: 'center' }, (st as { hovered?: boolean }).hovered ? { borderColor: color.borderHover } : null]}>
          <Icon name="search" size={16} c="muted" />
          {icon ? null : <><T v="small" c="muted" style={{ flex: 1 }}>Buscar…</T><T v="caption" c="muted">{MOD_KEY} K</T></>}
        </Pressable>
        <ThemeToggle />
        <Pressable onPress={() => router.navigate('/conta')} accessibilityRole="link" accessibilityLabel="Minha conta" style={(st) => [s.acct, onConta || (st as { hovered?: boolean }).hovered ? { backgroundColor: color.bg } : null]}>
          <UserAvatar size={36} />{slim ? null : <T v="label" numberOfLines={1} style={{ maxWidth: 130 }}>{shown}</T>}
        </Pressable>
        <Tap onPress={logout} accessibilityRole="button" accessibilityLabel="Sair da conta" style={s.out} scale={0.9}><Icon name="log-out" size={18} c="muted" /></Tap>
      </View>
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  bar: { height: TOPBAR, paddingHorizontal: 32, flexDirection: 'row', alignItems: 'center', gap: 20, backgroundColor: color.page },
  nav: { flexDirection: 'row', backgroundColor: color.bg, borderRadius: radius.pill, padding: 5 },
  pill: { position: 'absolute', left: 0, top: 5, bottom: 5, borderRadius: radius.pill, backgroundColor: color.primary },
  item: { height: 42, borderRadius: radius.pill, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 9 },
  search: { height: 44, width: 190, borderRadius: radius.pill, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.bg, borderWidth: 1, borderColor: color.bg },
  acct: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0, borderRadius: radius.pill, padding: 4, paddingRight: 12 },
  out: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
}));
