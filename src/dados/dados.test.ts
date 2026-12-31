import "fake-indexeddb/auto";
import { openDB } from "idb";
import { describe, expect, it } from "vitest";
import { criarBackup, ErroBackup, lerBackup } from "./backup";
import { criarRepositorioLocal } from "./local";
import type { TodosOsDados } from "./tipos";

let n = 0;
const novoRepo = () => criarRepositorioLocal(`teste-${++n}`);

const exemplo: TodosOsDados = {
  dias: [{ data: "2026-12-29", metas: [{ id: "m1", titulo: "Treino", feita: true }], rotinaFeita: ["r1"], bom: "Almocei com a família", atualizadoEm: "2026-12-29T10:00:00.000Z" }],
  metas: [{ id: "g1", tipo: "mes", periodo: "2026-12", titulo: "Ler 2 livros", atual: 1, alvo: 2, unidade: "livros", criadaEm: "2026-12-01T00:00:00.000Z", atualizadoEm: "2026-12-29T00:00:00.000Z" }],
  rotina: [{ id: "r1", diaSemana: 2, hora: "07:00", titulo: "Treino", detalhe: "", atualizadoEm: "2026-12-01T00:00:00.000Z" }],
  anotacoes: [{ id: "a1", tipo: "ideia", texto: "App de receitas", concluida: false, criadaEm: "2026-12-29T09:00:00.000Z", atualizadoEm: "2026-12-29T09:00:00.000Z" }],
  vendas: [{ id: "v1", cliente: "Ana", contato: "(11) 98765-4321", oQue: "Site", valor: 150_000, status: "pago", chamarEm: "2027-01-10", fechadoEm: "2026-12-10", pagoEm: "2026-12-15", criadaEm: "2026-12-01T00:00:00.000Z", atualizadoEm: "2026-12-15T00:00:00.000Z" }],
  lancamentos: [
    { id: "venda-v1", tipo: "entrada", valor: 150_000, descricao: "Ana · Site", data: "2026-12-15", pote: "dividir", origem: { tipo: "venda", vendaId: "v1" }, criadoEm: "2026-12-15T00:00:00.000Z", atualizadoEm: "2026-12-15T00:00:00.000Z" },
    { id: "dep-familia-2026-12", tipo: "entrada", valor: 50_000, descricao: "Depósito · Família", data: "2026-12-05", pote: "sonhos", origem: { tipo: "deposito", depositoId: "familia", mes: "2026-12" }, criadoEm: "2026-12-05T00:00:00.000Z", atualizadoEm: "2026-12-05T00:00:00.000Z" },
    { id: "g1", tipo: "gasto", valor: 3_990, descricao: "Pizza", data: "2026-12-20", pote: "viver", origem: { tipo: "manual" }, criadoEm: "2026-12-20T00:00:00.000Z", atualizadoEm: "2026-12-20T00:00:00.000Z" },
  ],
  depositosFixos: [{ id: "familia", nome: "Família", valor: 50_000, ativo: true, criadoEm: "2026-12-01T00:00:00.000Z", atualizadoEm: "2026-12-01T00:00:00.000Z" }],
  metaSonhos: { valor: 2_000_000, prazo: "2027-12", atualizadoEm: "2026-12-01T00:00:00.000Z" },
  etapas: [{ id: "e1", titulo: "Tirar passaporte", feita: true, feitaEm: "2026-12-10", ordem: 1, atualizadoEm: "2026-12-10T00:00:00.000Z" }],
  livros: [{ id: "b1", titulo: "Um livro", autor: "Alguém", paginaAtual: 40, totalPaginas: 300, status: "lendo", fimEm: "", notas: [{ id: "n1", pagina: 12, texto: "Boa ideia, com vírgula", criadaEm: "2026-12-11T00:00:00.000Z" }], criadoEm: "2026-12-01T00:00:00.000Z", atualizadoEm: "2026-12-11T00:00:00.000Z" }],
  series: [{ id: "hevy|2026-12-26T18:05|supino|1", data: "2026-12-26", inicio: "2026-12-26T18:05", treino: "Treino A", exercicio: "Supino", serie: 1, tipo: "normal", pesoKg: 62.5, reps: 8 }],
  refeicoes: [{ id: "r1", hora: "07:30", nome: "Café da manhã", itens: "Ovos e fruta", atualizadoEm: "2026-12-01T00:00:00.000Z" }],
  dietaDias: [{ data: "2026-12-29", feitas: ["r1"], atualizadoEm: "2026-12-29T08:00:00.000Z" }],
  metaLeitura: { livrosAno: 12, paginasDia: 20, atualizadoEm: "2026-12-29T08:00:00.000Z" },
  leituraDias: [{ data: "2026-12-29", paginas: 14, atualizadoEm: "2026-12-29T21:00:00.000Z" }],
};

