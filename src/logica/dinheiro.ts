import type { Data, DepositoFixo, Lancamento, MetaSonhos, Pote, Venda } from "../dados/tipos";

// ---------- Reais <-> centavos ----------

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function reais(centavos: number): string {
  return BRL.format(centavos / 100).replace(/\u00a0/g, " ");
}

/** Sem os centavos quando são zero: "R$ 20.000" / "R$ 12,50". */
export function reaisCurto(centavos: number): string {
  return centavos % 100 === 0
    ? `R$ ${(centavos / 100).toLocaleString("pt-BR")}`
    : reais(centavos);
}

/**
 * Lê o que a pessoa digitou ("1.500,50", "1500", "R$ 80,5", "1500.50") e devolve centavos.
 * Devolve null se não for um valor válido.
 */
export function lerReais(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); // formato brasileiro
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // "1.500" = mil e quinhentos
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

// ---------- Divisão 50 / 30 / 20 ----------

export const DIVISAO: Record<Pote, number> = { sonhos: 0.5, viver: 0.3, futuro: 0.2 };

/** Divide um valor em centavos. A sobra de arredondamento vai para o Futuro, e a soma fecha exata. */
export function dividir(valor: number): Record<Pote, number> {
  const sonhos = Math.floor(valor * DIVISAO.sonhos);
  const viver = Math.floor(valor * DIVISAO.viver);
  return { sonhos, viver, futuro: valor - sonhos - viver };
}

/** Quanto um lançamento soma (ou tira) de cada pote. */
export function efeitoNosPotes(l: Lancamento): Record<Pote, number> {
  const partes: Record<Pote, number> = l.pote === "dividir" ? dividir(l.valor) : { sonhos: 0, viver: 0, futuro: 0, [l.pote]: l.valor };
  const sinal = l.tipo === "entrada" ? 1 : -1;
  return { sonhos: sinal * partes.sonhos, viver: sinal * partes.viver, futuro: sinal * partes.futuro };
}

export function saldos(lancamentos: Lancamento[]): Record<Pote, number> {
  const s: Record<Pote, number> = { sonhos: 0, viver: 0, futuro: 0 };
  for (const l of lancamentos) {
    const e = efeitoNosPotes(l);
    s.sonhos += e.sonhos; s.viver += e.viver; s.futuro += e.futuro;
  }
  return s;
}

export function doMes(lancamentos: Lancamento[], mes: string): Lancamento[] {
  return lancamentos
    .filter((l) => l.data.startsWith(mes))
    .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));
}

export function totaisDoMes(lancamentos: Lancamento[], mes: string) {
  let entradas = 0, gastos = 0;
  for (const l of doMes(lancamentos, mes)) {
    if (l.tipo === "entrada") entradas += l.valor; else gastos += l.valor;
  }
  return { entradas, gastos, saldo: entradas - gastos };
}

// ---------- Entrada automática da venda paga ----------

export const idLancamentoVenda = (vendaId: string) => `venda-${vendaId}`;

/** A entrada de dinheiro de uma venda: existe só se ela está paga. */
export function lancamentoDaVenda(v: Venda, agoraIso: string): Lancamento | null {
  if (v.status !== "pago" || !v.pagoEm || v.valor <= 0) return null;
  return {
    id: idLancamentoVenda(v.id),
    tipo: "entrada",
    valor: v.valor,
    descricao: v.oQue ? `${v.cliente} · ${v.oQue}` : v.cliente,
    data: v.pagoEm,
    pote: "dividir",
    origem: { tipo: "venda", vendaId: v.id },
    criadoEm: agoraIso,
    atualizadoEm: agoraIso,
  };
}

// ---------- Depósitos fixos ----------

export const idLancamentoDeposito = (depositoId: string, mes: string) => `dep-${depositoId}-${mes}`;

export function lancamentoDoDeposito(d: DepositoFixo, mes: string, data: Data, agoraIso: string): Lancamento {
  return {
    id: idLancamentoDeposito(d.id, mes),
    tipo: "entrada",
    valor: d.valor,
    descricao: `Depósito · ${d.nome}`,
    data,
    pote: "sonhos",
    origem: { tipo: "deposito", depositoId: d.id, mes },
    criadoEm: agoraIso,
    atualizadoEm: agoraIso,
  };
}

export function depositoEntrou(lancamentos: Lancamento[], depositoId: string, mes: string): boolean {
  const id = idLancamentoDeposito(depositoId, mes);
  return lancamentos.some((l) => l.id === id);
}

// ---------- Meta da poupança Sonhos ----------

/** Meses do mês atual até o prazo, contando os dois (dez/2026 → jun/2028 = 19). Nunca menos de 0. */
export function mesesAte(mesAtual: string, prazo: string): number {
  const [a1, m1] = mesAtual.split("-").map(Number);
  const [a2, m2] = prazo.split("-").map(Number);
  return Math.max(0, (a2 - a1) * 12 + (m2 - m1) + 1);
}

export interface SituacaoMeta {
  guardado: number;
  meta: number;
  falta: number; // meta - guardado hoje
  porcento: number; // do que já está guardado
  meses: number; // meses até o prazo, contando o atual
  fixoPorMes: number; // soma dos depósitos fixos ativos
  depositosPrevistos: number; // o que os depósitos fixos ainda vão trazer até o prazo
  previsto: number; // guardado + depósitos previstos
  porcentoPrevisto: number;
  completar: number; // o que faltaria no prazo, para alguém completar
}

/**
 * Previsão da poupança Sonhos: o que já está guardado mais os depósitos fixos que ainda vão entrar.
 * Não conta vendas futuras (elas só entram quando acontecem). Mostra o que faltaria completar no prazo.
 */
export function situacaoMeta(
  meta: MetaSonhos,
  guardado: number,
  mesAtual: string,
  depositos: DepositoFixo[],
  lancamentos: Lancamento[],
): SituacaoMeta {
  const meses = mesesAte(mesAtual, meta.prazo);
  const ativos = depositos.filter((d) => d.ativo);
  let depositosPrevistos = 0;
  for (const d of ativos) {
    // Os meses restantes, menos o deste mês se ele já entrou (já está no guardado).
    const restantes = meses - (meses > 0 && depositoEntrou(lancamentos, d.id, mesAtual) ? 1 : 0);
    depositosPrevistos += d.valor * Math.max(0, restantes);
  }
  const previsto = guardado + depositosPrevistos;
  const pct = (v: number) => (meta.valor > 0 ? Math.min(100, Math.floor((v / meta.valor) * 100)) : 0);
  return {
    guardado,
    meta: meta.valor,
    falta: Math.max(0, meta.valor - guardado),
    porcento: pct(guardado),
    meses,
    fixoPorMes: ativos.reduce((t, d) => t + d.valor, 0),
    depositosPrevistos,
    previsto,
    porcentoPrevisto: pct(previsto),
    completar: Math.max(0, meta.valor - previsto),
  };
}
