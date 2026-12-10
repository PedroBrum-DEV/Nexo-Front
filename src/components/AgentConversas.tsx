import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { live, remote } from '../lib/api';
import { OUT, conversations, type Agent } from '../lib/data';
import { fmtPhone, norm } from '../lib/format';
import { Avatar, Card, Chip, Reveal, Chips, Divider, Empty, ErrorState, Notice, Pill, Skeleton, T, Tap, TextField, LinkButton, type Tone } from './ui';

const FILTERS = [['todas', 'Todas'], ['humano', 'Esperando você'], ['agendou', 'Agendaram'], ['registro', 'Registraram'], ['andamento', 'Em andamento'], ['resolvida', 'Resolvidas']];

// Resumo de conversa, igual para a demonstração e para a API.
type Item = { id: string; name: string; contact?: string; day: string; time: string; out: string; last: string; handoff?: boolean; awaiting?: boolean };

export default function AgentConversas({ agent, onConnect }: { agent: Agent; onConnect: () => void }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('todas');
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(!live);
  const [error, setError] = useState('');
  const demo = useMemo<Item[]>(() => conversations.filter((c) => c.agent === agent.id).map((c) => ({ id: c.id, name: c.name, day: c.day, time: c.time, out: c.out, last: c.last })), [agent.id]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  // com API: lista do servidor (busca e filtro no servidor), atualizada a cada 10 s enquanto a tela está aberta
  const load = useCallback(() => {
    if (!live) return;
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (f === 'humano') p.set('handoff', '1'); else if (f !== 'todas') p.set('outcome', f);
    remote.conversations(agent.id, p.toString() ? `?${p}` : '')
      .then((l) => { setItems(l.map((c: any) => ({ id: c.id, name: c.name, contact: c.contact, day: c.day, time: c.time, out: c.outcome, last: c.last, handoff: c.handoff, awaiting: c.awaitingHuman }))); setError(''); setLoaded(true); })
      .catch((e: Error) => { setError(e.message); setLoaded(true); });
  }, [agent.id, q, f]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);
  useFocusEffect(useCallback(() => {
    if (!live) return;
    timer.current = setInterval(load, 10_000);
    return () => clearInterval(timer.current);
  }, [load]));

  const all = live ? items : demo;
  const list = live ? all : all.filter((c) => (f === 'todas' || c.out === f) && norm(`${c.name} ${c.last}`).includes(norm(q)));
  const days = [...new Set(list.map((c) => c.day))];
  const groups = days.map((day) => [day, list.filter((c) => c.day === day)] as const);
  const showFilters = live ? loaded && (items.length > 0 || q || f !== 'todas') : all.length > 0;

  return (
    <Card style={{ gap: 20 }}>
      {agent.connection !== 'open' && <Notice title="WhatsApp não conectado"><T v="small" c="goldDeep">Este agente ainda não recebe mensagens.</T><LinkButton label="Conectar o WhatsApp" onPress={onConnect} c="goldDeep" /></Notice>}
      {showFilters && (
        <>
          <TextField label="Buscar" value={q} onChangeText={setQ} placeholder="Nome, telefone ou assunto…" autoCorrect={false} returnKeyType="search" />
          <Chips>{FILTERS.filter(([k]) => live || k !== 'humano').map(([k, t]) => <Chip key={k} label={t!} on={f === k} onPress={() => setF(k!)} />)}</Chips>
        </>
      )}
      {live && !loaded && <View style={{ gap: 12 }}><Skeleton h={18} w="60%" /><Skeleton h={14} w="85%" /><Skeleton h={18} w="45%" /></View>}
      {live && error && !items.length ? <ErrorState text={error} onRetry={load} /> : null}
      {groups.map(([day, l]) => (
        <View key={day}>
          <T v="label" c="muted" style={{ marginBottom: 4 }}>{day}</T>
          <Divider />
          {l.map((c, idx) => {
            const out = OUT[c.out] ?? OUT.andamento!;
            return (
              <Reveal key={c.id} i={idx}>
                <Tap onPress={() => router.push({ pathname: '/agente/[id]/conversa/[cid]', params: { id: agent.id, cid: c.id } })} accessibilityRole="button" accessibilityLabel={`${c.name}, ${out[0]}${c.awaiting ? ', esperando atendente' : ''}, ${c.time}. ${c.last}`} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                  <Avatar name={c.name} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T v="label" numberOfLines={1} style={{ flex: 1 }}>{c.name}</T><T v="caption" c="muted" num>{c.time}</T></View>
                    {c.contact && c.contact !== 'teste' && !c.name.includes(c.contact) ? <T v="caption" c="muted">{fmtPhone(c.contact)}</T> : null}
                    <T v="small" c="muted" numberOfLines={1}>{c.last}</T>
                    <View style={{ marginTop: 4, flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                      {c.awaiting ? <Pill tone="red">Esperando você</Pill> : c.handoff ? <Pill tone="gold">Com a equipe</Pill> : null}
                      <Pill tone={out[1] as Tone}>{out[0]}</Pill>
                    </View>
                  </View>
                </Tap>
                <Divider />
              </Reveal>
            );
          })}
        </View>
      ))}
      {showFilters && loaded && !list.length && <T c="muted">Nenhuma conversa com esse filtro.</T>}
      {loaded && !showFilters && !list.length && <Empty title="Ainda sem conversas" text="Quando clientes escreverem para o WhatsApp deste agente, as conversas aparecem aqui. O teste do painel não entra nesta lista." />}
    </Card>
  );
}
