import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { live, remote } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useLayout } from '../../lib/layout';
import { leave } from '../../lib/nav';
import { usePlan } from '../../lib/plan';
import { dateBR, isFree, keep, planRows, PLANS, planStatus, priceLine, reais, usable, type Billing, type MyPlan, type PlanInfo } from '../../lib/plans';
import { useApp } from '../../lib/store';
import { useTheme } from '../../lib/ThemeContext';
import { color, font } from '../../lib/theme';
import { isDoc, maskAuto } from '../../lib/validators';
import { UsageBar } from '../../components/PlanParts';
import { Screen } from '../../components/Screen';
import { Button, Card, Divider, ErrorState, ErrorText, haptic, Icon, Pill, Reveal, SectionTitle, Segmented, Skeleton, T, TextField } from '../../components/ui';

type Step = { kind: 'up' | 'down'; to: PlanInfo } | null;

/** Plano da conta em destaque: nome, situação e as barras de uso. */
function Current({ p, onUp, onCancel, busy }: { p: MyPlan; onUp: (() => void) | null; onCancel: (() => void) | null; busy: boolean }) {
  const { wide, width } = useLayout();
  return (
    <View style={{ borderRadius: wide ? 32 : 26, backgroundColor: '#0A2A40', padding: wide ? 36 : 22, flexDirection: wide ? 'row' : 'column', gap: wide ? 56 : 28 }}>
      <View style={{ flex: wide ? 1 : undefined, gap: 18, justifyContent: 'space-between' }}>
        <View style={{ gap: 6 }}>
          <T style={{ color: '#A9C1D2', fontSize: 15 }}>Seu plano</T>
          <T accessibilityRole="header" style={{ fontFamily: font.medium, fontSize: wide ? 58 : 44, lineHeight: wide ? 64 : 50, letterSpacing: wide ? -2.8 : -1.8, color: '#FFFFFF' }}>{p.name}</T>
          <T style={{ color: '#C9DAE6', maxWidth: 360 }}>{keep(planStatus(p))}</T>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {p.subscription?.late && p.subscription.payUrl ? <Button label="Pagar renovação" variant="gold" full={false} onPress={() => { Linking.openURL(p.subscription!.payUrl!).catch(() => {}); }} /> : onUp ? <Button label="Fazer upgrade" variant="gold" arrow full={false} onPress={onUp} /> : null}
          {onCancel ? <Button label="Cancelar assinatura" variant="secondary" full={false} disabled={busy} onPress={onCancel} /> : null}
        </View>
      </View>
      <View style={{ flex: wide ? 1.15 : undefined, gap: 24, justifyContent: 'center' }}>{p.usage.map((m, i) => <UsageBar key={m.key} m={m} i={i} invert />)}</View>
    </View>
  );
}

function PlanCard({ p, mine, billing, best, action, onPress, i }: { p: PlanInfo; mine: MyPlan; billing: Billing; best: boolean; action: string | null; onPress: () => void; i: number }) {
  const { wide, width } = useLayout();
  const { price, note } = priceLine(p, billing, mine.introUsed);
  const current = p.id === mine.id;
  return (
    <Reveal i={i} style={wide ? (width < 1180 ? { width: '48.5%', flexGrow: 1 } : { flex: 1, minWidth: 0 }) : undefined}>
      <Card style={[wide ? { flex: 1 } : null, { gap: 18 }, current ? { borderColor: color.primary, borderWidth: 2 } : null]} pad={wide ? 24 : 20}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 26 }}><T v="title" style={{ fontSize: 19 }}>{p.name}</T>{current ? <Pill>Seu plano</Pill> : null}</View>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><T num style={{ fontFamily: font.medium, fontSize: 36, lineHeight: 42, letterSpacing: -1.6 }}>{price}</T>{isFree(p) ? null : <T v="small" c="muted">por mês</T>}</View>
          <T v="small" c="muted" style={wide ? { minHeight: 60 } : undefined}>{keep(note)}</T>
        </View>
        <View style={{ gap: 11, flexGrow: 1 }}>{planRows(p).map((r) => <View key={r} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><View style={{ marginTop: 3 }}><Icon name="check" size={16} c="primary" /></View><T style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{r}</T></View>)}</View>
        {action ? <Button label={action} variant={best ? 'gold' : 'secondary'} onPress={onPress} hint={`Plano ${p.name}`} /> : null}
      </Card>
    </Reveal>
  );
}

