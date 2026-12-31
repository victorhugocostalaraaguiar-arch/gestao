import type { Data, Dia, Etapa, Meta } from "../dados/tipos";
import { deData, diaDaSemana, paraData } from "./datas";

export function somarDias(data: Data, n: number): Data {
  const d = deData(data);
  d.setDate(d.getDate() + n);
  return paraData(d);
}

/** Os 7 dias da semana de `data`, de segunda a domingo. */
export function diasDaSemana(data: Data): Data[] {
  const ds = diaDaSemana(data); // 0 = domingo
  const segunda = somarDias(data, ds === 0 ? -6 : 1 - ds);
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
}

export type EstadoDiaSemana = "carimbado" | "vazio" | "futuro";

/** Carimbo nos dias com pelo menos uma meta feita. Sem sequência, sem "perdido": dia sem carimbo fica só vazio. */
export function passaporteDaSemana(hoje: Data, dias: Dia[]): Array<{ data: Data; estado: EstadoDiaSemana }> {
  const porData = new Map(dias.map((d) => [d.data, d]));
  return diasDaSemana(hoje).map((data) => {
    if (porData.get(data)?.metas.some((m) => m.feita)) return { data, estado: "carimbado" };
    return { data, estado: data > hoje ? "futuro" : "vazio" };
  });
}

/** Metas do mês ainda não cumpridas, para virar um passo de hoje. */
export function sugestoesDoMes(metas: Meta[], periodo: string, jaNoDia: string[], valorDe: (m: Meta) => number = (m) => m.atual): Meta[] {
  const usados = jaNoDia.map((t) => t.toLowerCase());
  return metas
    .filter((m) => m.tipo === "mes" && m.periodo === periodo && valorDe(m) < m.alvo)
    .filter((m) => !usados.some((u) => u.startsWith(m.titulo.toLowerCase())))
    .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm));
}

/** Texto inicial ao transformar uma meta do mês em passo de hoje. */
export const passoDe = (m: Meta) => `${m.titulo}: `;

/** A primeira etapa não feita, na ordem. */
export function proximaEtapa(etapas: Etapa[]): Etapa | null {
  return [...etapas].sort((a, b) => a.ordem - b.ordem).find((e) => !e.feita) ?? null;
}

/** Troca a etapa de lugar com a vizinha (-1 sobe, +1 desce). Devolve as duas alteradas. */
export function moverEtapa(etapas: Etapa[], id: string, direcao: -1 | 1, agoraIso: string): Etapa[] {
  const ord = [...etapas].sort((a, b) => a.ordem - b.ordem);
  const i = ord.findIndex((e) => e.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ord.length) return [];
  return [
    { ...ord[i], ordem: ord[j].ordem, atualizadoEm: agoraIso },
    { ...ord[j], ordem: ord[i].ordem, atualizadoEm: agoraIso },
  ];
}
