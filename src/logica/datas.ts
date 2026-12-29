import type { Data, DiaSemana } from "../dados/tipos";

const dois = (n: number) => String(n).padStart(2, "0");

/** Data local no formato AAAA-MM-DD (sem fuso UTC). */
export function paraData(d: Date): Data {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

export function deData(data: Data): Date {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function diaDaSemana(data: Data): DiaSemana {
  return deData(data).getDay() as DiaSemana;
}

export const NOMES_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;
export const SIGLAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "29·12·2026" — a data no jeito de passaporte. */
export function dataPassaporte(data: Data): string {
  const [a, m, d] = data.split("-");
  return `${d}·${m}·${a}`;
}

export function nomeMes(mes: number): string {
  return MESES[mes - 1];
}

/** "dezembro de 2026" ou "2026" */
export function nomePeriodo(periodo: string): string {
  if (/^\d{4}$/.test(periodo)) return periodo;
  const [a, m] = periodo.split("-").map(Number);
  return `${nomeMes(m)} de ${a}`;
}

export function periodoMes(d: Date): string {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}`;
}

export function periodoAno(d: Date): string {
  return String(d.getFullYear());
}

export function saudacao(hora: number): string {
  if (hora < 5) return "Boa noite!";
  if (hora < 12) return "Bom dia!";
  if (hora < 18) return "Boa tarde!";
  return "Boa noite!";
}

export function minutosDoDia(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Quantos dias inteiros entre duas datas ISO (ou null se nunca). */
export function diasDesde(iso: string | null, agora: Date): number | null {
  if (!iso) return null;
  const ms = agora.getTime() - new Date(iso).getTime();
  return Math.floor(ms / 86_400_000);
}
