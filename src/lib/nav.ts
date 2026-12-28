import { Dimensions } from 'react-native';
import { router, type Href } from 'expo-router';
import { WIDE } from './layout';
// Volta uma tela; se a tela foi aberta por link direto (sem histórico), vai para `to`.
export const leave = (to: '/conta' | '/iris' | '/radar' = '/conta') => (router.canGoBack() ? router.back() : router.replace(to));
// De uma tela interna (empresa, documento) para uma aba: volta para as abas que já estão abertas em vez de empilhar outras.
export const toTab = (href: Href) => (router.canDismiss() ? router.dismissTo(href) : router.navigate(href));
/** Abre a conversa com a Íris: ao lado da lista no computador, em tela cheia no celular. empresa "geral" = conversa sem empresa. */
export function openChat(empresa: string, doc?: { id: string; title: string } | null, wide = Dimensions.get('window').width >= WIDE) {
  const extra = { doc: doc?.id, titulo: doc?.title };
  if (wide) toTab({ pathname: '/iris', params: { empresa, ...extra } });
  else router.push({ pathname: '/conversa/[id]', params: { id: empresa, ...(doc ? { doc: doc.id, titulo: doc.title } : {}) } });
}
