// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { repositorio } from "../dados";
import type { ItemRotina, TodosOsDados } from "../dados/tipos";
import { criarBackup } from "../dados/backup";
import { lerViagem, salvarViagem } from "../logica/viagem";

const VAZIO: TodosOsDados = { dias: [], metas: [], rotina: [], anotacoes: [], vendas: [], lancamentos: [], depositosFixos: [], metaSonhos: null, etapas: [], livros: [], series: [], refeicoes: [], dietaDias: [], metaLeitura: null, leituraDias: [] };

beforeAll(() => {
  // O jsdom não tem estas APIs do navegador.
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  window.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} } as unknown as typeof ResizeObserver;
  window.scrollTo = () => {};
});

beforeEach(async () => {
  // Terça, 29/12/2026, 9h30.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 29, 9, 30));
  await repositorio.substituirTudo(VAZIO);
  location.hash = "#hoje";
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("tema Viagem", () => {
  afterEach(() => localStorage.removeItem("gestao:viagem"));

  it("sem viagem guardada, o Hoje não mostra o cartão de passagem", async () => {
    render(<App />);
    await screen.findByLabelText("Meta 1 do dia");
    expect(screen.queryByRole("region", { name: /^Viagem:/ })).toBeNull();
  });

  it("com a viagem guardada no aparelho, mostra o cartão e conta os meses sozinho", async () => {
    salvarViagem({ origem: "Lugar A", destino: "Lugar B", embarque: "2030-03" });
    render(<App />);
    const cartao = await screen.findByRole("region", { name: /^Viagem:/ });
    expect(within(cartao).getByText("Lugar A")).toBeTruthy();
    expect(within(cartao).getByText("Lugar B")).toBeTruthy();
    expect(within(cartao).getByText("Embarque: março 2030")).toBeTruthy();
    expect(within(cartao).getByText("faltam 39 meses")).toBeTruthy(); // 29/12/2026 → março/2030
  });

  it("Ajustes: guarda a viagem só no aparelho (fora do backup) e dá para tirar", async () => {
    location.hash = "#ajustes";
    const user = userEvent.setup();
    render(<App />);
    const form = await screen.findByRole("form", { name: "Sua viagem" });
    await user.type(within(form).getByPlaceholderText("Ex.: Portugal"), "Lugar B");
    await user.click(within(form).getByRole("button", { name: "Guardar viagem" }));
    expect(within(form).getByRole("alert").textContent).toMatch(/mês do embarque/);
    fireEvent.change(within(form).getByLabelText("Mês do embarque"), { target: { value: "2030-03" } });
    await user.click(within(form).getByRole("button", { name: "Guardar viagem" }));
    expect(lerViagem()).toEqual({ origem: "Brasil", destino: "Lugar B", embarque: "2030-03" });
    expect(JSON.stringify(criarBackup(await repositorio.lerTudo()))).not.toContain("Lugar B");
    await user.click(within(form).getByRole("button", { name: "Tirar do Hoje" }));
    expect(lerViagem()).toBeNull();
  });

  it("meta do dia feita ganha o selo FEITO; continua tudo no Hoje", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText("Meta 1 do dia"), "Ler 6 páginas{Enter}");
    const meta = await screen.findByRole("button", { name: /Ler 6 páginas/ });
    await user.click(meta);
    expect(meta.getAttribute("aria-pressed")).toBe("true");
    expect(within(meta).getByText("Feito")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Metas de hoje/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Carimbos da semana" })).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Progresso do dia" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Planejar amanhã" })).toBeTruthy();
    expect(screen.getByLabelText("O que vivi de bom hoje")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Rotina de/ })).toBeTruthy();
  });
});

