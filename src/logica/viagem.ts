// "Sua viagem": de onde, para onde e o mês do embarque.
// Fica só neste aparelho (como o tema). Não entra no backup nem na sincronização,
// e não fica no código do app (o código é público).

export interface Viagem {
  origem: string;
  destino: string;
  embarque: string; // "AAAA-MM"
}

const CHAVE = "gestao:viagem";
const RE_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function viagemValida(v: unknown): v is Viagem {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  const texto = (t: unknown) => typeof t === "string" && t.trim().length > 0 && t.length <= 40;
  return texto(x.origem) && texto(x.destino) && typeof x.embarque === "string" && RE_MES.test(x.embarque);
}

export function lerViagem(armazem: Pick<Storage, "getItem"> = localStorage): Viagem | null {
  try {
    const v: unknown = JSON.parse(armazem.getItem(CHAVE) ?? "null");
    return viagemValida(v) ? { origem: v.origem, destino: v.destino, embarque: v.embarque } : null;
  } catch {
    return null;
  }
}

export function salvarViagem(v: Viagem, armazem: Pick<Storage, "setItem"> = localStorage) {
  const limpa = { origem: v.origem.trim(), destino: v.destino.trim(), embarque: v.embarque };
  if (!viagemValida(limpa)) throw new Error("Viagem inválida");
  armazem.setItem(CHAVE, JSON.stringify(limpa));
}

export function apagarViagem(armazem: Pick<Storage, "removeItem"> = localStorage) {
  armazem.removeItem(CHAVE);
}

/** Meses de calendário do mês de hoje até o mês do embarque (dez/2026 → mar/2030 = 39). Negativo se já passou. */
export function mesesAteEmbarque(embarque: string, hoje: Date): number {
  const [a, m] = embarque.split("-").map(Number);
  return a * 12 + m - (hoje.getFullYear() * 12 + hoje.getMonth() + 1);
}

export function textoFaltam(embarque: string, hoje: Date): string {
  const n = mesesAteEmbarque(embarque, hoje);
  if (n > 1) return `faltam ${n} meses`;
  if (n === 1) return "falta 1 mês";
  if (n === 0) return "é este mês!";
  return "boa viagem!";
}

/** "2030-03" → "março 2030" */
export function nomeMesEmbarque(embarque: string): string {
  const [a, m] = embarque.split("-").map(Number);
  return `${MESES[m - 1]} ${a}`;
}
