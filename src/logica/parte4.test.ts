import { describe, expect, it } from "vitest";
import type { Livro, Refeicao } from "../dados/tipos";
import { calendarioDieta, dobrarLinha, escaparIcs } from "./calendario";
import { lidosNoAno, registrarPaginas, situacaoMetaLivros } from "./leitura";

const ref = (id: string, hora: string, nome: string, itens = ""): Refeicao => ({ id, hora, nome, itens, atualizadoEm: "" });

describe("lembretes da dieta (.ics)", () => {
  const agora = new Date(2026, 11, 29, 9, 30);
  const ics = calendarioDieta([ref("b", "12:30", "Almoço", "Arroz, feijão; salada"), ref("a", "07:00", "Café da manhã")], agora);
  const eventos = ics.split("BEGIN:VEVENT").slice(1);

  it("é um calendário válido, com linhas terminando em CRLF", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("cria um evento por refeição, em ordem de horário, começando hoje na hora certa", () => {
    expect(eventos).toHaveLength(2);
    expect(eventos[0]).toContain("SUMMARY:Café da manhã");
    expect(eventos[0]).toContain("DTSTART:20261229T070000\r\n");
    expect(eventos[1]).toContain("DTSTART:20261229T123000\r\n");
  });

  it("repete todo dia e tem alerta na hora", () => {
    for (const e of eventos) {
      expect(e).toContain("RRULE:FREQ=DAILY\r\n");
      expect(e).toContain("BEGIN:VALARM\r\nACTION:DISPLAY\r\n");
      expect(e).toContain("TRIGGER:PT0M\r\n");
    }
  });

  it("o id da refeição vira o id do evento (o mesmo a cada vez que gerar)", () => {
    expect(eventos[0]).toContain("UID:refeicao-a@gestao");
    expect(calendarioDieta([ref("a", "07:00", "Café da manhã")], agora)).toContain("UID:refeicao-a@gestao");
  });

  it("protege vírgula, ponto e vírgula e quebra de linha do texto", () => {
    expect(eventos[1]).toContain("DESCRIPTION:Arroz\\, feijão\\; salada");
    expect(escaparIcs("a\\b\nc")).toBe("a\\\\b\\nc");
    expect(eventos[0].split("BEGIN:VALARM")[0]).not.toContain("DESCRIPTION:"); // sem itens, sem descrição do evento
  });

  it("quebra linhas compridas em pedaços de até 75 bytes, sem cortar acentos", () => {
    const longa = `SUMMARY:${"ção ".repeat(40)}`;
    const dobrada = dobrarLinha(longa);
    const partes = dobrada.split("\r\n");
    expect(partes.length).toBeGreaterThan(1);
    for (const p of partes) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
    expect(partes.slice(1).every((p) => p.startsWith(" "))).toBe(true);
    expect(partes.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(longa);
  });

  it("plano vazio gera um calendário sem eventos", () => {
    expect(calendarioDieta([], agora)).not.toContain("VEVENT");
  });
});

const livro = (id: string, status: Livro["status"], fimEm: string): Livro => ({
  id, titulo: id, autor: "", paginaAtual: 0, totalPaginas: 100, status, fimEm, notas: [], criadoEm: "", atualizadoEm: "",
});

describe("metas de leitura", () => {
  it("conta só os livros terminados naquele ano", () => {
    const livros = [livro("a", "lido", "2027-01-05"), livro("b", "lido", "2026-12-30"), livro("c", "lendo", ""), livro("d", "lido", "2027-03-01")];
    expect(lidosNoAno(livros, "2027")).toBe(2);
    expect(lidosNoAno(livros, "2026")).toBe(1);
  });

  it("mostra o progresso da meta do ano", () => {
    const s = situacaoMetaLivros(3, 12, new Date(2027, 2, 10));
    expect(s).toMatchObject({ lidos: 3, alvo: 12, porcento: 25, faltam: 9, batida: false });
  });

  it("sabe se está no ritmo ou atrás", () => {
    // 2 de julho de 2027: já passou metade do ano, então 6 de 12 é o ritmo.
    expect(situacaoMetaLivros(6, 12, new Date(2027, 6, 2)).atras).toBe(0);
    expect(situacaoMetaLivros(4, 12, new Date(2027, 6, 2)).atras).toBe(2);
    expect(situacaoMetaLivros(0, 12, new Date(2027, 0, 1)).atras).toBe(0); // no primeiro dia ninguém está atrasado
    expect(situacaoMetaLivros(11, 12, new Date(2027, 11, 31)).atras).toBe(1);
  });

  it("meta batida não passa de 100%", () => {
    expect(situacaoMetaLivros(15, 12, new Date(2027, 5, 1))).toMatchObject({ porcento: 100, faltam: 0, batida: true });
  });

  it("soma as páginas avançadas no dia e desconta se voltar, sem ficar negativo", () => {
    let d = { data: "2027-01-05", paginas: 0, atualizadoEm: "" };
    d = registrarPaginas(d, 10, "t1");
    d = registrarPaginas(d, 1, "t2");
    expect(d).toMatchObject({ paginas: 11, atualizadoEm: "t2" });
    d = registrarPaginas(d, -3, "t3");
    expect(d.paginas).toBe(8);
    expect(registrarPaginas(d, -50, "t4").paginas).toBe(0);
    expect(registrarPaginas(d, 0, "t5")).toBe(d);
  });
});