describe("tela Hoje", () => {
  it("cria uma meta do dia e carimba com um toque", async () => {
    const user = userEvent.setup();
    render(<App />);
    const campo = await screen.findByLabelText("Meta 1 do dia");
    await user.type(campo, "Enviar proposta{Enter}");

    const meta = await screen.findByRole("button", { name: /Enviar proposta/ });
    expect(meta.getAttribute("aria-pressed")).toBe("false");
    await user.click(meta);
    expect(meta.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByLabelText("1 de 1 metas carimbadas")).toBeTruthy();

    const salvo = await repositorio.lerDia("2026-12-29");
    expect(salvo.metas[0]).toMatchObject({ titulo: "Enviar proposta", feita: true });
  });

  it("depois de 3 metas não oferece espaço para uma 4ª", async () => {
    const user = userEvent.setup();
    render(<App />);
    for (const [n, t] of [[1, "Um"], [2, "Dois"], [3, "Três"]] as const) {
      await user.type(await screen.findByLabelText(`Meta ${n} do dia`), `${t}{Enter}`);
    }
    await screen.findByRole("button", { name: /Três/ });
    expect(screen.queryByLabelText(/Meta \d do dia/)).toBeNull();
  });

  it("mostra a rotina de terça com o item de agora e marca um item", async () => {
    const rotina: ItemRotina[] = [["07:00", "Acordar"], ["08:30", "Estudar"], ["12:00", "Almoço"]]
      .map(([hora, titulo], i) => ({ id: `r${i}`, diaSemana: 2, hora, titulo, detalhe: "", atualizadoEm: "" }));
    await repositorio.substituirTudo({ ...VAZIO, rotina });
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Rotina de terça" })).toBeTruthy();
    const item = await screen.findByRole("button", { name: /Estudar/ });
    expect(item.textContent).toContain("AGORA");
    await user.click(item);
    expect(item.getAttribute("aria-pressed")).toBe("true");
    const salvo = await repositorio.lerDia("2026-12-29");
    expect(salvo.rotinaFeita).toHaveLength(1);
  });

  it("anota uma ideia rápida e ela aparece em 'Anotado hoje'", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Anotar" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    await user.type(within(dialogo).getByLabelText("Texto da anotação"), "App de receitas");
    await user.click(within(dialogo).getByRole("button", { name: "Guardar", hidden: true }));

    const secao = await screen.findByRole("heading", { name: "Anotado hoje" });
    expect(secao).toBeTruthy();
    expect(screen.getByText("App de receitas")).toBeTruthy();
    expect((await repositorio.listarAnotacoes())[0]).toMatchObject({ tipo: "ideia", texto: "App de receitas" });
  });
});

describe("primeiro uso", () => {
  it("a rotina começa vazia, sem horários de ninguém", async () => {
    render(<App />);
    expect(await screen.findByText("Nenhum horário na rotina de terça.")).toBeTruthy();
    expect(await repositorio.listarRotina()).toHaveLength(0);
  });

  it("o sábado começa livre", async () => {
    vi.setSystemTime(new Date(2027, 0, 2, 10, 0)); // sábado
    render(<App />);
    expect(await screen.findByText("Sábado livre. Nada na rotina hoje.")).toBeTruthy();
  });
});

