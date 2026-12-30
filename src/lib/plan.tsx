import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { live, remote } from './api';
import { useAuth } from './auth';
import { demoPlan, readPlan, type MyPlan } from './plans';

// Plano e uso da conta, compartilhados pelas telas: a barra do topo, o Radar, a Íris e a tela Plano e uso mostram sempre o mesmo número.
type Store = { plan: MyPlan | null; error: string; reload: () => Promise<void>; put: (raw: unknown) => MyPlan };
const Ctx = createContext<Store>({ plan: null, error: '', reload: async () => {}, put: (r) => r as MyPlan });
export const usePlan = () => useContext(Ctx);

export function PlanProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [plan, setPlan] = useState<MyPlan | null>(live ? null : demoPlan());
  const [error, setError] = useState('');
  const put = useCallback((raw: unknown) => { const p = readPlan(raw); setPlan(p); setError(''); return p; }, []);
  const reload = useCallback(async () => {
    if (!live) return;
    try { put(await remote.plan()); } catch (e) { setError((e as Error).message); }
  }, [put]);
  const id = user?.document;
  useEffect(() => { if (live) setPlan(null); if (id) reload(); }, [id, reload]);
  // voltou ao app (depois de pagar em outra aba, por exemplo): lê de novo
  useEffect(() => { const s = AppState.addEventListener('change', (v) => { if (v === 'active') reload(); }); return () => s.remove(); }, [reload]);
  const value = useMemo(() => ({ plan, error, reload, put }), [plan, error, reload, put]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