/** O banco devolve as listas em ordem de id; para comparar, ordena igual. */
const ordenar = (d: TodosOsDados): TodosOsDados => {
  const porId = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => a.id.localeCompare(b.id));
  return { ...d, metas: porId(d.metas), rotina: porId(d.rotina), anotacoes: porId(d.anotacoes), vendas: porId(d.vendas), lancamentos: porId(d.lancamentos), depositosFixos: porId(d.depositosFixos), etapas: porId(d.etapas), livros: porId(d.livros), series: porId(d.series), refeicoes: porId(d.refeicoes) };
};

const vazio: TodosOsDados = { dias: [], metas: [], rotina: [], anotacoes: [], vendas: [], lancamentos: [], depositosFixos: [], metaSonhos: null, etapas: [], livros: [], series: [], refeicoes: [], dietaDias: [], metaLeitura: null, leituraDias: [] };

describe("guardar no aparelho", () => {
  it("um dia que nunca foi aberto vem vazio", async () => {
    const dia = await novoRepo().lerDia("2026-12-29");
    expect(dia.metas).toEqual([]);
    expect(dia.bom).toBe("");
  });

  it("guarda e lê o dia de volta", async () => {
    const repo = novoRepo();
    await repo.salvarDia(exemplo.dias[0]);
    expect(await repo.lerDia("2026-12-29")).toEqual(exemplo.dias[0]);
  });

  it("troca a rotina de um dia da semana sem mexer nos outros", async () => {
    const repo = novoRepo();
    await repo.salvarItemRotina({ ...exemplo.rotina[0], id: "ter" });
    await repo.salvarItemRotina({ ...exemplo.rotina[0], id: "qua", diaSemana: 3 });
    await repo.substituirRotinaDoDia(2, [{ ...exemplo.rotina[0], id: "ter-novo" }]);
    const ids = (await repo.listarRotina()).map((i) => i.id).sort();
    expect(ids).toEqual(["qua", "ter-novo"]);
  });

  it("sabe quando está vazio (primeiro uso)", async () => {
    const repo = novoRepo();
    expect(await repo.estaVazio()).toBe(true);
    await repo.salvarMeta(exemplo.metas[0]);
    expect(await repo.estaVazio()).toBe(false);
  });
});

describe("metas automáticas no aparelho", () => {
  it("trocar a fonte e voltar para manual não perde o número manual", async () => {
    const repo = novoRepo();
    const m = { ...exemplo.metas[0], atual: 7, alvo: 10 };
    await repo.salvarMeta(m);
    await repo.salvarMeta({ ...m, fonte: "livros" });
    expect((await repo.listarMetas())[0]).toMatchObject({ fonte: "livros", atual: 7 });
    await repo.salvarMeta({ ...m, fonte: "manual" });
    expect((await repo.listarMetas())[0]).toMatchObject({ fonte: "manual", atual: 7 });
  });
});

