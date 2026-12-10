import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { remote } from '../lib/api';
import { DAYS } from '../lib/data';
import { money, parsePrice, type RadarOverview } from '../lib/radar';
import { color } from '../lib/theme';
import { Button, Check, Chip, Chips, Divider, Dot, ErrorText, Icon, SectionTitle, T, Tap, TextField } from './ui';

type Row = { name: string; price: string; description: string };

// Configuração da IA de vendas: quem envia (agente), quem somos, tabela de preços (os únicos valores que a IA cita), condições e limites.
export default function RadarSettings({ data, onSaved, onClose }: { data: RadarOverview; onSaved: (o: RadarOverview) => void; onClose: () => void }) {
  const c = data.config;
  const [agentId, setAgentId] = useState(c.agentId ?? '');
  const [agency, setAgency] = useState(c.agency);
  const [sender, setSender] = useState(c.sender);
  const [rows, setRows] = useState<Row[]>(c.prices.length ? c.prices.map((p) => ({ name: p.name, price: money(p.cents), description: p.description })) : [{ name: 'Site institucional', price: '', description: '' }]);
  const [pitch, setPitch] = useState(c.pitch);
  const [priceFirst, setPriceFirst] = useState(c.priceInFirstMessage);
  const [limit, setLimit] = useState(c.dailyLimit);
  const [start, setStart] = useState(c.startHour);
  const [end, setEnd] = useState(c.endHour);
  const [days, setDays] = useState<number[]>(c.days);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const setRow = (i: number, p: Partial<Row>) => setRows((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const bad = rows.findIndex((r) => r.name.trim() && r.price.trim() && parsePrice(r.price) == null);
  const save = async () => {
    setErr('');
    const prices = rows.filter((r) => r.name.trim() || r.price.trim());
    const miss = prices.find((r) => !r.name.trim() || parsePrice(r.price) == null);
    if (miss) { setErr(miss.name.trim() ? `Preço inválido em ${miss.name}: use, por exemplo, 1.500 ou 1.500,00.` : 'Dê um nome a cada pacote da tabela.'); return; }
    if (start >= end) { setErr('O início do horário precisa ser antes do fim.'); return; }
    if (!days.length) { setErr('Escolha pelo menos um dia para os primeiros contatos.'); return; }
    setBusy(true);
    try {
      const o = await remote.radarConfig({ agentId, agency: agency.trim(), sender: sender.trim(), pitch: pitch.trim(), priceInFirstMessage: priceFirst, dailyLimit: limit, startHour: start, endHour: end, days,
        prices: prices.map((r) => ({ name: r.name.trim(), price: (parsePrice(r.price)! / 100).toFixed(2).replace('.', ','), description: r.description.trim() })) });
      onSaved(o);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const stepper = (label: string, v: number, set: (n: number) => void, min: number, max: number, suffix = '') => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}>
      <T>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Tap accessibilityRole="button" accessibilityLabel={`Diminuir ${label}`} disabled={v <= min} onPress={() => set(v - 1)} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', opacity: v <= min ? 0.3 : 1 }}><Icon name="minus" size={18} /></Tap>
        <T v="label" num style={{ minWidth: 48, textAlign: 'center' }}>{v}{suffix}</T>
        <Tap accessibilityRole="button" accessibilityLabel={`Aumentar ${label}`} disabled={v >= max} onPress={() => set(v + 1)} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', opacity: v >= max ? 0.3 : 1 }}><Icon name="plus" size={18} /></Tap>
      </View>
    </View>
  );

  return (
    <View style={{ gap: 16 }}>
      <SectionTitle right={<Button label="Fechar" variant="ghost" small full={false} onPress={onClose} />}>Configuração da IA de vendas</SectionTitle>
      <View style={{ gap: 8 }}>
        <T v="label">Número que envia (agente de vendas)</T>
        <T v="small" c="muted">As mensagens saem pelo WhatsApp deste agente, e as respostas das empresas caem nele.</T>
        {data.agents.length ? (
          <Chips>{data.agents.map((a) => <Chip key={a.id} label={`${a.name}${a.connected ? '' : ' (desconectado)'}`} on={agentId === a.id} onPress={() => setAgentId(a.id)} />)}</Chips>
        ) : <Button label="Criar um agente de vendas" icon="plus" variant="secondary" small full={false} onPress={() => router.push('/agente/novo')} />}
        {agentId ? (() => { const a = data.agents.find((x) => x.id === agentId); return a ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Dot on={a.connected && a.active} /><T v="small" c="muted">{!a.connected ? 'WhatsApp não conectado' : !a.active ? 'Conectado, mas com o atendimento pausado' : 'Conectado e atendendo'}</T></View> : null; })() : null}
      </View>
      <Divider />
      <TextField label="Nome da sua empresa" value={agency} onChangeText={setAgency} placeholder="Ex.: Brum Sites" maxLength={60} />
      <TextField label="Quem assina as mensagens" value={sender} onChangeText={setSender} placeholder="Ex.: Pedro" maxLength={40} hint="Aparece em “Aqui é Pedro, da Brum Sites”." />
      <Divider />
      <View style={{ gap: 4 }}>
        <T v="label">Tabela de preços</T>
        <T v="small" c="muted">A IA de vendas só cita estes valores. Sem tabela, ela não fala de preço e diz que a equipe envia a proposta.</T>
      </View>
      {rows.map((r, i) => (
        <View key={i} style={{ gap: 8, padding: 12, borderRadius: 12, backgroundColor: color.subtle }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <View style={{ flex: 2 }}><TextField label="Pacote" value={r.name} onChangeText={(v) => setRow(i, { name: v })} placeholder="Site institucional" maxLength={60} /></View>
            <View style={{ flex: 1 }}><TextField label="Preço" value={r.price} onChangeText={(v) => setRow(i, { price: v })} placeholder="1.500,00" keyboardType="decimal-pad" maxLength={16} error={bad === i ? 'Preço inválido' : undefined} /></View>
          </View>
          <TextField label="O que inclui (opcional)" value={r.description} onChangeText={(v) => setRow(i, { description: v })} placeholder="Até 5 páginas, domínio e hospedagem por 1 ano" maxLength={200} />
          {rows.length > 1 && <Button label="Remover pacote" icon="trash-2" variant="ghost" small full={false} onPress={() => setRows((l) => l.filter((_, j) => j !== i))} />}
        </View>
      ))}
      {rows.length < 12 && <Button label="Adicionar pacote" icon="plus" variant="secondary" small full={false} onPress={() => setRows((l) => [...l, { name: '', price: '', description: '' }])} />}
      <Check checked={priceFirst} onChange={setPriceFirst} label="Citar o menor preço (“a partir de”) já na primeira mensagem" />
      <TextField label="Condições e informações (opcional)" value={pitch} onChangeText={setPitch} multiline style={{ minHeight: 100 }} maxLength={1500}
        placeholder={'Prazo de entrega: 10 dias úteis.\nPagamento: 50% na aprovação, 50% na entrega. Pix ou cartão em até 3x.\nPortfólio: https://…'} hint="A IA usa isto para responder dúvidas. Não invente condições que você não cumpre." />
      <Divider />
      <T v="label">Primeiro contato</T>
      {stepper('Limite por dia', limit, setLimit, 1, 60)}
      <T v="caption" c="muted">Mensagens para quem nunca falou com você aumentam o risco de o número ser bloqueado. Comece com poucas por dia.</T>
      {stepper('Começa às', start, setStart, 0, 23, 'h')}
      {stepper('Termina às', end, setEnd, 1, 24, 'h')}
      <Chips>{DAYS.map((d, i) => <Chip key={d} label={d} on={days.includes(i)} onPress={() => setDays((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i].sort()))} />)}</Chips>
      <ErrorText>{err}</ErrorText>
      <Button label={busy ? 'Salvando…' : 'Salvar configuração'} loading={busy} onPress={save} />
    </View>
  );
}
