import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { live } from '../../../lib/api';
import { useLayout } from '../../../lib/layout';
import { openChat } from '../../../lib/nav';
import { useTheme } from '../../../lib/ThemeContext';
import { color } from '../../../lib/theme';
import { Empty, T } from '../../../components/ui';
import { Screen } from '../../../components/Screen';
import IrisChat from '../../../components/IrisChat';
import IrisList from '../../../components/IrisList';

/** Computador: lista à esquerda e conversa à direita. Celular: só a lista; a conversa abre em tela cheia. */
export default function Iris() {
  useTheme();
  const { wide } = useLayout();
  const { empresa, doc, titulo } = useLocalSearchParams<{ empresa?: string; doc?: string; titulo?: string }>();
  const [stamp, setStamp] = useState(0);
  const changed = useCallback(() => setStamp((n) => n + 1), []);
  const taken = useCallback(() => router.setParams({ doc: undefined, titulo: undefined }), []); // anexado uma vez só
  // link direto para uma conversa, aberto no celular
  const jump = live && !wide && (!!empresa || !!doc);
  useEffect(() => { if (jump) { router.setParams({ empresa: undefined, doc: undefined, titulo: undefined }); openChat(empresa || 'geral', doc ? { id: doc, title: titulo || 'Documento' } : null, false); } }, [jump, empresa, doc, titulo]);

  if (!live) return <Screen tabbed title="Íris" width={820}><Empty title="A Íris trabalha com o servidor" text="Ligue o app à API (EXPO_PUBLIC_API_URL) para conversar com ela." /></Screen>;
  const active = empresa || 'geral';
  const list = <IrisList active={wide ? active : null} stamp={stamp} onOpen={(id) => openChat(id, null, wide)} onUse={(d) => openChat(active, d, wide)} />;
  if (!wide) return <Screen tabbed title="Íris">{list}</Screen>;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: color.page }}>
      <View style={{ width: 340, backgroundColor: color.bg, borderRightWidth: 1, borderRightColor: color.line }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 18, gap: 14 }}><T v="display" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32 }}>Conversas</T>{list}</ScrollView>
      </View>
      <IrisChat key={active} company={active === 'geral' ? null : active} doc={doc ? { id: doc, title: titulo || 'Documento' } : null} onDocTaken={taken} onChange={changed} />
    </View>
  );
}
