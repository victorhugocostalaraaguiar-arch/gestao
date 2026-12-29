import { LIMITE_METAS_DIA, type Data, type Dia, type ItemRotina, type Meta } from "../dados/tipos";
import { diaDaSemana, minutosDoDia } from "./datas";

export function novoId(): string {
  return crypto.randomUUID();
}

export function agoraIso(): string {
  return new Date().toISOString();
}

export function diaVazio(data: Data): Dia {
  return { data, metas: [], rotinaFeita: [], bom: "", atualizadoEm: agoraIso() };
}

/** Itens da rotina do dia da semana daquela data, em ordem de horário. */
export function rotinaDoDia(itens: ItemRotina[], data: Data): ItemRotina[] {
  const ds = diaDaSemana(data);
  return itens
    .filter((i) => i.diaSemana === ds)
    .sort((a, b) => minutosDoDia(a.hora) - minutosDoDia(b.hora) || a.titulo.localeCompare(b.titulo));
}

/** Índice do item "de agora": o último que já começou. -1 se nenhum começou. */
export function indiceAgora(itens: ItemRotina[], minutosAgora: number): number {
  let idx = -1;
  itens.forEach((it, i) => {
    if (minutosDoDia(it.hora) <= minutosAgora) idx = i;
  });
  return idx;
}

export interface Progresso {
  feitos: number;
  total: number;
  porcento: number;
}

/** Progresso do dia: metas do dia + itens da rotina daquele dia. */
export function progressoDoDia(dia: Dia, rotinaHoje: ItemRotina[]): Progresso {
  const ids = new Set(rotinaHoje.map((i) => i.id));
  const rotinaFeita = dia.rotinaFeita.filter((id) => ids.has(id)).length;
  const metasFeitas = dia.metas.filter((m) => m.feita).length;
  const total = dia.metas.length + rotinaHoje.length;
  const feitos = metasFeitas + rotinaFeita;
  return { feitos, total, porcento: total === 0 ? 0 : Math.round((feitos / total) * 100) };
}

export class ErroRegra extends Error {}

export function adicionarMetaDia(dia: Dia, titulo: string): Dia {
  const t = titulo.trim();
  if (!t) throw new ErroRegra("Escreva a meta antes de guardar.");
  if (t.length > 200) throw new ErroRegra("A meta pode ter no máximo 200 letras.");
  if (dia.metas.length >= LIMITE_METAS_DIA) throw new ErroRegra("O dia já tem 3 metas. Conclua ou troque uma delas.");
  return { ...dia, metas: [...dia.metas, { id: novoId(), titulo: t, feita: false }], atualizadoEm: agoraIso() };
}

export function editarMetaDia(dia: Dia, id: string, titulo: string): Dia {
  const t = titulo.trim();
  if (!t) throw new ErroRegra("A meta não pode ficar vazia.");
  return { ...dia, metas: dia.metas.map((m) => (m.id === id ? { ...m, titulo: t.slice(0, 200) } : m)), atualizadoEm: agoraIso() };
}

export function removerMetaDia(dia: Dia, id: string): Dia {
  return { ...dia, metas: dia.metas.filter((m) => m.id !== id), atualizadoEm: agoraIso() };
}

export function alternarMetaDia(dia: Dia, id: string): Dia {
  return { ...dia, metas: dia.metas.map((m) => (m.id === id ? { ...m, feita: !m.feita } : m)), atualizadoEm: agoraIso() };
}

export function alternarRotina(dia: Dia, itemId: string): Dia {
  const tem = dia.rotinaFeita.includes(itemId);
  return {
    ...dia,
    rotinaFeita: tem ? dia.rotinaFeita.filter((i) => i !== itemId) : [...dia.rotinaFeita, itemId],
    atualizadoEm: agoraIso(),
  };
}

/** 0 a 100 */
export function progressoMeta(meta: Pick<Meta, "atual" | "alvo">): number {
  if (meta.alvo <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((meta.atual / meta.alvo) * 100)));
}

export function metaConcluida(meta: Pick<Meta, "atual" | "alvo">): boolean {
  return meta.alvo > 0 && meta.atual >= meta.alvo;
}
