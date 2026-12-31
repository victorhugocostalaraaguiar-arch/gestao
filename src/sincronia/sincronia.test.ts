import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarBackup, lerBackup, VERSAO_BACKUP } from "../dados/backup";
import { criarRepositorioLocal } from "../dados/local";
import type { Repositorio } from "../dados/repositorio";
import type { Livro, Meta } from "../dados/tipos";
import { lerConfig, salvarConfig } from "./config";
import { configValida, criarGithub, ErroSincronia, type ConfigSincronia } from "./github";
import { criarGithubFalso, gravarDireto, type GithubFalso } from "./githubFalso";
import { criarSincronizador } from "./sincronizador";

const TOKEN = "github_pat_TESTE_nao_eh_real_1234567890";
const CFG: ConfigSincronia = { usuario: "pessoa", repositorio: "gestao-dados", token: TOKEN };
let n = 0;

const livro = (id: string, paginaAtual = 0): Livro => ({
  id, titulo: `Livro ${id}`, autor: "", paginaAtual, totalPaginas: 300, status: "lendo", fimEm: "", notas: [], criadoEm: "", atualizadoEm: `t${paginaAtual}`,
});

function aparelho(g: GithubFalso, opcoes: { online?: () => boolean } = {}) {
  const repo = criarRepositorioLocal(`sinc-${++n}`);
  const s = criarSincronizador({ repo, config: () => CFG, github: (c) => criarGithub(c, g.buscar), ...opcoes });
  return { repo, s };
}

function novoGithub() {
  const g = criarGithubFalso();
  g.tokenAceito = TOKEN;
  return g;
}

const paginas = async (repo: Repositorio, id: string) => (await repo.listarLivros()).find((l) => l.id === id)?.paginaAtual;

afterEach(() => vi.restoreAllMocks());

describe("metas automáticas e a sincronização", () => {
  it("a fonte, o depósito escolhido e os dias fora do Hevy chegam ao outro aparelho", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.s.primeira("juntar");
    const iphone = aparelho(g);
    await iphone.s.primeira("juntar");
    const meta: Meta = {
      id: "t1", tipo: "mes", periodo: "2026-12", titulo: "Treinar", atual: 2, alvo: 12, unidade: "dias",
      fonte: "treinos", diasExtras: ["2026-12-03"], criadaEm: "c", atualizadoEm: "a1",
    };
    await iphone.repo.salvarMeta(meta);
    await iphone.s.sincronizar();
    await pc.s.sincronizar();
    expect(await pc.repo.listarMetas()).toEqual([meta]);
    // o PC soma uma corrida; o iPhone recebe
    await pc.repo.salvarMeta({ ...meta, diasExtras: ["2026-12-03", "2026-12-07"], atualizadoEm: "a2" });
    await pc.s.sincronizar();
    await iphone.s.sincronizar();
    expect((await iphone.repo.listarMetas())[0].diasExtras).toEqual(["2026-12-03", "2026-12-07"]);
  });

  it("um aparelho com o app antigo não estraga nada: recusa e pede para atualizar", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a", 5));
    await pc.s.primeira("juntar");
    const antes = g.arquivo!.texto;
    // Simula um arquivo gravado por uma versão mais nova do app.
    gravarDireto(g, JSON.stringify({ ...JSON.parse(antes), versao: VERSAO_BACKUP + 1 }));
    const depois = g.arquivo!.texto;
    await pc.s.sincronizar();
    expect(pc.s.estado()).toMatchObject({ tipo: "erro", erro: "arquivo" });
    expect((pc.s.estado() as { mensagem: string }).mensagem).toMatch(/versão mais nova.*Feche e abra o app/);
    expect(g.arquivo!.texto).toBe(depois); // não gravou por cima
    expect(await paginas(pc.repo, "a")).toBe(5); // e não mexeu no aparelho
  });
});

