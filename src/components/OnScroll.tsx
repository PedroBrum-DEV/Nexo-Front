import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

export type Box = React.ComponentRef<typeof View>;
/** Rolagem da página: posição atual, o conteúdo (para medir) e a altura dele, que muda quando algo abre ou carrega. */
export type ScrollInfo = { y: SharedValue<number>; content: RefObject<Box | null>; height: number };
export const ScrollCtx = createContext<ScrollInfo | null>(null);

/**
 * Bloco que surge ao entrar por baixo da tela e se despede ao sair por cima, acompanhando o dedo nos dois sentidos.
 * from: de onde ele vem. first: já está na tela ao abrir, então só tem a saída.
 */
export default function OnScroll({ children, style, from = 'baixo', first }: { children: ReactNode; style?: StyleProp<ViewStyle>; from?: 'baixo' | 'esquerda' | 'direita'; first?: boolean }) {
  const info = useContext(ScrollCtx);
  const reduced = useReducedMotion();
  const { height: vh } = useWindowDimensions();
  const box = useRef<Box>(null);
  const top = useSharedValue(-1), h = useSharedValue(0); // -1 = ainda sem medida: o bloco fica visível
  const [laid, setLaid] = useState(0);
  const content = info?.content, total = info?.height;
  const measure = useCallback(() => {
    if (content?.current && box.current) box.current.measureLayout(content.current, (_x, y, _w, hh) => { top.set(y); h.set(hh); }, () => {});
  }, [content, top, h]);
  useEffect(measure, [measure, laid, total]);
  const scroll = info?.y;
  const anim = useAnimatedStyle(() => {
    if (reduced || !scroll || top.get() < 0) return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    const at = top.get() - scroll.get();
    const enter = first ? 1 : interpolate(at, [vh * 0.74, vh * 0.98], [1, 0], Extrapolation.CLAMP);
    const leave = interpolate(at + h.get(), [0, first ? Math.min(vh * 0.26, (top.get() + h.get()) * 0.85) : vh * 0.26], [1, 0], Extrapolation.CLAMP);
    const e = 1 - Math.pow(1 - enter, 2), side = from === 'baixo' ? 0 : from === 'esquerda' ? -70 : 70;
    return { opacity: e * (1 - leave), transform: [{ translateX: side * (1 - e) }, { translateY: (from === 'baixo' ? 56 : 0) * (1 - e) - 40 * leave }, { scale: 1 - 0.05 * (1 - e) - 0.05 * leave }] };
  }, [reduced, scroll, vh, from, first]);
  return <View ref={box} style={style} onLayout={(ev) => setLaid(ev.nativeEvent.layout.height + ev.nativeEvent.layout.y)}><Animated.View style={anim}>{children}</Animated.View></View>;
}