describe("atualização do banco (versão 4 → 5)", () => {
  it("não apaga nada e a gaveta da sincronização fica fora do backup", async () => {
    const nome = `v4-${++n}`;
    // Cria o banco exatamente como a versão 4 criava, com dados dentro.
    const v4 = await openDB(nome, 4, {
      upgrade(d) {
        for (const l of ["metas", "anotacoes", "vendas", "lancamentos", "depositosFixos", "etapas", "livros", "series", "refeicoes"]) d.createObjectStore(l, { keyPath: "id" });
        for (const l of ["dias", "dietaDias", "leituraDias"]) d.createObjectStore(l, { keyPath: "data" });
        d.createObjectStore("rotina", { keyPath: "id" }).createIndex("porDia", "diaSemana");
        d.createObjectStore("config");
      },
    });
    await v4.put("livros", exemplo.livros[0]);
    await v4.put("leituraDias", exemplo.leituraDias[0]);
    await v4.put("config", exemplo.metaLeitura!, "metaLeitura");
    v4.close();
    const repo = criarRepositorioLocal(nome); // abre na versão 5
    const tudo = await repo.lerTudo();
    expect(tudo.livros).toEqual(exemplo.livros);
    expect(tudo.leituraDias).toEqual(exemplo.leituraDias);
    expect(tudo.metaLeitura).toEqual(exemplo.metaLeitura);
    expect(await repo.lerSincronia()).toBeNull();
    await repo.salvarSincronia({ base: exemplo, sha: "abc", em: "2026-12-31T00:00:00.000Z" });
    expect(await repo.lerSincronia()).toMatchObject({ sha: "abc" });
    expect(JSON.stringify(criarBackup(await repo.lerTudo()))).not.toContain('"sha"');
    expect(await repo.estaVazio()).toBe(false);
    // importar um backup não apaga o estado da sincronização
    await repo.substituirTudo(vazio);
    expect(await repo.lerSincronia()).not.toBeNull();
  });

  it("aplicarMudancas não grava nada se algum item mudou no meio", async () => {
    const repo = novoRepo();
    await repo.substituirTudo(exemplo);
    const atual = exemplo.livros[0];
    await expect(repo.aplicarMudancas([
      { chave: "refeicoes/novo", antes: undefined, depois: { ...exemplo.refeicoes[0], id: "novo" } },
      { chave: "livros/b1", antes: { ...atual, paginaAtual: 999 }, depois: { ...atual, paginaAtual: 41 } },
    ])).rejects.toThrow(/mudou durante a sincronização/);
    expect(await repo.listarRefeicoes()).toHaveLength(1); // nada entrou
    await repo.aplicarMudancas([
      { chave: "livros/b1", antes: atual, depois: { ...atual, paginaAtual: 41 } },
      { chave: "config/metaLeitura", antes: exemplo.metaLeitura, depois: undefined },
    ]);
    expect((await repo.listarLivros())[0].paginaAtual).toBe(41);
    expect(await repo.lerMetaLeitura()).toBeNull();
  });
});

describe("atualização do banco (versão 3 → 4)", () => {
  it("não apaga nada da versão 3 e já guarda as metas de leitura", async () => {
    const nome = `v3-${++n}`;
    const v3 = await openDB(nome, 3, {
      upgrade(d) {
        for (const l of ["metas", "anotacoes", "vendas", "lancamentos", "depositosFixos", "etapas", "livros", "series", "refeicoes"]) d.createObjectStore(l, { keyPath: "id" });
        d.createObjectStore("dias", { keyPath: "data" });
        d.createObjectStore("dietaDias", { keyPath: "data" });
        d.createObjectStore("rotina", { keyPath: "id" }).createIndex("porDia", "diaSemana");
        d.createObjectStore("config");
      },
    });
    await v3.put("livros", exemplo.livros[0]);
    await v3.put("rotina", exemplo.rotina[0]);
    await v3.put("refeicoes", exemplo.refeicoes[0]);
    await v3.put("config", exemplo.metaSonhos!, "metaSonhos");
    v3.close();

    const repo = criarRepositorioLocal(nome);
    const tudo = await repo.lerTudo();
    expect(tudo.livros).toEqual(exemplo.livros);
    expect(tudo.rotina).toEqual(exemplo.rotina);
    expect(tudo.refeicoes).toEqual(exemplo.refeicoes);
    expect(tudo.metaSonhos).toEqual(exemplo.metaSonhos);
    expect(tudo).toMatchObject({ metaLeitura: null, leituraDias: [] });

    await repo.salvarMetaLeitura(exemplo.metaLeitura!);
    await repo.salvarLivroComLeitura({ ...exemplo.livros[0], paginaAtual: 54 }, exemplo.leituraDias[0]);
    expect(await repo.lerMetaLeitura()).toEqual(exemplo.metaLeitura);
    expect(await repo.lerMetaSonhos()).toEqual(exemplo.metaSonhos); // a outra meta continua lá
    expect((await repo.lerLeituraDia("2026-12-29")).paginas).toBe(14);
    expect((await repo.lerLeituraDia("2026-12-30")).paginas).toBe(0);
    expect((await repo.listarLivros())[0].paginaAtual).toBe(54);
  });
});

