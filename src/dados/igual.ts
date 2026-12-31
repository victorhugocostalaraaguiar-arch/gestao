/** JSON com as chaves sempre na mesma ordem: dois objetos iguais viram o mesmo texto. */
export function textoEstavel(v: unknown): string {
  return JSON.stringify(v, (_k, valor) => {
    if (valor && typeof valor === "object" && !Array.isArray(valor)) {
      return Object.fromEntries(Object.keys(valor).sort().map((k) => [k, (valor as Record<string, unknown>)[k]]));
    }
    return valor;
  }) ?? "undefined";
}

/** Igualdade de conteúdo (undefined = "não existe"). */
export function igual(a: unknown, b: unknown): boolean {
  return textoEstavel(a) === textoEstavel(b);
}
