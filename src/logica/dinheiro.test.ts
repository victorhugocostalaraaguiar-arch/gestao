import { describe, expect, it } from "vitest";
import type { DepositoFixo, Lancamento, Venda } from "../dados/tipos";
import { filtrar, linkWhatsapp, mudarStatus, paraChamar, totaisClientes } from "./clientes";
import {
  dividir, idLancamentoDeposito, lancamentoDaVenda, lancamentoDoDeposito, lerReais, mesesAte,
  reais, saldos, situacaoMeta, totaisDoMes,
} from "./dinheiro";

const venda = (x: Partial<Venda> = {}): Venda => ({
  id: "v1", cliente: "Ana", contato: "", oQue: "Site", valor: 150_000, status: "conversando",
  chamarEm: "", fechadoEm: "", pagoEm: "", criadaEm: "", atualizadoEm: "", ...x,
});

const lanc = (x: Partial<Lancamento>): Lancamento => ({
  id: "l", tipo: "entrada", valor: 0, descricao: "", data: "2026-12-10", pote: "dividir",
  origem: { tipo: "manual" }, criadoEm: "", atualizadoEm: "", ...x,
});

describe("valores em reais", () => {
  it("lê o jeito brasileiro de escrever dinheiro", () => {
    expect(lerReais("1.500,50")).toBe(150_050);
    expect(lerReais("1500")).toBe(150_000);
    expect(lerReais("1.500")).toBe(150_000);
    expect(lerReais("R$ 80,5")).toBe(8_050);
    expect(lerReais("12.5")).toBe(1_250);
  });
  it("recusa o que não é valor", () => {
    expect(lerReais("")).toBeNull();
    expect(lerReais("abc")).toBeNull();
    expect(lerReais("1,234")).toBeNull();
    expect(lerReais("-50")).toBeNull();
  });
  it("mostra em reais", () => {
    expect(reais(4_000_000)).toBe("R$ 40.000,00");
  });
});

describe("divisão 50/30/20", () => {
  it("divide uma venda redonda", () => {
    expect(dividir(100_000)).toEqual({ sonhos: 50_000, viver: 30_000, futuro: 20_000 });
  });
  it("a soma sempre fecha exata, a sobra vai para o Futuro", () => {
    for (const v of [1, 3, 7, 99, 12_345, 100_001]) {
      const d = dividir(v);
      expect(d.sonhos + d.viver + d.futuro).toBe(v);
    }
    expect(dividir(101)).toEqual({ sonhos: 50, viver: 30, futuro: 21 });
  });
  it("os gastos saem do pote escolhido; entradas divididas somam nos três", () => {
    const s = saldos([
      lanc({ valor: 100_000 }),
      lanc({ id: "g", tipo: "gasto", valor: 5_000, pote: "viver" }),
      lanc({ id: "p", valor: 10_000, pote: "sonhos" }),
    ]);
    expect(s).toEqual({ sonhos: 60_000, viver: 25_000, futuro: 20_000 });
  });
  it("totais do mês contam só aquele mês", () => {
    const t = totaisDoMes([
      lanc({ valor: 100_000, data: "2026-12-01" }),
      lanc({ id: "g", tipo: "gasto", valor: 30_000, data: "2026-12-20" }),
      lanc({ id: "n", valor: 999, data: "2027-01-02" }),
    ], "2026-12");
    expect(t).toEqual({ entradas: 100_000, gastos: 30_000, saldo: 70_000 });
  });
});

describe("venda paga entra no dinheiro", () => {
  it("só existe entrada quando a venda está paga", () => {
    expect(lancamentoDaVenda(venda({ status: "fechado", fechadoEm: "2026-12-10" }), "")).toBeNull();
    const pago = mudarStatus(venda(), "pago", "2026-12-15", "");
    const l = lancamentoDaVenda(pago, "")!;
    expect(l).toMatchObject({ id: "venda-v1", tipo: "entrada", valor: 150_000, pote: "dividir", data: "2026-12-15" });
  });
  it("desfazer o pago tira a entrada", () => {
    const pago = mudarStatus(venda(), "pago", "2026-12-15", "");
    const voltou = mudarStatus(pago, "fechado", "2026-12-16", "");
    expect(voltou.pagoEm).toBe("");
    expect(lancamentoDaVenda(voltou, "")).toBeNull();
  });
});