describe("primeira sincronização", () => {
  it("GitHub vazio: envia os dados deste aparelho; o outro aparelho, vazio, recebe", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a", 10));
    expect((await pc.s.analisarPrimeira()).precisaEscolher).toBe(false);
    await pc.s.primeira("juntar");
    expect(pc.s.estado().tipo).toBe("ok");
    expect(lerBackup(g.arquivo!.texto).dados.livros).toHaveLength(1);

    const iphone = aparelho(g);
    expect(await iphone.s.analisarPrimeira()).toMatchObject({ localVazio: true, remotoVazio: false, precisaEscolher: false });
    await iphone.s.primeira("juntar");
    expect(await paginas(iphone.repo, "a")).toBe(10);
  });

  it("sem a primeira sincronização (que pede backup), não sincroniza sozinho", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.s.sincronizar();
    expect(pc.s.estado().tipo).toBe("primeira");
    expect(g.pedidos).toHaveLength(0);
  });

  it("dados nos dois lados: pede para escolher; 'juntar' não apaga nada", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("do-pc"));
    await pc.s.primeira("juntar");
    const iphone = aparelho(g);
    await iphone.repo.salvarLivro(livro("do-iphone"));
    expect((await iphone.s.analisarPrimeira()).precisaEscolher).toBe(true);
    await iphone.s.primeira("juntar");
    expect((await iphone.repo.listarLivros()).map((l) => l.id).sort()).toEqual(["do-iphone", "do-pc"]);
    expect(lerBackup(g.arquivo!.texto).dados.livros).toHaveLength(2);
  });

  it("'ficar com os do outro aparelho' troca os deste pelos do GitHub", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("do-pc"));
    await pc.s.primeira("juntar");
    const iphone = aparelho(g);
    await iphone.repo.salvarLivro(livro("do-iphone"));
    await iphone.s.primeira("outro");
    expect((await iphone.repo.listarLivros()).map((l) => l.id)).toEqual(["do-pc"]);
  });

  it("'ficar com os deste aparelho' troca os do GitHub pelos deste", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("do-pc"));
    await pc.s.primeira("juntar");
    const iphone = aparelho(g);
    await iphone.repo.salvarLivro(livro("do-iphone"));
    await iphone.s.primeira("deste");
    expect(lerBackup(g.arquivo!.texto).dados.livros.map((l) => l.id)).toEqual(["do-iphone"]);
  });
});