describe("tela Metas", () => {
  it("cria uma meta do mês, avança até o alvo e ganha o carimbo", async () => {
    location.hash = "#metas";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Criar a primeira" }));
    await user.type(screen.getByPlaceholderText("Ex.: Ler 2 livros"), "Ler livros");
    await user.type(screen.getByPlaceholderText("Ex.: 2"), "2");
    await user.type(screen.getByPlaceholderText("livros"), "livros");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("0 de 2 livros · 0%")).toBeTruthy();
    const mais = screen.getByRole("button", { name: "Aumentar 1" });
    await user.click(mais);
    expect(screen.getByText("1 de 2 livros · 50%")).toBeTruthy();
    await user.click(mais);
    expect(screen.getByLabelText("Cumprida")).toBeTruthy();

    const [meta] = await repositorio.listarMetas();
    expect(meta).toMatchObject({ tipo: "mes", periodo: "2026-12", atual: 2, alvo: 2 });
  });

  it("meta que já existia: continua manual, com o mesmo número, e mostra o ritmo", async () => {
    await repositorio.salvarMeta({ id: "x", tipo: "mes", periodo: "2026-12", titulo: "Meta antiga", atual: 3, alvo: 4, unidade: "itens", criadaEm: "c", atualizadoEm: "a" });
    location.hash = "#metas";
    render(<App />);
    expect(await screen.findByText("3 de 4 itens · 75%")).toBeTruthy();
    // Em 29/12 o esperado é ≈ 3,74 de 4; com 3, está atrasado (a folga é de meio ponto).
    expect(screen.getByText("Atrasado · faltam 1 itens para o ritmo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aumentar 1" })).toBeTruthy();
  });

  it("trocar para 'livros terminados' conta sozinho; voltar para manual devolve o número", async () => {
    await repositorio.salvarMeta({ id: "x", tipo: "mes", periodo: "2026-12", titulo: "Ler", atual: 1, alvo: 2, unidade: "livros", criadaEm: "c", atualizadoEm: "a" });
    const lido = (id: string, fimEm: string) => ({ id, titulo: id, autor: "", paginaAtual: 10, totalPaginas: 10, status: "lido" as const, fimEm, notas: [], criadoEm: "", atualizadoEm: "" });
    await repositorio.salvarLivro(lido("L1", "2026-12-05"));
    await repositorio.salvarLivro(lido("L2", "2026-12-20"));
    await repositorio.salvarLivro(lido("L3", "2026-11-20"));
    location.hash = "#metas";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: /Ler. Tocar para editar/ }));
    await user.selectOptions(screen.getByRole("combobox", { name: "De onde vem o número" }), "livros");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("2 de 2 livros · 100%")).toBeTruthy();
    expect(screen.getByText("Batida")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aumentar 1" })).toBeNull();
    expect((await repositorio.listarMetas())[0]).toMatchObject({ fonte: "livros", atual: 1 });

    await user.click(screen.getByRole("button", { name: /Ler. Tocar para editar/ }));
    await user.selectOptions(screen.getByRole("combobox", { name: "De onde vem o número" }), "manual");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("1 de 2 livros · 50%")).toBeTruthy();
  });

  it("meta de depósito: só conta o depósito fixo escolhido (outros depósitos e vendas não)", async () => {
    const dep = (id: string, nome: string) => ({ id, nome, valor: 10000, ativo: true, criadoEm: "", atualizadoEm: "" });
    await repositorio.salvarDepositoFixo(dep("da", "Depósito A"));
    await repositorio.salvarDepositoFixo(dep("db", "Depósito B"));
    const lanc = (depositoId: string, mes: string) => ({
      id: `dep-${depositoId}-${mes}`, tipo: "entrada" as const, valor: 10000, descricao: "Depósito", data: `${mes}-05`, pote: "sonhos" as const,
      origem: { tipo: "deposito" as const, depositoId, mes }, criadoEm: "", atualizadoEm: "",
    });
    for (const l of [lanc("da", "2026-01"), lanc("da", "2026-02"), lanc("da", "2026-12"), lanc("db", "2026-03"), lanc("db", "2026-04"), lanc("db", "2026-05")]) {
      await repositorio.salvarLancamento(l);
    }
    await repositorio.salvarLancamento({ id: "venda-1", tipo: "entrada", valor: 99999, descricao: "Venda", data: "2026-06-01", pote: "dividir", origem: { tipo: "venda", vendaId: "1" }, criadoEm: "", atualizadoEm: "" });

    location.hash = "#metas";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Do ano" }));
    await user.click(await screen.findByRole("button", { name: "Criar a primeira" }));
    await user.type(screen.getByPlaceholderText("Ex.: Ler 2 livros"), "Guardar todo mês");
    await user.selectOptions(screen.getByRole("combobox", { name: "De onde vem o número" }), "deposito");
    await user.selectOptions(screen.getByRole("combobox", { name: "Qual depósito fixo conta" }), "da");
    await user.type(screen.getByPlaceholderText("Ex.: 2"), "12");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("3 de 12 meses · 25%")).toBeTruthy();
    expect(screen.getByText('Conta sozinha: depósito "Depósito A"')).toBeTruthy();
  });

  it("treino: soma um dia fora do Hevy; o mesmo dia não conta duas vezes", async () => {
    const serie = (data: string) => ({ id: data, data, inicio: `${data}T07:00`, treino: "A", exercicio: "X", serie: 1, tipo: "normal", pesoKg: 10, reps: 5 });
    await repositorio.importarSeries([serie("2026-12-01"), serie("2026-12-02"), serie("2026-11-30")]);
    await repositorio.salvarMeta({ id: "t", tipo: "mes", periodo: "2026-12", titulo: "Treinar", atual: 0, alvo: 20, unidade: "dias", fonte: "treinos", criadaEm: "c", atualizadoEm: "a" });
    location.hash = "#metas";
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText("2 de 20 dias · 10%")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "+ Dia fora do Hevy" }));
    const dia = screen.getByLabelText("Dia do treino");
    await user.clear(dia);
    await user.type(dia, "2026-12-02");
    await user.click(screen.getByRole("button", { name: "Somar" }));
    expect(screen.getByRole("alert").textContent).toMatch(/já tem treino no Hevy/);

    await user.clear(dia);
    await user.type(dia, "2026-12-05");
    await user.click(screen.getByRole("button", { name: "Somar" }));
    expect(await screen.findByText("3 de 20 dias · 15%")).toBeTruthy();
    expect((await repositorio.listarMetas())[0].diasExtras).toEqual(["2026-12-05"]);

    await user.click(screen.getByRole("button", { name: /Tirar o dia/ }));
    expect(await screen.findByText("2 de 20 dias · 10%")).toBeTruthy();
  });

  it("meta em R$ de vendas pagas", async () => {
    await repositorio.salvarMeta({ id: "r", tipo: "mes", periodo: "2026-12", titulo: "Faturar", atual: 0, alvo: 1000, unidade: "", fonte: "vendasValor", criadaEm: "c", atualizadoEm: "a" });
    await repositorio.salvarVenda({ id: "v1", cliente: "Cliente 1", contato: "", oQue: "", valor: 25050, status: "pago", chamarEm: "", fechadoEm: "", pagoEm: "2026-12-10", criadaEm: "", atualizadoEm: "" }, null);
    location.hash = "#metas";
    render(<App />);
    expect(await screen.findByText(/R\$\s?250,50 de R\$\s?1\.000,00 · 25%/)).toBeTruthy();
  });

  it("não aceita alvo zero", async () => {
    location.hash = "#metas";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Criar a primeira" }));
    await user.type(screen.getByPlaceholderText("Ex.: Ler 2 livros"), "Algo");
    await user.type(screen.getByPlaceholderText("Ex.: 2"), "0");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("alert").textContent).toMatch(/maior que zero/);
    expect(await repositorio.listarMetas()).toHaveLength(0);
  });
});

