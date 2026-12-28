import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/ThemeContext';
import { validateQuick, type QuickForm } from '../lib/validators';
import { Button, Check, ErrorText, haptic, LinkButton, PasswordField, T, TextField, type InputRef } from './ui';

const KEYS = ['name', 'email', 'password'] as const;

// Cadastro rápido: nome, e-mail e senha. O CPF ou CNPJ só é pedido na hora de contratar.
export default function QuickSignup({ onDocument }: { onDocument: () => void }) {
  useTheme();
  const { registerEmail } = useAuth();
  const [f, setF] = useState<QuickForm>({ name: '', email: '', password: '', adult: false });
  const [errs, setErrs] = useState<ReturnType<typeof validateQuick>>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const refs = useRef<Partial<Record<(typeof KEYS)[number], InputRef | null>>>({});
  const set = <K extends keyof QuickForm>(k: K) => (v: QuickForm[K]) => setF((x) => ({ ...x, [k]: v })); // o aviso de erro só some no próximo envio: se sumisse durante o toque, a tela pularia

  const submit = async () => {
    const e = validateQuick(f);
    setErrs(e); setErr('');
    if (Object.keys(e).length) { haptic.error(); const first = KEYS.find((k) => e[k]); if (first) refs.current[first]?.focus(); return; }
    setBusy(true);
    try { await registerEmail(f); haptic.success(); } catch (x) { haptic.error(); setErr((x as Error).message); setBusy(false); }
  };

  return (
    <View style={{ gap: 16 }}>
      <T c="muted">Comece só com o e-mail. CPF ou CNPJ, só na hora de contratar.</T>
      <ErrorText>{err}</ErrorText>
      <TextField ref={(el) => { refs.current.name = el; }} label="Seu nome" value={f.name} onChangeText={set('name')} error={errs.name} maxLength={80} autoComplete="name" textContentType="name" autoCapitalize="words" returnKeyType="next" onSubmitEditing={() => refs.current.email?.focus()} />
      <TextField ref={(el) => { refs.current.email = el; }} label="E-mail" value={f.email} onChangeText={set('email')} error={errs.email} placeholder="voce@empresa.com.br" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="email" textContentType="emailAddress" maxLength={120} returnKeyType="next" onSubmitEditing={() => refs.current.password?.focus()} />
      <PasswordField ref={(el) => { refs.current.password = el; }} label="Criar senha" value={f.password} onChangeText={set('password')} error={errs.password} hint="8 ou mais caracteres, com letras e números." autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={submit} />
      <View><Check checked={f.adult} onChange={set('adult')} label="Tenho 18 anos ou mais" />{errs.adult ? <T v="small" c="danger" role="alert">{errs.adult}</T> : null}</View>
      <Button label={busy ? 'Criando…' : 'Criar conta'} onPress={submit} loading={busy} />
      <View style={{ alignItems: 'center' }}><LinkButton label="Prefiro usar CPF ou CNPJ" onPress={onDocument} /></View>
    </View>
  );
}