describe("atualização do banco (versão 2 → 3)", () => {
  it("não apaga nada da versão 2", async () => {
    const nome = `v2-${++n}`;
    const v2 = await openDB(nome, 2, {
      upgrade(d) {
        d.createObjectStore("dias", { keyPath: "data" });
        d.createObjectStore("metas", { keyPath: "id" });
        d.createObjectStore("rotina", { keyPath: "id" }).createIndex("porDia", "diaSemana");
        d.createObjectStore("anotacoes", { keyPath: "id" });
        d.createObjectStore("vendas", { keyPath: "id" });
        d.createObjectStore("lancamentos", { keyPath: "id" });
        d.createObjectStore("depositosFixos", { keyPath: "id" });
        d.createObjectStore("config");
      },
    });
    await v2.put("dias", exemplo.dias[0]);
    await v2.put("vendas", exemplo.vendas[0]);
    await v2.put("lancamentos", exemplo.lancamentos[2]);
    await v2.put("config", exemplo.metaSonhos!, "metaSonhos");
    v2.close();

    const repo = criarRepositorioLocal(nome);
    const tudo = await repo.lerTudo();
    expect(tudo.dias).toEqual(exemplo.dias);
    expect(tudo.vendas).toEqual(exemplo.vendas);
    expect(tudo.lancamentos).toEqual([exemplo.lancamentos[2]]);
    expect(tudo.metaSonhos).toEqual(exemplo.metaSonhos);
    expect(tudo.livros).toEqual([]);
    await repo.salvarLivro(exemplo.livros[0]);
    expect(await repo.listarLivros()).toHaveLength(1);
  });
});

describe("treinos: reimportar não duplica", () => {
  it("a mesma série importada duas vezes fica uma só", async () => {
    const repo = novoRepo();
    expect(await repo.importarSeries(exemplo.series)).toEqual({ novas: 1, atualizadas: 0 });
    const outra = { ...exemplo.series[0], id: "hevy|2026-12-26T18:05|supino|2", serie: 2 };
    expect(await repo.importarSeries([{ ...exemplo.series[0], reps: 9 }, outra])).toEqual({ novas: 1, atualizadas: 1 });
    const todas = await repo.listarSeries();
    expect(todas).toHaveLength(2);
    expect(todas.find((x) => x.serie === 1)!.reps).toBe(9);
  });

  it("lista os dias da semana pelo intervalo", async () => {
    const repo = novoRepo();
    await repo.salvarDia({ ...exemplo.dias[0], data: "2026-12-27" });
    await repo.salvarDia({ ...exemplo.dias[0], data: "2026-12-29" });
    await repo.salvarDia({ ...exemplo.dias[0], data: "2027-01-05" });
    expect((await repo.listarDias("2026-12-28", "2027-01-03")).map((d) => d.data)).toEqual(["2026-12-29"]);
  });
});

describe("atualização do banco (versão 1 → 2)", () => {
  it("não apaga nada do que já estava guardado", async () => {
    const nome = `antigo-${++n}`;
    // Cria um banco exatamente como a versão 1 criava, com dados dentro.
    const v1 = await openDB(nome, 1, {
      upgrade(d) {
        d.createObjectStore("dias", { keyPath: "data" });
        d.createObjectStore("metas", { keyPath: "id" });
        d.createObjectStore("rotina", { keyPath: "id" }).createIndex("porDia", "diaSemana");
        d.createObjectStore("anotacoes", { keyPath: "id" });
      },
    });
    await v1.put("dias", exemplo.dias[0]);
    await v1.put("metas", exemplo.metas[0]);
    await v1.put("rotina", exemplo.rotina[0]);
    await v1.put("anotacoes", exemplo.anotacoes[0]);
    v1.close();

    const repo = criarRepositorioLocal(nome); // abre já na versão 2
    const tudo = await repo.lerTudo();
    expect(tudo.dias).toEqual(exemplo.dias);
    expect(tudo.metas).toEqual(exemplo.metas);
    expect(tudo.rotina).toEqual(exemplo.rotina);
    expect(tudo.anotacoes).toEqual(exemplo.anotacoes);
    expect(tudo.vendas).toEqual([]);
    // e as gavetas novas já funcionam
    await repo.salvarVenda(exemplo.vendas[0], exemplo.lancamentos[0]);
    expect(await repo.listarVendas()).toHaveLength(1);
  });
});

