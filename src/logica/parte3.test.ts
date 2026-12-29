import { describe, expect, it } from "vitest";
import type { Dia, Etapa, Livro, Meta, Refeicao } from "../dados/tipos";
import { alternarRefeicao, progressoDieta } from "./dieta";
import { diasTreinados, ErroHevy, evolucao, exercicios, lerCsv, lerDataHevy, lerHevy } from "./hevy";
import { irParaPagina, lendo, lidos, progressoLivro, terminar } from "./leitura";
import { diasDaSemana, moverEtapa, passaporteDaSemana, proximaEtapa, somarDias, sugestoesDoMes } from "./semana";

const dia = (data: string, feitas: boolean[]): Dia => ({
  data, bom: "", rotinaFeita: [], atualizadoEm: "",
  metas: feitas.map((f, i) => ({ id: `${data}-${i}`, titulo: `M${i}`, feita: f })),
});

describe("passaporte da semana", () => {
  it("a semana vai de segunda a domingo", () => {
    expect(diasDaSemana("2026-12-29")).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    expect(diasDaSemana("2027-01-03")[0]).toBe("2026-12-28"); // domingo fica na mesma semana
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("carimba os dias com pelo menos uma meta feita; o resto fica vazio, sem 'perdido'", () => {
    const p = passaporteDaSemana("2026-12-30", [dia("2026-12-28", [false, true]), dia("2026-12-29", [false])]);
    expect(p.map((d) => d.estado)).toEqual(["carimbado", "vazio", "vazio", "futuro", "futuro", "futuro", "futuro"]);
  });
});

describe("metas do mês viram passo de hoje", () => {
  const meta = (titulo: string, x: Partial<Meta> = {}): Meta => ({
    id: titulo, tipo: "mes", periodo: "2026-12", titulo, atual: 0, alvo: 1, unidade: "", criadaEm: titulo, atualizadoEm: "", ...x,
  });
  it("sugere só as metas do mês ainda não cumpridas", () => {
    const metas = [meta("A"), meta("B", { atual: 1 }), meta("C", { tipo: "ano", periodo: "2026" }), meta("D", { periodo: "2027-01" })];
    expect(sugestoesDoMes(metas, "2026-12", []).map((m) => m.titulo)).toEqual(["A"]);
  });
  it("não sugere de novo a que já virou passo hoje", () => {
    expect(sugestoesDoMes([meta("Ler"), meta("Treinar")], "2026-12", ["Ler: 20 páginas"]).map((m) => m.titulo)).toEqual(["Treinar"]);
  });
});

describe("etapas do intercâmbio", () => {
  const e = (id: string, ordem: number, feita = false): Etapa => ({ id, titulo: id, feita, feitaEm: "", ordem, atualizadoEm: "" });
  it("o próximo passo é a primeira não feita, na ordem", () => {
    expect(proximaEtapa([e("c", 3), e("a", 1, true), e("b", 2)])?.id).toBe("b");
    expect(proximaEtapa([e("a", 1, true)])).toBeNull();
  });
  it("move uma etapa trocando de lugar com a vizinha", () => {
    const [x, y] = moverEtapa([e("a", 1), e("b", 2)], "b", -1, "t");
    expect([x.id, x.ordem, y.id, y.ordem]).toEqual(["b", 1, "a", 2]);
    expect(moverEtapa([e("a", 1), e("b", 2)], "a", -1, "t")).toEqual([]);
  });
});

describe("leitura", () => {
  const livro: Livro = { id: "l", titulo: "Livro", autor: "Autor", paginaAtual: 50, totalPaginas: 200, status: "lendo", fimEm: "", notas: [], criadoEm: "", atualizadoEm: "1" };
  it("calcula o progresso", () => {
    expect(progressoLivro(livro)).toBe(25);
    expect(progressoLivro({ ...livro, totalPaginas: 0 })).toBe(0);
  });
  it("a página fica entre 0 e o total", () => {
    expect(irParaPagina(livro, 250, "").paginaAtual).toBe(200);
    expect(irParaPagina(livro, -3, "").paginaAtual).toBe(0);
  });
  it("terminar leva o livro para os lidos com a data", () => {
    const t = terminar(livro, "2026-12-29", "2");
    expect(t).toMatchObject({ status: "lido", paginaAtual: 200, fimEm: "2026-12-29" });
    expect(lendo([livro, t])).toHaveLength(1);
    expect(lidos([livro, t])).toHaveLength(1);
  });
});

const CSV = [
  '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"',
  '"Treino A","26 Dec 2026, 18:05","26 Dec 2026, 19:10","","Supino Reto (Barra)",,"pegada, aberta",0,"warmup",20,12,,,',
  '"Treino A","26 Dec 2026, 18:05","26 Dec 2026, 19:10","","Supino Reto (Barra)",,"",1,"normal",60,8,,,',
  '"Treino A","26 Dec 2026, 18:05","26 Dec 2026, 19:10","","Supino Reto (Barra)",,"",2,"normal",62.5,6,,,',
  '"Treino A","26 Dec 2026, 18:05","26 Dec 2026, 19:10","","Prancha",,"",0,"normal",,,,60,',
  '"Treino B","28 Dec 2026, 07:30","28 Dec 2026, 08:20","","Supino Reto (Barra)",,"",0,"normal",65,5,,,',
].join("\r\n");

describe("importar treinos do Hevy", () => {
  it("lê CSV com vírgulas entre aspas e campos vazios", () => {
    expect(lerCsv('a,"b, c","d ""e"""\n1,,3')).toEqual([["a", "b, c", 'd "e"'], ["1", "", "3"]]);
  });
  it("entende as datas do Hevy", () => {
    expect(lerDataHevy("26 Dec 2026, 18:05")).toBe("2026-12-26T18:05");
    expect(lerDataHevy("5 dez. 2026 7:05")).toBe("2026-12-05T07:05");
    expect(lerDataHevy("2026-12-26 18:05:00")).toBe("2026-12-26T18:05");
    expect(lerDataHevy("ontem")).toBeNull();
  });
  it("converte as séries, com carga vazia como null", () => {
    const s = lerHevy(CSV);
    expect(s).toHaveLength(5);
    expect(s[1]).toMatchObject({ data: "2026-12-26", treino: "Treino A", exercicio: "Supino Reto (Barra)", serie: 1, pesoKg: 60, reps: 8 });
    expect(s[3]).toMatchObject({ exercicio: "Prancha", pesoKg: null, reps: null });
  });
  it("o mesmo arquivo gera os mesmos ids (reimportar não duplica)", () => {
    expect(lerHevy(CSV).map((x) => x.id)).toEqual(lerHevy(CSV).map((x) => x.id));
    expect(new Set(lerHevy(CSV).map((x) => x.id)).size).toBe(5);
  });
  it("aceita carga em libras", () => {
    const s = lerHevy('start_time,exercise_title,set_index,weight_lbs,reps\n"2026-12-01 10:00:00",Rosca,0,100,10');
    expect(s[0].pesoKg).toBe(45.36);
  });
  it("recusa arquivo que não é do Hevy", () => {
    expect(() => lerHevy("nome,valor\nA,1")).toThrow(ErroHevy);
    expect(() => lerHevy("")).toThrow(ErroHevy);
  });
  it("mostra a evolução da carga sem contar aquecimento", () => {
    const s = lerHevy(CSV);
    expect(evolucao(s, "Supino Reto (Barra)")).toEqual([
      { data: "2026-12-26", kg: 62.5, reps: 6 },
      { data: "2026-12-28", kg: 65, reps: 5 },
    ]);
    expect(exercicios(s)[0]).toBe("Supino Reto (Barra)");
    expect([...diasTreinados(s)].sort()).toEqual(["2026-12-26", "2026-12-28"]);
  });
});

describe("dieta", () => {
  const plano: Refeicao[] = [
    { id: "a", hora: "07:00", nome: "Café", itens: "", atualizadoEm: "" },
    { id: "b", hora: "12:00", nome: "Almoço", itens: "", atualizadoEm: "" },
  ];
  it("marca e desmarca uma refeição", () => {
    let d = { data: "2026-12-29", feitas: [] as string[], atualizadoEm: "" };
    d = alternarRefeicao(d, "a", "t");
    expect(d.feitas).toEqual(["a"]);
    expect(progressoDieta(plano, d)).toEqual({ feitos: 1, total: 2 });
    expect(alternarRefeicao(d, "a", "t").feitas).toEqual([]);
  });
  it("ignora marcações de refeições que saíram do plano", () => {
    expect(progressoDieta(plano, { data: "", feitas: ["a", "velha"], atualizadoEm: "" })).toEqual({ feitos: 1, total: 2 });
  });
});