describe("tela Clientes", () => {
  it("cria uma venda, marca como paga e a entrada aparece dividida no Dinheiro", async () => {
    location.hash = "#clientes";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "+ Nova venda" }));
    await user.type(screen.getByPlaceholderText("Nome"), "Padaria Sol");
    await user.type(screen.getByPlaceholderText("WhatsApp, @ ou e-mail"), "(11) 98765-4321");
    await user.type(screen.getByPlaceholderText("Ex.: Site para a padaria"), "Site");
    await user.type(screen.getByPlaceholderText("1.500,00"), "1.000,00");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await screen.findByRole("heading", { name: "Padaria Sol" });
    expect(screen.getByRole("link", { name: "Chamar Padaria Sol no WhatsApp" }).getAttribute("href")).toBe("https://wa.me/5511987654321");

    await user.click(screen.getByRole("button", { name: "Fechado" }));
    expect(screen.getByLabelText(/Vendido no mês: R\$ 1\.000,00/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Pago" }));
    expect(screen.getByLabelText(/Recebido no mês: R\$ 1\.000,00/)).toBeTruthy();
    expect(screen.getByRole("img", { name: "Carimbo: pago" })).toBeTruthy();

    await vi.waitFor(async () => expect(await repositorio.listarLancamentos()).toHaveLength(1));
    const [entrada] = await repositorio.listarLancamentos();
    expect(entrada).toMatchObject({ tipo: "entrada", valor: 100_000, pote: "dividir", data: "2026-12-29" });

    cleanup();
    location.hash = "#dinheiro";
    render(<App />);
    // 50% de R$ 1.000 na poupança Sonhos
    expect(await screen.findByText("R$ 500", { selector: ".numero.grande" })).toBeTruthy();
    expect(screen.getByText("Padaria Sol · Site")).toBeTruthy();
  });

  it("desfazer o pago tira a entrada do Dinheiro", async () => {
    location.hash = "#clientes";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "+ Nova venda" }));
    await user.type(screen.getByPlaceholderText("Nome"), "Ana");
    await user.type(screen.getByPlaceholderText("1.500,00"), "300");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.click(await screen.findByRole("button", { name: "Pago" }));
    await vi.waitFor(async () => expect(await repositorio.listarLancamentos()).toHaveLength(1));
    await user.click(screen.getByRole("button", { name: "Fechado" }));
    await vi.waitFor(async () => expect(await repositorio.listarLancamentos()).toHaveLength(0));
  });

  it("não aceita venda sem nome", async () => {
    location.hash = "#clientes";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "+ Nova venda" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("alert").textContent).toMatch(/nome do cliente/);
    expect(await repositorio.listarVendas()).toHaveLength(0);
  });
});

