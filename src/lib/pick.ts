import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';

const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
/** Abre o seletor de arquivos (Word ou texto) e devolve o conteúdo em base64. null = a pessoa fechou sem escolher. */
export async function pickDocument(): Promise<{ name: string; base64: string } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: Platform.OS === 'web' ? [WORD, '.docx', 'text/plain', '.txt'] : [WORD, 'text/plain'], base64: true });
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  if ((a.size ?? 0) > 2_000_000) throw new Error('O arquivo passa de 2 MB. Tire imagens grandes e tente de novo.');
  const base64 = Platform.OS === 'web' ? a.base64 : await new File(a.uri).base64();
  if (!base64) throw new Error('Não consegui ler o arquivo.');
  return { name: a.name, base64: base64.replace(/^data:[^,]*,/, '') };
}
