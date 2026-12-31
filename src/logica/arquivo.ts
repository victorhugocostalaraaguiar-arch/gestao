// Entregar um arquivo gerado pelo app (backup) para a pessoa guardar.
import { criarBackup } from "../dados/backup";
import type { TodosOsDados } from "../dados/tipos";

/** Celular ou tablet: lá o menu de compartilhar é o jeito de salvar em Arquivos / iCloud Drive. */
export function ehCelular(nav: Navigator = navigator): boolean {
  return /iPhone|iPad|iPod|Android/i.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
}

export function baixar(file: File, doc: Document = document) {
  const url = URL.createObjectURL(file);
  const a = doc.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * No celular, abre o menu de compartilhar. No computador, baixa o arquivo.
 * Se o compartilhar falhar (o Edge no Windows diz que consegue, mas recusa com NotAllowedError),
 * baixa o arquivo do mesmo jeito.
 * Devolve "cancelado" se a pessoa fechou o menu de compartilhar sem escolher nada.
 */
export async function entregarArquivo(file: File, titulo: string, nav: Navigator = navigator): Promise<"compartilhado" | "baixado" | "cancelado"> {
  if (ehCelular(nav) && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: titulo });
      return "compartilhado";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelado";
      // qualquer outra recusa: cai para o download
    }
  }
  baixar(file);
  return "baixado";
}

/** Entrega um arquivo de backup com estes dados. "cancelado" se a pessoa fechou o menu sem salvar. */
export function baixarBackup(dados: TodosOsDados, nome: string, titulo = "Backup do Gestão") {
  const file = new File([JSON.stringify(criarBackup(dados), null, 2)], nome, { type: "application/json" });
  return entregarArquivo(file, titulo);
}