describe("Chamar hoje", () => {
  it("mostra quem chamar hoje e os atrasados, e some ao marcar 'Chamei'", async () => {
    const base = { contato: "", oQue: "Site", valor: 0, status: "conversando" as const, fechadoEm: "", pagoEm: "", criadaEm: "", atualizadoEm: "" };
    await repositorio.salvarVenda({ ...base, id: "a", cliente: "Bruno", chamarEm: "2026-12-29" }, null);
    await repositorio.salvarVenda({ ...base, id: "b", cliente: "Carla", chamarEm: "2026-12-20" }, null);
    await repositorio.salvarVenda({ ...base, id: "c", cliente: "Diego", chamarEm: "2027-01-05" }, null);
    const user = userEvent.setup();
    render(<App />);
    const secao = (await screen.findByRole("heading", { name: "Chamar hoje" })).closest("section")!;
    expect(within(secao).getByText("Bruno")).toBeTruthy();
    expect(within(secao).getByText("Era para 20·12")).toBeTruthy();
    expect(within(secao).queryByText("Diego")).toBeNull();

    await user.click(within(secao).getAllByRole("button", { name: "Chamei" })[0]); // Carla (a mais atrasada)
    expect(within(secao).queryByText("Carla")).toBeNull();
    const carla = (await repositorio.listarVendas()).find((v) => v.id === "b")!;
    expect(carla.chamarEm).toBe("");
  });
});

describe("tela Dinheiro", () => {
  const META = { valor: 4_000_000, prazo: "2028-06", atualizadoEm: "" };

  it("sem meta definida, pede para definir e guarda o que foi digitado", async () => {
    location.hash = "#dinheiro";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Definir meta" }));
    await user.type(screen.getByPlaceholderText("20.000"), "30.000");
    const mes = document.querySelector<HTMLInputElement>('input[type="month"]')!;
    await user.type(mes, "2027-12");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("de R$ 30.000")).toBeTruthy();
    expect(await repositorio.lerMetaSonhos()).toMatchObject({ valor: 3_000_000, prazo: "2027-12" });
  });

  it("mostra a meta até o prazo, sem cobrar vendas", async () => {
    await repositorio.salvarMetaSonhos(META);
    location.hash = "#dinheiro";
    render(<App />);
    expect(await screen.findByText("de R$ 40.000")).toBeTruthy();
    expect(screen.getByText("Até 06/28")).toBeTruthy();
    expect(screen.getByText("19 meses")).toBeTruthy();
    expect(screen.queryByText(/por mês em vendas|receba cerca/)).toBeNull();
  });

  it("com os depósitos fixos, prevê quanto faltaria completar", async () => {
    await repositorio.salvarMetaSonhos(META);
    await repositorio.salvarDepositoFixo({ id: "familia", nome: "Família", valor: 50_000, ativo: true, criadoEm: "1", atualizadoEm: "" });
    await repositorio.salvarDepositoFixo({ id: "tios", nome: "Tios", valor: 30_000, ativo: true, criadoEm: "2", atualizadoEm: "" });
    location.hash = "#dinheiro";
    render(<App />);
    expect(await screen.findByText("R$ 800/mês")).toBeTruthy();
    expect(screen.getByText("Previsão em 06/28")).toBeTruthy();
    expect(screen.getByText("R$ 15.200")).toBeTruthy(); // 19 x R$ 800
    expect(screen.getByText("Faltaria completar")).toBeTruthy();
    expect(screen.getByText("R$ 24.800")).toBeTruthy(); // 40.000 - 15.200
  });

  it("cadastra um depósito fixo e, ao marcar, ele vai para a poupança Sonhos", async () => {
    location.hash = "#dinheiro";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "+ Adicionar" }));
    await user.type(screen.getByPlaceholderText("Ex.: Família"), "Família");
    await user.type(screen.getByPlaceholderText("500,00"), "500");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    const marcar = await screen.findByRole("button", { name: /Depósito de Família entrou/ });
    await user.click(marcar);
    expect(marcar.getAttribute("aria-pressed")).toBe("true");
    expect(await screen.findByText("R$ 500", { selector: ".numero.grande" })).toBeTruthy();
    const [l] = await repositorio.listarLancamentos();
    expect(l).toMatchObject({ pote: "sonhos", valor: 50_000, origem: { tipo: "deposito", mes: "2026-12" } });

    await user.click(marcar); // desmarcar
    await vi.waitFor(async () => expect(await repositorio.listarLancamentos()).toHaveLength(0));
  });

  it("anota um gasto, que sai de 'Viver agora'", async () => {
    location.hash = "#dinheiro";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "+ Gasto" }));
    await user.type(screen.getByPlaceholderText("0,00"), "49,90");
    await user.type(screen.getByPlaceholderText("Ex.: Mercado"), "Mercado");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Mercado")).toBeTruthy();
    const [l] = await repositorio.listarLancamentos();
    expect(l).toMatchObject({ tipo: "gasto", valor: 4_990, pote: "viver" });
  });

  it("recusa valor inválido", async () => {
    location.hash = "#dinheiro";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "+ Entrada" }));
    await user.type(screen.getByPlaceholderText("0,00"), "abc");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("alert").textContent).toMatch(/maior que zero/);
    expect(await repositorio.listarLancamentos()).toHaveLength(0);
  });
});

