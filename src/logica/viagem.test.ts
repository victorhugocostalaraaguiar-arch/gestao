import { describe, expect, it } from "vitest";
import { lerViagem, mesesAteEmbarque, nomeMesEmbarque, salvarViagem, textoFaltam, viagemValida } from "./viagem";

// Dados inventados.
const memoria = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("meses até o embarque", () => {
  it("conta meses de calendário", () => {
    expect(mesesAteEmbarque("2030-03", new Date(2026, 11, 31))).toBe(39);
    expect(mesesAteEmbarque("2030-03", new Date(2027, 0, 1))).toBe(38); // virou o mês: um a menos
  });
  it("textos: vários meses, 1 mês, este mês, já passou", () => {
    expect(textoFaltam("2030-03", new Date(2027, 0, 1))).toBe("faltam 38 meses");
    expect(textoFaltam("2030-03", new Date(2030, 1, 28))).toBe("falta 1 mês");
    expect(textoFaltam("2030-03", new Date(2030, 2, 15))).toBe("é este mês!");
    expect(textoFaltam("2030-03", new Date(2030, 3, 1))).toBe("boa viagem!");
  });
  it("nome do mês", () => {
    expect(nomeMesEmbarque("2030-03")).toBe("março 2030");
    expect(nomeMesEmbarque("2031-12")).toBe("dezembro 2031");
  });
});

describe("guardar a viagem no aparelho", () => {
  it("guarda e lê", () => {
    const a = memoria();
    expect(lerViagem(a)).toBeNull();
    salvarViagem({ origem: " Lugar A ", destino: "Lugar B", embarque: "2030-03" }, a);
    expect(lerViagem(a)).toEqual({ origem: "Lugar A", destino: "Lugar B", embarque: "2030-03" });
  });
  it("ignora o que estiver estragado e recusa mês inválido", () => {
    const a = memoria();
    a.setItem("gestao:viagem", "{quebrado");
    expect(lerViagem(a)).toBeNull();
    expect(viagemValida({ origem: "A", destino: "B", embarque: "2030-13" })).toBe(false);
    expect(() => salvarViagem({ origem: "", destino: "B", embarque: "2030-03" }, a)).toThrow();
  });
});
