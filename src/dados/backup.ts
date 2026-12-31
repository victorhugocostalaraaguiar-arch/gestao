import type { Anotacao, DepositoFixo, Dia, DietaDia, Etapa, LeituraDia, Livro, MetaLeitura, NotaLivro, Refeicao, SerieTreino, ItemRotina, Lancamento, Meta, MetaSonhos, Origem, TodosOsDados, Venda } from "./tipos";
import { FONTES_META, LIMITE_METAS_DIA, STATUS_VENDA } from "./tipos";

/** 1 = Parte 1 (dias, metas, rotina, anotações). 2 = + clientes e dinheiro. 3 = + etapas, leitura, treinos e dieta. 4 = + metas de leitura e páginas por dia. 5 = + metas que contam sozinhas. */
export const VERSAO_BACKUP = 5;

export interface ArquivoBackup {
  app: "gestao";
  versao: number;
  exportadoEm: string;
  dados: TodosOsDados;
}

export class ErroBackup extends Error {}

export function criarBackup(dados: TodosOsDados, agora = new Date()): ArquivoBackup {
  return { app: "gestao", versao: VERSAO_BACKUP, exportadoEm: agora.toISOString(), dados };
}

export function nomeArquivoBackup(agora = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `gestao-backup-${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}.json`;
}

// ---------- Validação (nunca confiar no arquivo) ----------

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const ehTexto = (v: unknown, max = 5000): v is string => typeof v === "string" && v.length <= max;
const ehNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function falha(onde: string): never {
  throw new ErroBackup(`O arquivo de backup está com um problema em: ${onde}. Nada foi alterado.`);
}

function lista(v: unknown, onde: string): unknown[] {
  if (!Array.isArray(v)) falha(onde);
  return v;
}