describe("Parte 3 · Hoje", () => {
  it("o passaporte da semana carimba o dia ao concluir uma meta, sem contar sequência", async () => {
    await repositorio.salvarDia({ data: "2026-12-28", metas: [{ id: "x", titulo: "Ontem", feita: true }], rotinaFeita: [], bom: "", atualizadoEm: "" });
    const user = userEvent.setup();
    render(<App />);
    // Espera os dias da semana carregarem (antes disso a tela mostra "0 de 7").
    expect(await screen.findByLabelText("1 de 7 dias carimbados nesta semana")).toBeTruthy();
    await user.type(await screen.findByLabelText("Meta 1 do dia"), "Algo{Enter}");
    await user.click(await screen.findByRole("button", { name: /Algo/ }));
    expect(screen.getByLabelText("2 de 7 dias carimbados nesta semana")).toBeTruthy();
    expect(screen.queryByText(/sequência|perdid/i)).toBeNull();
  });

  it("sugere as metas do mês e transforma em um passo de hoje", async () => {
    await repositorio.salvarMeta({ id: "m", tipo: "mes", periodo: "2026-12", titulo: "Ler 2 livros", atual: 0, alvo: 2, unidade: "", criadaEm: "", atualizadoEm: "" });
    const user = userEvent.setup();
    render(<App />);
    const campo = await screen.findByLabelText("Meta 1 do dia");
    await user.click(campo);
    await user.click(await screen.findByRole("button", { name: "Ler 2 livros" }));
    expect((campo as HTMLInputElement).value).toBe("Ler 2 livros: ");
    await user.type(campo, "30 páginas{Enter}");
    expect(await screen.findByRole("button", { name: /Ler 2 livros: 30 páginas/ })).toBeTruthy();
  });

  it("planeja as metas de amanhã na noite anterior", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Planejar amanhã" }));
    await user.type(await screen.findByLabelText("Meta 1 de amanhã"), "Enviar orçamento{Enter}");
    await vi.waitFor(async () => expect((await repositorio.lerDia("2026-12-30")).metas[0]?.titulo).toBe("Enviar orçamento"));
    expect((await repositorio.lerDia("2026-12-29")).metas).toHaveLength(0);
  });
});

describe("Parte 3 · Etapas do intercâmbio", () => {
  it("cadastra etapas, mostra o próximo passo e avança ao marcar", async () => {
    location.hash = "#metas";
    const user = userEvent.setup();
    render(<App />);
    const nova = await screen.findByLabelText("Nova etapa do intercâmbio");
    await user.type(nova, "Tirar passaporte{Enter}");
    await user.type(nova, "Fazer prova de inglês{Enter}");
    const proximo = await screen.findByRole("button", { name: /Próximo passo: Tirar passaporte/ });
    await user.click(proximo);
    expect(await screen.findByRole("button", { name: /Próximo passo: Fazer prova de inglês/ })).toBeTruthy();
    const etapas = await repositorio.listarEtapas();
    expect(etapas.map((e) => [e.titulo, e.feita, e.feitaEm])).toEqual([["Tirar passaporte", true, "2026-12-29"], ["Fazer prova de inglês", false, ""]]);
  });
});

