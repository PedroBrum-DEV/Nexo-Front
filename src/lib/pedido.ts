import AsyncStorage from '@react-native-async-storage/async-storage';
// O pedido escrito na página de apresentação espera aqui até a pessoa entrar; o Radar abre com ele preenchido.
const KEY = 'nexo.pedido';
export const keepRequest = (text: string) => AsyncStorage.setItem(KEY, text.trim().slice(0, 300)).catch(() => {});
export async function takeRequest(): Promise<string> {
  try { const v = await AsyncStorage.getItem(KEY); if (v) await AsyncStorage.removeItem(KEY); return v ?? ''; } catch { return ''; }
}