describe("status e totais dos clientes", () => {
  it("anota a data de fechado e de pago sozinho", () => {
    const f = mudarStatus(venda(), "fechado", "2026-12-10", "");
    expect(f).toMatchObject({ fechadoEm: "2026-12-10", pagoEm: "" });
    const p = mudarStatus(f, "pago", "2026-12-20", "");
    expect(p).toMatchObject({ fechadoEm: "2026-12-10", pagoEm: "2026-12-20" });
    expect(mudarStatus(p, "conversando", "2026-12-21", "")).toMatchObject({ fechadoEm: "", pagoEm: "" });
  });
  it("vendido conta o que fechou no mês; recebido, o que foi pago no mês", () => {
    const vendas = [
      venda({ id: "a", valor: 100_000, status: "pago", fechadoEm: "2026-11-28", pagoEm: "2026-12-05" }),
      venda({ id: "b", valor: 50_000, status: "fechado", fechadoEm: "2026-12-10" }),
      venda({ id: "c", valor: 70_000, status: "proposta" }),
    ];
    expect(totaisClientes(vendas, "2026-12")).toEqual({ vendido: 50_000, recebido: 100_000 });
    expect(totaisClientes(vendas, "2026-11")).toEqual({ vendido: 100_000, recebido: 0 });
  });
  it("filtra por situação", () => {
    const vendas = [venda({ id: "a", status: "proposta" }), venda({ id: "b", status: "fechado" }), venda({ id: "c", status: "pago" })];
    expect(filtrar(vendas, "andamento").map((v) => v.id)).toEqual(["a"]);
    expect(filtrar(vendas, "receber").map((v) => v.id)).toEqual(["b"]);
    expect(filtrar(vendas, "pagos").map((v) => v.id)).toEqual(["c"]);
  });
  it("'chamar hoje' traz os de hoje e os atrasados, não os futuros", () => {
    const vendas = [
      venda({ id: "hoje", chamarEm: "2026-12-29" }),
      venda({ id: "atrasado", chamarEm: "2026-12-20" }),
      venda({ id: "futuro", chamarEm: "2027-01-05" }),
      venda({ id: "sem", chamarEm: "" }),
    ];
    expect(paraChamar(vendas, "2026-12-29").map((v) => v.id)).toEqual(["atrasado", "hoje"]);
  });
  it("monta o link do WhatsApp só para telefone", () => {
    expect(linkWhatsapp("(11) 98765-4321")).toBe("https://wa.me/5511987654321");
    expect(linkWhatsapp("+55 11 98765-4321")).toBe("https://wa.me/5511987654321");
    expect(linkWhatsapp("@ana.design")).toBeNull();
    expect(linkWhatsapp("ana@email.com")).toBeNull();
  });
});

describe("meta da poupança Sonhos", () => {
  const meta = { valor: 4_000_000, prazo: "2028-06", atualizadoEm: "" };
  const dep = (id: string, valor: number, ativo = true): DepositoFixo => ({ id, nome: id, valor, ativo, criadoEm: "", atualizadoEm: "" });

  it("conta os meses até junho de 2028, incluindo o atual", () => {
    expect(mesesAte("2026-12", "2028-06")).toBe(19);
    expect(mesesAte("2028-06", "2028-06")).toBe(1);
    expect(mesesAte("2028-07", "2028-06")).toBe(0);
  });

  it("mostra o guardado, quanto entra fixo por mês e quanto falta", () => {
    const s = situacaoMeta(meta, 500_000, "2026-12", [dep("familia", 50_000), dep("tios", 30_000), dep("velho", 99_000, false)], []);
    expect(s).toMatchObject({ guardado: 500_000, falta: 3_500_000, meses: 19, fixoPorMes: 80_000, porcento: 12 });
  });

  it("prevê o que faltaria completar no prazo, depois dos depósitos fixos", () => {
    const s = situacaoMeta(meta, 500_000, "2026-12", [dep("familia", 50_000), dep("tios", 30_000)], []);
    expect(s.depositosPrevistos).toBe(1_520_000); // 19 meses x R$ 800
    expect(s.previsto).toBe(2_020_000);
    expect(s.completar).toBe(1_980_000);
  });

  it("o depósito já marcado neste mês não conta duas vezes", () => {
    const fam = dep("familia", 50_000);
    const entrou = lancamentoDoDeposito(fam, "2026-12", "2026-12-05", "");
    expect(entrou.id).toBe(idLancamentoDeposito("familia", "2026-12"));
    const s = situacaoMeta(meta, 550_000, "2026-12", [fam], [entrou]);
    expect(s.depositosPrevistos).toBe(900_000); // 18 meses ainda por vir
    expect(s.previsto).toBe(1_450_000);
    expect(saldos([entrou]).sonhos).toBe(50_000);
  });

  it("se os depósitos já fecham a meta, não falta completar nada", () => {
    const s = situacaoMeta(meta, 4_000_000, "2026-12", [dep("familia", 50_000)], []);
    expect(s).toMatchObject({ completar: 0, porcentoPrevisto: 100 });
  });

  it("depois do prazo, não prevê mais depósitos", () => {
    const s = situacaoMeta(meta, 1_000_000, "2028-07", [dep("familia", 50_000)], []);
    expect(s).toMatchObject({ meses: 0, depositosPrevistos: 0, completar: 3_000_000 });
  });
});
