// Conversa com a API do GitHub para ler e gravar o arquivo de dados num repositório PRIVADO.
// O token só vai no cabeçalho Authorization. Ele nunca entra em endereço, mensagem de erro ou log.

export interface ConfigSincronia {
  usuario: string; // dono do repositório no GitHub
  repositorio: string; // ex.: "gestao-dados"
  token: string;
}

export type TipoErro = "token" | "acesso" | "publico" | "sem-internet" | "concorrencia" | "arquivo" | "outro";

export class ErroSincronia extends Error {
  constructor(public tipo: TipoErro, mensagem: string) {
    super(mensagem);
  }
}

export const ARQUIVO = "dados.json";
const API = "https://api.github.com";
const NOME_OK = /^[A-Za-z0-9._-]{1,100}$/;

export function configValida(c: Partial<ConfigSincronia> | null | undefined): c is ConfigSincronia {
  return !!c && NOME_OK.test(c.usuario ?? "") && NOME_OK.test(c.repositorio ?? "") && /^\S{20,400}$/.test(c.token ?? "");
}

// ---------- Base64 com acentos (UTF-8) ----------

export function paraBase64(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function deBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export interface Github {
  /** Lança ErroSincronia("publico") se o repositório não for privado. */
  conferirPrivado(): Promise<void>;
  /** null se o arquivo ainda não existe. */
  ler(): Promise<{ texto: string; sha: string } | null>;
  /** Grava e devolve a nova versão (sha). sha = versão que estava lá (null para criar). */
  gravar(texto: string, sha: string | null): Promise<string>;
}

export function criarGithub(cfg: ConfigSincronia, buscar: typeof fetch = (...a) => fetch(...a)): Github {
  const base = `${API}/repos/${encodeURIComponent(cfg.usuario)}/${encodeURIComponent(cfg.repositorio)}`;

  async function pedir(caminho: string, init: RequestInit = {}): Promise<Response> {
    let r: Response;
    try {
      r = await buscar(base + caminho, {
        ...init,
        cache: "no-store",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${cfg.token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(init.body ? { "Content-Type": "application/json" } : {}),
        },
      });
    } catch {
      throw new ErroSincronia("sem-internet", "Sem internet. Os dados ficam guardados no aparelho e sincronizam quando a conexão voltar.");
    }
    if (r.status === 401) throw new ErroSincronia("token", "O GitHub recusou o token. Ele pode ter vencido ou sido apagado. Crie um novo e digite em Ajustes.");
    if (r.status === 403 || r.status === 404) {
      throw new ErroSincronia("acesso", `Não achei o repositório ${cfg.usuario}/${cfg.repositorio}, ou o token não tem acesso a ele (Contents: leitura e escrita).`);
    }
    return r;
  }

  return {
    async conferirPrivado() {
      const r = await pedir("");
      if (!r.ok) throw new ErroSincronia("outro", `O GitHub respondeu com erro ${r.status}. Tente de novo mais tarde.`);
      const info = (await r.json()) as { private?: unknown };
      if (info.private !== true) {
        throw new ErroSincronia("publico", `O repositório ${cfg.usuario}/${cfg.repositorio} é público. Por segurança, nada foi enviado. Deixe-o privado no GitHub e tente de novo.`);
      }
    },

    async ler() {
      let r: Response;
      try {
        r = await pedir(`/contents/${ARQUIVO}`);
      } catch (e) {
        // 404 aqui = o arquivo ainda não existe (o repositório já foi conferido antes).
        if (e instanceof ErroSincronia && e.tipo === "acesso") return null;
        throw e;
      }
      if (!r.ok) throw new ErroSincronia("outro", `O GitHub respondeu com erro ${r.status} ao ler os dados.`);
      const j = (await r.json()) as { sha?: string; content?: string; encoding?: string };
      if (!j.sha) throw new ErroSincronia("arquivo", "O arquivo de dados no GitHub está estranho. Nada foi alterado.");
      if (j.encoding === "base64" && j.content) return { texto: deBase64(j.content), sha: j.sha };
      // Arquivo grande (mais de 1 MB): o conteúdo vem pela "blob" do Git.
      const b = await pedir(`/git/blobs/${j.sha}`);
      if (!b.ok) throw new ErroSincronia("outro", `O GitHub respondeu com erro ${b.status} ao ler os dados.`);
      const blob = (await b.json()) as { content?: string };
      if (typeof blob.content !== "string") throw new ErroSincronia("arquivo", "O arquivo de dados no GitHub está estranho. Nada foi alterado.");
      return { texto: deBase64(blob.content), sha: j.sha };
    },

    async gravar(texto, sha) {
      const r = await pedir(`/contents/${ARQUIVO}`, {
        method: "PUT",
        body: JSON.stringify({ message: "Sincronização do Gestão", content: paraBase64(texto), ...(sha ? { sha } : {}) }),
      });
      if (r.status === 409 || r.status === 422) throw new ErroSincronia("concorrencia", "O outro aparelho gravou ao mesmo tempo.");
      if (!r.ok) throw new ErroSincronia("outro", `O GitHub respondeu com erro ${r.status} ao gravar os dados.`);
      const j = (await r.json()) as { content?: { sha?: string } };
      if (!j.content?.sha) throw new ErroSincronia("outro", "O GitHub não confirmou a gravação.");
      return j.content.sha;
    },
  };
}
