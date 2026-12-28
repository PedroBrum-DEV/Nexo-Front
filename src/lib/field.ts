import { useEffect, useRef, type RefObject } from 'react';
import { Platform } from 'react-native';

/**
 * Web: alguns preenchimentos automáticos (navegador, gerenciador de senhas) escrevem no campo sem avisar o React.
 * O estado fica vazio e o primeiro redesenho apaga o texto de todos os campos da tela. Por isso, antes de cada toque,
 * tecla ou perda de foco, um único ouvinte passa para o estado o que está de verdade em TODOS os campos, de uma vez.
 */
const fields = new Set<() => void>();
const syncAll = () => fields.forEach((f) => f());
const EVENTS = ['pointerdown', 'keydown', 'focusout', 'click'] as const;

export function useAutofillSync(ref: RefObject<unknown>, value: string | undefined, onChange?: (v: string) => void) {
  const last = useRef({ value, onChange });
  last.current = { value, onChange };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const sync = () => {
      const v = (ref.current as { value?: unknown } | null)?.value;
      if (typeof v === 'string' && last.current.value !== undefined && v !== last.current.value) last.current.onChange?.(v);
    };
    if (!fields.size) EVENTS.forEach((e) => document.addEventListener(e, syncAll, true));
    fields.add(sync);
    return () => { fields.delete(sync); if (!fields.size) EVENTS.forEach((e) => document.removeEventListener(e, syncAll, true)); };
  }, [ref]);
}
