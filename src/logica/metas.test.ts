import { describe, expect, it } from "vitest";
import type { Lancamento, Livro, Meta, SerieTreino, Venda } from "../dados/tipos";
import { lancamentoDaVenda, lancamentoDoDeposito } from "./dinheiro";
import { sugestoesDoMes } from "./semana";
import { diasDeTreino, FONTES_VAZIAS, ritmoDaMeta, valorDaMeta, type FontesDasMetas } from "./metas";

// Dados inventados para os testes.
const meta = (x: Partial<Meta> = {}): Meta => ({
  id: "m", tipo: "mes", periodo: "2026-12", titulo: "Meta de teste", atual: 0, alvo: 4, unidade: "", criadaEm: "", atualizadoEm: "", ...x,
});
const venda = (id: string, valor: number, status: Venda["status"], pagoEm: string): Venda => ({
  id, cliente: `Cliente ${id}`, contato: "", oQue: "", valor, status, chamarEm: "", fechadoEm: "", pagoEm, criadaEm: "", atualizadoEm: "",
});
const livro = (id: string, status: Livro["status"], fimEm: string): Livro => ({
  id, titulo: `Livro ${id}`, autor: "", paginaAtual: 0, totalPaginas: 100, status, fimEm, notas: [], criadoEm: "", atualizadoEm: "",
});
const serie = (data: string, n = 1): SerieTreino => ({
  id: `${data}-${n}`, data, inicio: `${data}T08:00`, treino: "Treino A", exercicio: "Exercício X", serie: n, tipo: "normal", pesoKg: 10, reps: 10,
});
const fontes = (x: Partial<FontesDasMetas>): FontesDasMetas => ({ ...FONTES_VAZIAS, ...x });

const DEP_A = { id: "dep-a", nome: "Depósito A", valor: 10000, ativo: true, criadoEm: "", atualizadoEm: "" };
const DEP_B = { id: "dep-b", nome: "Depósito B", valor: 20000, ativo: true, criadoEm: "", atualizadoEm: "" };
const deposito = (d: typeof DEP_A, mes: string): Lancamento => lancamentoDoDeposito(d, mes, `${mes}-05`, "");

describe("metas antigas", () => {
  it("sem fonte é manual: o número é o que a pessoa marcou", () => {
    expect(valorDaMeta(meta({ atual: 3 }), fontes({ vendas: [venda("1", 100, "pago", "2026-12-01")] }))).toBe(3);
  });
});

describe("vendas pagas", () => {
  const vendas = [
    venda("1", 10000, "pago", "2026-12-01"),
    venda("2", 25050, "pago", "2026-12-31"),
    venda("3", 99900, "pago", "2026-11-30"), // mês anterior
    venda("4", 50000, "fechado", ""), // fechada, mas não paga
    venda("5", 70000, "pago", "2027-01-01"), // mês seguinte
  ];
  it("quantidade: só as pagas dentro do mês", () => {
    expect(valorDaMeta(meta({ fonte: "vendas" }), fontes({ vendas }))).toBe(2);
  });
  it("R$: soma em reais só as pagas dentro do mês", () => {
    expect(valorDaMeta(meta({ fonte: "vendasValor" }), fontes({ vendas }))).toBe(350.5);
  });
  it("meta do ano conta o ano inteiro e nada fora dele", () => {
    expect(valorDaMeta(meta({ fonte: "vendas", tipo: "ano", periodo: "2026" }), fontes({ vendas }))).toBe(3);
  });
});

describe("livros terminados", () => {
  it("conta os lidos com data de fim no período; os que estou lendo não contam", () => {
    const livros = [livro("a", "lido", "2026-12-10"), livro("b", "lido", "2026-11-10"), livro("c", "lendo", ""), livro("d", "lido", "2026-12-31")];
    expect(valorDaMeta(meta({ fonte: "livros" }), fontes({ livros }))).toBe(2);
    expect(valorDaMeta(meta({ fonte: "livros", tipo: "ano", periodo: "2026" }), fontes({ livros }))).toBe(3);
  });
});

describe("dias de treino", () => {
  const series = [serie("2026-12-01", 1), serie("2026-12-01", 2), serie("2026-12-03"), serie("2026-11-29")];
  it("conta dias (não séries) do Hevy, só do período", () => {
    expect(valorDaMeta(meta({ fonte: "treinos" }), fontes({ series }))).toBe(2);
  });
  it("soma os dias fora do Hevy; dia com Hevy e corrida conta uma vez; extra de outro mês não conta", () => {
    const m = meta({ fonte: "treinos", diasExtras: ["2026-12-01", "2026-12-05", "2026-11-30"] });
    expect(diasDeTreino(m, series)).toEqual(["2026-12-01", "2026-12-03", "2026-12-05"]);
    expect(valorDaMeta(m, fontes({ series }))).toBe(3);
  });
});

