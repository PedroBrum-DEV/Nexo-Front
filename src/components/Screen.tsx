import { useCallback, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../lib/layout';
import { color, space, TABBAR, themed } from '../lib/theme';
import { useTheme } from '../lib/ThemeContext';
import UserAvatar from './UserAvatar';
import { Icon, T, Tap } from './ui';

// Celular: título grande, a ação da tela e a conta numa linha só; nas telas internas, voltar e título.
function MobileBar({ back, onBack, title, right }: { back?: boolean; onBack?: () => void; title?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: color.page, paddingTop: insets.top + 8, paddingBottom: 6, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58 + insets.top }}>
      {back ? (
        <>
          <Tap accessibilityRole="button" accessibilityLabel="Voltar" onPress={onBack} style={{ width: 40, height: 40, marginLeft: -4, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: color.bg }} scale={0.9}><Icon name="chevron-left" size={22} /></Tap>
          <T v="title" numberOfLines={1} accessibilityRole="header" style={{ flex: 1, fontSize: 18 }}>{title}</T>
          {right}
        </>
      ) : (
        <>
          <T v="display" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
          {right ? <View>{right}</View> : null}
          <Tap accessibilityRole="button" accessibilityLabel="Minha conta" onPress={() => router.navigate('/conta')} scale={0.92} hitSlop={8}><UserAvatar size={36} /></Tap>
        </>
      )}
    </View>
  );
}

export function Screen({ title, right, children, footer, back, scroll = true, onBack, tabbed, width = 1080, center, plain, chat }: {
  title?: string; right?: ReactNode; children: ReactNode; footer?: ReactNode; back?: boolean; scroll?: boolean; onBack?: () => void; tabbed?: boolean;
  width?: number; center?: boolean; plain?: boolean; chat?: boolean; // chat: rola até o fim quando chega mensagem e mantém o campo acima do teclado; width: largura máxima no computador; center: centraliza na vertical (login); plain: fundo branco (login)
}) {
  const insets = useSafeAreaInsets();
  const { wide, pad } = useLayout();
  const { scheme } = useTheme(); // ao trocar o tema o conteúdo se redesenha com as cores novas
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [replay, setReplay] = useState(0);
  useFocusEffect(useCallback(() => { if (tabbed) setReplay((x) => x + 1); }, [tabbed])); // abas: a entrada toca de novo a cada visita
  const bg = plain ? color.bg : color.page;
  const bar = !wide && !plain && (tabbed || back); // celular: barra no topo
  const inBar = bar; // título e ação dentro da barra
  const col = { width: '100%', maxWidth: width, alignSelf: 'center', gap: wide ? space.xl : space.md } as const;
  const body = (
    <>
      {back && wide && <Tap accessibilityRole="button" accessibilityLabel="Voltar" onPress={onBack} style={s.back} scale={0.92}><Icon name="chevron-left" size={26} /></Tap>}
      {inBar ? null : (title || right) ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}>
          {title ? <T v="display" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T> : <View />}
          {right}
        </View>
      ) : null}
      {children}
    </>
  );
  return (
    <KeyboardAvoidingView enabled={!!chat} behavior="padding" style={{ flex: 1, backgroundColor: bg, paddingTop: bar || plain ? 0 : insets.top }}>
      {bar && <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />}
      {bar && <MobileBar back={back} onBack={onBack} title={title} right={right} />}
      {scroll ? (
        <ScrollView ref={list} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={!chat} onContentSizeChange={chat ? () => list.current?.scrollToEnd({ animated: false }) : undefined}
          contentContainerStyle={{ flexGrow: 1, justifyContent: center && wide ? 'center' : 'flex-start', padding: pad, paddingTop: bar ? 10 : back ? 4 : wide ? 28 : 12, paddingBottom: (footer ? 24 : tabbed && !wide ? Math.max(insets.bottom, 12) + TABBAR + 22 : insets.bottom + 24) + (wide ? 24 : 0) }}>
          <View key={replay} style={col}>{body}</View>
        </ScrollView>
      ) : <View style={{ flex: 1, padding: pad }}><View style={col}>{body}</View></View>}
      {footer && (
        <View style={[s.footer, { paddingBottom: tabbed ? 12 : Math.max(insets.bottom, 12), paddingHorizontal: pad }]}>
          <View style={{ width: '100%', maxWidth: width, alignSelf: 'center', flexDirection: 'row', gap: 12 }}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const s = themed(() => StyleSheet.create({
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line, backgroundColor: color.bg },
}));
