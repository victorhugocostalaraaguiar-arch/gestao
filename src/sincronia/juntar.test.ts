import { describe, expect, it } from "vitest";
import type { Livro, TodosOsDados } from "../dados/tipos";
import { DADOS_VAZIOS, deItens, paraItens } from "./itens";
import { diferencas, juntar, resolver } from "./juntar";

const livro = (id: string, paginaAtual = 0): Livro => ({
  id, titulo: `Livro ${id}`, autor: "", paginaAtual, totalPaginas: 300, status: "lendo", fimEm: "", notas: [], criadoEm: "", atualizadoEm: `t${paginaAtual}`,
});
const dados = (livros: Livro[], extra: Partial<TodosOsDados> = {}): TodosOsDados => ({ ...DADOS_VAZIOS, livros, ...extra });
const m = (livros: Livro[], extra?: Partial<TodosOsDados>) => paraItens(dados(livros, extra));

describe("itens", () => {
  it("vai e volta sem perder nada, incluindo as metas únicas", () => {
    const d = dados([livro("a")], {
      dias: [{ data: "2026-12-29", metas: [], rotinaFeita: [], bom: "", atualizadoEm: "" }],
      metaSonhos: { valor: 100, prazo: "2027-01", atualizadoEm: "" },
      leituraDias: [{ data: "2026-12-29", paginas: 3, atualizadoEm: "" }],
    });
    const itens = paraItens(d);
    expect([...itens.keys()].sort()).toEqual(["config/metaSonhos", "dias/2026-12-29", "leituraDias/2026-12-29", "livros/a"]);
    expect(deItens(itens)).toEqual(d);
  });
});

describe("juntar dois aparelhos", () => {
  const base = m([livro("a"), livro("b")]);

  it("sem mudanças, nada muda", () => {
    const r = juntar(base, base, base);
    expect(r.conflitos).toEqual([]);
    expect(deItens(r.resultado).livros).toHaveLength(2);
  });

  it("só o outro aparelho mudou: a mudança vem para cá", () => {
    const { resultado, conflitos } = juntar(base, base, m([livro("a", 50), livro("b")]));
    expect(conflitos).toEqual([]);
    expect((resultado.get("livros/a") as Livro).paginaAtual).toBe(50);
  });

  it("cada aparelho mudou um item diferente: junta os dois", () => {
    const local = m([livro("a", 10), livro("b"), livro("novo-aqui")]);
    const remoto = m([livro("a"), livro("b", 20), livro("novo-la")]);
    const { resultado, conflitos } = juntar(base, local, remoto);
    expect(conflitos).toEqual([]);
    expect((resultado.get("livros/a") as Livro).paginaAtual).toBe(10);
    expect((resultado.get("livros/b") as Livro).paginaAtual).toBe(20);
    expect(resultado.has("livros/novo-aqui") && resultado.has("livros/novo-la")).toBe(true);
  });

  it("apagou num aparelho e o outro não mexeu: apaga nos dois (opção a)", () => {
    const { resultado, conflitos } = juntar(base, m([livro("a")]), m([livro("a"), livro("b"), livro("c")]));
    expect(conflitos).toEqual([]);
    expect(resultado.has("livros/b")).toBe(false);
    expect(resultado.has("livros/c")).toBe(true); // novo do outro lado fica
  });

  it("apagou num aparelho e o outro alterou o mesmo item: pergunta", () => {
    const { resultado, conflitos } = juntar(base, m([livro("a")]), m([livro("a"), livro("b", 99)]));
    expect(conflitos).toEqual([{ chave: "livros/b", local: undefined, remoto: livro("b", 99) }]);
    expect(resultado.has("livros/b")).toBe(false); // fica fora até a pessoa escolher
  });

  it("os dois alteraram o mesmo item de jeitos diferentes: pergunta", () => {
    const { conflitos } = juntar(base, m([livro("a", 10), livro("b")]), m([livro("a", 20), livro("b")]));
    expect(conflitos.map((c) => c.chave)).toEqual(["livros/a"]);
  });

  it("os dois fizeram a mesma mudança: não é conflito", () => {
    const igualNosDois = m([livro("a", 10), livro("b")]);
    expect(juntar(base, igualNosDois, igualNosDois).conflitos).toEqual([]);
  });

  it("primeira vez (sem base): não apaga nada, junta tudo e pergunta só o que difere", () => {
    const { resultado, conflitos } = juntar(null, m([livro("a", 1), livro("so-aqui")]), m([livro("a", 2), livro("so-la")]));
    expect(resultado.has("livros/so-aqui") && resultado.has("livros/so-la")).toBe(true);
    expect(conflitos.map((c) => c.chave)).toEqual(["livros/a"]);
  });

  it("resolver usa a escolha de cada conflito, inclusive manter o que foi apagado", () => {
    const { resultado, conflitos } = juntar(base, m([livro("a", 10)]), m([livro("a", 20), livro("b", 99)]));
    const final = resolver(resultado, conflitos, { "livros/a": "remoto", "livros/b": "remoto" });
    expect((final.get("livros/a") as Livro).paginaAtual).toBe(20);
    expect((final.get("livros/b") as Livro).paginaAtual).toBe(99);
    const apagar = resolver(resultado, conflitos, { "livros/a": "local", "livros/b": "local" });
    expect(apagar.has("livros/b")).toBe(false);
    expect(() => resolver(resultado, conflitos, { "livros/a": "local" })).toThrow(/Falta escolher/);
  });

  it("diferenças dizem o que gravar e o que apagar", () => {
    const d = diferencas(m([livro("a"), livro("b")]), m([livro("a", 5), livro("c")]));
    expect(d.map((x) => [x.chave, x.antes === undefined, x.depois === undefined]).sort()).toEqual([
      ["livros/a", false, false], ["livros/b", false, true], ["livros/c", true, false],
    ]);
  });
});
