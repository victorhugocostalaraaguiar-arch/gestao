import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Repositorio } from "./repositorio";
import type { Anotacao, Data, DepositoFixo, Dia, DietaDia, Etapa, Livro, Refeicao, SerieTreino, ItemRotina, Lancamento, LeituraDia, Meta, MetaLeitura, MetaSonhos, TodosOsDados, Venda } from "./tipos";
import { diaVazio } from "../logica/dia";
import { igual } from "./igual";
import type { EstadoSincronia } from "./tipos";

export class ErroConcorrencia extends Error {}

// Guarda os dados no próprio aparelho, no banco interno do navegador (IndexedDB).

interface Esquema extends DBSchema {
  dias: { key: string; value: Dia };
  metas: { key: string; value: Meta };
  rotina: { key: string; value: ItemRotina; indexes: { porDia: number } };
  anotacoes: { key: string; value: Anotacao };
  // versão 2
  vendas: { key: string; value: Venda };
  lancamentos: { key: string; value: Lancamento };
  depositosFixos: { key: string; value: DepositoFixo };
  config: { key: string; value: MetaSonhos | MetaLeitura };
  // versão 3
  etapas: { key: string; value: Etapa };
  livros: { key: string; value: Livro };
  series: { key: string; value: SerieTreino };
  refeicoes: { key: string; value: Refeicao };
  dietaDias: { key: string; value: DietaDia };
  // versão 4
  leituraDias: { key: string; value: LeituraDia };
  // versão 5 (fora do backup)
  sincronia: { key: string; value: EstadoSincronia };
}

const LOJAS = ["dias", "metas", "rotina", "anotacoes", "vendas", "lancamentos", "depositosFixos", "config", "etapas", "livros", "series", "refeicoes", "dietaDias", "leituraDias"] as const;
const CHAVE_META = "metaSonhos";
const CHAVE_META_LEITURA = "metaLeitura";
const CHAVE_SINCRONIA = "estado";
/** Gavetas que a sincronização pode gravar ("config" guarda as metas únicas). */
const GAVETAS_SINCRONIZADAS = new Set<string>(LOJAS);

