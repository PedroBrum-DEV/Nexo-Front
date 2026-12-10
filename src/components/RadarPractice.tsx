import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { remote } from '../lib/api';
import { color } from '../lib/theme';
import type { Deal } from '../lib/radar';
import { Button, Card, Chip, Chips, ErrorText, SectionTitle, T, TextField } from './ui';

type Msg = { who: 'c' | 'a'; text: string; notes?: string[] };

const SAMPLES = ['Quanto custa?', 'Não preciso de site', 'Demoro pra responder no WhatsApp', 'Achei caro', 'Vou pensar', 'Já tenho Instagram', 'Quero o site', 'Pode ser no boleto?', 'Paguei'];

/**
 * Treino da negociação: você faz o papel da empresa e vê como a IA de vendas responde, com a sua tabela e a sua política.
 * Nada vai para o WhatsApp e as ofertas do treino não ficam na empresa.
 */
export default function RadarPractice({ id, name, ai }: { id: string; name: string; ai: 'claude' | 'groq' | 'regras' }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [deal, setDeal] = useState<Deal | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);

  // cada visita começa um treino novo (o servidor guarda o treino anterior por um tempo)
  useEffect(() => { remote.prospectPractice(id, { reset: true }).catch(() => {}); }, [id]);

  const send = async (t: string, receipt = false) => {
    const v = receipt ? '📎 Comprovante (foto)' : t.trim();
    if (!v || busy) return;
    setErr(''); setBusy(true); if (!receipt) setText('');
    setMsgs((l) => [...l, { who: 'c', text: v }]);
    try {
      const r = await remote.prospectPractice(id, receipt ? { receipt: true } : { text: v });
      setMsgs((l) => [...l, { who: 'a', text: r.reply + (r.handoff ? '\n\n(Aqui a conversa passaria para você.)' : ''), notes: r.notes }]);
      setDeal(r.deal ?? null);
    } catch (e) {
      setErr((e as Error).message);
      setMsgs((l) => l.slice(0, -1));
      if (!receipt) setText(v);
    }
    setBusy(false);
  };
  const reset = async () => {
    setBusy(true); setErr('');
    try { await remote.prospectPractice(id, { reset: true }); setMsgs([]); setDeal(null); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  if (!open) return (
    <Card style={{ gap: 10 }}>
      <SectionTitle>Treinar a negociação</SectionTitle>
      <T v="small" c="muted">Faça o papel da empresa e veja como a IA responde.</T>
      <Button label="Abrir treino" icon="message-circle" variant="secondary" small full={false} onPress={() => setOpen(true)} />
    </Card>
  );
  return (
    <Card style={{ gap: 12 }}>
      <SectionTitle right={msgs.length ? <Button label="Recomeçar" variant="ghost" small full={false} disabled={busy} onPress={reset} /> : undefined}>Treinar a negociação</SectionTitle>
      <T v="small" c="muted">
        Você é a {name}. Nada vai para o WhatsApp.
      </T>
      {msgs.map((m, i) => (
        <View key={i} style={{ alignItems: m.who === 'c' ? 'flex-start' : 'flex-end', gap: 4 }}>
          <T v="caption" c="muted">{m.who === 'c' ? `${name} (você)` : 'IA de vendas'}</T>
          <View style={{ maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: m.who === 'c' ? color.subtle : color.soft }}><T selectable>{m.text}</T></View>
          {m.notes?.map((n, j) => <T key={j} v="caption" c="muted">• {n}</T>)}
        </View>
      ))}
      {busy && <T v="small" c="muted">A IA está respondendo…</T>}
      {deal && (
        <View style={{ gap: 4, padding: 12, borderRadius: 12, backgroundColor: color.goldSoft }}>
          <T v="label" c="goldDeep">{deal.acceptedAt ? 'Fechou no treino' : 'Oferta na mesa'}</T>
          <T v="small" c="goldDeep">{deal.text}</T>
        </View>
      )}
      <Chips>{[...SAMPLES.map((s) => <Chip key={s} label={s} on={false} onPress={() => send(s)} />), <Chip key="rc" label="📎 Mandar comprovante" on={false} onPress={() => send('', true)} />]}</Chips>
      <TextField label="Mensagem da empresa" value={text} onChangeText={setText} placeholder="Escreva como o dono responderia…" maxLength={1000} returnKeyType="send" onSubmitEditing={() => send(text)} />
      <ErrorText>{err}</ErrorText>
      <Button label={busy ? 'Enviando…' : 'Enviar'} icon="send" disabled={!text.trim()} loading={busy} onPress={() => send(text)} />
    </Card>
  );
}
