// GitHub de mentira, só para os testes: guarda o dados.json na memória e responde como a API real.
import { deBase64, paraBase64 } from "./github";

export interface GithubFalso {
  buscar: typeof fetch;
  privado: boolean;
  tokenAceito: string;
  arquivo: { texto: string; sha: string } | null;
  /** Força o caminho de arquivo grande (> 1 MB): o conteúdo só vem pela blob. */
  grande: boolean;
  /** Antes da próxima gravação, "outro aparelho" grava isto (para testar gravação ao mesmo tempo). */
  antesDaProximaGravacao: (() => void) | null;
  gravacoes: number;
  pedidos: { metodo: string; url: string; headers: Record<string, string>; corpo: string }[];
}

export function criarGithubFalso(usuario = "pessoa", repositorio = "gestao-dados"): GithubFalso {
  let versao = 0;
  const g: GithubFalso = {
    privado: true,
    tokenAceito: "",
    arquivo: null,
    grande: false,
    antesDaProximaGravacao: null,
    gravacoes: 0,
    pedidos: [],
    buscar: async (entrada, init) => {
      const url = String(entrada);
      const metodo = init?.method ?? "GET";
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const corpo = typeof init?.body === "string" ? init.body : "";
      g.pedidos.push({ metodo, url, headers, corpo });
      const json = (status: number, dados: unknown) => new Response(JSON.stringify(dados), { status, headers: { "Content-Type": "application/json" } });
      if (headers.Authorization !== `Bearer ${g.tokenAceito}`) return json(401, { message: "Bad credentials" });
      const base = `https://api.github.com/repos/${usuario}/${repositorio}`;
      if (!url.startsWith(base)) return json(404, { message: "Not Found" });
      const caminho = url.slice(base.length);
      if (caminho === "" && metodo === "GET") return json(200, { full_name: `${usuario}/${repositorio}`, private: g.privado });
      if (caminho === "/contents/dados.json" && metodo === "GET") {
        if (!g.arquivo) return json(404, { message: "Not Found" });
        return json(200, g.grande ? { sha: g.arquivo.sha, content: "", encoding: "none" } : { sha: g.arquivo.sha, content: paraBase64(g.arquivo.texto), encoding: "base64" });
      }
      if (caminho.startsWith("/git/blobs/") && metodo === "GET") {
        if (!g.arquivo || caminho !== `/git/blobs/${g.arquivo.sha}`) return json(404, { message: "Not Found" });
        return json(200, { sha: g.arquivo.sha, content: paraBase64(g.arquivo.texto), encoding: "base64" });
      }
      if (caminho === "/contents/dados.json" && metodo === "PUT") {
        if (g.antesDaProximaGravacao) { const f = g.antesDaProximaGravacao; g.antesDaProximaGravacao = null; f(); }
        const b = JSON.parse(corpo) as { content: string; sha?: string };
        if (g.arquivo && b.sha !== g.arquivo.sha) return json(409, { message: "conflict" });
        if (!g.arquivo && b.sha) return json(409, { message: "conflict" });
        g.arquivo = { texto: deBase64(b.content), sha: `sha${++versao}` };
        g.gravacoes++;
        return json(200, { content: { sha: g.arquivo.sha } });
      }
      return json(404, { message: "Not Found" });
    },
  };
  return g;
}

/** O "outro aparelho" grava direto no GitHub falso. */
export function gravarDireto(g: GithubFalso, texto: string) {
  g.arquivo = { texto, sha: `externo${Math.random().toString(36).slice(2)}` };
}
