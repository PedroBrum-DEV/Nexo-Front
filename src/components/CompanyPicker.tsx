import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { remote } from '../lib/api';
import { norm } from '../lib/format';
import type { ProspectSummary } from '../lib/radar';
import { color } from '../lib/theme';
import { Card, Skeleton, T, Tap, TextField } from './ui';

/** Escolhe uma empresa do Radar. `none` = a opção sem empresa: [nome, explicação]. */
export default function CompanyPicker({ none, onPick }: { none: [string, string]; onPick: (id: string | null, name: string) => void }) {
  const [list, setList] = useState<ProspectSummary[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { remote.radar().then((r) => setList(r.prospects.filter((p) => p.status !== 'descartado' && p.fit?.match !== 'nao'))).catch(() => setList([])); }, []);
  const found = (list ?? []).filter((p) => norm(p.name).includes(norm(q))).slice(0, 8);
  const row = (id: string | null, name: string, hint: string) => (
    <Tap key={id ?? 'geral'} onPress={() => onPick(id, name)} accessibilityRole="button" scale={0.99} hitSlop={0} style={{ minHeight: 52, justifyContent: 'center', borderTopWidth: 1, borderTopColor: color.line }}>
      <T v="label" numberOfLines={1}>{name}</T><T v="small" c="muted" numberOfLines={1}>{hint}</T>
    </Tap>
  );
  return (
    <Card style={{ gap: 4 }}>
      {(list?.length ?? 0) > 8 ? <View style={{ paddingBottom: 10 }}><TextField label="Buscar empresa" value={q} onChangeText={setQ} autoCorrect={false} /></View> : null}
      {row(null, none[0], none[1])}
      {!list ? <Skeleton h={40} /> : found.map((p) => row(p.id, p.name, [p.nicho, p.cidade].filter(Boolean).join(' · ')))}
      {list && !list.length ? <T v="small" c="muted" style={{ paddingTop: 10 }}>As empresas que o Radar encontrar aparecem aqui.</T> : null}
    </Card>
  );
}