function validarDia(v: unknown, i: number): Dia {
  const onde = `dias (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.data) || !RE_DATA.test(v.data)) falha(onde);
  const metas = lista(v.metas, onde);
  if (metas.length > LIMITE_METAS_DIA) falha(onde);
  const metasOk = metas.map((m) => {
    if (!ehObj(m) || !ehTexto(m.id, 100) || !ehTexto(m.titulo, 200) || typeof m.feita !== "boolean") falha(onde);
    return { id: m.id, titulo: m.titulo, feita: m.feita };
  });
  const feitos = lista(v.rotinaFeita, onde);
  if (!feitos.every((x) => ehTexto(x, 100))) falha(onde);
  if (!ehTexto(v.bom, 500) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { data: v.data, metas: metasOk, rotinaFeita: feitos as string[], bom: v.bom, atualizadoEm: v.atualizadoEm };
}

function validarMeta(v: unknown, i: number): Meta {
  const onde = `metas (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || (v.tipo !== "mes" && v.tipo !== "ano")) falha(onde);
  const periodoOk = v.tipo === "mes" ? /^\d{4}-\d{2}$/ : /^\d{4}$/;
  if (!ehTexto(v.periodo, 7) || !periodoOk.test(v.periodo)) falha(onde);
  if (!ehTexto(v.titulo, 200) || !ehNumero(v.atual) || !ehNumero(v.alvo) || v.alvo <= 0 || v.atual < 0) falha(onde);
  if (!ehTexto(v.unidade, 30) || !ehTexto(v.criadaEm, 50) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  const meta: Meta = { id: v.id, tipo: v.tipo, periodo: v.periodo, titulo: v.titulo, atual: v.atual, alvo: v.alvo, unidade: v.unidade, criadaEm: v.criadaEm, atualizadoEm: v.atualizadoEm };
  // Campos da versão 5 (opcionais: sem eles, a meta é manual, como nas versões antigas).
  if (v.fonte !== undefined) {
    if (!(FONTES_META as readonly unknown[]).includes(v.fonte)) falha(onde);
    meta.fonte = v.fonte as Meta["fonte"];
  }
  if (v.depositoId !== undefined) {
    if (!ehTexto(v.depositoId, 100)) falha(onde);
    meta.depositoId = v.depositoId;
  }
  if (v.diasExtras !== undefined) {
    const dias = lista(v.diasExtras, onde);
    if (dias.length > 1000 || !dias.every((d) => ehTexto(d, 10) && RE_DATA.test(d))) falha(onde);
    meta.diasExtras = dias as string[];
  }
  if (meta.fonte === "deposito" && !meta.depositoId) falha(onde);
  return meta;
}

function validarItemRotina(v: unknown, i: number): ItemRotina {
  const onde = `rotina (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || !Number.isInteger(v.diaSemana)) falha(onde);
  const ds = v.diaSemana as number;
  if (ds < 0 || ds > 6) falha(onde);
  if (!ehTexto(v.hora, 5) || !RE_HORA.test(v.hora) || !ehTexto(v.titulo, 120) || !ehTexto(v.detalhe, 200) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, diaSemana: ds as ItemRotina["diaSemana"], hora: v.hora, titulo: v.titulo, detalhe: v.detalhe, atualizadoEm: v.atualizadoEm };
}

function validarAnotacao(v: unknown, i: number): Anotacao {
  const onde = `anotações (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || (v.tipo !== "ideia" && v.tipo !== "tarefa")) falha(onde);
  if (!ehTexto(v.texto, 2000) || typeof v.concluida !== "boolean" || !ehTexto(v.criadaEm, 50) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, tipo: v.tipo, texto: v.texto, concluida: v.concluida, criadaEm: v.criadaEm, atualizadoEm: v.atualizadoEm };
}

const ehCentavos = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100_000_000_00;
const dataOuVazio = (v: unknown): v is string => v === "" || (ehTexto(v, 10) && RE_DATA.test(v));

function validarVenda(v: unknown, i: number): Venda {
  const onde = `clientes (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || !ehTexto(v.cliente, 120) || !ehTexto(v.contato, 120) || !ehTexto(v.oQue, 200)) falha(onde);
  if (!ehCentavos(v.valor) || !STATUS_VENDA.includes(v.status as Venda["status"])) falha(onde);
  if (!dataOuVazio(v.chamarEm) || !dataOuVazio(v.fechadoEm) || !dataOuVazio(v.pagoEm)) falha(onde);
  if (!ehTexto(v.criadaEm, 50) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, cliente: v.cliente, contato: v.contato, oQue: v.oQue, valor: v.valor, status: v.status as Venda["status"], chamarEm: v.chamarEm, fechadoEm: v.fechadoEm, pagoEm: v.pagoEm, criadaEm: v.criadaEm, atualizadoEm: v.atualizadoEm };
}

function validarOrigem(v: unknown, onde: string): Origem {
  if (!ehObj(v)) falha(onde);
  if (v.tipo === "manual") return { tipo: "manual" };
  if (v.tipo === "venda" && ehTexto(v.vendaId, 100)) return { tipo: "venda", vendaId: v.vendaId };
  if (v.tipo === "deposito" && ehTexto(v.depositoId, 100) && ehTexto(v.mes, 7) && /^\d{4}-\d{2}$/.test(v.mes)) return { tipo: "deposito", depositoId: v.depositoId, mes: v.mes };
  falha(onde);
}

function validarLancamento(v: unknown, i: number): Lancamento {
  const onde = `dinheiro (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 120) || (v.tipo !== "entrada" && v.tipo !== "gasto")) falha(onde);
  if (!ehCentavos(v.valor) || v.valor === 0 || !ehTexto(v.descricao, 200) || !ehTexto(v.data, 10) || !RE_DATA.test(v.data)) falha(onde);
  if (!["sonhos", "viver", "futuro", "dividir"].includes(v.pote as string)) falha(onde);
  if (!ehTexto(v.criadoEm, 50) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, tipo: v.tipo, valor: v.valor, descricao: v.descricao, data: v.data, pote: v.pote as Lancamento["pote"], origem: validarOrigem(v.origem, onde), criadoEm: v.criadoEm, atualizadoEm: v.atualizadoEm };
}