describe("Parte 3 · Leitura", () => {
  it("cadastra um livro, avança páginas, anota e termina", async () => {
    location.hash = "#leitura";
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Começar um livro" }));
    await user.type(screen.getByPlaceholderText("Nome do livro"), "Livro de teste");
    await user.type(screen.getByPlaceholderText("Quem escreveu"), "Autora");
    await user.type(screen.getByPlaceholderText("320"), "200");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await user.click(await screen.findByRole("button", { name: "+10" }));
    await user.click(screen.getByRole("button", { name: "Avançar 1 página" }));
    expect(screen.getByText("de 200 · 5%")).toBeTruthy();
    await user.type(screen.getByLabelText("Nova anotação sobre Livro de teste"), "Uma ideia boa{Enter}");
    expect(await screen.findByText("Uma ideia boa")).toBeTruthy();
    expect(screen.getByText("p. 11")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Terminei este livro" }));
    expect(await screen.findByRole("heading", { name: "Lidos · 1" })).toBeTruthy();
    const [l] = await repositorio.listarLivros();
    expect(l).toMatchObject({ status: "lido", fimEm: "2026-12-29", paginaAtual: 200 });
    vi.restoreAllMocks();
  });

  it("não aceita livro sem total de páginas", async () => {
    location.hash = "#leitura";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Começar um livro" }));
    await user.type(screen.getByPlaceholderText("Nome do livro"), "X");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Total de páginas/);
  });
});

describe("Parte 3 · Treinos", () => {
  const csv = [
    "title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe",
    '"Treino A","26 Dec 2026, 18:05","26 Dec 2026, 19:00","","Agachamento",,"",0,"normal",80,8,,,',
    '"Treino B","28 Dec 2026, 18:05","28 Dec 2026, 19:00","","Agachamento",,"",0,"normal",85,6,,,',
  ].join("\n");

  it("importa o CSV do Hevy, mostra os dias e a evolução, e não duplica ao importar de novo", async () => {
    location.hash = "#treinos";
    const user = userEvent.setup();
    render(<App />);
    const input = await screen.findByLabelText("Arquivo CSV do Hevy");
    await user.upload(input as HTMLInputElement, new File([csv], "workouts.csv", { type: "text/csv" }));
    expect(await screen.findByText("2 séries novas importadas.")).toBeTruthy();
    expect(screen.getByRole("img", { name: "26·12·2026: treinou" })).toBeTruthy();
    expect(screen.getByText("2 dias treinados no mês")).toBeTruthy();
    expect(screen.getByRole("img", { name: /Carga máxima de Agachamento em 2 treinos, de 80 kg a 85 kg/ })).toBeTruthy();

    await user.upload(screen.getByLabelText("Arquivo CSV do Hevy") as HTMLInputElement, new File([csv], "workouts.csv", { type: "text/csv" }));
    expect(await screen.findByText("Nada novo: esses treinos já estavam aqui.")).toBeTruthy();
    expect(await repositorio.listarSeries()).toHaveLength(2);
  });

  it("avisa quando o arquivo não é do Hevy", async () => {
    location.hash = "#treinos";
    const user = userEvent.setup();
    render(<App />);
    await user.upload(await screen.findByLabelText("Arquivo CSV do Hevy") as HTMLInputElement, new File(["nome,valor\nA,1"], "x.csv", { type: "text/csv" }));
    expect(await screen.findByText(/não parece ser a exportação de treinos do Hevy/)).toBeTruthy();
    expect(await repositorio.listarSeries()).toHaveLength(0);
  });
});

