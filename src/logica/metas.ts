// Metas que contam sozinhas e o ritmo de cada meta.
import type { Data, DepositoFixo, FonteMeta, Lancamento, Livro, Meta, SerieTreino, Venda } from "../dados/tipos";
import { diasTreinados } from "./hevy";

/** O que as metas automáticas precisam ler. */
export interface FontesDasMetas {
  vendas: Venda[];
  livros: Livro[];
  series: SerieTreino[];
  lancamentos: Lancamento[];
  depositosFixos: DepositoFixo[];
}

export const FONTES_VAZIAS: FontesDasMetas = { vendas: [], livros: [], series: [], lancamentos: [], depositosFixos: [] };

export const NOME_FONTE: Record<FonteMeta, string> = {
  manual: "Manual (eu marco)",
  vendas: "Vendas pagas (quantidade)",
  vendasValor: "Dinheiro de vendas pagas (R$)",
  livros: "Livros terminados",
  treinos: "Dias de treino (Hevy + extras)",
  deposito: "Meses com um depósito fixo no Sonhos",
};

/** Como a fonte aparece embaixo da meta: "Conta sozinha: ...". */
export const RESUMO_FONTE: Record<FonteMeta, string> = {
  manual: "", vendas: "vendas pagas", vendasValor: "dinheiro de vendas pagas", livros: "livros terminados",
  treinos: "dias de treino no Hevy + dias somados", deposito: "depósito fixo",
};

/** Unidade sugerida ao escolher a fonte. */
export const UNIDADE_FONTE: Record<FonteMeta, string> = {
  manual: "", vendas: "vendas", vendasValor: "", livros: "livros", treinos: "dias", deposito: "meses",
};

export const fonteDe = (m: Pick<Meta, "fonte">): FonteMeta => m.fonte ?? "manual";
export const ehAutomatica = (m: Pick<Meta, "fonte">) => fonteDe(m) !== "manual";

/** A data (AAAA-MM-DD) ou o mês (AAAA-MM) está dentro do período da meta ("2026-12" ou "2026")? */
export function noPeriodo(dataOuMes: string, m: Pick<Meta, "tipo" | "periodo">): boolean {
  return m.tipo === "ano" ? dataOuMes.startsWith(`${m.periodo}-`) : dataOuMes.slice(0, 7) === m.periodo;
}

/** Dias de treino do período: Hevy + extras, sem contar o mesmo dia duas vezes. */
export function diasDeTreino(m: Meta, series: SerieTreino[]): Data[] {
  const dias = new Set<Data>();
  for (const d of diasTreinados(series)) if (noPeriodo(d, m)) dias.add(d);
  for (const d of m.diasExtras ?? []) if (noPeriodo(d, m)) dias.add(d);
  return [...dias].sort();
}

/** Meses do período em que o depósito fixo escolhido entrou no Sonhos. */
export function mesesComDeposito(m: Meta, lancamentos: Lancamento[]): string[] {
  if (!m.depositoId) return [];
  const meses = new Set<string>();
  for (const l of lancamentos) {
    if (l.tipo !== "entrada" || l.origem.tipo !== "deposito") continue;
    if (l.origem.depositoId !== m.depositoId) continue;
    if (noPeriodo(l.origem.mes, m)) meses.add(l.origem.mes);
  }
  return [...meses].sort();
}

/** O número da meta agora. Na manual é o que a pessoa marcou; nas outras, a conta do período. */
export function valorDaMeta(m: Meta, f: FontesDasMetas): number {
  switch (fonteDe(m)) {
    case "manual":
      return m.atual;
    case "vendas":
      return f.vendas.filter((v) => v.status === "pago" && v.pagoEm && noPeriodo(v.pagoEm, m)).length;
    case "vendasValor":
      return f.vendas
        .filter((v) => v.status === "pago" && v.pagoEm && noPeriodo(v.pagoEm, m))
        .reduce((soma, v) => soma + v.valor, 0) / 100;
    case "livros":
      return f.livros.filter((l) => l.status === "lido" && l.fimEm && noPeriodo(l.fimEm, m)).length;
    case "treinos":
      return diasDeTreino(m, f.series).length;
    case "deposito":
      return mesesComDeposito(m, f.lancamentos).length;
  }
}

// ---------- Ritmo ----------

export type Ritmo =
  | { tipo: "futuro" }
  | { tipo: "batida" }
  | { tipo: "nao-batida"; faltou: number }
  | { tipo: "no-ritmo" }
  | { tipo: "adiantado"; por: number }
  | { tipo: "atrasado"; por: number };

function limites(m: Pick<Meta, "tipo" | "periodo">): [Date, Date] {
  if (m.tipo === "ano") {
    const a = Number(m.periodo);
    return [new Date(a, 0, 1), new Date(a + 1, 0, 1)];
  }
  const [a, mes] = m.periodo.split("-").map(Number);
  return [new Date(a, mes - 1, 1), new Date(a, mes, 1)];
}

const DIA = 86_400_000;

/**
 * Compara o que já foi feito com o que já deveria estar feito hoje, num ritmo igual até o fim do período
 * (hoje conta como dia já vivido). Há uma folga de 5% do alvo (no mínimo meio ponto),
 * para uma diferença pequena não aparecer como atraso.
 */
export function ritmoDaMeta(m: Pick<Meta, "tipo" | "periodo" | "alvo">, valor: number, hoje: Date): Ritmo {
  const [inicio, fim] = limites(m);
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (dia < inicio) return { tipo: "futuro" };
  if (valor >= m.alvo) return { tipo: "batida" };
  if (dia >= fim) return { tipo: "nao-batida", faltou: arredondar(m.alvo - valor) };
  const total = Math.round((fim.getTime() - inicio.getTime()) / DIA);
  const vividos = Math.round((dia.getTime() - inicio.getTime()) / DIA) + 1;
  const esperado = (m.alvo * vividos) / total;
  const folga = Math.max(m.alvo * 0.05, 0.5);
  if (valor < esperado - folga) return { tipo: "atrasado", por: Math.max(1, Math.ceil(esperado - valor)) };
  if (valor > esperado + folga) return { tipo: "adiantado", por: Math.max(1, Math.floor(valor - esperado)) };
  return { tipo: "no-ritmo" };
}

const arredondar = (n: number) => Math.round(n * 100) / 100;

/** Lê do aparelho só o que as metas automáticas precisam. */
export async function lerFontes(repo: {
  listarVendas(): Promise<Venda[]>; listarLivros(): Promise<Livro[]>; listarSeries(): Promise<SerieTreino[]>;
  listarLancamentos(): Promise<Lancamento[]>; listarDepositosFixos(): Promise<DepositoFixo[]>;
}): Promise<FontesDasMetas> {
  const [vendas, livros, series, lancamentos, depositosFixos] = await Promise.all([
    repo.listarVendas(), repo.listarLivros(), repo.listarSeries(), repo.listarLancamentos(), repo.listarDepositosFixos(),
  ]);
  return { vendas, livros, series, lancamentos, depositosFixos };
}
