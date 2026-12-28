import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { ToastData } from '../components/ui';

// Avisos rápidos no rodapé da tela. Os dados de cada tela vêm direto da API.
type Store = { toast: ToastData; say: (msg: string, undo?: () => void) => void; dismiss: () => void };
const Ctx = createContext<Store>(null as unknown as Store);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dismiss = useCallback(() => setToast(null), []);
  const say = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo: undo && (() => { undo(); setToast(null); }), k: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), undo ? 12000 : 5500);
  }, []);
  return <Ctx.Provider value={{ toast, say, dismiss }}>{children}</Ctx.Provider>;
}
