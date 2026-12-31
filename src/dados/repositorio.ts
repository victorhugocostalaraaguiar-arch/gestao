import type { EstadoSincronia, MudancaGuardada } from "./tipos";
import type { Anotacao, Data, DepositoFixo, Dia, DietaDia, Etapa, ItemRotina, Lancamento, LeituraDia, Livro, Meta, MetaLeitura, MetaSonhos, Refeicao, SerieTreino, TodosOsDados, Venda } from "./tipos";

/**
 * A "porta" única de dados. As telas só conversam com isto.
 * Hoje a implementação guarda no aparelho (local.ts).
 * Para usar um banco online depois, basta criar outra implementação
 * desta mesma interface (ex.: firebase.ts) e trocar em src/dados/index.ts.
 */
export interface Repositorio {
  lerDia(data: Data): Promise<Dia>;
  salvarDia(dia: Dia): Promise<void>;

  listarMetas(): Promise<Meta[]>;
  salvarMeta(meta: Meta): Promise<void>;
  apagarMeta(id: string): Promise<void>;

  listarRotina(): Promise<ItemRotina[]>;
  salvarItemRotina(item: ItemRotina): Promise<void>;
  apagarItemRotina(id: string): Promise<void>;
  /** Troca todos os itens de um dia da semana de uma vez. */
  substituirRotinaDoDia(diaSemana: number, itens: ItemRotina[]): Promise<void>;

  listarAnotacoes(): Promise<Anotacao[]>;
  salvarAnotacao(anotacao: Anotacao): Promise<void>;
  apagarAnotacao(id: string): Promise<void>;

  listarVendas(): Promise<Venda[]>;
  /**
   * Guarda a venda e, na mesma operação, a entrada de dinheiro dela:
   * `lancamento` = a entrada (venda paga) ou null (não está paga: a entrada é removida).
   */
  salvarVenda(venda: Venda, lancamento: Lancamento | null): Promise<void>;
  /** Apaga a venda e a entrada de dinheiro dela, se houver. */
  apagarVenda(id: string): Promise<void>;

  listarLancamentos(): Promise<Lancamento[]>;
  salvarLancamento(lancamento: Lancamento): Promise<void>;
  apagarLancamento(id: string): Promise<void>;

  listarDepositosFixos(): Promise<DepositoFixo[]>;
  salvarDepositoFixo(deposito: DepositoFixo): Promise<void>;
  apagarDepositoFixo(id: string): Promise<void>;

  /** null enquanto a meta não foi definida no app. */
  lerMetaSonhos(): Promise<MetaSonhos | null>;
  salvarMetaSonhos(meta: MetaSonhos): Promise<void>;

  /** Dias guardados entre duas datas (inclusive). Dias sem nada não aparecem. */
  listarDias(de: Data, ate: Data): Promise<Dia[]>;

  listarEtapas(): Promise<Etapa[]>;
  salvarEtapa(etapa: Etapa): Promise<void>;
  /** Grava várias de uma vez (ex.: ao reordenar). */
  salvarEtapas(etapas: Etapa[]): Promise<void>;
  apagarEtapa(id: string): Promise<void>;

  listarLivros(): Promise<Livro[]>;
  salvarLivro(livro: Livro): Promise<void>;
  apagarLivro(id: string): Promise<void>;
  /** null enquanto as metas de leitura não foram definidas. */
  lerMetaLeitura(): Promise<MetaLeitura | null>;
  salvarMetaLeitura(meta: MetaLeitura): Promise<void>;
  /** Páginas lidas no dia (0 se nada foi registrado). */
  lerLeituraDia(data: Data): Promise<LeituraDia>;
  /** Guarda o livro e as páginas do dia juntos: ou grava os dois, ou nenhum. */
  salvarLivroComLeitura(livro: Livro, dia: LeituraDia): Promise<void>;

  listarSeries(): Promise<SerieTreino[]>;
  /** Grava as séries; as que já existem (mesmo id) são atualizadas, não duplicadas. Devolve quantas eram novas. */
  importarSeries(series: SerieTreino[]): Promise<{ novas: number; atualizadas: number }>;
  apagarTodasSeries(): Promise<void>;

  listarRefeicoes(): Promise<Refeicao[]>;
  salvarRefeicao(r: Refeicao): Promise<void>;
  apagarRefeicao(id: string): Promise<void>;
  lerDietaDia(data: Data): Promise<DietaDia>;
  salvarDietaDia(d: DietaDia): Promise<void>;

  /** Tudo, para o backup. */
  lerTudo(): Promise<TodosOsDados>;
  /** Substitui tudo de uma vez (usado ao importar backup). Ou grava tudo, ou nada. */
  substituirTudo(dados: TodosOsDados): Promise<void>;
  /** Estado da sincronização (fora do backup). null = nunca sincronizou. */
  lerSincronia(): Promise<EstadoSincronia | null>;
  salvarSincronia(e: EstadoSincronia): Promise<void>;
  apagarSincronia(): Promise<void>;
  /**
   * Grava as mudanças que vieram de outro aparelho, numa só transação.
   * Se algum item mudou aqui enquanto isso (não está mais como "antes"), não grava nada e lança ErroConcorrencia.
   */
  aplicarMudancas(mudancas: MudancaGuardada[]): Promise<void>;

  /** true se ainda não há nenhum dado (primeiro uso). */
  estaVazio(): Promise<boolean>;
}
