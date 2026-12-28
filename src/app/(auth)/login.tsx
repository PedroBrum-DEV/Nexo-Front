import { useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { color } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { isLogin, maskLogin } from '../../lib/validators';
import { Logo } from '../../components/Logo';
import AuthFrame from '../../components/AuthFrame';
import AuthTabs from '../../components/AuthTabs';
import { useLayout } from '../../lib/layout';
import { Button, ErrorText, haptic, LinkButton, PasswordField, Reveal, T, TextField, type InputRef } from '../../components/ui';
import { Screen } from '../../components/Screen';

export default function Login() {
  useTheme(); // a página se redesenha ao trocar o tema (parte do visual é montada aqui)
  const { login } = useAuth();
  const { wide } = useLayout();
  const { msg } = useLocalSearchParams<{ msg?: string }>();
  const [doc, setDoc] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState<{ doc?: string; pw?: string }>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const docRef = useRef<InputRef>(null);
  const pwRef = useRef<InputRef>(null);

  const submit = async () => {
    const d = doc.trim();
    const x: { doc?: string; pw?: string } = {};
    if (!isLogin(d)) x.doc = 'Informe um CPF, CNPJ ou e-mail válido.';
    if (!pw) x.pw = 'Informe a senha.';
    setErrs(x); setErr('');
    if (x.doc || x.pw) { haptic.error(); (x.doc ? docRef : pwRef).current?.focus(); return; }
    setBusy(true);
    try { await login(d, pw); haptic.success(); } catch (e) { haptic.error(); setErr((e as Error).message); setBusy(false); }
  };

  return (
    <AuthFrame><Screen plain center width={440}>
      <AuthTabs on="login" />
      <View style={{ gap: 12, marginTop: 8 }}>
        <Reveal i={2}><T v="display" accessibilityRole="header">Entre na sua conta</T></Reveal>
        <Reveal i={3}><T c="muted">Use o CPF, o CNPJ ou o e-mail da sua conta.</T></Reveal>
      </View>
      <Reveal i={4} style={{ gap: 16 }}>
        {msg === 'excluida' && <View style={{ backgroundColor: color.successSoft, borderRadius: 12, padding: 12 }} accessibilityRole="alert"><T v="small" c="success" style={{ fontWeight: '600' }}>Sua conta foi excluída e os dados foram apagados.</T></View>}
        <ErrorText>{err}</ErrorText>
        <TextField
          ref={docRef} label="CPF, CNPJ ou e-mail" value={doc} onChangeText={(v) => setDoc(maskLogin(v))} error={errs.doc} placeholder="000.000.000-00 ou voce@empresa.com.br"
          autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="username" textContentType="username" returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} maxLength={120}
        />
        <PasswordField ref={pwRef} label="Senha" value={pw} onChangeText={setPw} error={errs.pw} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
        <View style={{ alignItems: 'flex-end', marginTop: -8 }}><LinkButton label="Esqueceu a senha?" onPress={() => router.push({ pathname: '/recuperar', params: {} })} /></View>
        <Button label={busy ? 'Entrando…' : 'Entrar'} onPress={submit} loading={busy} />
      </Reveal>
    </Screen></AuthFrame>
  );
}
