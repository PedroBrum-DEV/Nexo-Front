/** No celular a pilha de telas já faz a passagem, e o tema troca com um véu (ThemeContext). Na web, ver transition.web.ts. */
export const pageShift = (go: () => void, _to: string) => go();
export const themeShift = (apply: () => void) => apply();
export const nativeVeil: boolean = true;
export const tabShift = (go: () => void, _to: string, _side: 1 | -1) => go();
export const byTab = () => false;
