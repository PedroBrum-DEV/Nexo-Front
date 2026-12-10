import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { remote } from '../lib/api';
import { useApp } from '../lib/store';
import type { Agent } from '../lib/data';
import type { RadarConfig } from '../lib/radar';
import Connect from './Connect';
import SalesSetup, { salesBody, salesError, salesFrom, type SalesForm } from './SalesSetup';
import { Button, Card, ErrorText, SectionTitle, T } from './ui';

// Configuração do agente de vendas do Radar: o WhatsApp, os preços e o Pix. Nada além disso.
export default function AgentSalesConfig({ agent: a, config }: { agent: Agent; config: RadarConfig }) {
  const { removeAgent, say } = useApp();
  const [form, setForm] = useState<SalesForm>(salesFrom(config));
  const [saved, setSaved] = useState(JSON.stringify(salesFrom(config)));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { const f = salesFrom(config); setForm(f); setSaved(JSON.stringify(f)); }, [config]);
  const dirty = JSON.stringify(form) !== saved;

  const save = async () => {
    const e = salesError(form); setErr(e); if (e) return;
    setBusy(true);
    try { await remote.radarConfig({ agentId: a.id, ...salesBody(form, config.agency || a.settings.company || '', config.sender || a.name) }); setSaved(JSON.stringify(form)); say('Preços e Pix salvos.'); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };

  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 14 }}>
        <SectionTitle>WhatsApp</SectionTitle>
        <Connect agent={a} />
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle>Preços e Pix</SectionTitle>
        <SalesSetup value={form} onChange={setForm} />
        <ErrorText>{err}</ErrorText>
        <Button label={busy ? 'Salvando…' : dirty ? 'Salvar' : 'Salvo'} disabled={!dirty} loading={busy} full={false} onPress={save} />
      </Card>
      <Card style={{ gap: 12 }}>
        {confirm ? (
          <>
            <T v="label">Excluir {a.name}?</T>
            <T v="small" c="muted">As conversas dele saem do app. As empresas do Radar continuam na lista.</T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Cancelar" variant="secondary" small full={false} onPress={() => setConfirm(false)} />
              <Button label="Excluir agente" variant="danger" small full={false} onPress={() => removeAgent(a.id).then(() => router.replace('/agentes')).catch((x: Error) => say(x.message))} />
            </View>
          </>
        ) : <Button label="Excluir agente" icon="trash-2" variant="ghost" small full={false} onPress={() => setConfirm(true)} />}
      </Card>
    </View>
  );
}
