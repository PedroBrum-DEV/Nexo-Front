import { useCallback, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { live, planLimit, remote } from '../../../lib/api';
import { usePlan } from '../../../lib/plan';
import { ASK_COMPANY } from '../../../lib/iris';
import { openChat, toTab } from '../../../lib/nav';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { useLayout } from '../../../lib/layout';
import { isFull, meterOf } from '../../../lib/plans';
import { fmtPhone } from '../../../lib/format';
import { color } from '../../../lib/theme';
import { MATCH_LABEL, SITE_LABEL, STATUS_LABEL, alreadySent, blocker, ratingText, waLink, when, type Prospect, type RadarOverview } from '../../../lib/radar';
import { Button, Card, Chip, Divider, Empty, ErrorState, ErrorText, Icon, LinkButton, Pill, Reveal, SectionTitle, Segmented, Skeleton, T, TextField } from '../../../components/ui';
import CompanyLogo from '../../../components/CompanyLogo';
import { LimitNote } from '../../../components/PlanParts';
import { Screen } from '../../../components/Screen';

export default function Empresa() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { say } = useApp();
  const { plan, reload } = usePlan();
  const { wide } = useLayout();
  const [p, setP] = useState<Prospect | null>(null);
  const [allIssues, setAllIssues] = useState(false);
  const [o, setO] = useState<RadarOverview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [notes, setNotes] = useState('');
  const [part, setPart] = useState<'conversa' | 'empresa' | 'notas'>('conversa'); // celular: uma parte por vez
  const [wa, setWa] = useState('');
  const synced = useRef<number>(0);

  const load = useCallback(async () => {
    if (!live || !id) return;
    try {
      const [x, ov] = await Promise.all([remote.prospect(id), remote.radar()]);
      setP(x); setO(ov); setError('');
      // só reescreve os campos editáveis quando os dados mudaram no servidor (não apaga o que você está digitando)
      if (x.updatedAt !== synced.current) {
        synced.current = x.updatedAt;
        setMsg(x.message ?? ''); setNotes(x.notes ?? '');
      }
    } catch (e) { setError((e as Error).message); }
  }, [id]);
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]));

  const run = async (key: string, fn: () => Promise<Prospect | unknown>, ok?: string) => {
    setBusy(key); setErr('');
    try { const r = await fn(); if (r && typeof r === 'object' && 'id' in (r as object)) { setP(r as Prospect); synced.current = 0; } if (ok) say(ok); await load(); }
    catch (e) { if (!planLimit(e) || key === 'iris') setErr((e as Error).message); }
    if (key === 'send' || key === 'iris' || key === 'undo') reload();
    setBusy(null);
  };

  if (!live) return <Screen back onBack={() => toTab('/radar')} title="Empresa"><Empty title="Precisa do servidor" text="O Radar funciona com o app ligado à API." /></Screen>;
  if (error && !p) return <Screen back onBack={() => toTab('/radar')} title="Empresa"><ErrorState text={error} onRetry={load} /></Screen>;
  if (!p || !o) return <Screen back onBack={() => toTab('/radar')} title="Empresa" width={1100}><Card style={{ gap: 12 }}><Skeleton h={22} w="50%" /><Skeleton h={16} w="80%" /><Skeleton h={200} /></Card></Screen>;

  const [site, siteTone] = SITE_LABEL[p.siteStatus];
  const [st, stTone] = STATUS_LABEL[p.status];
  const sent = alreadySent(p.status);
  const stop = blocker(p, msg, o.limits);
  const dirtyMsg = msg.trim() !== (p.message ?? '').trim();
  const open = (u?: string | null) => { if (u) Linking.openURL(u).catch(() => say('Não consegui abrir o link.')); };

  // o WhatsApp abre no mesmo toque (o navegador bloqueia se esperar a rede); depois o servidor conta o contato
  const send = () => { open(waLink(p.whatsapp!, msg)); run('send', () => remote.prospectContacted(p.id, msg), 'Contato registrado. Se não enviou, toque em “Não enviei”.'); };
  const ask = (text: string) => run('iris', async () => { await remote.irisSay(text, p.id); openChat(p.id); });

  const pills = (
    <>
      {p.fit ? <Pill tone={MATCH_LABEL[p.fit.match][1]}>{MATCH_LABEL[p.fit.match][0]}</Pill> : null}
      <Pill tone={siteTone}>{site}{p.siteStatus === 'ultrapassado' ? ` · nota ${p.siteScore}` : ''}</Pill>
      <Pill tone={stTone}>{st}</Pill>
      {!p.inBairro && <Pill tone="mute">Fora do bairro buscado</Pill>}
    </>
  );
  const phoneForm = !p.whatsapp && !sent ? (
        <View style={{ gap: 8 }}>
          <TextField label="WhatsApp da empresa (se você souber)" value={wa} onChangeText={setWa} placeholder="(41) 99999-0000" keyboardType="phone-pad" maxLength={20} />
          <Button label="Salvar WhatsApp" variant="secondary" small full={false} disabled={wa.replace(/\D/g, '').length < 10} loading={busy === 'wa'} onPress={() => run('wa', () => remote.prospectUpdate(p.id, { whatsapp: wa }), 'WhatsApp salvo.')} />
        </View>
  ) : null;
  const header = (
    <Card style={{ gap: 12 }}>
      {wide ? <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{pills}</View> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <CompanyLogo name={p.name} logo={p.logo} photo={p.photo} size={60} />
        <T c="muted" style={{ flex: 1 }}>{[p.nicho, p.address].filter(Boolean).join(' · ')}</T>
      </View>
      {p.rating ? <T v="small">{ratingText(p.rating, p.reviews)} no Google</T> : null}
      <View style={{ gap: 6 }}>
        {p.phone ? <T v="small">Telefone: {p.phone}{p.whatsapp ? ' · tem WhatsApp' : ''}</T> : p.whatsapp ? <T v="small">WhatsApp: +{p.whatsapp} (achado no site)</T> : <T v="small" c="muted">Sem telefone cadastrado no mapa</T>}
        {p.website ? <LinkButton label={`${p.siteStatus === 'so_redes' ? 'Perfil' : 'Site atual'}: ${p.website.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}`} onPress={() => open(p.website)} /> : null}
        {p.instagram && p.instagram !== p.website ? <LinkButton label="Instagram" onPress={() => open(p.instagram)} /> : null}
        {p.mapsUrl ? <LinkButton label="Ver no Google Maps" onPress={() => open(p.mapsUrl)} /> : null}
      </View>
      {wide ? phoneForm : null}
    </Card>
  );

  const why = p.fit ? (
    <Card style={{ gap: 10 }}>
      <SectionTitle>{p.fit.match === 'sim' ? 'Por que combina' : p.fit.match === 'nao' ? 'Por que não combina' : 'O que conferir'}</SectionTitle>
      {p.fit.pedido ? <T v="small" c="muted">Você pediu: {p.fit.pedido}</T> : null}
      {p.fit.reasons.length ? p.fit.reasons.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><Icon name={p.fit!.match === 'sim' ? 'check' : 'info'} size={16} c={p.fit!.match === 'sim' ? 'success' : 'muted'} /><T v="small" style={{ flex: 1 }}>{x}</T></View>) : <T v="small" c="muted">Veja o perfil da empresa antes de enviar.</T>}
    </Card>
  ) : (
    <Card style={{ gap: 10 }}>
      <SectionTitle>Por que oferecer um site</SectionTitle>
      {(allIssues ? p.siteIssues : p.siteIssues.slice(0, 3)).map((x) => <View key={x} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><Icon name="alert-circle" size={16} c="danger" /><T v="small" style={{ flex: 1 }}>{x}</T></View>)}
      {p.siteIssues.length > 3 && <LinkButton label={allIssues ? 'Mostrar menos' : `Ver mais ${p.siteIssues.length - 3}`} onPress={() => setAllIssues((v) => !v)} />}
    </Card>
  );

  const study = (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Estudar com a Íris</SectionTitle>
      <T v="small" c="muted">Ela pesquisa a empresa e responde na conversa, com a fonte de cada dado.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ASK_COMPANY.map((a) => <Chip key={a} label={a} onPress={() => ask(a)} />)}</View>
      <Button label="Abrir a conversa" icon="iris" variant="secondary" small full={false} loading={busy === 'iris'} onPress={() => openChat(p.id)} />
    </Card>
  );

  const message = !sent && p.status !== 'descartado' && p.status !== 'nao_contatar' ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Primeira mensagem</SectionTitle>
      <TextField label="Mensagem para o WhatsApp" value={msg} onChangeText={setMsg} multiline style={{ minHeight: 170 }} maxLength={1500} placeholder="Escreva aqui ou peça uma abordagem à Íris." hint={msg.trim() && !/sair|n[ãa]o (quiser )?receber/i.test(msg) ? 'Ofereça uma saída, como “se preferir não receber mensagens, é só me avisar”.' : undefined} />
      {dirtyMsg && <Button label="Salvar rascunho" variant="ghost" small full={false} loading={busy === 'msg'} onPress={() => run('msg', () => remote.prospectUpdate(p.id, { message: msg }), 'Rascunho salvo.')} />}
      <ErrorText>{err}</ErrorText>
      {wide ? null : phoneForm}
      <LimitNote k="contatos" />
      <Button label="Abrir no WhatsApp" icon="send" disabled={!!stop} loading={busy === 'send'} onPress={send} hint="Abre o seu WhatsApp com a mensagem pronta" />
      {isFull(meterOf(plan, 'contatos')) ? null : <T v="small" c={stop && msg.trim() ? 'goldDeep' : 'muted'}>{stop || `Vai do seu WhatsApp para ${fmtPhone(p.whatsapp)}. Você toca em enviar.`}</T>}
    </Card>
  ) : null;

  const outcome = sent ? (
    <Card style={{ gap: 12 }}>
      <SectionTitle>Andamento</SectionTitle>
      {p.sentAt ? <T v="small" c="muted">Primeiro contato em {when(p.sentAt)}. A resposta chega no seu WhatsApp; marque aqui o que aconteceu.</T> : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(['respondeu', 'negociando', 'fechou', 'perdido'] as const).map((s) => <Button key={s} label={STATUS_LABEL[s][0]} variant={p.status === s ? 'primary' : 'secondary'} small full={false} loading={busy === s} onPress={() => run(s, () => remote.prospectUpdate(p.id, { status: s }), 'Situação atualizada.')} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button label="Marcar reunião" icon="calendar" variant="secondary" small full={false} onPress={() => toTab({ pathname: '/agenda', params: { empresa: p.id, nome: p.name } })} />
        {p.whatsapp ? <Button label="Abrir a conversa" icon="message-circle" variant="ghost" small full={false} onPress={() => open(`https://wa.me/${p.whatsapp}`)} /> : null}
        {p.status === 'enviado' && !p.agentId ? <Button label="Não enviei" variant="ghost" small full={false} loading={busy === 'undo'} onPress={() => run('undo', () => remote.prospectNotContacted(p.id), 'Contato desfeito.')} /> : null}
      </View>
      <ErrorText>{err}</ErrorText>
      <Button label="Não contatar mais esta empresa" variant="ghost" small full={false} loading={busy === 'opt'} onPress={() => run('opt', () => remote.prospectOptOut(p.id), 'Empresa marcada para não ser contatada.')} />
    </Card>
  ) : null;

  const notesCard = (
    <Card style={{ gap: 10 }}>
      <SectionTitle>Anotações</SectionTitle>
      <TextField label="Só para você" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 80 }} maxLength={2000} placeholder="Ex.: falar com o dono à tarde; quer loja virtual…" />
      {notes !== (p.notes ?? '') && <Button label="Salvar anotações" variant="secondary" small full={false} loading={busy === 'notes'} onPress={() => run('notes', () => remote.prospectUpdate(p.id, { notes }), 'Anotações salvas.')} />}
      {(p.status === 'novo' || p.status === 'pronto') && <><Divider /><Button label="Descartar esta empresa" variant="ghost" small full={false} loading={busy === 'disc'} onPress={() => run('disc', () => remote.prospectUpdate(p.id, { status: 'descartado' }), 'Empresa descartada.')} /></>}
      {p.status === 'descartado' && <Button label="Trazer de volta" variant="secondary" small full={false} loading={busy === 'back'} onPress={() => run('back', () => remote.prospectUpdate(p.id, { status: 'novo' }), 'Empresa de volta à lista.')} />}
    </Card>
  );

  return (
    <Screen back onBack={() => toTab('/radar')} title={p.name} width={1100}>
      <ErrorText>{!message ? err : ''}</ErrorText>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 3, gap: 24, minWidth: 0 }}>{study}{message}{outcome}</View>
          <View style={{ flex: 2, gap: 24, minWidth: 320 }}><Reveal i={0}>{header}</Reveal>{why}{notesCard}</View>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{pills}</View>
          <Segmented value={part} onChange={setPart} options={[['conversa', sent ? 'Andamento' : 'Mensagem'], ['empresa', 'Empresa'], ['notas', 'Anotações']]} />
          {part === 'conversa' ? <>{outcome}{message}{study}{!message && !outcome ? notesCard : null}</> : part === 'empresa' ? <>{why}{header}</> : notesCard}
        </View>
      )}
    </Screen>
  );
}
