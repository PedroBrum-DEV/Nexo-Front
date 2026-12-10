import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, remote } from '../../../lib/api';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { useLayout } from '../../../lib/layout';
import { copyText } from '../../../lib/clipboard';
import { fmtPhone } from '../../../lib/format';
import { color } from '../../../lib/theme';
import { SITE_LABEL, STATUS_LABEL, alreadySent, blockers, money, priceOk, ratingText, when, type Prospect, type RadarOverview, type Service } from '../../../lib/radar';
import { Button, Card, Divider, Empty, ErrorState, ErrorText, Icon, LinkButton, Pill, Reveal, SectionTitle, Skeleton, T, TextField } from '../../../components/ui';
import { Screen } from '../../../components/Screen';
import RadarPractice from '../../../components/RadarPractice';

const SOURCE: Record<string, string> = { site: 'do site da empresa', 'google-empresa': 'enviada pela empresa ao Google', google: 'de cliente, no Google' };

export default function Empresa() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { say } = useApp();
  const { wide } = useLayout();
  const [p, setP] = useState<Prospect | null>(null);
  const [o, setO] = useState<RadarOverview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [services, setServices] = useState<Service[]>([]);
  const [texts, setTexts] = useState({ headline: '', subheadline: '', about: '' });
  const [notes, setNotes] = useState('');
  const [wa, setWa] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [frame, setFrame] = useState(0); // recarrega a prévia depois de salvar
  const synced = useRef<number>(0);

  const load = useCallback(async () => {
    if (!live || !id) return;
    try {
      const [x, ov] = await Promise.all([remote.prospect(id), remote.radar()]);
      setP(x); setO(ov); setError('');
      // só reescreve os campos editáveis quando os dados mudaram no servidor (não apaga o que você está digitando)
      if (x.updatedAt !== synced.current) {
        synced.current = x.updatedAt;
        setMsg(x.message ?? ''); setServices(x.services); setNotes(x.notes ?? '');
        setTexts({ headline: x.headline ?? '', subheadline: x.subheadline ?? '', about: x.about ?? '' });
      }
    } catch (e) { setError((e as Error).message); }
  }, [id]);
  const preparing = p?.status === 'preparando';
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, preparing ? 2500 : 15000);
    return () => clearInterval(t);
  }, [load, preparing]));
  useEffect(() => { setConfirm(false); }, [p?.status]);

  const run = async (key: string, fn: () => Promise<Prospect | unknown>, ok?: string) => {
    setBusy(key); setErr('');
    try { const r = await fn(); if (r && typeof r === 'object' && 'id' in (r as object)) { setP(r as Prospect); synced.current = 0; } if (ok) say(ok); await load(); }
    catch (e) { setErr((e as Error).message); }
    setBusy(null);
  };

  if (!live) return <Screen back onBack={() => router.navigate('/radar')} title="Empresa"><Empty title="Precisa do servidor" text="O Radar funciona com o app ligado à API." /></Screen>;
  if (error && !p) return <Screen back onBack={() => router.navigate('/radar')} title="Empresa"><ErrorState text={error} onRetry={load} /></Screen>;
  if (!p || !o) return <Screen back onBack={() => router.navigate('/radar')} title="Empresa" width={1100}><Card style={{ gap: 12 }}><Skeleton h={22} w="50%" /><Skeleton h={16} w="80%" /><Skeleton h={200} /></Card></Screen>;

  const [site, siteTone] = SITE_LABEL[p.siteStatus];
  const [st, stTone] = STATUS_LABEL[p.status];
  const sent = alreadySent(p.status);
  const missing = blockers({ ...p, message: msg }, o);
  const dirtyMsg = msg.trim() !== (p.message ?? '').trim();
  const dirtyProto = JSON.stringify(services) !== JSON.stringify(p.services) || texts.headline !== (p.headline ?? '') || texts.subheadline !== (p.subheadline ?? '') || texts.about !== (p.about ?? '');
  const badPrice = services.find((s) => !priceOk(s.price));
  const open = (u?: string | null) => { if (u) Linking.openURL(u).catch(() => say('Não consegui abrir o link.')); };

  const header = (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Pill tone={siteTone}>{site}{p.siteStatus === 'ultrapassado' ? ` · nota ${p.siteScore}` : ''}</Pill>
        <Pill tone={stTone}>{st}</Pill>
        {!p.inBairro && <Pill tone="mute">Fora do bairro buscado</Pill>}
      </View>
      <T c="muted">{[p.nicho, p.address].filter(Boolean).join(' · ')}</T>
      {p.rating ? <T v="small">{ratingText(p.rating, p.reviews)} no Google</T> : null}
      <View style={{ gap: 6 }}>
        {p.phone ? <T v="small">Telefone: {p.phone}{p.whatsapp ? ' · tem WhatsApp' : ''}</T> : p.whatsapp ? <T v="small">WhatsApp: +{p.whatsapp} (achado no site)</T> : <T v="small" c="muted">Sem telefone cadastrado no mapa</T>}
        {p.website ? <LinkButton label={`Site atual: ${p.website.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}`} onPress={() => open(p.website)} /> : null}
        {p.instagram && p.instagram !== p.website ? <LinkButton label="Instagram" onPress={() => open(p.instagram)} /> : null}
        {p.mapsUrl ? <LinkButton label="Ver no Google Maps" onPress={() => open(p.mapsUrl)} /> : null}
      </View>
      {!p.whatsapp && !sent && (
        <View style={{ gap: 8 }}>
          <TextField label="WhatsApp da empresa (se você souber)" value={wa} onChangeText={setWa} placeholder="(41) 99999-0000" keyboardType="phone-pad" maxLength={20} />
          <Button label="Salvar WhatsApp" variant="secondary" small full={false} disabled={wa.replace(/\D/g, '').length < 10} loading={busy === 'wa'} onPress={() => run('wa', () => remote.prospectUpdate(p.id, { whatsapp: wa }), 'WhatsApp salvo.')} />
        </View>
      )}
    </Card>
  );

  const why = (
    <Card style={{ gap: 10 }}>
      <SectionTitle>Por que oferecer um site</SectionTitle>
      {p.siteIssues.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><Icon name="alert-circle" size={16} c="danger" /><T v="small" style={{ flex: 1 }}>{x}</T></View>)}
      {p.summary ? <><Divider /><T v="small" c="muted">{p.summary}</T></> : null}
    </Card>
  );

  const prepareCard = p.status === 'novo' ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Mandar para a IA de vendas</SectionTitle>
      <T c="muted">A IA lê o site atual (se houver), junta as fotos reais da empresa, os serviços e os preços que estão escritos lá, monta um protótipo de site novo e escreve a primeira mensagem. Nada é enviado sem você aprovar.</T>
      {p.error ? <ErrorText>{p.error}</ErrorText> : null}
      <Button label="Mandar para a IA de vendas" icon="zap" loading={busy === 'prep'} onPress={() => run('prep', () => remote.prospectPrepare(p.id), 'A IA de vendas está pesquisando a empresa.')} />
    </Card>
  ) : preparing ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>A IA de vendas está trabalhando</SectionTitle>
      <T c="muted">Lendo o site, juntando fotos reais, montando o protótipo e escrevendo a mensagem. Leva alguns segundos.</T>
      <Skeleton h={14} w="70%" /><Skeleton h={14} w="55%" /><Skeleton h={180} />
    </Card>
  ) : null;

  const proto = p.prepared && p.prototypeUrl ? (
    <Card style={{ gap: 14 }}>
      <SectionTitle right={<View style={{ flexDirection: 'row', gap: 8 }}><Button label="Abrir" icon="external-link" variant="secondary" small full={false} onPress={() => open(p.prototypeUrl)} /><Button label="Copiar link" icon="copy" variant="ghost" small full={false} onPress={async () => { if (await copyText(p.prototypeUrl!)) say('Link copiado.'); }} /></View>}>Protótipo</SectionTitle>
      {Platform.OS === 'web' && wide
        ? <View style={{ height: 560, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: color.line }}>{createElement('iframe', { key: frame, src: `${p.prototypeUrl}?v=${frame}`, title: `Prévia do site da ${p.name}`, style: { width: '100%', height: '100%', border: 0 }, sandbox: 'allow-scripts allow-popups allow-popups-to-escape-sandbox' })}</View>
        : <T v="small" c="muted">Toque em “Abrir” para ver o protótipo como a empresa vai ver.</T>}
      {p.photos.length > 0 && (
        <View style={{ gap: 8 }}>
          <T v="label">Fotos reais ({p.photos.length})</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {p.photos.map((ph, i) => (
              <View key={i} style={{ width: 120, gap: 4 }}>
                <Image source={{ uri: ph.url }} style={{ width: 120, height: 90, borderRadius: 10, backgroundColor: color.subtle }} accessibilityLabel={`Foto ${i + 1}, ${SOURCE[ph.source]}`} />
                <T v="caption" c="muted" numberOfLines={2}>{SOURCE[ph.source]}{ph.author && ph.source === 'google' ? ` (${ph.author})` : ''}</T>
              </View>
            ))}
          </ScrollView>
          <T v="caption" c="muted">Fotos de clientes no Google aparecem no protótipo com o nome do autor.</T>
        </View>
      )}
      {!sent && (
        <>
          <Divider />
          <T v="label">Textos do protótipo</T>
          <TextField label="Título" value={texts.headline} onChangeText={(v) => setTexts({ ...texts, headline: v })} placeholder={p.name} maxLength={90} />
          <TextField label="Subtítulo" value={texts.subheadline} onChangeText={(v) => setTexts({ ...texts, subheadline: v })} maxLength={220} multiline />
          <TextField label="Sobre a empresa" value={texts.about} onChangeText={(v) => setTexts({ ...texts, about: v })} maxLength={900} multiline style={{ minHeight: 90 }} hint="Só fatos que a empresa realmente diz sobre si. Vazio = a seção não aparece." />
          <T v="label">Serviços e preços</T>
          <T v="small" c="muted">Preço só se estiver no site ou se a empresa informou. Sem preço, o protótipo mostra “Consulte pelo WhatsApp”.</T>
          {services.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <View style={{ flex: 2 }}><TextField label="Serviço" value={s.name} onChangeText={(v) => setServices((l) => l.map((x, j) => (j === i ? { ...x, name: v } : x)))} maxLength={60} /></View>
              <View style={{ flex: 1 }}><TextField label="Preço" value={s.price ?? ''} onChangeText={(v) => setServices((l) => l.map((x, j) => (j === i ? { ...x, price: v } : x)))} placeholder="R$ 120,00" maxLength={30} error={priceOk(s.price) ? undefined : 'Use R$ 120,00'} /></View>
              <View style={{ paddingTop: 28 }}><Button label="Remover" variant="ghost" small full={false} onPress={() => setServices((l) => l.filter((_, j) => j !== i))} /></View>
            </View>
          ))}
          {services.length < 24 && <Button label="Adicionar serviço" icon="plus" variant="secondary" small full={false} onPress={() => setServices((l) => [...l, { name: '', price: '' }])} />}
          <Button label={busy === 'proto' ? 'Salvando…' : dirtyProto ? 'Salvar protótipo' : 'Protótipo salvo'} disabled={!dirtyProto || !!badPrice || services.some((s) => !s.name.trim())} loading={busy === 'proto'}
            onPress={() => run('proto', async () => { const r = await remote.prospectUpdate(p.id, { ...texts, services: services.map((s) => ({ name: s.name.trim(), price: s.price?.trim() || null })) }); setFrame((f) => f + 1); return r; }, 'Protótipo atualizado.')} />
          <Button label="Pesquisar de novo" icon="refresh-cw" variant="ghost" small full={false} loading={busy === 'prep'} onPress={() => run('prep', () => remote.prospectPrepare(p.id), 'Pesquisando de novo.')} />
        </>
      )}
    </Card>
  ) : null;

  const message = p.prepared && !sent && p.status !== 'descartado' ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Primeira mensagem</SectionTitle>
      <T v="small" c="muted">Escrita pela IA de vendas. Revise e ajuste como quiser: ela só sai quando você aprovar.</T>
      <TextField label="Mensagem para o WhatsApp" value={msg} onChangeText={setMsg} multiline style={{ minHeight: 200 }} maxLength={1500} hint={`${msg.length} de 1500 caracteres${p.prototypeUrl && !msg.includes(p.prototypeUrl) ? ' · atenção: o link do protótipo não está na mensagem' : ''}${!/sair/i.test(msg) ? ' · recomendado: manter a opção de responder SAIR' : ''}`} />
      {dirtyMsg && <Button label="Salvar rascunho" variant="secondary" small full={false} loading={busy === 'msg'} onPress={() => run('msg', () => remote.prospectUpdate(p.id, { message: msg }), 'Rascunho salvo.')} />}
      {missing.length > 0 && (
        <View style={{ gap: 6, padding: 12, borderRadius: 12, backgroundColor: color.goldSoft }}>
          <T v="label" c="goldDeep">Antes de enviar</T>
          {missing.map((m) => <T key={m} v="small" c="goldDeep">• {m}</T>)}
          {(!o.agent || !o.agent.connected || !o.agent.active) && <LinkButton label={o.agent ? `Abrir o agente ${o.agent.name}` : 'Configurar a IA de vendas'} c="goldDeep" onPress={() => (o.agent ? router.push({ pathname: '/agente/[id]', params: { id: o.agent.id, tab: 'config' } }) : router.navigate('/radar'))} />}
        </View>
      )}
      <ErrorText>{err}</ErrorText>
      {confirm ? (
        <View style={{ gap: 8, padding: 14, borderRadius: 12, backgroundColor: color.soft }}>
          <T v="label">Enviar agora para {p.name}?</T>
          <T v="small">Vai para {fmtPhone(p.whatsapp)} pelo WhatsApp do agente {o.agent?.name}. Depois de enviada, a mensagem não pode ser apagada.</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label="Cancelar" variant="secondary" onPress={() => setConfirm(false)} /></View>
            <View style={{ flex: 2 }}><Button label={busy === 'send' ? 'Enviando…' : 'Enviar agora'} icon="send" loading={busy === 'send'} onPress={() => run('send', () => remote.prospectSend(p.id, msg), 'Mensagem enviada pelo WhatsApp.')} /></View>
          </View>
        </View>
      ) : <Button label="Aprovar e enviar pelo WhatsApp" icon="send" disabled={missing.length > 0} onPress={() => { setErr(''); setConfirm(true); }} />}
    </Card>
  ) : null;

  const conv = sent && p.conversation ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Conversa</SectionTitle>
      {p.conversation.msgs.map((m, i) => (
        <View key={i} style={{ alignItems: m.w === 'c' ? 'flex-start' : 'flex-end', gap: 4 }}>
          <T v="caption" c="muted">{m.w === 'c' ? p.name : m.w === 'h' ? 'Você' : 'IA de vendas'} · {when(m.at)}</T>
          <View style={{ maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: m.w === 'c' ? color.subtle : m.w === 'h' ? color.goldSoft : color.soft }}><T selectable>{m.text}</T></View>
        </View>
      ))}
      {p.agentId && p.convId && <Button label={p.conversation.handoff ? 'Responder a empresa' : 'Abrir a conversa (assumir ou responder)'} icon="message-circle" onPress={() => router.push({ pathname: '/agente/[id]/conversa/[cid]', params: { id: p.agentId!, cid: p.convId! } })} />}
    </Card>
  ) : null;

  const outcome = sent && p.status !== 'nao_contatar' ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Andamento</SectionTitle>
      {p.deal ? (
        <View style={{ gap: 4, padding: 12, borderRadius: 12, backgroundColor: p.deal.acceptedAt ? color.soft : color.goldSoft }}>
          <T v="label">{p.deal.acceptedAt ? 'A empresa aceitou' : 'Oferta feita pela IA'}</T>
          <T v="small">{p.deal.text}</T>
          {p.deal.acceptedAt && (p.deal.buyer || p.deal.email) ? <T v="small" c="muted">{[p.deal.buyer && `Responsável: ${p.deal.buyer}`, p.deal.email && `E-mail: ${p.deal.email}`].filter(Boolean).join(' · ')}</T> : null}
          {p.deal.paidAt ? <T v="label" c="success">Pago em {when(p.deal.paidAt)}</T>
            : p.deal.payAt ? (
              <View style={{ gap: 6 }}>
                <T v="small">Cobrança enviada: {p.deal.payMethod === 'boleto' ? 'boleto' : 'Pix'} de {money(p.deal.payCents ?? p.deal.cents)} em {when(p.deal.payAt)}.</T>
                {p.deal.receiptAt
                  ? <T v="label" c="goldDeep">Comprovante recebido ({p.deal.receiptKind ?? 'arquivo'}) em {when(p.deal.receiptAt)}. Veja no seu WhatsApp, confira na sua conta e confirme.</T>
                  : <T v="small" c="muted">Aguardando o comprovante: a IA pediu para a empresa mandar na conversa.</T>}
                {p.deal.payLink ? <LinkButton label={p.deal.payMethod === 'boleto' ? 'Abrir o boleto' : 'Abrir a página do Pix'} onPress={() => open(p.deal!.payLink)} /> : null}
                <Button label="Confirmar pagamento" icon="check" variant={p.deal.receiptAt ? 'primary' : 'secondary'} small full={false} loading={busy === 'paid'} onPress={() => run('paid', () => remote.prospectUpdate(p.id, { paid: true }), 'Pagamento confirmado. A empresa recebe o aviso no WhatsApp.')} />
              </View>
            ) : p.deal.acceptedAt ? <T v="small" c="muted">A cobrança ainda não foi gerada: a IA pergunta a forma de pagamento (ou a conversa vem para você).</T> : null}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(['negociando', 'fechou', 'perdido'] as const).map((s) => <Button key={s} label={STATUS_LABEL[s][0]} variant={p.status === s ? 'primary' : 'secondary'} small full={false} loading={busy === s} onPress={() => run(s, () => remote.prospectUpdate(p.id, { status: s }), 'Situação atualizada.')} />)}
      </View>
      <Button label="Não contatar mais esta empresa" variant="ghost" small full={false} loading={busy === 'opt'} onPress={() => run('opt', () => remote.prospectOptOut(p.id), 'Este número não será contatado de novo.')} />
    </Card>
  ) : null;

  const practice = p.status !== 'nao_contatar' && p.status !== 'descartado' ? (
    o.config.prices.length ? <RadarPractice id={p.id} name={p.name} ai={o.provider.ai} />
      : <Card style={{ gap: 8 }}><SectionTitle>Treinar a negociação</SectionTitle><T v="small" c="muted">Cadastre a tabela de preços na configuração do Radar para a IA de vendas poder negociar.</T></Card>
  ) : null;

  const notesCard = (
    <Card style={{ gap: 10 }}>
      <SectionTitle>Anotações</SectionTitle>
      <TextField label="Só para você" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 80 }} maxLength={2000} placeholder="Ex.: falar com o dono à tarde; quer loja virtual…" />
      {notes !== (p.notes ?? '') && <Button label="Salvar anotações" variant="secondary" small full={false} loading={busy === 'notes'} onPress={() => run('notes', () => remote.prospectUpdate(p.id, { notes }), 'Anotações salvas.')} />}
      {(p.status === 'novo' || p.status === 'pronto') && <><Divider /><Button label="Descartar esta empresa" variant="ghost" small full={false} loading={busy === 'disc'} onPress={() => run('disc', () => remote.prospectUpdate(p.id, { status: 'descartado' }), 'Empresa descartada.')} /></>}
      {p.status === 'descartado' && <Button label="Trazer de volta" variant="secondary" small full={false} loading={busy === 'back'} onPress={() => run('back', () => remote.prospectUpdate(p.id, { status: 'novo' }), 'Empresa de volta à lista.')} />}
      {p.sentAt ? <T v="caption" c="muted">Primeira mensagem enviada em {when(p.sentAt)}{p.repliedAt ? ` · respondeu em ${when(p.repliedAt)}` : ''}</T> : null}
    </Card>
  );

  return (
    <Screen back onBack={() => router.navigate('/radar')} title={p.name} width={1100}>
      <ErrorText>{!message ? err : ''}</ErrorText>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 3, gap: 24, minWidth: 0 }}>{prepareCard}{proto}{conv}{practice}</View>
          <View style={{ flex: 2, gap: 24, minWidth: 320 }}><Reveal i={0}>{header}</Reveal>{why}{message}{outcome}{notesCard}</View>
        </View>
      ) : (
        <View style={{ gap: 16 }}>{header}{why}{prepareCard}{message}{proto}{conv}{outcome}{practice}{notesCard}</View>
      )}
    </Screen>
  );
}
