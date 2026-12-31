// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { repositorio } from "../dados";
import { criarBackup, lerBackup } from "../dados/backup";
import type { Livro } from "../dados/tipos";
import { sincronizador } from "../sincronia";
import { apagarConfig, salvarConfig } from "../sincronia/config";
import { criarGithubFalso, gravarDireto, type GithubFalso } from "../sincronia/githubFalso";
import { DADOS_VAZIOS } from "../sincronia/itens";

const TOKEN = "github_pat_TESTE_nao_eh_real_abcdefghij";
const livro = (id: string, paginaAtual = 0): Livro => ({
  id, titulo: `Livro ${id}`, autor: "", paginaAtual, totalPaginas: 300, status: "lendo", fimEm: "", notas: [], criadoEm: "", atualizadoEm: `2026-12-3${paginaAtual % 2}T10:00:00.000Z`,
});

let g: GithubFalso;
let baixados: string[];

beforeAll(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 31, 10, 0));
  await sincronizador.desligar(apagarConfig);
  await repositorio.substituirTudo(DADOS_VAZIOS);
  g = criarGithubFalso();
  g.tokenAceito = TOKEN;
  vi.stubGlobal("fetch", g.buscar);
  baixados = [];
  URL.createObjectURL = vi.fn(() => "blob:teste");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { baixados.push(this.download); });
  location.hash = "#ajustes";
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function ligar(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByPlaceholderText("usuario"), "pessoa");
  await user.type(screen.getByLabelText("Token do GitHub"), TOKEN);
  await user.click(screen.getByRole("button", { name: "Conferir e continuar" }));
}

describe("Ajustes · sincronizar", () => {
  it("só sincroniza pela primeira vez depois de baixar o backup", async () => {
    await repositorio.salvarLivro(livro("a"));
    const user = userEvent.setup();
    render(<App />);
    await ligar(user);
    expect(await screen.findByText(/Ainda não há dados nele/)).toBeTruthy();
    const botao = screen.getByRole("button", { name: "Sincronizar" });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
    expect(g.arquivo).toBeNull();

    await user.click(screen.getByRole("button", { name: "Baixar backup deste aparelho" }));
    await screen.findByRole("button", { name: "Backup baixado ✓" });
    expect(baixados).toEqual(["gestao-backup-2026-12-31.json"]);
    expect((botao as HTMLButtonElement).disabled).toBe(false);
    await user.click(botao);

    expect(await screen.findByText(/Sincronizado às/)).toBeTruthy();
    expect(screen.getByText("pessoa/gestao-dados")).toBeTruthy();
    expect(lerBackup(g.arquivo!.texto).dados.livros).toHaveLength(1);
    expect(localStorage.getItem("gestao:sincronia")).toContain(TOKEN); // fica só no aparelho
    expect(g.arquivo!.texto).not.toContain(TOKEN);
    expect(document.body.textContent).not.toContain(TOKEN);
  });

  it("repositório público: avisa e não envia nada", async () => {
    g.privado = false;
    await repositorio.salvarLivro(livro("a"));
    const user = userEvent.setup();
    render(<App />);
    await ligar(user);
    expect((await screen.findByRole("alert")).textContent).toMatch(/é público\. Por segurança, nada foi enviado/);
    expect(screen.queryByRole("button", { name: "Sincronizar" })).toBeNull();
    expect(g.pedidos.some((p) => p.metodo === "PUT")).toBe(false);
  });

  it("'ficar com os deste aparelho' exige também baixar a cópia do GitHub", async () => {
    gravarDireto(g, JSON.stringify(criarBackup({ ...DADOS_VAZIOS, livros: [livro("do-outro")] })));
    await repositorio.salvarLivro(livro("daqui"));
    const user = userEvent.setup();
    render(<App />);
    await ligar(user);
    await user.click(await screen.findByRole("radio", { name: /Ficar com os deste aparelho/ }));
    await user.click(screen.getByRole("button", { name: "Baixar backup deste aparelho" }));
    await screen.findByRole("button", { name: "Backup baixado ✓" });
    const botao = screen.getByRole("button", { name: "Sincronizar" }) as HTMLButtonElement;
    expect(botao.disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: "Baixar cópia do GitHub" }));
    await screen.findByRole("button", { name: "Cópia baixada ✓" });
    expect(baixados).toEqual(["gestao-backup-2026-12-31.json", "gestao-backup-github-2026-12-31.json"]);
    expect(botao.disabled).toBe(false);
    await user.click(botao);
    expect(await screen.findByText(/Sincronizado às/)).toBeTruthy();
    expect(lerBackup(g.arquivo!.texto).dados.livros.map((l) => l.id)).toEqual(["daqui"]);
  });

  it("o mesmo item mudou nos dois aparelhos: aparece o aviso e a pessoa escolhe", async () => {
    salvarConfig({ usuario: "pessoa", repositorio: "gestao-dados", token: TOKEN });
    await repositorio.salvarLivro(livro("a", 1));
    await sincronizador.primeira("juntar");
    // O outro aparelho mudou o livro; este também.
    const d = lerBackup(g.arquivo!.texto).dados;
    gravarDireto(g, JSON.stringify(criarBackup({ ...d, livros: [livro("a", 2)] })));
    await repositorio.salvarLivro(livro("a", 3));

    const user = userEvent.setup();
    render(<App />);
    await sincronizador.sincronizar();
    expect((await screen.findAllByText(/Um item mudou nos dois aparelhos/)).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Escolher" }));
    const janela = screen.getByRole("dialog", { name: "O que manter?" });
    expect(within(janela).getByText("Livro a")).toBeTruthy();
    expect((within(janela).getByRole("button", { name: "Falta escolher 1" }) as HTMLButtonElement).disabled).toBe(true);
    await user.click(within(janela).getByRole("radio", { name: /Do outro aparelho/ }));
    await user.click(within(janela).getByRole("button", { name: "Guardar escolhas" }));
    expect(await screen.findByText(/Sincronizado às/)).toBeTruthy();
    expect((await repositorio.listarLivros())[0].paginaAtual).toBe(2);
  });

  it("desligar apaga o token do aparelho e mantém os dados", async () => {
    salvarConfig({ usuario: "pessoa", repositorio: "gestao-dados", token: TOKEN });
    await repositorio.salvarLivro(livro("a"));
    await sincronizador.primeira("juntar");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Desligar neste aparelho" }));
    expect(await screen.findByRole("button", { name: "Conferir e continuar" })).toBeTruthy();
    expect(localStorage.getItem("gestao:sincronia")).toBeNull();
    expect(await repositorio.listarLivros()).toHaveLength(1);
  });
});

describe("Ajustes · importar backup", () => {
  it("antes de importar, pede para baixar um backup do que está aqui", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Importar backup" }));
    const escolher = screen.getByRole("button", { name: "Escolher arquivo" }) as HTMLButtonElement;
    expect(escolher.disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: "Baixar backup deste aparelho" }));
    await screen.findByRole("button", { name: "Backup baixado ✓" });
    expect(baixados).toHaveLength(1);
    expect(escolher.disabled).toBe(false);
  });

  it("o exportar continua funcionando como antes", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Exportar backup" }));
    expect(baixados).toEqual(["gestao-backup-2026-12-31.json"]);
  });
});
