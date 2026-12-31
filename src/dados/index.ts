import { criarRepositorioLocal } from "./local";
import type { Repositorio } from "./repositorio";

// Aqui se escolhe onde os dados ficam.
// Para ligar um banco online no futuro, troque esta linha por outra implementação.
const noAparelho = criarRepositorioLocal();

// Quem quer saber quando algum dado mudou (a sincronização usa isto para enviar as mudanças).
const ouvintes = new Set<() => void>();
export function aoGravarDados(f: () => void) {
  ouvintes.add(f);
  return () => { ouvintes.delete(f); };
}

/** Gravações feitas pela própria sincronização não contam como "mudança da pessoa". */
const INTERNAS = new Set(["salvarSincronia", "apagarSincronia", "aplicarMudancas"]);
const GRAVA = /^(salvar|apagar|importar|substituir)/;

export const repositorio: Repositorio = new Proxy(noAparelho, {
  get(alvo, nome, receptor) {
    const v = Reflect.get(alvo, nome, receptor);
    if (typeof v !== "function" || typeof nome !== "string" || INTERNAS.has(nome) || !GRAVA.test(nome)) return v;
    return async (...args: unknown[]) => {
      const r = await (v as (...a: unknown[]) => Promise<unknown>).apply(alvo, args);
      for (const f of ouvintes) f();
      return r;
    };
  },
});
