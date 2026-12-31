import { criarBackup, ErroBackup, lerBackup } from "../dados/backup";
import { textoEstavel } from "../dados/igual";
import { ErroConcorrencia } from "../dados/local";
import type { Repositorio } from "../dados/repositorio";
import type { TodosOsDados } from "../dados/tipos";
import { criarGithub, ErroSincronia, type ConfigSincronia, type Github, type TipoErro } from "./github";
import { DADOS_VAZIOS, deItens, estaVazio, paraItens, type Itens } from "./itens";
import { diferencas, juntar, resolver, type Conflito, type Escolha } from "./juntar";

export type Estado =
  | { tipo: "desligado" }
  | { tipo: "primeira" } // configurado, mas a primeira sincronização (com backup antes) ainda não foi feita
  | { tipo: "sincronizando" }
  | { tipo: "ok"; em: string }
  | { tipo: "sem-internet" }
  | { tipo: "erro"; erro: TipoErro; mensagem: string }
  | { tipo: "conflitos"; conflitos: Conflito[] };

/** Na primeira vez, com dados nos dois lados: juntar tudo, ficar com os deste aparelho ou com os do outro. */
export type EscolhaPrimeira = "juntar" | "deste" | "outro";

export interface AnalisePrimeira {
  remoto: TodosOsDados | null; // o que está no GitHub (null = ainda não há nada)
  localVazio: boolean;
  remotoVazio: boolean;
  precisaEscolher: boolean;
}

interface Opcoes {
  repo: Repositorio;
  config: () => ConfigSincronia | null;
  github?: (c: ConfigSincronia) => Github;
  online?: () => boolean;
  agora?: () => Date;
}

const MSG_GENERICA = "Não consegui sincronizar. Seus dados continuam guardados no aparelho. Tente de novo.";