export function criarRepositorioLocal(nomeBanco = "gestao"): Repositorio {
  let banco: Promise<IDBPDatabase<Esquema>> | null = null;
  const db = () =>
    (banco ??= openDB<Esquema>(nomeBanco, 5, {
      // Cada versão só ACRESCENTA gavetas. Nada que já existe é apagado.
      upgrade(d, versaoAntiga) {
        if (versaoAntiga < 1) {
          d.createObjectStore("dias", { keyPath: "data" });
          d.createObjectStore("metas", { keyPath: "id" });
          d.createObjectStore("rotina", { keyPath: "id" }).createIndex("porDia", "diaSemana");
          d.createObjectStore("anotacoes", { keyPath: "id" });
        }
        if (versaoAntiga < 2) {
          d.createObjectStore("vendas", { keyPath: "id" });
          d.createObjectStore("lancamentos", { keyPath: "id" });
          d.createObjectStore("depositosFixos", { keyPath: "id" });
          d.createObjectStore("config");
        }
        if (versaoAntiga < 3) {
          d.createObjectStore("etapas", { keyPath: "id" });
          d.createObjectStore("livros", { keyPath: "id" });
          d.createObjectStore("series", { keyPath: "id" });
          d.createObjectStore("refeicoes", { keyPath: "id" });
          d.createObjectStore("dietaDias", { keyPath: "data" });
        }
        if (versaoAntiga < 4) {
          d.createObjectStore("leituraDias", { keyPath: "data" });
        }
        if (versaoAntiga < 5) {
          d.createObjectStore("sincronia");
        }
      },
    }));

  return {
    async lerDia(data: Data) {
      return (await (await db()).get("dias", data)) ?? diaVazio(data);
    },
    async salvarDia(dia) {
      await (await db()).put("dias", dia);
    },

    async listarMetas() {
      return (await db()).getAll("metas");
    },
    async salvarMeta(meta) {
      await (await db()).put("metas", meta);
    },
    async apagarMeta(id) {
      await (await db()).delete("metas", id);
    },

    async listarRotina() {
      return (await db()).getAll("rotina");
    },
    async salvarItemRotina(item) {
      await (await db()).put("rotina", item);
    },
    async apagarItemRotina(id) {
      await (await db()).delete("rotina", id);
    },
    async substituirRotinaDoDia(diaSemana, itens) {
      const tx = (await db()).transaction("rotina", "readwrite");
      const chaves = await tx.store.index("porDia").getAllKeys(diaSemana);
      await Promise.all([...chaves.map((k) => tx.store.delete(k)), ...itens.map((i) => tx.store.put(i)), tx.done]);
    },

    async listarAnotacoes() {
      const todas = await (await db()).getAll("anotacoes");
      return todas.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
    },
    async salvarAnotacao(anotacao) {
      await (await db()).put("anotacoes", anotacao);
    },
    async apagarAnotacao(id) {
      await (await db()).delete("anotacoes", id);
    },

    async listarVendas() {
      return (await db()).getAll("vendas");
    },
    async salvarVenda(venda, lancamento) {
      // Venda e entrada de dinheiro juntas: ou grava as duas, ou nenhuma.
      const tx = (await db()).transaction(["vendas", "lancamentos"], "readwrite");
      const ops: Promise<unknown>[] = [tx.objectStore("vendas").put(venda)];
      const idEntrada = `venda-${venda.id}`;
      if (lancamento) ops.push(tx.objectStore("lancamentos").put(lancamento));
      else ops.push(tx.objectStore("lancamentos").delete(idEntrada));
      await Promise.all([...ops, tx.done]);
    },
    async apagarVenda(id) {
      const tx = (await db()).transaction(["vendas", "lancamentos"], "readwrite");
      await Promise.all([tx.objectStore("vendas").delete(id), tx.objectStore("lancamentos").delete(`venda-${id}`), tx.done]);
    },

    async listarLancamentos() {
      return (await db()).getAll("lancamentos");
    },
    async salvarLancamento(l) {
      await (await db()).put("lancamentos", l);
    },
    async apagarLancamento(id) {
      await (await db()).delete("lancamentos", id);
    },

    async listarDepositosFixos() {
      const todos = await (await db()).getAll("depositosFixos");
      return todos.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
    },
    async salvarDepositoFixo(dep) {
      await (await db()).put("depositosFixos", dep);
    },
    async apagarDepositoFixo(id) {
      await (await db()).delete("depositosFixos", id);
    },

    async lerMetaSonhos() {
      return ((await (await db()).get("config", CHAVE_META)) as MetaSonhos | undefined) ?? null;
    },
    async salvarMetaSonhos(meta) {
      await (await db()).put("config", meta, CHAVE_META);
    },

    async listarDias(de, ate) {
      return (await db()).getAll("dias", IDBKeyRange.bound(de, ate));
    },

    async listarEtapas() {
      return (await (await db()).getAll("etapas")).sort((a, b) => a.ordem - b.ordem);
    },
    async salvarEtapa(e) {
      await (await db()).put("etapas", e);
    },
    async salvarEtapas(lista) {
      const tx = (await db()).transaction("etapas", "readwrite");
      await Promise.all([...lista.map((e) => tx.store.put(e)), tx.done]);
    },
    async apagarEtapa(id) {
      await (await db()).delete("etapas", id);
    },

    async listarLivros() {
      return (await db()).getAll("livros");
    },
    async salvarLivro(l) {
      await (await db()).put("livros", l);
    },
    async apagarLivro(id) {
      await (await db()).delete("livros", id);
    },
    async lerMetaLeitura() {
      return ((await (await db()).get("config", CHAVE_META_LEITURA)) as MetaLeitura | undefined) ?? null;
    },
    async salvarMetaLeitura(meta) {
      await (await db()).put("config", meta, CHAVE_META_LEITURA);
    },
    async lerLeituraDia(data) {
      return (await (await db()).get("leituraDias", data)) ?? { data, paginas: 0, atualizadoEm: "" };
    },
    async salvarLivroComLeitura(livro, dia) {
      const tx = (await db()).transaction(["livros", "leituraDias"], "readwrite");
      await Promise.all([tx.objectStore("livros").put(livro), tx.objectStore("leituraDias").put(dia), tx.done]);
    },

    async listarSeries() {
      return (await db()).getAll("series");
    },
    async importarSeries(lista) {
      const tx = (await db()).transaction("series", "readwrite");
      const existentes = new Set(await tx.store.getAllKeys());
      let novas = 0;
      const ops: Promise<unknown>[] = [];
      for (const x of lista) {
        if (!existentes.has(x.id)) novas++;
        existentes.add(x.id);
        ops.push(tx.store.put(x));
      }
      await Promise.all([...ops, tx.done]);
      return { novas, atualizadas: lista.length - novas };
    },
    async apagarTodasSeries() {
      await (await db()).clear("series");
    },

    async listarRefeicoes() {
      return (await (await db()).getAll("refeicoes")).sort((a, b) => a.hora.localeCompare(b.hora));
    },
    async salvarRefeicao(r) {
      await (await db()).put("refeicoes", r);
    },
    async apagarRefeicao(id) {
      await (await db()).delete("refeicoes", id);
    },
    async lerDietaDia(data) {
      return (await (await db()).get("dietaDias", data)) ?? { data, feitas: [], atualizadoEm: "" };
    },
    async salvarDietaDia(d) {
      await (await db()).put("dietaDias", d);
    },

    async lerTudo(): Promise<TodosOsDados> {
      const d = await db();
      const [etapas, livros, series, refeicoes, dietaDias, leituraDias, metaLeitura] = await Promise.all([
        d.getAll("etapas"), d.getAll("livros"), d.getAll("series"), d.getAll("refeicoes"), d.getAll("dietaDias"),
        d.getAll("leituraDias"), d.get("config", CHAVE_META_LEITURA) as Promise<MetaLeitura | undefined>,
      ]);
      const [dias, metas, rotina, anotacoes, vendas, lancamentos, depositosFixos, metaSonhos] = await Promise.all([
        d.getAll("dias"),
        d.getAll("metas"),
        d.getAll("rotina"),
        d.getAll("anotacoes"),
        d.getAll("vendas"),
        d.getAll("lancamentos"),
        d.getAll("depositosFixos"),
        d.get("config", CHAVE_META) as Promise<MetaSonhos | undefined>,
      ]);
      return { dias, metas, rotina, anotacoes, vendas, lancamentos, depositosFixos, metaSonhos: metaSonhos ?? null, etapas, livros, series, refeicoes, dietaDias, metaLeitura: metaLeitura ?? null, leituraDias };
    },

    async substituirTudo(dados) {
      // Uma única transação: se algo falhar, nada é apagado.
      const tx = (await db()).transaction([...LOJAS], "readwrite");
      const ops: Promise<unknown>[] = LOJAS.map((l) => tx.objectStore(l).clear());
      for (const x of dados.dias) ops.push(tx.objectStore("dias").put(x));
      for (const x of dados.metas) ops.push(tx.objectStore("metas").put(x));
      for (const x of dados.rotina) ops.push(tx.objectStore("rotina").put(x));
      for (const x of dados.anotacoes) ops.push(tx.objectStore("anotacoes").put(x));
      for (const x of dados.vendas) ops.push(tx.objectStore("vendas").put(x));
      for (const x of dados.lancamentos) ops.push(tx.objectStore("lancamentos").put(x));
      for (const x of dados.depositosFixos) ops.push(tx.objectStore("depositosFixos").put(x));
      for (const x of dados.etapas) ops.push(tx.objectStore("etapas").put(x));
      for (const x of dados.livros) ops.push(tx.objectStore("livros").put(x));
      for (const x of dados.series) ops.push(tx.objectStore("series").put(x));
      for (const x of dados.refeicoes) ops.push(tx.objectStore("refeicoes").put(x));
      for (const x of dados.dietaDias) ops.push(tx.objectStore("dietaDias").put(x));
      for (const x of dados.leituraDias) ops.push(tx.objectStore("leituraDias").put(x));
      if (dados.metaSonhos) ops.push(tx.objectStore("config").put(dados.metaSonhos, CHAVE_META));
      if (dados.metaLeitura) ops.push(tx.objectStore("config").put(dados.metaLeitura, CHAVE_META_LEITURA));
      ops.push(tx.done);
      await Promise.all(ops);
    },

    async lerSincronia() {
      return (await (await db()).get("sincronia", CHAVE_SINCRONIA)) ?? null;
    },
    async salvarSincronia(e) {
      await (await db()).put("sincronia", e, CHAVE_SINCRONIA);
    },
    async apagarSincronia() {
      await (await db()).delete("sincronia", CHAVE_SINCRONIA);
    },
    async aplicarMudancas(mudancas) {
      if (!mudancas.length) return;
      const alvos = mudancas.map((m) => {
        const i = m.chave.indexOf("/");
        const gaveta = m.chave.slice(0, i) as (typeof LOJAS)[number];
        if (!GAVETAS_SINCRONIZADAS.has(gaveta)) throw new Error("Gaveta desconhecida na sincronização.");
        return { ...m, gaveta, chave: m.chave.slice(i + 1) };
      });
      const tx = (await db()).transaction([...new Set(alvos.map((a) => a.gaveta))], "readwrite");
      try {
        for (const a of alvos) {
          const atual = await tx.objectStore(a.gaveta).get(a.chave);
          if (!igual(atual, a.antes)) throw new ErroConcorrencia("Um item mudou durante a sincronização.");
        }
        for (const a of alvos) {
          const loja = tx.objectStore(a.gaveta);
          if (a.depois === undefined) await loja.delete(a.chave);
          else if (a.gaveta === "config") await loja.put(a.depois as never, a.chave);
          else await loja.put(a.depois as never);
        }
        await tx.done;
      } catch (e) {
        try { tx.abort(); } catch { /* já terminou */ }
        await tx.done.catch(() => {});
        throw e;
      }
    },

    async estaVazio() {
      const d = await db();
      const contagens = await Promise.all(LOJAS.map((l) => d.count(l)));
      return contagens.every((c) => c === 0);
    },
  };
}
