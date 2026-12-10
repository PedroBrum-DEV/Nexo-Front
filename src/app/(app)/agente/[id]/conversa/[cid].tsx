import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../../../../lib/store';
import { useTheme } from '../../../../../lib/ThemeContext';
import { live, remote } from '../../../../../lib/api';
import { conversations } from '../../../../../lib/data';
import { fmtPhone } from '../../../../../lib/format';
import { color } from '../../../../../lib/theme';
import { Button, Card, Empty, ErrorState, ErrorText, Pill, Skeleton, T, TextField } from '../../../../../components/ui';
import { Screen } from '../../../../../components/Screen';
import { leave } from '../../../../../lib/nav';

// Mensagem na tela: c = cliente, s = agente (IA), h = pessoa da equipe.
type M = { t: string; w: 'c' | 's' | 'h'; text: string; note?: string[] };
type Conv = { id: string; name: string; contact?: string; channel?: string; handoff: boolean; awaiting: boolean; day: string; msgs: M[] };
const hm = (at: number) => new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// Uma conversa do agente, com as ações da IA anotadas abaixo da mensagem. Com a API, dá para assumir e responder pelo WhatsApp.
export default function Conversa() {
  useTheme(); // a página se redesenha ao trocar o tema (parte do visual é montada aqui)
  const { id, cid } = useLocalSearchParams<{ id: string; cid: string }>();
  const { agents, say } = useApp();
  const a = agents.find((x) => x.id === id);
  const [c, setC] = useState<Conv | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const poll = useRef<ReturnType<typeof setInterval>>(undefined);

  const load = useCallback(async () => {
    if (!live) {
      const d = conversations.find((x) => x.id === cid && x.agent === id);
      setC(d ? { id: d.id, name: d.name, handoff: false, awaiting: false, day: d.day, msgs: d.msgs.map((m) => ({ t: m.t, w: m.w, text: m.text, note: m.note?.map(String) })) } : null);
      setLoaded(true); return;
    }
    try {
      const v = await remote.conversation(cid!);
      setC({ id: v.id, name: v.name, contact: v.contact, channel: v.channel, handoff: !!v.handoff, awaiting: !!v.awaitingHuman, day: v.day, msgs: (v.msgs as any[]).map((m) => ({ t: m.t ?? hm(m.at), w: m.w, text: m.text, note: m.note })) });
      setError('');
    } catch (e) { setError((e as Error).message); }
    setLoaded(true);
  }, [cid, id]);
  useEffect(() => { load(); }, [load]);
  // mensagens novas do cliente aparecem sozinhas (a cada 5 s com a tela aberta)
  useFocusEffect(useCallback(() => {
    if (!live) return;
    poll.current = setInterval(load, 5000);
    return () => clearInterval(poll.current);
  }, [load]));

  if (!loaded) return <Screen back onBack={leave} width={720} title="Conversa"><Card style={{ gap: 12 }}><Skeleton h={18} w="40%" /><Skeleton h={14} w="80%" /><Skeleton h={14} w="65%" /></Card></Screen>;
  if (error && !c) return <Screen back onBack={leave} width={720} title="Conversa"><ErrorState text={error} onRetry={load} /></Screen>;
  if (!c) return <Screen back onBack={leave}><Empty title="Conversa não encontrada" text="Ela pode ter sido removida." /></Screen>;

  const first = c.name.split(' ')[0]!;
  const agentName = a?.name ?? 'Agente';
  const whats = c.channel === 'whatsapp';
  const takeOver = async (on: boolean) => {
    setBusy(true); setErr('');
    try { await remote.handoff(c.id, on); await load(); say(on ? `Você assumiu a conversa. ${agentName} não responde mais aqui até você devolver.` : `Conversa devolvida para ${agentName}.`); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const send = async () => {
    const t = reply.trim();
    if (!t || busy) return;
    setBusy(true); setErr('');
    try { await remote.reply(c.id, t); setReply(''); await load(); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  return (
    <Screen back onBack={leave} width={720} title={c.name}>
      <Card style={{ gap: 24 }}>
        <View style={{ gap: 6, marginTop: -12 }}>
          <T c="muted" num>{whats ? 'WhatsApp' : c.channel === 'teste' ? 'Teste no painel' : 'WhatsApp'}{c.contact && c.contact !== 'teste' ? ` · ${fmtPhone(c.contact)}` : ''} · {c.msgs.length} {c.msgs.length === 1 ? 'mensagem' : 'mensagens'}</T>
          {c.awaiting ? <Pill tone="red">Cliente esperando resposta da equipe</Pill> : c.handoff ? <Pill tone="gold">Com a equipe: {agentName} está pausado nesta conversa</Pill> : null}
        </View>
        <View style={{ gap: 14 }} accessibilityLiveRegion="polite">
          {c.msgs.map((m, i) => {
            const mine = m.w !== 'c';
            const who = m.w === 'c' ? first : m.w === 'h' ? 'Equipe' : `${agentName} · IA`;
            return (
              <View key={i} style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 6 }} accessible accessibilityLabel={`${who}, ${m.t}: ${m.text}${m.note ? `. ${m.note[0]}: ${m.note[1]}` : ''}`}>
                <T v="caption" c="muted" num>{who} · {m.t}</T>
                <View style={{ maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: m.w === 'c' ? color.subtle : m.w === 'h' ? color.goldSoft : color.soft }}><T selectable>{m.text}</T></View>
                {m.note && <Pill tone={m.note[2] ? 'gold' : 'mute'}>{`${m.note[0]} · ${m.note[1]}`}</Pill>}
              </View>
            );
          })}
        </View>
        {live && whats ? (
          <View style={{ gap: 12 }}>
            <ErrorText>{err}</ErrorText>
            {c.handoff ? (
              <>
                <TextField label={`Responder ${first} pelo WhatsApp`} value={reply} onChangeText={setReply} multiline maxLength={2000} style={{ minHeight: 90 }} placeholder="Escreva a sua resposta…" hint={reply.length > 1800 ? `${reply.length} de 2000 caracteres` : undefined} />
                <Button label={busy ? 'Enviando…' : 'Enviar'} icon="send" disabled={!reply.trim()} loading={busy} onPress={send} />
                <Button label={`Devolver para ${agentName}`} variant="secondary" disabled={busy} onPress={() => takeOver(false)} />
              </>
            ) : (
              <>
                <T v="small" c="muted">Para responder você mesmo, assuma a conversa: {agentName} para de responder aqui até você devolver.</T>
                <Button label="Assumir a conversa" icon="user-check" loading={busy} onPress={() => takeOver(true)} />
              </>
            )}
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <T v="small" c="muted">{live ? 'Conversa de teste do painel.' : 'Somente leitura nesta demonstração. A IA conduz a conversa sozinha: para mudar como ela responde, ajuste as instruções do agente.'}</T>
            {a && <Button label="Abrir as configurações" variant="secondary" onPress={() => router.replace({ pathname: '/agente/[id]', params: { id: a.id, tab: 'config' } })} />}
          </View>
        )}
      </Card>
    </Screen>
  );
}
