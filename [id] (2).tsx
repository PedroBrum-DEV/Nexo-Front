import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { download, live, remote } from '../../../lib/api';
import { saveFile, savePdf } from '../../../lib/export';
import { docHtml, fileName, type IrisDocFull } from '../../../lib/iris';
import { leave, toTab } from '../../../lib/nav';
import { useApp } from '../../../lib/store';
import { useTheme } from '../../../lib/ThemeContext';
import { color } from '../../../lib/theme';
import { Button, Card, Empty, ErrorState, SectionTitle, Skeleton, T } from '../../../components/ui';
import { Screen } from '../../../components/Screen';

const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export default function Documento() {
  useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { say } = useApp();
  const [d, setD] = useState<IrisDocFull | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [sure, setSure] = useState(false);
  const load = useCallback(() => { if (live && id) remote.irisDoc(id).then((x) => { setD(x); setError(''); }).catch((e: Error) => setError(e.message)); }, [id]);
  useFocusEffect(load);
  const run = async (k: string, fn: () => Promise<unknown>) => { setBusy(k); try { await fn(); } catch (e) { say((e as Error).message); } setBusy(''); };
  const back = () => leave('/iris');

  if (!live) return <Screen back onBack={back} title="Documento"><Empty title="Precisa do servidor" text="Os documentos ficam guardados na API." /></Screen>;
  if (!d) return <Screen back onBack={back} title="Documento" width={820}>{error ? <ErrorState text={error} onRetry={load} /> : <Skeleton h={240} />}</Screen>;
  return (
    <Screen back onBack={back} title={d.title} width={820}>
      <T v="small" c="muted">{[d.kind === 'modelo' ? 'Enviado por você' : 'Feito pela Íris', d.source ? `a partir de ${d.source}` : '', d.company].filter(Boolean).join(' · ')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Baixar Word" icon="download" small full={false} loading={busy === 'word'} onPress={() => run('word', async () => saveFile(`${fileName(d.title)}.docx`, await download(`/api/iris/docs/${d.id}/docx`), WORD))} />
        {/* o PDF sai do texto; quando existe o Word original, ele guarda a formatação e o PDF deve sair dele */}
        {d.word ? null : <Button label="PDF" icon="printer" variant="secondary" small full={false} loading={busy === 'pdf'} onPress={() => run('pdf', () => savePdf(docHtml(d.title, d.content), d.title))} />}
        <Button label={d.kind === 'modelo' ? 'Pedir uma cópia' : 'Pedir mudança'} icon="message-circle" variant="secondary" small full={false} onPress={() => toTab({ pathname: '/iris', params: { doc: d.id, titulo: d.title, ...(d.companyId ? { empresa: d.companyId } : {}) } })} />
      </View>
      {d.changes.length ? (
        <Card style={{ gap: 8 }}>
          <SectionTitle>O que mudou</SectionTitle>
          {d.changes.map((c, i) => <T key={i} v="small">{c}</T>)}
          <T v="small" c="muted">O resto do texto{d.word ? ' e a formatação' : ''} ficou igual.</T>
        </Card>
      ) : null}
      <Card style={{ gap: 10 }}>
        {d.content.split('\n').map((l, i) => (l.trim() ? <T key={i} selectable v={/^#+\s/.test(l) ? 'label' : 'body'}>{l.replace(/^#+\s*/, '')}</T> : <View key={i} style={{ height: 6 }} />))}
      </Card>
      {sure ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: color.subtle }}>
          <T v="label" style={{ flexGrow: 1 }}>Apagar este documento?</T>
          <Button label="Cancelar" variant="secondary" small full={false} onPress={() => setSure(false)} />
          <Button label="Apagar" variant="danger" small full={false} loading={busy === 'del'} onPress={() => run('del', async () => { await remote.irisDocRemove(d.id); say('Documento apagado.'); back(); })} />
        </View>
      ) : <Button label="Apagar documento" variant="ghost" small full={false} onPress={() => setSure(true)} />}
    </Screen>
  );
}
