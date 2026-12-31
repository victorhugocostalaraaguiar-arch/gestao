// Formato de tudo que o app guarda.
// Todo registro tem um id único e a data da última alteração (atualizadoEm),
// para facilitar ligar um banco online no futuro.

export type Data = string; // "AAAA-MM-DD"
export type Hora = string; // "HH:MM"

export interface MetaDia {
  id: string;
  titulo: string;
  feita: boolean;
}

/** Um documento por data: metas do dia, rotina marcada e "o que vivi de bom". */
export interface Dia {
  data: Data;
  metas: MetaDia[]; // no máximo 3
  rotinaFeita: string[]; // ids dos itens da rotina marcados nesse dia
  bom: string;
  atualizadoEm: string; // ISO
}

export type TipoMeta = "mes" | "ano";

/**
 * De onde vem o número da meta.
 * manual = a pessoa toca + e −. As outras contam sozinhas, só o que for do período da meta.
 */
export const FONTES_META = ["manual", "vendas", "vendasValor", "livros", "treinos", "deposito"] as const;
export type FonteMeta = (typeof FONTES_META)[number];

export interface Meta {
  id: string;
  tipo: TipoMeta;
  periodo: string; // "2026-12" (mês) ou "2026" (ano)
  titulo: string;
  atual: number; // o número manual; fica guardado mesmo quando a meta conta sozinha
  alvo: number; // em "vendasValor", em reais
  unidade: string;
  /** Sem fonte = manual (metas antigas). */
  fonte?: FonteMeta;
  /** Em "deposito": qual depósito fixo conta. */
  depositoId?: string;
  /** Em "treinos": dias somados à mão (ex.: corrida), além dos dias do Hevy. */
  diasExtras?: Data[];
  criadaEm: string;
  atualizadoEm: string;
}

/** 0 = domingo ... 6 = sábado */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface ItemRotina {
  id: string;
  diaSemana: DiaSemana;
  hora: Hora;
  titulo: string;
  detalhe: string;
  atualizadoEm: string;
}

export type TipoAnotacao = "ideia" | "tarefa";

export interface Anotacao {
  id: string;
  tipo: TipoAnotacao;
  texto: string;
  concluida: boolean;
  criadaEm: string;
  atualizadoEm: string;
}

// ---------- Parte 2: clientes e dinheiro ----------
// Todo valor em dinheiro é guardado em CENTAVOS (número inteiro), para não dar erro de conta.

export type StatusVenda = "conversando" | "proposta" | "fechado" | "pago";
export const STATUS_VENDA: StatusVenda[] = ["conversando", "proposta", "fechado", "pago"];

/** Uma venda (um "cartão" na aba Clientes). O mesmo cliente pode ter várias. */
export interface Venda {
  id: string;
  cliente: string;
  contato: string;
  oQue: string;
  valor: number; // centavos
  status: StatusVenda;
  chamarEm: Data | ""; // data para chamar de novo
  fechadoEm: Data | "";
  pagoEm: Data | "";
  criadaEm: string;
  atualizadoEm: string;
}

export type Pote = "sonhos" | "viver" | "futuro";
export const POTES: Pote[] = ["sonhos", "viver", "futuro"];

export type Origem =
  | { tipo: "manual" }
  | { tipo: "venda"; vendaId: string }
  | { tipo: "deposito"; depositoId: string; mes: string };

/** Uma entrada ou um gasto. "dividir" = 50% sonhos, 30% viver, 20% futuro. */
export interface Lancamento {
  id: string;
  tipo: "entrada" | "gasto";
  valor: number; // centavos, sempre positivo
  descricao: string;
  data: Data;
  pote: Pote | "dividir";
  origem: Origem;
  criadoEm: string;
  atualizadoEm: string;
}

/** Depósito que se repete todo mês na poupança Sonhos (ex.: ajuda da família). */
export interface DepositoFixo {
  id: string;
  nome: string;
  valor: number; // centavos
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface MetaSonhos {
  valor: number; // centavos
  prazo: string; // "AAAA-MM" (último mês para juntar)
  atualizadoEm: string;
}


// ---------- Parte 3 ----------

/** Uma etapa do intercâmbio (ex.: tirar passaporte). */
export interface Etapa {
  id: string;
  titulo: string;
  feita: boolean;
  feitaEm: Data | "";
  ordem: number;
  atualizadoEm: string;
}

export interface NotaLivro {
  id: string;
  pagina: number | null;
  texto: string;
  criadaEm: string;
}

export interface Livro {
  id: string;
  titulo: string;
  autor: string;
  paginaAtual: number;
  totalPaginas: number;
  status: "lendo" | "lido";
  fimEm: Data | "";
  notas: NotaLivro[];
  criadoEm: string;
  atualizadoEm: string;
}

/** Uma série de treino importada do Hevy. O id é a "impressão digital" da série: reimportar não duplica. */
export interface SerieTreino {
  id: string;
  data: Data;
  inicio: string; // "AAAA-MM-DDTHH:MM"
  treino: string;
  exercicio: string;
  serie: number;
  tipo: string; // normal, warmup, dropset, failure...
  pesoKg: number | null;
  reps: number | null;
}

/** Uma refeição do plano alimentar (o mesmo todos os dias). */
export interface Refeicao {
  id: string;
  hora: string; // "HH:MM"
  nome: string;
  itens: string;
  atualizadoEm: string;
}

/** O que foi feito da dieta num dia. */
export interface DietaDia {
  data: Data;
  feitas: string[]; // ids das refeições
  atualizadoEm: string;
}

// ---------- Parte 4 ----------

/** Metas de leitura. livrosAno 0 = sem meta; paginasDia 0 = sem meta de páginas (é opcional). */
export interface MetaLeitura {
  livrosAno: number;
  paginasDia: number;
  atualizadoEm: string;
}

/** Quantas páginas foram lidas num dia (somadas quando a página de um livro avança). */
export interface LeituraDia {
  data: Data;
  paginas: number;
  atualizadoEm: string;
}

// ---------- Sincronização ----------

/** Como os dados estavam no GitHub da última vez que este aparelho juntou. Fica fora do backup. */
export interface EstadoSincronia {
  base: TodosOsDados;
  sha: string | null; // versão do arquivo no GitHub
  em: string; // ISO
}

/** Uma gravação feita pela sincronização: "antes" é o que precisa estar lá para ela valer. */
export interface MudancaGuardada {
  chave: string; // "<gaveta>/<chave>"
  antes: unknown; // undefined = não existia
  depois: unknown; // undefined = apagar
}

export interface TodosOsDados {
  dias: Dia[];
  metas: Meta[];
  rotina: ItemRotina[];
  anotacoes: Anotacao[];
  vendas: Venda[];
  lancamentos: Lancamento[];
  depositosFixos: DepositoFixo[];
  metaSonhos: MetaSonhos | null;
  etapas: Etapa[];
  livros: Livro[];
  series: SerieTreino[];
  refeicoes: Refeicao[];
  dietaDias: DietaDia[];
  metaLeitura: MetaLeitura | null;
  leituraDias: LeituraDia[];
}

export const LIMITE_METAS_DIA = 3;
