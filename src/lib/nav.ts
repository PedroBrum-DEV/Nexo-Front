import { router, type Href } from 'expo-router';
// Volta uma tela; se a tela foi aberta por link direto (sem histórico), vai para `to`.
export const leave = (to: '/conta' | '/iris' | '/radar' = '/conta') => (router.canGoBack() ? router.back() : router.replace(to));
// De uma tela interna (empresa, documento) para uma aba: volta para as abas que já estão abertas em vez de empilhar outras.
export const toTab = (href: Href) => (router.canDismiss() ? router.dismissTo(href) : router.navigate(href));
