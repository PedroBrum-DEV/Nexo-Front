import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/ThemeContext';
import { color } from '../lib/theme';
import { IrisAvatar } from '../components/IrisMark';
import { Button, T } from '../components/ui';

/** Volta da página de permissão do Google: confirma no servidor e segue para a agenda. */
export default function Google() {
  useTheme();
  const { user } = useAuth();
  const { code, state, error } = useLocalSearchParams<{ code?: string; state?: string; error?: string }>();
  const [err, setErr] = useState('');
  const once = useRef(false); // o código só vale uma vez
  useEffect(() => {
    if (once.current || !user || !live) return;
    once.current = true;
    if (error || !code || !state) { router.replace('/agenda'); return; } // desistiu na tela do Google
    remote.googleFinish(code, state).then(() => router.replace('/agenda')).catch((e: Error) => setErr(e.message));
  }, [user, code, state, error]);
  if (!user || !live) return <Redirect href="/login" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 28, backgroundColor: color.page }}>
      <IrisAvatar size={72} working={!err} />
      <View accessibilityLiveRegion="polite" style={{ gap: 6, maxWidth: 400 }}>
        <T v="title" style={{ textAlign: 'center' }}>{err ? 'O Google não foi conectado' : 'Conectando seu Google Agenda'}</T>
        <T c="muted" style={{ textAlign: 'center' }}>{err || 'Leva só alguns segundos.'}</T>
      </View>
      {err ? <Button label="Voltar para a agenda" full={false} onPress={() => router.replace('/agenda')} /> : null}
    </View>
  );
}
