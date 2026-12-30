import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { color } from '../../lib/theme';
import { Appear } from '../OnScroll';
import { Pill, T } from '../ui';
import type { FeatureKey } from './data';

// Uma amostra de cada funcionalidade (empresas fictícias).
const FOUND: [string, string, boolean][] = [['Academia Corpo Leve', 'Último post há 94 dias', true], ['Studio Move', 'Último post há 71 dias', true], ['Fit Batel', 'Não achei o Instagram', false]];
export default function Demo({ of, on }: { of: FeatureKey; on: boolean }) {
  const step = (i: number, node: ReactNode, style?: StyleProp<ViewStyle>) => <Appear key={`${of}-${i}`} on={on} delay={300 + i * 260} style={style}>{node}</Appear>;
  if (of === 'radar') return (
    <View style={{ gap: 14 }}>
      {step(0, <View style={{ backgroundColor: color.page, borderRadius: 18, padding: 16, gap: 4 }}><T v="small" c="muted">Que empresas você procura?</T><T v="title">Academias com Instagram parado</T></View>)}
      <View>{FOUND.map(([n, why, ok], i) => step(i + 1,
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
          <View style={{ flex: 1 }}><T v="label" style={{ fontSize: 15 }}>{n}</T><T v="small" c="muted">{why}</T></View>
          <Pill tone={ok ? 'green' : 'gold'}>{ok ? 'Combina' : 'Conferir'}</Pill>
        </View>,
      ))}</View>
    </View>
  );
  if (of === 'iris') return (
    <View style={{ gap: 12 }}>
      {step(0, <View style={{ backgroundColor: color.primary, borderRadius: 18, borderBottomRightRadius: 5, paddingHorizontal: 16, paddingVertical: 12 }}><T c="onPrimary">Estude a Studio Move e escreva uma abordagem</T></View>, { alignSelf: 'flex-end', maxWidth: '85%' })}
      {step(2, <View style={{ backgroundColor: color.page, borderRadius: 18, borderBottomLeftRadius: 5, paddingHorizontal: 16, paddingVertical: 14, gap: 8 }}>
        <T>Ela abriu uma turma de pilates e não divulgou no Instagram. Vi no site da empresa.</T>
        <T>Sugestão: “Oi! Vi que vocês abriram uma turma de pilates. Posso mostrar uma ideia para divulgar?”</T>
      </View>, { alignSelf: 'flex-start', maxWidth: '92%' })}
    </View>
  );
  if (of === 'documentos') return (
    <View style={{ gap: 14 }}>
      {step(0, <T v="title">Contrato de prestação de serviços</T>)}
      {step(1, <T>Contratante: <T c="muted" style={{ textDecorationLine: 'line-through' }}>Padaria Sol Ltda</T> <T style={{ backgroundColor: color.goldSoft }} c="goldDeep"> Studio Move Ltda </T></T>)}
      {step(2, <T>CNPJ: <T c="muted" style={{ textDecorationLine: 'line-through' }}>11.222.333/0001-81</T> <T style={{ backgroundColor: color.goldSoft }} c="goldDeep"> [falta preencher] </T></T>)}
      {step(3, <T c="muted">Cláusula 1. O valor mensal é de R$ 500,00.</T>)}
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      <T v="title">Terça, 5 de janeiro</T>
      {([['14:00', null], ['15:00', 'Apresentação da proposta'], ['16:00', null]] as [string, string | null][]).map(([h, t], i) => step(i + 1,
        <View style={{ flexDirection: 'row', gap: 14, minHeight: t ? 74 : 34 }}>
          <T v="small" c="muted" num style={{ width: 42 }}>{h}</T>
          <View style={{ flex: 1, borderTopWidth: 1, borderTopColor: color.line }}>
            {t ? <View style={{ backgroundColor: color.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, marginTop: 4 }}><T v="label" c="onPrimary" style={{ fontSize: 15 }}>{t}</T><T v="small" c="onPrimary">Studio Move, com lembrete 30 min antes</T></View> : null}
          </View>
        </View>,
      ))}
    </View>
  );
}

