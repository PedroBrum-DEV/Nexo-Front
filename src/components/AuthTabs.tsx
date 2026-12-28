import { router } from 'expo-router';
import { tabShift } from '../lib/transition';
import { Segmented } from './ui';

type Tab = 'login' | 'cadastro';
/** Entrar e Criar conta lado a lado, no topo das duas telas de acesso. */
export default function AuthTabs({ on }: { on: Tab }) {
  return <Segmented<Tab> value={on} onChange={(k) => { if (k !== on) tabShift(() => router.replace(`/${k}`), `/${k}`, k === 'cadastro' ? 1 : -1); }} options={[['login', 'Entrar'], ['cadastro', 'Criar conta']]} />;
}