describe("sincronizar depois", () => {
  async function doisAparelhos() {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a"));
    await pc.repo.salvarLivro(livro("b"));
    await pc.s.primeira("juntar");
    const iphone = aparelho(g);
    await iphone.s.primeira("juntar");
    return { g, pc, iphone };
  }

  it("a mudança de um aparelho chega ao outro", async () => {
    const { pc, iphone } = await doisAparelhos();
    await iphone.repo.salvarLivro(livro("a", 42));
    await iphone.s.sincronizar();
    await pc.s.sincronizar();
    expect(await paginas(pc.repo, "a")).toBe(42);
  });

  it("os dois mudaram itens diferentes: junta sem perguntar e sem perder nada", async () => {
    const { pc, iphone } = await doisAparelhos();
    await pc.repo.salvarLivro(livro("a", 10));
    await iphone.repo.salvarLivro(livro("b", 20));
    await pc.s.sincronizar();
    await iphone.s.sincronizar();
    await pc.s.sincronizar();
    for (const ap of [pc, iphone]) {
      expect(await paginas(ap.repo, "a")).toBe(10);
      expect(await paginas(ap.repo, "b")).toBe(20);
    }
  });

  it("apagou num aparelho e o outro não mexeu: apaga nos dois", async () => {
    const { pc, iphone } = await doisAparelhos();
    await pc.repo.apagarLivro("b");
    await iphone.repo.salvarLivro(livro("a", 5)); // o iPhone mudou outra coisa
    await pc.s.sincronizar();
    await iphone.s.sincronizar();
    expect((await iphone.repo.listarLivros()).map((l) => l.id)).toEqual(["a"]);
    expect(iphone.s.estado().tipo).toBe("ok");
  });

  it("o mesmo item mudou nos dois: pergunta, e só grava depois da escolha", async () => {
    const { g, pc, iphone } = await doisAparelhos();
    await pc.repo.salvarLivro(livro("a", 10));
    await pc.s.sincronizar();
    await iphone.repo.salvarLivro(livro("a", 20));
    const gravacoesAntes = g.gravacoes;
    await iphone.s.sincronizar();
    const e = iphone.s.estado();
    expect(e.tipo).toBe("conflitos");
    if (e.tipo !== "conflitos") return;
    expect(e.conflitos.map((c) => c.chave)).toEqual(["livros/a"]);
    expect(g.gravacoes).toBe(gravacoesAntes); // nada foi enviado
    expect(await paginas(iphone.repo, "a")).toBe(20); // nada foi trocado aqui

    await iphone.s.resolverConflitos({ "livros/a": "remoto" });
    expect(iphone.s.estado().tipo).toBe("ok");
    expect(await paginas(iphone.repo, "a")).toBe(10);
  });

  it("apagou num aparelho e o outro alterou: pergunta; escolher manter traz de volta", async () => {
    const { pc, iphone } = await doisAparelhos();
    await pc.repo.salvarLivro(livro("b", 77));
    await pc.s.sincronizar();
    await iphone.repo.apagarLivro("b");
    await iphone.s.sincronizar();
    const e = iphone.s.estado();
    expect(e.tipo === "conflitos" && e.conflitos[0]).toMatchObject({ chave: "livros/b", local: undefined });
    await iphone.s.resolverConflitos({ "livros/b": "remoto" });
    expect(await paginas(iphone.repo, "b")).toBe(77);
  });

  it("o outro aparelho gravou ao mesmo tempo: lê de novo e junta, sem sobrescrever", async () => {
    const { g, pc, iphone } = await doisAparelhos();
    await iphone.repo.salvarLivro(livro("a", 1));
    await iphone.s.sincronizar();
    // Quando o PC for gravar, o iPhone grava antes dele.
    await pc.repo.salvarLivro(livro("b", 2));
    const doIphone = g.arquivo!.texto;
    g.antesDaProximaGravacao = () => {
      const d = lerBackup(doIphone).dados;
      d.livros = d.livros.map((l) => (l.id === "a" ? livro("a", 3) : l));
      gravarDireto(g, JSON.stringify(criarBackup(d)));
    };
    await pc.s.sincronizar();
    expect(pc.s.estado().tipo).toBe("ok");
    const noGithub = lerBackup(g.arquivo!.texto).dados.livros;
    expect(noGithub.find((l) => l.id === "a")!.paginaAtual).toBe(3);
    expect(noGithub.find((l) => l.id === "b")!.paginaAtual).toBe(2);
  });

  it("uma mudança feita aqui durante a sincronização não se perde", async () => {
    const { pc, iphone } = await doisAparelhos();
    await iphone.repo.salvarLivro(livro("a", 9));
    await iphone.s.sincronizar();
    // O PC muda o livro "a" bem no meio (depois de ler os dados, antes de gravar).
    const ler = pc.repo.lerTudo.bind(pc.repo);
    let primeiraVez = true;
    pc.repo.lerTudo = async () => {
      const d = await ler();
      if (primeiraVez) { primeiraVez = false; await pc.repo.salvarLivro(livro("a", 50)); }
      return d;
    };
    await pc.s.sincronizar();
    // A mudança do meio é do PC e mudou o mesmo item que o iPhone: vira pergunta, não é apagada.
    expect(pc.s.estado().tipo).toBe("conflitos");
    expect(await paginas(pc.repo, "a")).toBe(50);
  });

  it("arquivo grande (mais de 1 MB no GitHub) também funciona", async () => {
    const { g, pc, iphone } = await doisAparelhos();
    g.grande = true;
    await iphone.repo.salvarLivro(livro("a", 33));
    await iphone.s.sincronizar();
    await pc.s.sincronizar();
    expect(await paginas(pc.repo, "a")).toBe(33);
  });
});

