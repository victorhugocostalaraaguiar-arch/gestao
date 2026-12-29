// Preferências pequenas, guardadas no aparelho (fora do backup).

export type Tema = "escuro" | "claro";

const CHAVE_TEMA = "gestao:tema";
const CHAVE_BACKUP = "gestao:ultimoBackup";
const CHAVE_PRIMEIRO_USO = "gestao:primeiroUso";

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave); } catch { return null; }
}
function gravar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); } catch { /* modo privado: ignora */ }
}

export function lerTema(): Tema {
  return ler(CHAVE_TEMA) === "claro" ? "claro" : "escuro";
}

export function aplicarTema(tema: Tema) {
  gravar(CHAVE_TEMA, tema);
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema === "escuro" ? "#0c0d0c" : "#f3f4ef");
}

export function lerUltimoBackup(): string | null {
  return ler(CHAVE_BACKUP);
}
export function marcarBackup(agora = new Date()) {
  gravar(CHAVE_BACKUP, agora.toISOString());
}

export function lerPrimeiroUso(): string {
  let v = ler(CHAVE_PRIMEIRO_USO);
  if (!v) { v = new Date().toISOString(); gravar(CHAVE_PRIMEIRO_USO, v); }
  return v;
}
