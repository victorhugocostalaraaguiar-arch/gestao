import type { Data, SerieTreino } from "../dados/tipos";

// Lê o arquivo CSV exportado pelo Hevy (Perfil › Configurações › Exportar dados).

/** Divide um CSV em linhas e colunas, respeitando aspas ("a, b"), aspas escapadas ("") e quebras de linha dentro de aspas. */
export function lerCsv(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, "");
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = "";
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ",") { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((x) => x !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x !== "")) linhas.push(linha);
  return linhas;
}

const MESES: Record<string, number> = {
  jan: 1, feb: 2, fev: 2, mar: 3, apr: 4, abr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, ago: 8,
  sep: 9, set: 9, oct: 10, out: 10, nov: 11, dec: 12, dez: 12,
};
const dois = (n: number) => String(n).padStart(2, "0");

/** "26 Dec 2024, 18:05", "26 dez. 2024 18:05" ou "2024-12-26 18:05:00" → "2024-12-26T18:05". */
export function lerDataHevy(texto: string): string | null {
  const t = texto.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}T${dois(+m[4])}:${m[5]}`;
  m = t.match(/^(\d{1,2})\s+([A-Za-zçÇ]{3})[a-zç.]*\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/i);
  if (m) {
    const mes = MESES[m[2].toLowerCase()];
    if (!mes) return null;
    return `${m[3]}-${dois(mes)}-${dois(+m[1])}T${dois(+m[4])}:${m[5]}`;
  }
  return null;
}

export class ErroHevy extends Error {}

function numero(v: string | undefined): number | null {
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Converte o CSV do Hevy em séries. A mesma série sempre gera o mesmo id, então reimportar não duplica. */
export function lerHevy(texto: string): SerieTreino[] {
  const linhas = lerCsv(texto);
  if (linhas.length === 0) throw new ErroHevy("O arquivo está vazio.");
  const cab = linhas[0].map((c) => c.trim().toLowerCase());
  const col = (nome: string) => cab.indexOf(nome);
  const iInicio = col("start_time"), iExerc = col("exercise_title"), iSerie = col("set_index");
  if (iInicio < 0 || iExerc < 0 || iSerie < 0) {
    throw new ErroHevy("Este arquivo não parece ser a exportação de treinos do Hevy. Nada foi importado.");
  }
  const iTitulo = col("title"), iTipo = col("set_type"), iReps = col("reps");
  const iKg = col("weight_kg"), iLbs = col("weight_lbs");

  const series: SerieTreino[] = [];
  const vistos = new Map<string, number>();
  for (const l of linhas.slice(1)) {
    const inicio = lerDataHevy(l[iInicio] ?? "");
    const exercicio = (l[iExerc] ?? "").trim();
    const serie = numero(l[iSerie]);
    if (!inicio || !exercicio || serie === null) continue; // linha incompleta: ignora
    let peso = iKg >= 0 ? numero(l[iKg]) : null;
    if (peso === null && iLbs >= 0) {
      const lbs = numero(l[iLbs]);
      peso = lbs === null ? null : Math.round(lbs * 0.45359237 * 100) / 100;
    }
    // Impressão digital: início do treino + exercício + número da série.
    // Se o mesmo exercício aparece duas vezes no treino, a 2ª vez ganha "#2".
    let id = `hevy|${inicio}|${exercicio.toLowerCase()}|${serie}`;
    const n = (vistos.get(id) ?? 0) + 1;
    vistos.set(id, n);
    if (n > 1) id += `#${n}`;
    series.push({
      id,
      data: inicio.slice(0, 10) as Data,
      inicio,
      treino: (iTitulo >= 0 ? l[iTitulo] : "")?.trim().slice(0, 200) ?? "",
      exercicio: exercicio.slice(0, 200),
      serie,
      tipo: ((iTipo >= 0 ? l[iTipo] : "") || "normal").trim().toLowerCase().slice(0, 30),
      pesoKg: peso,
      reps: iReps >= 0 ? numero(l[iReps]) : null,
    });
  }
  if (series.length === 0) throw new ErroHevy("Não achei nenhuma série de treino no arquivo. Nada foi importado.");
  return series;
}

/** Dias em que treinou (sem repetir). */
export function diasTreinados(series: SerieTreino[]): Set<Data> {
  return new Set(series.map((s) => s.data));
}

/** Exercícios, do mais feito para o menos feito. */
export function exercicios(series: SerieTreino[]): string[] {
  const dias = new Map<string, Set<string>>();
  for (const s of series) {
    if (!dias.has(s.exercicio)) dias.set(s.exercicio, new Set());
    dias.get(s.exercicio)!.add(s.data);
  }
  return [...dias.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0])).map(([e]) => e);
}

/** Maior carga de cada dia em um exercício (sem aquecimento), em ordem de data. */
export function evolucao(series: SerieTreino[], exercicio: string): Array<{ data: Data; kg: number; reps: number | null }> {
  const porDia = new Map<Data, { kg: number; reps: number | null }>();
  for (const s of series) {
    if (s.exercicio !== exercicio || s.pesoKg === null || s.tipo === "warmup") continue;
    const atual = porDia.get(s.data);
    if (!atual || s.pesoKg > atual.kg || (s.pesoKg === atual.kg && (s.reps ?? 0) > (atual.reps ?? 0))) {
      porDia.set(s.data, { kg: s.pesoKg, reps: s.reps });
    }
  }
  return [...porDia.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([data, v]) => ({ data, ...v }));
}