describe("proteções", () => {
  it("repositório público: não envia nada e avisa", async () => {
    const g = novoGithub();
    g.privado = false;
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a"));
    await expect(pc.s.analisarPrimeira()).rejects.toThrow(/é público/);
    await pc.s.primeira("juntar");
    const e = pc.s.estado();
    expect(e).toMatchObject({ tipo: "erro", erro: "publico" });
    expect(g.pedidos.every((p) => p.metodo === "GET")).toBe(true);
    expect(g.arquivo).toBeNull();
  });

  it("se o repositório ficar público depois, para de enviar", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.s.primeira("juntar");
    g.privado = false;
    await pc.repo.salvarLivro(livro("novo"));
    const antes = g.gravacoes;
    await pc.s.sincronizar();
    expect(pc.s.estado()).toMatchObject({ tipo: "erro", erro: "publico" });
    expect(g.gravacoes).toBe(antes);
  });

  it("sem internet: não tenta, avisa e sincroniza quando voltar", async () => {
    const g = novoGithub();
    let conectado = true;
    const pc = aparelho(g, { online: () => conectado });
    await pc.s.primeira("juntar");
    conectado = false;
    await pc.repo.salvarLivro(livro("offline", 7));
    const pedidos = g.pedidos.length;
    await pc.s.sincronizar();
    expect(pc.s.estado().tipo).toBe("sem-internet");
    expect(g.pedidos.length).toBe(pedidos);
    conectado = true;
    await pc.s.sincronizar();
    expect(lerBackup(g.arquivo!.texto).dados.livros.map((l) => l.id)).toEqual(["offline"]);
  });

  it("a rede caiu no meio: avisa 'sem internet' e não perde nada", async () => {
    const g = novoGithub();
    const repo = criarRepositorioLocal(`sinc-${++n}`);
    const s = criarSincronizador({ repo, config: () => CFG, github: (c) => criarGithub(c, () => Promise.reject(new TypeError("Failed to fetch"))) });
    await repo.salvarLivro(livro("a"));
    await s.primeira("juntar");
    expect(s.estado().tipo).toBe("sem-internet");
    expect(await repo.listarLivros()).toHaveLength(1);
    expect(g.arquivo).toBeNull();
  });

  it("token recusado: avisa sem mostrar o token e não apaga nada", async () => {
    const g = novoGithub();
    g.tokenAceito = "outro-token-qualquer-123456789";
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a"));
    await pc.s.primeira("juntar");
    const e = pc.s.estado();
    expect(e).toMatchObject({ tipo: "erro", erro: "token" });
    expect(JSON.stringify(e)).not.toContain(TOKEN);
    expect(await pc.repo.listarLivros()).toHaveLength(1);
  });

  it("o token nunca vai para o arquivo do GitHub, para o backup, para o endereço ou para o console", async () => {
    const espioes = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m));
    const armazem = new Map<string, string>();
    const local = { getItem: (k: string) => armazem.get(k) ?? null, setItem: (k: string, v: string) => void armazem.set(k, v), removeItem: (k: string) => void armazem.delete(k) } as unknown as Storage;
    salvarConfig(CFG, local);
    expect(lerConfig(local)).toEqual(CFG);

    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a"));
    await pc.s.primeira("juntar");
    await pc.repo.salvarLivro(livro("a", 3));
    await pc.s.sincronizar();

    expect(g.arquivo!.texto).not.toContain(TOKEN);
    expect(JSON.stringify(criarBackup(await pc.repo.lerTudo()))).not.toContain(TOKEN);
    expect(JSON.stringify(await pc.repo.lerSincronia())).not.toContain(TOKEN);
    for (const p of g.pedidos) {
      expect(p.url).not.toContain(TOKEN);
      expect(p.corpo).not.toContain(TOKEN);
      expect(p.url.startsWith("https://api.github.com/")).toBe(true);
    }
    for (const e of espioes) expect(JSON.stringify(e.mock.calls)).not.toContain(TOKEN);
  });

  it("confere o formato do usuário, do repositório e do token antes de usar", () => {
    expect(configValida(CFG)).toBe(true);
    expect(configValida({ ...CFG, repositorio: "../outro" })).toBe(false);
    expect(configValida({ ...CFG, token: "curto" })).toBe(false);
    expect(configValida({ ...CFG, usuario: "" })).toBe(false);
  });

  it("um arquivo estragado no GitHub não muda nada neste aparelho", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a"));
    await pc.s.primeira("juntar");
    gravarDireto(g, "{ isto não é json");
    await pc.s.sincronizar();
    expect(pc.s.estado()).toMatchObject({ tipo: "erro", erro: "arquivo" });
    expect(await pc.repo.listarLivros()).toHaveLength(1);
  });

  it("desligar esquece o token e o estado, mas mantém os dados", async () => {
    const g = novoGithub();
    const pc = aparelho(g);
    await pc.repo.salvarLivro(livro("a"));
    await pc.s.primeira("juntar");
    let apagou = false;
    await pc.s.desligar(() => { apagou = true; });
    expect(apagou).toBe(true);
    expect(await pc.repo.lerSincronia()).toBeNull();
    expect(await pc.repo.listarLivros()).toHaveLength(1);
    expect(pc.s.estado().tipo).toBe("desligado");
  });

  it("erros do GitHub viram mensagens em português", async () => {
    const gh = criarGithub(CFG, async () => new Response("{}", { status: 404 }));
    await expect(gh.conferirPrivado()).rejects.toBeInstanceOf(ErroSincronia);
    await expect(gh.conferirPrivado()).rejects.toThrow(/Não achei o repositório pessoa\/gestao-dados/);
  });
});
