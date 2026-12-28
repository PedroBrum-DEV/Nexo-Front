import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------- salvar / compartilhar arquivo ----------
// Navegador: baixa o arquivo. Celular: grava no cache e abre a folha de compartilhamento (Salvar em Arquivos, e-mail, WhatsApp...).
export async function saveFile(filename: string, content: string | ArrayBuffer, mime: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content], { type: typeof content === 'string' ? `${mime};charset=utf-8` : mime }));
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  const f = new File(Paths.cache, filename);
  if (f.exists) f.delete();
  f.create(); f.write(typeof content === 'string' ? content : new Uint8Array(content));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Este aparelho não permite compartilhar arquivos.');
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: filename, UTI: mime === 'application/json' ? 'public.json' : undefined });
}

// PDF: no navegador abre a janela de impressão (escolha "Salvar como PDF"); no celular gera o arquivo e compartilha.
export async function savePdf(html: string, title: string): Promise<void> {
  if (Platform.OS === 'web') {
    // o expo-print na web só chama window.print() (imprimiria a tela do app): o documento vai para um quadro oculto e só ele é impresso
    await new Promise<void>((resolve, reject) => {
      const f = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true'); f.title = title;
      f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;';
      f.onload = () => {
        try { f.contentWindow?.focus(); f.contentWindow?.print(); } catch (e) { f.remove(); reject(e); return; }
        setTimeout(() => { f.remove(); resolve(); }, 2000);
      };
      f.srcdoc = html;
      document.body.appendChild(f);
    });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Este aparelho não permite compartilhar arquivos.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
}