describe("meses com um depósito fixo no Sonhos", () => {
  const venda1 = lancamentoDaVenda(venda("v", 100000, "pago", "2026-06-10"), "")!;
  const manualSonhos: Lancamento = {
    id: "x", tipo: "entrada", valor: 5000, descricao: "Entrada", data: "2026-07-02", pote: "sonhos", origem: { tipo: "manual" }, criadoEm: "", atualizadoEm: "",
  };
  const lancamentos = [
    deposito(DEP_A, "2026-01"), deposito(DEP_A, "2026-03"), deposito(DEP_A, "2025-12"),
    deposito(DEP_B, "2026-02"), deposito(DEP_B, "2026-04"), // outro depósito fixo: não conta
    venda1, manualSonhos, // parte de venda e entrada avulsa: não contam
  ];
  const m = meta({ tipo: "ano", periodo: "2026", fonte: "deposito", depositoId: DEP_A.id, alvo: 12 });

  it("conta só os meses em que o depósito escolhido entrou, dentro do ano", () => {
    expect(valorDaMeta(m, fontes({ lancamentos, depositosFixos: [DEP_A, DEP_B] }))).toBe(2);
  });
  it("escolhendo o outro depósito, conta os meses dele", () => {
    expect(valorDaMeta({ ...m, depositoId: DEP_B.id }, fontes({ lancamentos }))).toBe(2);
  });
  it("meta do mês: 1 se entrou naquele mês, 0 se não", () => {
    expect(valorDaMeta({ ...m, tipo: "mes", periodo: "2026-03", alvo: 1 }, fontes({ lancamentos }))).toBe(1);
    expect(valorDaMeta({ ...m, tipo: "mes", periodo: "2026-02", alvo: 1 }, fontes({ lancamentos }))).toBe(0);
  });
});

describe("ritmo", () => {
  const ano = meta({ tipo: "ano", periodo: "2026", alvo: 12 });
  it("no meio do ano, 6 de 12 está no ritmo", () => {
    expect(ritmoDaMeta(ano, 6, new Date(2026, 6, 1))).toEqual({ tipo: "no-ritmo" });
  });
  it("no meio do ano, 3 de 12 está atrasado; mostra quanto falta para o ritmo", () => {
    expect(ritmoDaMeta(ano, 3, new Date(2026, 6, 1))).toEqual({ tipo: "atrasado", por: 3 }); // esperado em 1/7: 12 × 182/365 ≈ 5,98
  });
  it("no meio do ano, 9 de 12 está adiantado", () => {
    expect(ritmoDaMeta(ano, 9, new Date(2026, 6, 1))).toEqual({ tipo: "adiantado", por: 3 });
  });
  it("no primeiro dia, zero ainda está no ritmo (há folga)", () => {
    expect(ritmoDaMeta(meta({ alvo: 4 }), 0, new Date(2026, 11, 1))).toEqual({ tipo: "no-ritmo" });
  });
  it("no último dia, faltar 1 é atraso", () => {
    expect(ritmoDaMeta(meta({ alvo: 4 }), 3, new Date(2026, 11, 31, 23))).toEqual({ tipo: "atrasado", por: 1 });
  });
  it("bateu: 'batida', mesmo no meio do período", () => {
    expect(ritmoDaMeta(meta({ alvo: 4 }), 4, new Date(2026, 11, 10))).toEqual({ tipo: "batida" });
  });
  it("período que já passou: 'não batida' com o que faltou", () => {
    expect(ritmoDaMeta(meta({ periodo: "2026-11", alvo: 4 }), 1, new Date(2026, 11, 10))).toEqual({ tipo: "nao-batida", faltou: 3 });
  });
  it("período que ainda não começou", () => {
    expect(ritmoDaMeta(meta({ periodo: "2027-01" }), 0, new Date(2026, 11, 31))).toEqual({ tipo: "futuro" });
  });
});

describe("sugestões do mês no Hoje", () => {
  it("usa o número automático: meta de vendas já batida não é sugerida", () => {
    const vendas = [venda("1", 100, "pago", "2026-12-02")];
    const m = meta({ fonte: "vendas", alvo: 1, titulo: "Vender" });
    const f = fontes({ vendas });
    expect(sugestoesDoMes([m], "2026-12", [], (x) => valorDaMeta(x, f))).toHaveLength(0);
    expect(sugestoesDoMes([m], "2026-12", [])).toHaveLength(1); // sem a conta, usaria o número manual (0)
  });
});