export function criarSincronizador(o: Opcoes) {
  const github = o.github ?? ((c) => criarGithub(c));
  const online = o.online ?? (() => globalThis.navigator?.onLine !== false);
  const agora = o.agora ?? (() => new Date());

  let estado: Estado = { tipo: "desligado" };
  const ouvintes = new Set<(e: Estado) => void>();
  const ouvintesDados = new Set<() => void>();
  let rodando: Promise<void> | null = null;
  let deNovo = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendente: { resultado: Itens; conflitos: Conflito[]; L: Itens; R: Itens; remoto: TodosOsDados | null; sha: string | null; primeira?: EscolhaPrimeira } | null = null;
  /** Escolhas já feitas, para não perguntar de novo o mesmo conflito se a sincronização precisar recomeçar. */
  const lembradas = new Map<string, Escolha>();
  const assinatura = (c: Conflito) => `${c.chave}\u0000${textoEstavel(c.local)}\u0000${textoEstavel(c.remoto)}`;

  function mudar(e: Estado) {
    estado = e;
    for (const f of ouvintes) f(e);
  }

  function erroParaEstado(e: unknown): Estado {
    if (e instanceof ErroSincronia) return e.tipo === "sem-internet" ? { tipo: "sem-internet" } : { tipo: "erro", erro: e.tipo, mensagem: e.message };
    if (e instanceof ErroBackup) {
      const maisNovo = e.message.includes("versão mais nova");
      return {
        tipo: "erro", erro: "arquivo",
        mensagem: maisNovo
          ? "O outro aparelho está com uma versão mais nova do Gestão. Feche e abra o app para atualizar. Nada foi alterado neste aparelho."
          : "O arquivo de dados no GitHub está com problema. Nada foi alterado neste aparelho.",
      };
    }
    return { tipo: "erro", erro: "outro", mensagem: MSG_GENERICA }; // nunca repassa a mensagem original (não arrisca vazar nada)
  }

  async function lerRemoto(gh: Github) {
    await gh.conferirPrivado(); // se for público, para aqui: nada é enviado
    const r = await gh.ler();
    return { remoto: r ? lerBackup(r.texto).dados : null, sha: r?.sha ?? null };
  }

  /** Grava neste aparelho e no GitHub o resultado da junção. */
  async function concluir(gh: Github, resultado: Itens, L: Itens, R: Itens, remoto: TodosOsDados | null, sha: string | null) {
    const mudancas = diferencas(L, resultado);
    if (mudancas.length) {
      await o.repo.aplicarMudancas(mudancas); // ErroConcorrencia se algo mudou aqui no meio
      for (const f of ouvintesDados) f();
    }
    // A partir daqui, este aparelho já tem tudo o que estava no GitHub.
    await o.repo.salvarSincronia({ base: remoto ?? DADOS_VAZIOS, sha, em: agora().toISOString() });
    let novoSha = sha;
    if (!remoto || diferencas(R, resultado).length) {
      const texto = JSON.stringify(criarBackup(deItens(resultado), agora()), null, 2);
      novoSha = await gh.gravar(texto, sha); // ErroSincronia("concorrencia") se o outro gravou antes
    }
    await o.repo.salvarSincronia({ base: deItens(resultado), sha: novoSha, em: agora().toISOString() });
  }

  async function rodar(primeira?: EscolhaPrimeira) {
    const cfg = o.config();
    if (!cfg) return mudar({ tipo: "desligado" });
    const gh = github(cfg);
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const sinc = await o.repo.lerSincronia();
      if (!sinc && !primeira) return mudar({ tipo: "primeira" });
      if (!online()) return mudar({ tipo: "sem-internet" });
      mudar({ tipo: "sincronizando" });
      try {
        const { remoto, sha } = await lerRemoto(gh);
        const L = paraItens(await o.repo.lerTudo());
        const R = paraItens(remoto ?? DADOS_VAZIOS);
        let resultado: Itens;
        let conflitos: Conflito[] = [];
        if (sinc) ({ resultado, conflitos } = juntar(paraItens(sinc.base), L, R));
        else if (primeira === "deste") resultado = L;
        else if (primeira === "outro") resultado = R;
        else ({ resultado, conflitos } = juntar(null, L, R));

        const sem = conflitos.filter((c) => !lembradas.has(assinatura(c)));
        if (sem.length) {
          pendente = { resultado, conflitos, L, R, remoto, sha, primeira: sinc ? undefined : primeira };
          return mudar({ tipo: "conflitos", conflitos: sem });
        }
        if (conflitos.length) resultado = resolver(resultado, conflitos, Object.fromEntries(conflitos.map((c) => [c.chave, lembradas.get(assinatura(c))!])));
        await concluir(gh, resultado, L, R, remoto, sha);
        lembradas.clear();
        return mudar({ tipo: "ok", em: agora().toISOString() });
      } catch (e) {
        const tentarDeNovo = e instanceof ErroConcorrencia || (e instanceof ErroSincronia && e.tipo === "concorrencia");
        if (!tentarDeNovo) return mudar(erroParaEstado(e));
      }
    }
    mudar({ tipo: "erro", erro: "concorrencia", mensagem: "Os dois aparelhos estão gravando ao mesmo tempo. Tente de novo em instantes." });
  }

  /** Uma sincronização por vez; se pedirem outra no meio, roda mais uma no fim. */
  function enfileirar(f: () => Promise<void>): Promise<void> {
    if (rodando) {
      deNovo = true;
      return rodando;
    }
    rodando = (async () => {
      try {
        await f();
        while (deNovo && estado.tipo !== "conflitos") {
          deNovo = false;
          await rodar();
        }
      } finally {
        rodando = null;
        deNovo = false;
      }
    })();
    return rodando;
  }

  return {
    estado: () => estado,
    assinar(f: (e: Estado) => void) {
      ouvintes.add(f);
      return () => { ouvintes.delete(f); };
    },
    /** Avisa quando a sincronização mudou dados deste aparelho (para as telas recarregarem). */
    aoMudarDados(f: () => void) {
      ouvintesDados.add(f);
      return () => { ouvintesDados.delete(f); };
    },
    sincronizar: () => enfileirar(() => rodar()),
    /** Depois de uma mudança: espera um pouco, para juntar várias mudanças seguidas numa só sincronização. */
    agendar(ms = 3000) {
      if (!o.config() || estado.tipo === "primeira" || estado.tipo === "conflitos") return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; void enfileirar(() => rodar()); }, ms);
    },
    /** Primeira vez: confere o repositório e diz o que tem lá, sem mudar nada. */
    async analisarPrimeira(): Promise<AnalisePrimeira> {
      const cfg = o.config();
      if (!cfg) throw new ErroSincronia("token", "Digite o usuário, o repositório e o token primeiro.");
      try {
        const { remoto } = await lerRemoto(github(cfg));
        const localVazio = estaVazio(await o.repo.lerTudo());
        const remotoVazio = !remoto || estaVazio(remoto);
        return { remoto, localVazio, remotoVazio, precisaEscolher: !localVazio && !remotoVazio };
      } catch (e) {
        const st = erroParaEstado(e);
        throw new ErroSincronia(st.tipo === "erro" ? st.erro : "sem-internet", st.tipo === "erro" ? st.mensagem : "Sem internet. Conecte e tente de novo.");
      }
    },
    /** Primeira sincronização. A tela só chama depois de a pessoa baixar o backup. */
    primeira: (escolha: EscolhaPrimeira) => enfileirar(() => rodar(escolha)),
    /** A pessoa escolheu o que fazer em cada conflito. */
    resolverConflitos(escolhas: Record<string, Escolha>) {
      return enfileirar(async () => {
        const p = pendente;
        const cfg = o.config();
        if (!p || !cfg) return rodar();
        for (const c of p.conflitos) if (escolhas[c.chave]) lembradas.set(assinatura(c), escolhas[c.chave]);
        pendente = null;
        await rodar(p.primeira);
      });
    },
    /** Desliga neste aparelho: esquece o token e o estado. Os dados do aparelho e do GitHub ficam como estão. */
    async desligar(apagarConfig: () => void) {
      if (timer) clearTimeout(timer);
      apagarConfig();
      pendente = null;
      lembradas.clear();
      await o.repo.apagarSincronia();
      mudar({ tipo: "desligado" });
    },
  };
}

export type Sincronizador = ReturnType<typeof criarSincronizador>;