function validarDeposito(v: unknown, i: number): DepositoFixo {
  const onde = `depósitos fixos (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || !ehTexto(v.nome, 60) || !ehCentavos(v.valor) || typeof v.ativo !== "boolean") falha(onde);
  if (!ehTexto(v.criadoEm, 50) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, nome: v.nome, valor: v.valor, ativo: v.ativo, criadoEm: v.criadoEm, atualizadoEm: v.atualizadoEm };
}

function validarMetaSonhos(v: unknown): MetaSonhos | null {
  if (v === undefined || v === null) return null;
  if (!ehObj(v) || !ehCentavos(v.valor) || v.valor === 0 || !ehTexto(v.prazo, 7) || !/^\d{4}-\d{2}$/.test(v.prazo) || !ehTexto(v.atualizadoEm, 50)) falha("meta da poupança");
  return { valor: v.valor, prazo: v.prazo, atualizadoEm: v.atualizadoEm };
}

const ehInteiro = (v: unknown, max = 1_000_000): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const ehNumOuNulo = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 100_000);

function validarEtapa(v: unknown, i: number): Etapa {
  const onde = `etapas do intercâmbio (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || !ehTexto(v.titulo, 200) || typeof v.feita !== "boolean" || !dataOuVazio(v.feitaEm)) falha(onde);
  if (typeof v.ordem !== "number" || !Number.isFinite(v.ordem) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, titulo: v.titulo, feita: v.feita, feitaEm: v.feitaEm, ordem: v.ordem, atualizadoEm: v.atualizadoEm };
}

function validarNota(v: unknown, onde: string): NotaLivro {
  if (!ehObj(v) || !ehTexto(v.id, 100) || !ehTexto(v.texto, 2000) || !ehTexto(v.criadaEm, 50)) falha(onde);
  if (v.pagina !== null && !ehInteiro(v.pagina, 100_000)) falha(onde);
  return { id: v.id, pagina: v.pagina as number | null, texto: v.texto, criadaEm: v.criadaEm };
}

function validarLivro(v: unknown, i: number): Livro {
  const onde = `leitura (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || !ehTexto(v.titulo, 200) || !ehTexto(v.autor, 120)) falha(onde);
  if (!ehInteiro(v.paginaAtual, 100_000) || !ehInteiro(v.totalPaginas, 100_000) || (v.status !== "lendo" && v.status !== "lido") || !dataOuVazio(v.fimEm)) falha(onde);
  if (!ehTexto(v.criadoEm, 50) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  const notas = lista(v.notas, onde).map((n) => validarNota(n, onde));
  return { id: v.id, titulo: v.titulo, autor: v.autor, paginaAtual: v.paginaAtual, totalPaginas: v.totalPaginas, status: v.status, fimEm: v.fimEm, notas, criadoEm: v.criadoEm, atualizadoEm: v.atualizadoEm };
}

function validarSerie(v: unknown, i: number): SerieTreino {
  const onde = `treinos (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 400) || !ehTexto(v.data, 10) || !RE_DATA.test(v.data) || !ehTexto(v.inicio, 20)) falha(onde);
  if (!ehTexto(v.treino, 200) || !ehTexto(v.exercicio, 200) || !ehInteiro(v.serie, 1000) || !ehTexto(v.tipo, 30)) falha(onde);
  if (!ehNumOuNulo(v.pesoKg) || !ehNumOuNulo(v.reps)) falha(onde);
  return { id: v.id, data: v.data, inicio: v.inicio, treino: v.treino, exercicio: v.exercicio, serie: v.serie, tipo: v.tipo, pesoKg: v.pesoKg as number | null, reps: v.reps as number | null };
}

