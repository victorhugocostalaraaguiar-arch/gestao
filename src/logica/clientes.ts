import type { Data, StatusVenda, Venda } from "../dados/tipos";

export const NOMES_STATUS: Record<StatusVenda, string> = {
  conversando: "Conversando",
  proposta: "Proposta enviada",
  fechado: "Fechado",
  pago: "Pago",
};

export const NOMES_STATUS_CURTO: Record<StatusVenda, string> = {
  conversando: "Conversa",
  proposta: "Proposta",
  fechado: "Fechado",
  pago: "Pago",
};

/** Troca o status e anota sozinho as datas de fechado e pago. */
export function mudarStatus(v: Venda, status: StatusVenda, hoje: Data, agoraIso: string): Venda {
  const fechou = status === "fechado" || status === "pago";
  return {
    ...v,
    status,
    fechadoEm: fechou ? v.fechadoEm || hoje : "",
    pagoEm: status === "pago" ? v.pagoEm || hoje : "",
    atualizadoEm: agoraIso,
  };
}

/** Total vendido (fechado no mês) e recebido (pago no mês). */
export function totaisClientes(vendas: Venda[], mes: string) {
  let vendido = 0, recebido = 0;
  for (const v of vendas) {
    if (v.fechadoEm.startsWith(mes) && (v.status === "fechado" || v.status === "pago")) vendido += v.valor;
    if (v.pagoEm.startsWith(mes) && v.status === "pago") recebido += v.valor;
  }
  return { vendido, recebido };
}

export type Filtro = "todos" | "andamento" | "receber" | "pagos";

export function filtrar(vendas: Venda[], filtro: Filtro): Venda[] {
  const f = vendas.filter((v) =>
    filtro === "todos" ? true
      : filtro === "andamento" ? v.status === "conversando" || v.status === "proposta"
      : filtro === "receber" ? v.status === "fechado"
      : v.status === "pago",
  );
  // Primeiro quem tem data para chamar (mais cedo primeiro); depois os mais recentes.
  return f.sort((a, b) => {
    if (a.chamarEm && b.chamarEm) return a.chamarEm.localeCompare(b.chamarEm);
    if (a.chamarEm) return -1;
    if (b.chamarEm) return 1;
    return b.atualizadoEm.localeCompare(a.atualizadoEm);
  });
}

/** Quem chamar hoje: data de hoje ou atrasada. */
export function paraChamar(vendas: Venda[], hoje: Data): Venda[] {
  return vendas
    .filter((v) => v.chamarEm && v.chamarEm <= hoje)
    .sort((a, b) => a.chamarEm.localeCompare(b.chamarEm) || a.cliente.localeCompare(b.cliente));
}

/** Link do WhatsApp se o contato parecer um telefone brasileiro. */
export function linkWhatsapp(contato: string): string | null {
  if (/[a-z@]/i.test(contato)) return null;
  let d = contato.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12 || d.length > 13) return null;
  return `https://wa.me/${d}`;
}

/** Nomes de clientes já usados, para sugerir. */
export function nomesDeClientes(vendas: Venda[]): string[] {
  return [...new Set(vendas.map((v) => v.cliente.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
