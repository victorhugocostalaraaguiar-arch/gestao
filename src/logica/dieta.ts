import type { DietaDia, Refeicao } from "../dados/tipos";

export function alternarRefeicao(d: DietaDia, id: string, agoraIso: string): DietaDia {
  const feitas = d.feitas.includes(id) ? d.feitas.filter((x) => x !== id) : [...d.feitas, id];
  return { ...d, feitas, atualizadoEm: agoraIso };
}

/** Quantas refeições do plano foram marcadas (ignora marcações de refeições que já saíram do plano). */
export function progressoDieta(plano: Refeicao[], d: DietaDia) {
  const feitos = plano.filter((r) => d.feitas.includes(r.id)).length;
  return { feitos, total: plano.length };
}
