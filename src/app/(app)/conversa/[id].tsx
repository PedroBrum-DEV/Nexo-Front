import { Redirect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { live } from '../../../lib/api';
import { useLayout } from '../../../lib/layout';
import { leave } from '../../../lib/nav';
import { useTheme } from '../../../lib/ThemeContext';
import IrisChat from '../../../components/IrisChat';

/** Celular: a conversa em tela cheia. "geral" = sem empresa. No computador ela aparece ao lado da lista. */
export default function Conversa() {
  const { scheme } = useTheme();
  const { wide } = useLayout();
  const { id = 'geral', doc, titulo } = useLocalSearchParams<{ id: string; doc?: string; titulo?: string }>();
  if (wide || !live) return <Redirect href={{ pathname: '/iris', params: { empresa: id, ...(doc ? { doc, titulo } : {}) } }} />;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <IrisChat key={id} company={id === 'geral' ? null : id} doc={doc ? { id: doc, title: titulo || 'Documento' } : null} onBack={() => leave('/iris')} />
    </>
  );
}
