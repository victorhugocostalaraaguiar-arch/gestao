import type { LeituraDia, Livro } from "../dados/tipos";

export function progressoLivro(l: Livro): number {
  if (l.totalPaginas <= 0) return 0;
  return Math.min(100, Math.floor((l.paginaAtual / l.totalPaginas) * 100));
}

/** Página nova, sempre entre 0 e o total. */
export function irParaPagina(l: Livro, pagina: number, agoraIso: string): Livro {
  const p = Math.max(0, Math.min(l.totalPaginas || Infinity, Math.round(pagina)));
  return { ...l, paginaAtual: Number.isFinite(p) ? p : 0, atualizadoEm: agoraIso };
}

export function terminar(l: Livro, hoje: string, agoraIso: string): Livro {
  return { ...l, status: "lido", paginaAtual: l.totalPaginas || l.paginaAtual, fimEm: hoje, atualizadoEm: agoraIso };
}

export function lendo(livros: Livro[]): Livro[] {
  return livros.filter((l) => l.status === "lendo").sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}

export function lidos(livros: Livro[]): Livro[] {
  return livros.filter((l) => l.status === "lido").sort((a, b) => b.fimEm.localeCompare(a.fimEm));
}

// ---------- Metas de leitura ----------

/** Soma (ou desconta, se voltou páginas) as páginas lidas no dia. Nunca fica negativo. */
export function registrarPaginas(d: LeituraDia, delta: number, agoraIso: string): LeituraDia {
  if (!delta) return d;
  return { ...d, paginas: Math.max(0, d.paginas + Math.round(delta)), atualizadoEm: agoraIso };
}

/** Livros terminados no ano ("2027"). */
export function lidosNoAno(livros: Livro[], ano: string): number {
  return livros.filter((l) => l.status === "lido" && l.fimEm.startsWith(`${ano}-`)).length;
}

/**
 * Como está a meta de livros do ano.
 * `esperado` = quantos livros já deveriam estar lidos hoje para bater a meta no fim do ano, num ritmo igual.
 */
export function situacaoMetaLivros(lidos: number, alvo: number, hoje: Date) {
  const ano = hoje.getFullYear();
  const inicio = new Date(ano, 0, 1);
  const diasNoAno = Math.round((new Date(ano + 1, 0, 1).getTime() - inicio.getTime()) / 86_400_000);
  const diaDoAno = Math.round((new Date(ano, hoje.getMonth(), hoje.getDate()).getTime() - inicio.getTime()) / 86_400_000) + 1;
  const esperado = alvo > 0 ? Math.floor((alvo * diaDoAno) / diasNoAno) : 0;
  return {
    lidos,
    alvo,
    porcento: alvo > 0 ? Math.min(100, Math.floor((lidos / alvo) * 100)) : 0,
    faltam: Math.max(0, alvo - lidos),
    atras: Math.max(0, esperado - lidos), // 0 = no ritmo (ou à frente)
    batida: alvo > 0 && lidos >= alvo,
  };
}
