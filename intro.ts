import { createContext, useContext, type RefObject } from 'react';
import type { View } from 'react-native';
export type IntroPhase = 'play' | 'leave' | 'done';
/** Fase da animação de abertura e o lugar onde o logo pousa (o topo da página de apresentação). */
export const IntroCtx = createContext<{ phase: IntroPhase; landing: RefObject<React.ComponentRef<typeof View> | null> }>({ phase: 'done', landing: { current: null } });
export const useIntro = () => useContext(IntroCtx);