describe("venda e dinheiro juntos", () => {
  it("guardar a venda paga cria a entrada; deixar de ser paga remove", async () => {
    const repo = novoRepo();
    await repo.salvarVenda(exemplo.vendas[0], exemplo.lancamentos[0]);
    expect((await repo.listarLancamentos()).map((l) => l.id)).toEqual(["venda-v1"]);
    await repo.salvarVenda({ ...exemplo.vendas[0], status: "fechado", pagoEm: "" }, null);
    expect(await repo.listarLancamentos()).toEqual([]);
  });

  it("apagar a venda apaga a entrada dela, e só ela", async () => {
    const repo = novoRepo();
    await repo.substituirTudo(exemplo);
    await repo.apagarVenda("v1");
    expect((await repo.listarLancamentos()).map((l) => l.id).sort()).toEqual(["dep-familia-2026-12", "g1"]);
  });

  it("a meta da poupança começa vazia, sem valor de ninguém", async () => {
    expect(await novoRepo().lerMetaSonhos()).toBeNull();
  });
});

describe("backup", () => {
  it("um backup antigo (versão 1) ainda pode ser importado", () => {
    const { vendas: _v, lancamentos: _l, depositosFixos: _d, metaSonhos: _m, etapas: _e, livros: _b, series: _s, refeicoes: _r, dietaDias: _dd, metaLeitura: _ml, leituraDias: _ld, ...parte1 } = exemplo;
    const lido = lerBackup(JSON.stringify({ app: "gestao", versao: 1, exportadoEm: "", dados: parte1 }));
    expect(lido.dados).toEqual({ ...vazio, ...parte1 });
  });

  it("um backup da versão 2 ainda pode ser importado", () => {
    const { etapas: _e, livros: _b, series: _s, refeicoes: _r, dietaDias: _dd, metaLeitura: _ml, leituraDias: _ld, ...parte2 } = exemplo;
    const lido = lerBackup(JSON.stringify({ app: "gestao", versao: 2, exportadoEm: "", dados: parte2 }));
    expect(lido.dados).toEqual({ ...vazio, ...parte2 });
  });

  it("um backup da versão 3 ainda pode ser importado (sem metas de leitura)", () => {
    const { metaLeitura: _ml, leituraDias: _ld, ...parte3 } = exemplo;
    const lido = lerBackup(JSON.stringify({ app: "gestao", versao: 3, exportadoEm: "", dados: parte3 }));
    expect(lido.dados).toEqual({ ...parte3, metaLeitura: null, leituraDias: [] });
  });

  it("um backup da versão 4 entra sem mudar nada: as metas ficam manuais, com o mesmo número", () => {
    const lido = lerBackup(JSON.stringify({ app: "gestao", versao: 4, exportadoEm: "", dados: exemplo }));
    expect(lido.dados).toEqual(exemplo);
    expect(lido.dados.metas[0]).toMatchObject({ atual: 1, alvo: 2 });
    expect(lido.dados.metas[0].fonte).toBeUndefined();
  });

  it("metas automáticas passam pelo backup e voltam iguais", () => {
    const d = structuredClone(exemplo);
    d.metas.push(
      { ...d.metas[0], id: "g2", fonte: "treinos", diasExtras: ["2026-12-02", "2026-12-09"] },
      { ...d.metas[0], id: "g3", tipo: "ano", periodo: "2026", fonte: "deposito", depositoId: "dep-a" },
      { ...d.metas[0], id: "g4", fonte: "vendasValor", alvo: 5000.5, unidade: "" },
    );
    expect(lerBackup(JSON.stringify(criarBackup(d))).dados.metas).toEqual(d.metas);
  });

  it("recusa meta com fonte desconhecida, dia extra inválido ou depósito sem escolha", () => {
    const base = structuredClone(exemplo);
    const com = (x: object) => JSON.stringify(criarBackup({ ...base, metas: [{ ...base.metas[0], ...x }] }));
    expect(() => lerBackup(com({ fonte: "loteria" }))).toThrow(/metas \(item 1\)/);
    expect(() => lerBackup(com({ fonte: "treinos", diasExtras: ["ontem"] }))).toThrow(/metas \(item 1\)/);
    expect(() => lerBackup(com({ fonte: "deposito" }))).toThrow(/metas \(item 1\)/);
  });

  it("recusa meta de leitura negativa", () => {
    const ruim = structuredClone(exemplo);
    ruim.metaLeitura!.livrosAno = -1;
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(/metas de leitura/);
  });

  it("recusa páginas lidas com data inválida", () => {
    const ruim = structuredClone(exemplo);
    ruim.leituraDias[0].data = "ontem";
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(/páginas lidas \(item 1\)/);
  });

  it("recusa refeição com horário inválido", () => {
    const ruim = structuredClone(exemplo);
    ruim.refeicoes[0].hora = "7h";
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(/dieta \(item 1\)/);
  });

  it("recusa livro com página negativa", () => {
    const ruim = structuredClone(exemplo);
    ruim.livros[0].paginaAtual = -1;
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(/leitura \(item 1\)/);
  });

  it("recusa venda com status desconhecido", () => {
    const ruim = structuredClone(exemplo) as unknown as { vendas: Record<string, unknown>[] };
    ruim.vendas[0].status = "talvez";
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim as unknown as TodosOsDados)))).toThrow(/clientes \(item 1\)/);
  });

  it("recusa valor quebrado em centavos", () => {
    const ruim = structuredClone(exemplo);
    ruim.lancamentos[0].valor = 10.5;
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(/dinheiro \(item 1\)/);
  });

  it("exportar e importar devolve tudo igual, sem perder nada", async () => {
    const origem = novoRepo();
    await origem.substituirTudo(exemplo);
    const texto = JSON.stringify(criarBackup(await origem.lerTudo()));

    const destino = novoRepo();
    await destino.salvarMeta({ ...exemplo.metas[0], id: "vai-sumir" });
    await destino.substituirTudo(lerBackup(texto).dados);

    expect(ordenar(await destino.lerTudo())).toEqual(ordenar(exemplo));
  });

  it("recusa um arquivo que não é JSON", () => {
    expect(() => lerBackup("isto não é json")).toThrow(ErroBackup);
  });

  it("recusa um JSON de outro app", () => {
    expect(() => lerBackup(JSON.stringify({ app: "outro", versao: 1, dados: exemplo }))).toThrow(/não é um backup do Gestão/);
  });

  it("recusa backup de versão mais nova", () => {
    expect(() => lerBackup(JSON.stringify({ app: "gestao", versao: 99, dados: exemplo }))).toThrow(/versão mais nova/);
  });

  it("recusa um dia com 4 metas", () => {
    const ruim = structuredClone(exemplo);
    ruim.dias[0].metas = [1, 2, 3, 4].map((i) => ({ id: `m${i}`, titulo: "x", feita: false }));
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(/dias \(item 1\)/);
  });

  it("recusa horário inválido na rotina", () => {
    const ruim = structuredClone(exemplo);
    ruim.rotina[0].hora = "25:00";
    expect(() => lerBackup(JSON.stringify(criarBackup(ruim)))).toThrow(ErroBackup);
  });

  it("descarta campos estranhos do arquivo", () => {
    const comExtra = structuredClone(exemplo) as unknown as { anotacoes: Record<string, unknown>[] };
    comExtra.anotacoes[0].perigoso = "<script>";
    const lido = lerBackup(JSON.stringify(criarBackup(comExtra as unknown as TodosOsDados)));
    expect(lido.dados.anotacoes[0]).not.toHaveProperty("perigoso");
  });

  it("um arquivo inválido não apaga os dados atuais", async () => {
    const repo = novoRepo();
    await repo.substituirTudo(exemplo);
    expect(() => lerBackup("{}")).toThrow(ErroBackup);
    expect(ordenar(await repo.lerTudo())).toEqual(ordenar(exemplo));
  });
});