describe("Parte 3 · Dieta", () => {
  it("monta o plano e marca a refeição feita, sem calorias", async () => {
    location.hash = "#dieta";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Adicionar a primeira refeição" }));
    await user.type(screen.getByLabelText("Horário da refeição"), "07:30");
    await user.type(screen.getByPlaceholderText("Café da manhã"), "Café da manhã");
    await user.type(screen.getByPlaceholderText(/ovos/), "Fruta e pão");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.click(await screen.findByRole("button", { name: "Pronto" }));

    const refeicao = await screen.findByRole("button", { name: /Café da manhã/ });
    await user.click(refeicao);
    expect(refeicao.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Hoje · 1 de 1")).toBeTruthy();
    expect(screen.queryByText(/caloria|kcal|peso/i)).toBeNull();
    const d = await repositorio.lerDietaDia("2026-12-29");
    expect(d.feitas).toHaveLength(1);
  });
});

describe("Parte 4 · Metas de leitura", () => {
  const livro = { id: "l1", titulo: "Livro A", autor: "", paginaAtual: 0, totalPaginas: 200, status: "lendo" as const, fimEm: "" as const, notas: [], criadoEm: "", atualizadoEm: "2026-12-29T08:00:00.000Z" };

  it("define a meta do ano e a de páginas, e as páginas avançadas contam para hoje", async () => {
    await repositorio.salvarLivro(livro);
    await repositorio.salvarLivro({ ...livro, id: "l0", titulo: "Lido antes", status: "lido", fimEm: "2026-03-01" });
    await repositorio.salvarLivro({ ...livro, id: "lx", titulo: "Do ano passado", status: "lido", fimEm: "2025-11-01" });
    location.hash = "#leitura";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Definir meta" }));
    await user.type(screen.getByPlaceholderText("12"), "12");
    await user.type(screen.getByPlaceholderText("Sem meta"), "20");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    const painel = await screen.findByRole("region", { name: "Meta de 2026" });
    expect(within(painel).getByText("de 12 livros")).toBeTruthy(); // só o livro de 2026 conta
    expect(within(painel).getByText("1", { selector: ".numero" })).toBeTruthy();
    expect(within(painel).getByText("0 de 20")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "+10" }));
    await user.click(screen.getByRole("button", { name: "Avançar 1 página" }));
    await user.click(screen.getByRole("button", { name: "Voltar 1 página" }));
    expect(within(painel).getByText("10 de 20")).toBeTruthy();
    expect((await repositorio.lerLeituraDia("2026-12-29")).paginas).toBe(10);
    expect(await repositorio.lerMetaLeitura()).toMatchObject({ livrosAno: 12, paginasDia: 20 });
  });

  it("a meta de páginas é opcional", async () => {
    await repositorio.salvarMetaLeitura({ livrosAno: 6, paginasDia: 0, atualizadoEm: "" });
    location.hash = "#leitura";
    render(<App />);
    const painel = await screen.findByRole("region", { name: "Meta de 2026" });
    expect(within(painel).getByText("de 6 livros")).toBeTruthy();
    expect(within(painel).getByRole("progressbar", { name: "Livros lidos em 2026" })).toBeTruthy();
    expect(within(painel).queryByText("Páginas hoje")).toBeNull();
  });

  it("não aceita meta sem número de livros", async () => {
    location.hash = "#leitura";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Definir meta" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Quantos livros/);
    expect(await repositorio.lerMetaLeitura()).toBeNull();
  });
});

describe("Parte 4 · Lembretes da dieta", () => {
  it("gera o arquivo de calendário com as refeições do plano", async () => {
    await repositorio.salvarRefeicao({ id: "r1", hora: "07:30", nome: "Café da manhã", itens: "Fruta", atualizadoEm: "" });
    await repositorio.salvarRefeicao({ id: "r2", hora: "12:00", nome: "Almoço", itens: "", atualizadoEm: "" });
    let arquivo: Blob | null = null;
    URL.createObjectURL = vi.fn((b: Blob) => { arquivo = b; return "blob:teste"; });
    URL.revokeObjectURL = vi.fn();
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    location.hash = "#dieta";
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Criar lembretes" }));

    expect(clique).toHaveBeenCalledOnce();
    expect(arquivo).toBeInstanceOf(File);
    expect((arquivo as unknown as File).name).toBe("lembretes-refeicoes.ics");
    const texto = await (arquivo as unknown as File).text();
    expect(texto.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(texto).toContain("DTSTART:20261229T073000");
    expect(texto).toContain("RRULE:FREQ=DAILY");
    clique.mockRestore();
  });

  it("sem refeições no plano, não oferece lembretes", async () => {
    location.hash = "#dieta";
    render(<App />);
    await screen.findByRole("button", { name: "Adicionar a primeira refeição" });
    expect(screen.queryByRole("button", { name: "Criar lembretes" })).toBeNull();
  });
});
