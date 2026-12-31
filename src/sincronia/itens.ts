import type { TodosOsDados } from "../dados/tipos";

// Para juntar os dados de dois aparelhos, tudo vira uma lista de itens soltos, cada um com uma chave:
// "livros/<id>", "dias/2026-12-29", "config/metaSonhos"...
// A chave é "<gaveta do banco>/<chave dentro da gaveta>".

export type Itens = Map<string, unknown>;

/** Listas e o campo que identifica cada item. */
export const LISTAS = {
  dias: "data",
  metas: "id",
  rotina: "id",
  anotacoes: "id",
  vendas: "id",
  lancamentos: "id",
  depositosFixos: "id",
  etapas: "id",
  livros: "id",
  series: "id",
  refeicoes: "id",
  dietaDias: "data",
  leituraDias: "data",
} as const;

type Lista = keyof typeof LISTAS;

/** Valores únicos, guardados na gaveta "config". */
export const UNICOS = ["metaSonhos", "metaLeitura"] as const;

export const DADOS_VAZIOS: TodosOsDados = {
  dias: [], metas: [], rotina: [], anotacoes: [], vendas: [], lancamentos: [], depositosFixos: [], metaSonhos: null,
  etapas: [], livros: [], series: [], refeicoes: [], dietaDias: [], metaLeitura: null, leituraDias: [],
};

export function paraItens(d: TodosOsDados): Itens {
  const m: Itens = new Map();
  for (const lista of Object.keys(LISTAS) as Lista[]) {
    const campo = LISTAS[lista];
    for (const x of d[lista] as unknown as Record<string, string>[]) m.set(`${lista}/${x[campo]}`, x);
  }
  for (const u of UNICOS) if (d[u]) m.set(`config/${u}`, d[u]);
  return m;
}

export function deItens(m: Itens): TodosOsDados {
  const d = structuredClone(DADOS_VAZIOS) as unknown as Record<string, unknown[] | unknown>;
  for (const [chave, valor] of m) {
    const [gaveta, resto] = separarChave(chave);
    if (gaveta === "config") d[resto] = valor;
    else if (gaveta in LISTAS) (d[gaveta] as unknown[]).push(valor);
  }
  return d as unknown as TodosOsDados;
}

/** "livros/abc" → ["livros", "abc"]. Só a primeira barra separa. */
export function separarChave(chave: string): [string, string] {
  const i = chave.indexOf("/");
  return [chave.slice(0, i), chave.slice(i + 1)];
}

export const estaVazio = (d: TodosOsDados) => paraItens(d).size === 0;
