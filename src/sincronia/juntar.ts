import { igual } from "../dados/igual";
import type { Itens } from "./itens";

/**
 * Junta os dados de dois aparelhos, item por item, usando a "base": como os dois estavam na última sincronização.
 *
 * - Igual nos dois lados: fica.
 * - Só um lado mudou (inclusive apagou): vale a mudança. Apagar num aparelho apaga no outro
 *   SÓ se o outro não mexeu naquele item.
 * - Os dois mudaram o mesmo item de jeitos diferentes (ou um apagou e o outro alterou): conflito.
 *   Nada é decidido sozinho; a pessoa escolhe.
 *
 * Sem base (primeira vez juntando), nada é apagado: o que existe só de um lado fica.
 */
export interface Conflito {
  chave: string;
  local: unknown; // undefined = apagado (ou nunca existiu) neste aparelho
  remoto: unknown; // undefined = apagado (ou nunca existiu) no outro aparelho
}

export function juntar(base: Itens | null, local: Itens, remoto: Itens): { resultado: Itens; conflitos: Conflito[] } {
  const b = base ?? new Map();
  const resultado: Itens = new Map();
  const conflitos: Conflito[] = [];
  const chaves = new Set([...b.keys(), ...local.keys(), ...remoto.keys()]);
  for (const chave of [...chaves].sort()) {
    const B = b.get(chave);
    const L = local.get(chave);
    const R = remoto.get(chave);
    let fica: unknown;
    if (igual(L, R)) fica = L;
    else if (igual(L, B)) fica = R; // só o outro aparelho mudou
    else if (igual(R, B)) fica = L; // só este aparelho mudou
    else {
      conflitos.push({ chave, local: L, remoto: R });
      continue;
    }
    if (fica !== undefined) resultado.set(chave, fica);
  }
  return { resultado, conflitos };
}

export type Escolha = "local" | "remoto";

/** Completa o resultado com a escolha da pessoa em cada conflito. Falta escolher algum? Erro. */
export function resolver(resultado: Itens, conflitos: Conflito[], escolhas: Record<string, Escolha>): Itens {
  const final: Itens = new Map(resultado);
  for (const c of conflitos) {
    const e = escolhas[c.chave];
    if (e !== "local" && e !== "remoto") throw new Error("Falta escolher o que fazer com um item.");
    const v = e === "local" ? c.local : c.remoto;
    if (v === undefined) final.delete(c.chave);
    else final.set(c.chave, v);
  }
  return final;
}

/** O que muda num lado para ele ficar igual ao resultado. */
export interface Mudanca {
  chave: string;
  antes: unknown; // undefined = não existia
  depois: unknown; // undefined = apagar
}

export function diferencas(de: Itens, para: Itens): Mudanca[] {
  const out: Mudanca[] = [];
  for (const chave of new Set([...de.keys(), ...para.keys()])) {
    const antes = de.get(chave);
    const depois = para.get(chave);
    if (!igual(antes, depois)) out.push({ chave, antes, depois });
  }
  return out;
}