function validarRefeicao(v: unknown, i: number): Refeicao {
  const onde = `dieta (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.id, 100) || !ehTexto(v.hora, 5) || !RE_HORA.test(v.hora) || !ehTexto(v.nome, 120) || !ehTexto(v.itens, 1000) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { id: v.id, hora: v.hora, nome: v.nome, itens: v.itens, atualizadoEm: v.atualizadoEm };
}

function validarDietaDia(v: unknown, i: number): DietaDia {
  const onde = `dieta marcada (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.data, 10) || !RE_DATA.test(v.data) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  const feitas = lista(v.feitas, onde);
  if (feitas.length > 100 || !feitas.every((f) => ehTexto(f, 100))) falha(onde);
  return { data: v.data, feitas: feitas as string[], atualizadoEm: v.atualizadoEm };
}

function validarMetaLeitura(v: unknown): MetaLeitura | null {
  if (v === undefined || v === null) return null;
  if (!ehObj(v) || !ehInteiro(v.livrosAno, 1000) || !ehInteiro(v.paginasDia, 10_000) || !ehTexto(v.atualizadoEm, 50)) falha("metas de leitura");
  return { livrosAno: v.livrosAno, paginasDia: v.paginasDia, atualizadoEm: v.atualizadoEm };
}

function validarLeituraDia(v: unknown, i: number): LeituraDia {
  const onde = `páginas lidas (item ${i + 1})`;
  if (!ehObj(v) || !ehTexto(v.data, 10) || !RE_DATA.test(v.data) || !ehInteiro(v.paginas, 100_000) || !ehTexto(v.atualizadoEm, 50)) falha(onde);
  return { data: v.data, paginas: v.paginas, atualizadoEm: v.atualizadoEm };
}

/** Listas que só existem a partir da versão 2: num backup antigo, vêm vazias. */
function listaNova(v: unknown, onde: string): unknown[] {
  return v === undefined ? [] : lista(v, onde);
}

/** Lê o texto de um arquivo de backup e devolve os dados validados, ou lança ErroBackup. */
export function lerBackup(texto: string): ArquivoBackup {
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new ErroBackup("Este arquivo não é um backup do Gestão (não dá para ler). Nada foi alterado.");
  }
  if (!ehObj(json) || json.app !== "gestao") {
    throw new ErroBackup("Este arquivo não é um backup do Gestão. Nada foi alterado.");
  }
  if (!ehNumero(json.versao) || json.versao > VERSAO_BACKUP) {
    throw new ErroBackup("Este backup foi feito por uma versão mais nova do Gestão. Atualize o app e tente de novo.");
  }
  if (!ehObj(json.dados)) falha("dados");
  const d = json.dados;
  const dados: TodosOsDados = {
    dias: lista(d.dias, "dias").map(validarDia),
    metas: lista(d.metas, "metas").map(validarMeta),
    rotina: lista(d.rotina, "rotina").map(validarItemRotina),
    anotacoes: lista(d.anotacoes, "anotações").map(validarAnotacao),
    vendas: listaNova(d.vendas, "clientes").map(validarVenda),
    lancamentos: listaNova(d.lancamentos, "dinheiro").map(validarLancamento),
    depositosFixos: listaNova(d.depositosFixos, "depósitos fixos").map(validarDeposito),
    metaSonhos: validarMetaSonhos(d.metaSonhos),
    etapas: listaNova(d.etapas, "etapas do intercâmbio").map(validarEtapa),
    livros: listaNova(d.livros, "leitura").map(validarLivro),
    series: listaNova(d.series, "treinos").map(validarSerie),
    refeicoes: listaNova(d.refeicoes, "dieta").map(validarRefeicao),
    dietaDias: listaNova(d.dietaDias, "dieta marcada").map(validarDietaDia),
    metaLeitura: validarMetaLeitura(d.metaLeitura),
    leituraDias: listaNova(d.leituraDias, "páginas lidas").map(validarLeituraDia),
  };
  return { app: "gestao", versao: json.versao, exportadoEm: ehTexto(json.exportadoEm, 50) ? json.exportadoEm : "", dados };
}
