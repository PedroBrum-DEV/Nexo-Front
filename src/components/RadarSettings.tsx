import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { remote } from '../lib/api';
import { DAYS } from '../lib/data';
import { money, parsePrice, type RadarOverview } from '../lib/radar';
import { color } from '../lib/theme';
import { Button, Check, Chip, Chips, Divider, Dot, ErrorText, Icon, SectionTitle, T, Tap, TextField } from './ui';

type Row = { name: string; price: string; today: string; description: string };
const PAYMENTS = ['Pix', 'Boleto', 'Cartão de crédito', 'Transferência'];

// Configuração da IA de vendas: quem envia (agente), quem somos, tabela de preços (os únicos valores que a IA cita), condições e limites.
export default function RadarSettings({ data, onSaved, onClose }: { data: RadarOverview; onSaved: (o: RadarOverview) => void; onClose: () => void }) {
  const c = data.config;
  const [agentId, setAgentId] = useState(c.agentId ?? '');
  const [agency, setAgency] = useState(c.agency);
  const [sender, setSender] = useState(c.sender);
  const [rows, setRows] = useState<Row[]>(c.prices.length ? c.prices.map((p) => ({ name: p.name, price: money(p.cents), today: p.todayCents ? money(p.todayCents) : '', description: p.description })) : [{ name: 'Site profissional', price: '450', today: '400', description: '' }]);
  const [pitch, setPitch] = useState(c.pitch);
  const [priceFirst, setPriceFirst] = useState(c.priceInFirstMessage);
  const [limit, setLimit] = useState(c.dailyLimit);
  const [start, setStart] = useState(c.startHour);
  const [end, setEnd] = useState(c.endHour);
  const [days, setDays] = useState<number[]>(c.days);
  const [disc, setDisc] = useState(c.maxDiscountPct ?? 0);
  const [cashOnly, setCashOnly] = useState(c.discountCashOnly ?? true);
  const [inst, setInst] = useState(c.installments ?? 1);
  const [deliv, setDeliv] = useState(c.deliveryDays ?? 0);
  const [valid, setValid] = useState(c.offerValidDays ?? 3);
  const [pays, setPays] = useState<string[]>(c.paymentMethods?.length ? c.paymentMethods : ['Pix']);
  const [pixKey, setPixKey] = useState(c.pixKey ?? '');
  const [pixName, setPixName] = useState(c.pixName ?? '');
  const [pixCity, setPixCity] = useState(c.pixCity ?? '');
  const [onlyRadar, setOnlyRadar] = useState(c.onlyRadar ?? true);
  const [bonuses, setBonuses] = useState((c.bonuses ?? []).join('\n'));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const setRow = (i: number, p: Partial<Row>) => setRows((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const bad = rows.findIndex((r) => r.name.trim() && r.price.trim() && parsePrice(r.price) == null);
  const badToday = rows.findIndex((r) => r.today.trim() && (parsePrice(r.today) == null || (parsePrice(r.price) != null && parsePrice(r.today)! >= parsePrice(r.price)!)));
  const save = async () => {
    setErr('');
    const prices = rows.filter((r) => r.name.trim() || r.price.trim());
    const miss = prices.find((r) => !r.name.trim() || parsePrice(r.price) == null);
    if (miss) { setErr(miss.name.trim() ? `Preço inválido em ${miss.name}: use, por exemplo, 1.500 ou 1.500,00.` : 'Dê um nome a cada pacote da tabela.'); return; }
    const bt = prices.find((r) => r.today.trim() && (parsePrice(r.today) == null || parsePrice(r.today)! >= parsePrice(r.price)!));
    if (bt) { setErr(`O preço para fechar hoje de ${bt.name} precisa ser menor que o preço normal.`); return; }
    if (!pays.length) { setErr('Escolha pelo menos uma forma de pagamento.'); return; }
    if (start >= end) { setErr('O início do horário precisa ser antes do fim.'); return; }
    if (!days.length) { setErr('Escolha pelo menos um dia para os primeiros contatos.'); return; }
    setBusy(true);
    try {
      const bl = bonuses.split('\n').map((x) => x.trim()).filter(Boolean);
      if (bl.length > 6) { setErr('No máximo 6 bônus.'); setBusy(false); return; }
      const o = await remote.radarConfig({ agentId, agency: agency.trim(), sender: sender.trim(), pitch: pitch.trim(), priceInFirstMessage: priceFirst, dailyLimit: limit, startHour: start, endHour: end, days,
        maxDiscountPct: disc, discountCashOnly: cashOnly, installments: inst, deliveryDays: deliv, offerValidDays: valid, bonuses: bl,
        prices: prices.map((r) => ({ name: r.name.trim(), price: (parsePrice(r.price)! / 100).toFixed(2).replace('.', ','), todayPrice: r.today.trim() ? (parsePrice(r.today)! / 100).toFixed(2).replace('.', ',') : '', description: r.description.trim() })), paymentMethods: pays, pixKey: pixKey.trim(), pixName: pixName.trim(), pixCity: pixCity.trim(), onlyRadar });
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
        <T v="small" c="muted">A IA de vendas só cita estes valores. Ela apresenta o preço normal e usa o “fechando hoje” como argumento de fechamento (vale até 23:59 do dia).</T>
      </View>
      {rows.map((r, i) => (
        <View key={i} style={{ gap: 8, padding: 12, borderRadius: 12, backgroundColor: color.subtle }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <View style={{ flex: 2 }}><TextField label="Pacote" value={r.name} onChangeText={(v) => setRow(i, { name: v })} placeholder="Site institucional" maxLength={60} /></View>
            <View style={{ flex: 1 }}><TextField label="Preço" value={r.price} onChangeText={(v) => setRow(i, { price: v })} placeholder="450,00" keyboardType="decimal-pad" maxLength={16} error={bad === i ? 'Preço inválido' : undefined} /></View>
            <View style={{ flex: 1 }}><TextField label="Fechando hoje" value={r.today} onChangeText={(v) => setRow(i, { today: v })} placeholder="400,00" keyboardType="decimal-pad" maxLength={16} error={badToday === i ? 'Menor que o preço' : undefined} /></View>
          </View>
          <TextField label="O que inclui (opcional)" value={r.description} onChangeText={(v) => setRow(i, { description: v })} placeholder="Até 5 páginas, domínio e hospedagem por 1 ano" maxLength={200} />
          {rows.length > 1 && <Button label="Remover pacote" icon="trash-2" variant="ghost" small full={false} onPress={() => setRows((l) => l.filter((_, j) => j !== i))} />}
        </View>
      ))}
      {rows.length < 12 && <Button label="Adicionar pacote" icon="plus" variant="secondary" small full={false} onPress={() => setRows((l) => [...l, { name: '', price: '', today: '', description: '' }])} />}
      <Check checked={priceFirst} onChange={setPriceFirst} label="Citar o menor preço (“a partir de”) já na primeira mensagem" />
      <TextField label="Condições e informações (opcional)" value={pitch} onChangeText={setPitch} multiline style={{ minHeight: 100 }} maxLength={1500}
        placeholder={'Prazo de entrega: 10 dias úteis.\nPagamento: 50% na aprovação, 50% na entrega. Pix ou cartão em até 3x.\nPortfólio: https://…'} hint="A IA usa isto para responder dúvidas. Não invente condições que você não cumpre." />
      <Check checked={onlyRadar} onChange={setOnlyRadar} label="Responder só as empresas que o Radar contatou" />
      <T v="caption" c="muted">{onlyRadar ? 'Clientes e outras pessoas que mandarem mensagem para este número não recebem resposta da IA: o WhatsApp continua seu.' : 'Atenção: a IA vai responder qualquer pessoa que mandar mensagem para este número.'}</T>
      <Divider />
      <View style={{ gap: 4 }}>
        <T v="label">Cobrança</T>
        <T v="small" c="muted">Quando a empresa fecha, a IA gera a cobrança do valor combinado e manda na conversa.</T>
      </View>
      <TextField label="Sua chave Pix" value={pixKey} onChangeText={setPixKey} placeholder="CPF, CNPJ, e-mail, celular ou chave aleatória" autoCapitalize="none" maxLength={80}
        hint={c.charging?.asaas ? 'Com o Asaas ligado, o Pix sai pelo Asaas (com confirmação automática); esta chave fica de reserva.' : 'A IA gera o Pix copia e cola com o valor fechado, direto na sua chave, sem taxa, e pede o comprovante. Você confere e toca em Confirmar pagamento.'} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 2 }}><TextField label="Nome do recebedor" value={pixName} onChangeText={setPixName} placeholder={agency || 'Brum Sites'} maxLength={25} /></View>
        <View style={{ flex: 1 }}><TextField label="Cidade do recebedor" value={pixCity} onChangeText={setPixCity} placeholder="Curitiba" maxLength={15} /></View>
      </View>
      {pays.some((x) => x !== 'Pix') ? <T v="caption" c="muted">{c.charging?.boleto ? `Boleto: ligado pelo Asaas${c.charging.sandbox ? ' (modo de teste)' : ''}.` : 'Boleto e cartão precisam do Asaas no servidor. Sem ele, quando a empresa escolher essa forma, a conversa passa para você.'}</T> : null}
      <Divider />
      <View style={{ gap: 4 }}>
        <T v="label">Negociação</T>
        <T v="small" c="muted">Até onde a IA de vendas pode ir. Ela negocia em degraus (parcelamento, depois um bônus, depois desconto) e o servidor recusa qualquer oferta fora destes limites. A empresa nunca fica sabendo qual é o limite.</T>
      </View>
      <T v="label">Formas de pagamento</T>
      <Chips>{PAYMENTS.map((x) => <Chip key={x} label={x} on={pays.includes(x)} onPress={() => setPays((l) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]))} />)}</Chips>
      {stepper('Parcelas sem juros', inst, setInst, 1, 12, 'x')}
      {stepper('Desconto máximo', disc, setDisc, 0, 50, '%')}
      {disc > 0 && <Check checked={cashOnly} onChange={setCashOnly} label="Desconto só para pagamento à vista" />}
      {stepper('Prazo de entrega', deliv, setDeliv, 0, 120, deliv === 1 ? ' dia' : ' dias')}
      <T v="caption" c="muted">{deliv === 0 ? 'Com 0, a IA não promete prazo.' : 'Dias úteis depois que a empresa aprova textos e fotos.'}</T>
      {stepper('Ofertas valem por', valid, setValid, 1, 30, valid === 1 ? ' dia' : ' dias')}
      <TextField label="Bônus que a IA pode oferecer (um por linha, opcional)" value={bonuses} onChangeText={setBonuses} multiline style={{ minHeight: 84 }} maxLength={500}
        placeholder={'1 mês de manutenção grátis\nDomínio .com.br grátis por 1 ano'} hint="Oferecidos antes do desconto, um de cada vez. Só ofereça o que você entrega." />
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
