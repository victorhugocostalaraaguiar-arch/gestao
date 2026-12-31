import { configValida, type ConfigSincronia } from "./github";

// O token fica SÓ neste aparelho (localStorage), fora do banco de dados.
// Por isso ele nunca entra no backup nem no arquivo enviado ao GitHub.

const CHAVE = "gestao:sincronia";

export function lerConfig(armazem: Storage | undefined = globalThis.localStorage): ConfigSincronia | null {
  try {
    const v = JSON.parse(armazem?.getItem(CHAVE) ?? "null");
    return configValida(v) ? { usuario: v.usuario, repositorio: v.repositorio, token: v.token } : null;
  } catch {
    return null;
  }
}

export function salvarConfig(c: ConfigSincronia, armazem: Storage | undefined = globalThis.localStorage) {
  armazem?.setItem(CHAVE, JSON.stringify({ usuario: c.usuario, repositorio: c.repositorio, token: c.token }));
}

export function apagarConfig(armazem: Storage | undefined = globalThis.localStorage) {
  armazem?.removeItem(CHAVE);
}
