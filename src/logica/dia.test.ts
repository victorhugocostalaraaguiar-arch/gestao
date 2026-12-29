import { describe, expect, it } from "vitest";
import type { ItemRotina } from "../dados/tipos";
import {
  adicionarMetaDia, alternarMetaDia, alternarRotina, diaVazio, ErroRegra, indiceAgora,
  progressoDoDia, progressoMeta, rotinaDoDia,
} from "./dia";
import { dataPassaporte, diaDaSemana, saudacao } from "./datas";

const item = (id: string, diaSemana: ItemRotina["diaSemana"], hora: string): ItemRotina =>
  ({ id, diaSemana, hora, titulo: id, detalhe: "", atualizadoEm: "" });

describe("datas", () => {
  it("sabe o dia da semana de uma data (29/12/2026 é terça)", () => {
    expect(diaDaSemana("2026-12-29")).toBe(2);
  });
  it("escreve a data no jeito de passaporte", () => {
    expect(dataPassaporte("2026-12-29")).toBe("29·12·2026");
  });
  it("cumprimenta conforme a hora", () => {
    expect(saudacao(8)).toBe("Bom dia!");
    expect(saudacao(15)).toBe("Boa tarde!");
    expect(saudacao(21)).toBe("Boa noite!");
  });
});

describe("rotina do dia", () => {
  const itens = [item("tarde", 2, "14:00"), item("manha", 2, "07:00"), item("quarta", 3, "08:00")];

  it("mostra só os itens do dia da semana, em ordem de horário", () => {
    expect(rotinaDoDia(itens, "2026-12-29").map((i) => i.id)).toEqual(["manha", "tarde"]);
  });

  it("acha o item de agora: o último que já começou", () => {
    const hoje = rotinaDoDia(itens, "2026-12-29");
    expect(indiceAgora(hoje, 6 * 60)).toBe(-1);
    expect(indiceAgora(hoje, 7 * 60)).toBe(0);
    expect(indiceAgora(hoje, 20 * 60)).toBe(1);
  });
});

describe("metas do dia", () => {
  it("aceita até 3 metas", () => {
    let dia = diaVazio("2026-12-29");
    dia = adicionarMetaDia(dia, "Um");
    dia = adicionarMetaDia(dia, "Dois");
    dia = adicionarMetaDia(dia, "Três");
    expect(dia.metas).toHaveLength(3);
  });

  it("não deixa criar uma 4ª meta", () => {
    let dia = diaVazio("2026-12-29");
    for (const t of ["Um", "Dois", "Três"]) dia = adicionarMetaDia(dia, t);
    expect(() => adicionarMetaDia(dia, "Quatro")).toThrow(ErroRegra);
  });

  it("não aceita meta vazia", () => {
    expect(() => adicionarMetaDia(diaVazio("2026-12-29"), "   ")).toThrow(ErroRegra);
  });

  it("marca e desmarca com um toque", () => {
    let dia = adicionarMetaDia(diaVazio("2026-12-29"), "Treino");
    const id = dia.metas[0].id;
    dia = alternarMetaDia(dia, id);
    expect(dia.metas[0].feita).toBe(true);
    dia = alternarMetaDia(dia, id);
    expect(dia.metas[0].feita).toBe(false);
  });
});

describe("progresso do dia", () => {
  const rotina = [item("a", 2, "07:00"), item("b", 2, "08:00"), item("c", 2, "09:00")];

  it("soma metas e rotina", () => {
    let dia = adicionarMetaDia(diaVazio("2026-12-29"), "Meta");
    dia = alternarMetaDia(dia, dia.metas[0].id);
    dia = alternarRotina(dia, "a");
    expect(progressoDoDia(dia, rotina)).toEqual({ feitos: 2, total: 4, porcento: 50 });
  });

  it("ignora marcações de itens que não são deste dia", () => {
    const dia = alternarRotina(diaVazio("2026-12-29"), "item-apagado");
    expect(progressoDoDia(dia, rotina).feitos).toBe(0);
  });

  it("dia sem nada é 0%, sem dividir por zero", () => {
    expect(progressoDoDia(diaVazio("2026-12-26"), [])).toEqual({ feitos: 0, total: 0, porcento: 0 });
  });
});

describe("progresso das metas do mês e do ano", () => {
  it("calcula a porcentagem e limita a 100", () => {
    expect(progressoMeta({ atual: 3, alvo: 12 })).toBe(25);
    expect(progressoMeta({ atual: 15, alvo: 12 })).toBe(100);
    expect(progressoMeta({ atual: 0, alvo: 0 })).toBe(0);
  });
});