export default function Plano() {
  useTheme();
  const { user } = useAuth();
  const { say } = useApp();
  const { wide, width } = useLayout();
  const { plan, error, reload, put } = usePlan();
  const [plans, setPlans] = useState<PlanInfo[]>(PLANS);
  const [billing, setBilling] = useState<Billing>('mensal');
  const [step, setStep] = useState<Step>(null);
  const [doc, setDoc] = useState('');
  const [docErr, setDocErr] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const known = useRef<string | null>(null); // plano visto por último: avisa quando o pagamento muda o plano

  useEffect(() => { if (live) remote.plans().then((l) => { if (usable(l)) setPlans(l); }).catch(() => {}); }, []);
  const annual = plan?.subscription?.billing === 'anual';
  useEffect(() => { if (annual) setBilling('anual'); }, [annual]);
  // com um pagamento em aberto, confere sozinho se ele caiu
  const waiting = !!plan?.pending?.url;
  const sync = useCallback(async () => { try { put(await remote.planSync()); } catch { await reload(); } }, [put, reload]);
  useFocusEffect(useCallback(() => {
    if (!live) return;
    if (!waiting) { reload(); return; }
    sync();
    const t = setInterval(sync, 12_000);
    return () => clearInterval(t);
  }, [waiting, sync, reload]));
  useEffect(() => {
    if (!plan) return;
    if (known.current && known.current !== plan.id && !plan.free) { haptic.success(); say(`Plano ${plan.name} ativo. Os limites novos já valem.`); setStep(null); }
    known.current = plan.id;
  }, [plan, say]);

  const back = () => leave('/conta');
  if (!plan) return <Screen back onBack={back} title="Plano e uso" width={1180}>{error ? <ErrorState text={error} onRetry={reload} /> : <Card style={{ gap: 14 }}><Skeleton h={40} w="40%" /><Skeleton h={16} w="70%" /><Skeleton h={90} /></Card>}</Screen>;

  const at = plans.findIndex((p) => p.id === plan.id), pay = plan.changeMode === 'checkout';
  const up = (p: PlanInfo) => p.priceCents > plan.priceCents;
  const paid = !!plan.subscription?.auto && !plan.subscription.cancelled; // assinatura que renova sozinha
  const again = !!plan.subscription?.cancelled && plan.subscription.auto; // cancelou e ainda está no período pago
  const run = async (key: string, fn: () => Promise<unknown>, ok?: (p: MyPlan) => void) => {
    setBusy(key); setErr('');
    try { const p = put(await fn()); haptic.success(); ok?.(p); }
    catch (e) { haptic.error(); const x = e as Error & { code?: string; status?: number }; if (x.code === 'document') setDocErr(x.message); else setErr(x.status === 404 ? 'O servidor ainda não tem a troca de plano. Atualize a API e tente de novo.' : x.message); }
    setBusy(null);
  };
  const open = (url: string) => { Linking.openURL(url).catch(() => setErr('Não consegui abrir o pagamento. Toque em “Abrir pagamento”.')); };
  const checkout = () => {
    const to = step!.to;
    if (!live) { setErr('Modo demonstração: o upgrade funciona com o app ligado ao servidor.'); return; }
    if (plan.needsDocument && !isDoc(doc)) { haptic.error(); setDocErr('Informe um CPF ou CNPJ válido.'); return; }
    if (plan.changeMode === 'self') { run('go', () => remote.planChange(to.id), () => setStep(null)); return; }
    run('go', () => remote.planCheckout({ plan: to.id, billing, ...(plan.needsDocument ? { document: doc } : {}) }), (p) => { setStep(null); if (p.pending?.url) open(p.pending.url); });
  };
  const reduce = () => {
    if (!live) { setErr('Modo demonstração: a troca funciona com o app ligado ao servidor.'); return; }
    run('go', () => remote.planChange(step!.to.id), (p) => { setStep(null); if (p.id !== step!.to.id) say(p.subscription?.cancelled ? 'Assinatura cancelada. O plano vale até o fim do período pago.' : 'Combinado. A troca vale a partir da próxima renovação.'); });
  };
  const choose = (p: PlanInfo) => { haptic.select(); setErr(''); setDocErr(''); setStep({ kind: up(p) || (again && p.id === plan.id) ? 'up' : 'down', to: p }); };
  const action = (p: PlanInfo): string | null => {
    if (plan.old && up(p)) return null; // servidor antigo: só mostra
    if (p.id === plan.id) return again ? 'Voltar a assinar' : plan.subscription?.next ? 'Continuar neste plano' : null;
    if (up(p)) return pay || plan.changeMode === 'self' ? 'Fazer upgrade' : 'Pedir upgrade';
    if (plan.subscription?.cancelled || p.id === plan.subscription?.next) return null;
    return isFree(p) ? (paid ? 'Cancelar assinatura' : 'Mudar para o Free') : 'Mudar para este';
  };
  const free = plans.find(isFree), nextUp = plans[at + 1] && up(plans[at + 1]!) ? plans[at + 1]! : null;

  const pending = plan.pending ? (
    <Reveal i={0}>
      <Card glow="gold" style={{ gap: 14 }}>
        <SectionTitle>{plan.pending.url ? `Falta pagar o plano ${plan.pending.name}` : `Pedido do plano ${plan.pending.name} enviado`}</SectionTitle>
        <T c="muted">{plan.pending.url
          ? `${reais(plan.pending.firstCents)} agora${plan.pending.firstCents < plan.pending.cents ? ', já com o desconto dos dias que sobraram do plano atual' : ''}. Pague por Pix, boleto ou cartão. O plano muda sozinho quando o pagamento cair.`
          : `A equipe do Nexo responde${user?.email ? ` no e-mail ${user.email}` : ''} com a forma de pagamento e libera o plano em seguida. Até lá, você continua no ${plan.name}.`}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {plan.pending.url ? <><Button label="Abrir pagamento" icon="external-link" full={false} onPress={() => open(plan.pending!.url)} /><Button label="Já paguei" variant="secondary" full={false} loading={busy === 'sync'} onPress={() => run('sync', () => remote.planSync(), (p) => { if (p.pending) say('O pagamento ainda não apareceu. Pix cai em segundos; boleto leva até 3 dias úteis.'); })} /></> : null}
          <Button label={plan.pending.url ? 'Desistir' : 'Cancelar pedido'} variant="ghost" full={false} disabled={!!busy} onPress={() => run('drop', () => remote.planGiveUp(), () => say(plan.pending!.url ? 'Cobrança cancelada.' : 'Pedido cancelado.'))} />
        </View>
        <ErrorText>{step ? '' : err}</ErrorText>
      </Card>
    </Reveal>
  ) : null;

  const line = step ? priceLine(step.to, billing, plan.introUsed) : null;
  const confirm = step ? (
    <Reveal i={0} key={step.to.id}>
      <Card style={{ gap: 18, maxWidth: 620 }}>
        <SectionTitle>{step.kind === 'up' ? `Assinar o ${step.to.name}` : isFree(step.to) ? (paid ? 'Cancelar a assinatura' : 'Mudar para o Free') : `Mudar para o ${step.to.name}`}</SectionTitle>
        {step.kind === 'up' ? (
          <>
            {annual ? null : <Segmented value={billing} onChange={setBilling} options={[['mensal', 'Mensal'], ['anual', 'Anual, 25% menos']]} />}
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><T num style={{ fontFamily: font.medium, fontSize: 40, lineHeight: 46, letterSpacing: -1.8 }}>{line!.price}</T><T c="muted">por mês</T></View>
              <T v="small" c="muted">{keep(line!.note)}</T>
            </View>
            <Divider />
            <View style={{ gap: 10 }}>{planRows(step.to).map((r) => <View key={r} style={{ flexDirection: 'row', gap: 10 }}><Icon name="check" size={18} c="primary" /><T style={{ flex: 1 }}>{r}</T></View>)}</View>
            {plan.needsDocument ? <TextField label="CPF ou CNPJ" value={doc} onChangeText={(v) => { setDoc(maskAuto(v)); setDocErr(''); }} error={docErr} hint="Só para emitir a cobrança. Não fica guardado no Nexo." keyboardType="default" autoCapitalize="characters" maxLength={18} returnKeyType="go" onSubmitEditing={checkout} /> : null}
            <T v="small" c="muted">{pay ? `Você paga por Pix, boleto ou cartão na página do Asaas.${paid || again ? ' Os dias que sobraram do plano atual viram desconto.' : ''} Dá para cancelar quando quiser.` : plan.changeMode === 'self' ? 'O plano muda na hora.' : 'O pedido vai para a equipe do Nexo, que combina o pagamento com você e libera o plano.'}</T>
          </>
        ) : (
          <>
            <T c="muted">{paid ? `Nada muda até ${plan.subscription!.until ? dateBR(plan.subscription!.until) : 'o fim do período pago'}. Depois disso, ${isFree(step.to) ? 'você não paga mais e a conta passa para o Free' : `a renovação passa a ser ${billing === 'anual' && !annual ? reais(step.to.priceCents) : reais(annual ? step.to.yearCents : priceLine(step.to, 'mensal', plan.introUsed).cents)} por ${annual ? 'ano' : 'mês'}`}, com estes limites:` : 'A troca vale agora, com estes limites:'}</T>
            <View style={{ gap: 10 }}>{planRows(step.to).map((r) => <View key={r} style={{ flexDirection: 'row', gap: 10 }}><Icon name="minus" size={18} c="muted" /><T style={{ flex: 1 }}>{r}</T></View>)}</View>
            <T v="small" c="muted">Suas empresas, documentos e reuniões continuam salvos.</T>
          </>
        )}
        <ErrorText>{err}</ErrorText>
        <View style={{ gap: 8 }}>
          <Button label={step.kind === 'down' ? (isFree(step.to) && paid ? 'Confirmar cancelamento' : 'Confirmar mudança') : pay ? 'Ir para o pagamento' : plan.changeMode === 'self' ? 'Mudar de plano' : 'Enviar pedido'} arrow={step.kind === 'up'} variant={step.kind === 'up' ? 'gold' : 'primary'} loading={busy === 'go'} onPress={step.kind === 'up' ? checkout : reduce} />
          <Button label="Voltar" variant="ghost" disabled={busy === 'go'} onPress={() => { setStep(null); setErr(''); }} />
        </View>
      </Card>
    </Reveal>
  ) : null;

  return (
    // ao mudar de plano ou abrir uma cobrança, a tela volta ao topo
    <Screen key={`${plan.id}${plan.pending ? '-aberto' : ''}`} back onBack={back} title="Plano e uso" width={1180}>
      {pending}
      <Reveal i={0}><Current p={plan} busy={!!busy} onUp={nextUp && !step && !plan.pending && !plan.old ? () => choose(nextUp) : null} onCancel={paid && free && !step ? () => choose(free) : null} /></Reveal>
      {confirm ?? (
        <View style={{ gap: wide ? 20 : 14 }}>
          <View style={{ flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', alignItems: wide ? 'center' : 'stretch', gap: 14 }}>
            <SectionTitle>Planos</SectionTitle>
            {annual ? null : <View style={{ width: wide ? 340 : '100%' }}><Segmented value={billing} onChange={setBilling} options={[['mensal', 'Mensal'], ['anual', 'Anual, 25% menos']]} /></View>}
          </View>
          <View style={{ flexDirection: wide ? 'row' : 'column', flexWrap: wide && width < 1180 ? 'wrap' : 'nowrap', gap: wide ? 16 : 12 }}>
            {(wide ? plans : [...plans].sort((a, b) => Number(b.id === nextUp?.id) - Number(a.id === nextUp?.id))).map((p, i) => <PlanCard key={p.id} p={p} mine={plan} billing={billing} best={p.id === nextUp?.id} action={plan.pending ? null : action(p)} onPress={() => (p.id === plan.id && plan.subscription?.next ? run('go', () => remote.planChange(p.id), () => say(`Você continua no ${p.name}.`)) : choose(p))} i={i + 1} />)}
          </View>
          <T v="small" c="muted">Todos os planos têm os mesmos recursos. O que muda é o limite. Os contatos voltam à meia-noite; as mensagens e as buscas, no dia 1º.</T>
          {plan.pending ? null : <ErrorText>{err}</ErrorText>}
        </View>
      )}
    </Screen>
  );
}
