// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ehCelular, entregarArquivo } from "./arquivo";

const EDGE_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function nav(userAgent: string, share?: () => Promise<void>): Navigator {
  return { userAgent, platform: "", maxTouchPoints: 0, canShare: () => true, share: share ?? (async () => {}) } as unknown as Navigator;
}

const arquivo = () => new File(["{}"], "gestao-backup.json", { type: "application/json" });
let clique: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:teste");
  URL.revokeObjectURL = vi.fn();
  clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("entregar o arquivo do backup", () => {
  it("no computador baixa, mesmo que o navegador diga que sabe compartilhar (Edge no Windows)", async () => {
    const share = vi.fn(async () => { throw new DOMException("Permission denied", "NotAllowedError"); });
    expect(await entregarArquivo(arquivo(), "Backup", nav(EDGE_WINDOWS, share))).toBe("baixado");
    expect(share).not.toHaveBeenCalled();
    expect(clique).toHaveBeenCalledOnce();
  });

  it("no iPhone abre o menu de compartilhar", async () => {
    const share = vi.fn(async () => {});
    expect(await entregarArquivo(arquivo(), "Backup", nav(IPHONE, share))).toBe("compartilhado");
    expect(share).toHaveBeenCalledOnce();
    expect(clique).not.toHaveBeenCalled();
  });

  it("se o compartilhar for recusado, baixa em vez de dar erro", async () => {
    const share = vi.fn(async () => { throw new DOMException("Permission denied", "NotAllowedError"); });
    expect(await entregarArquivo(arquivo(), "Backup", nav(IPHONE, share))).toBe("baixado");
    expect(clique).toHaveBeenCalledOnce();
  });

  it("se a pessoa fechar o menu de compartilhar, não baixa nada", async () => {
    const share = vi.fn(async () => { throw new DOMException("cancelou", "AbortError"); });
    expect(await entregarArquivo(arquivo(), "Backup", nav(IPHONE, share))).toBe("cancelado");
    expect(clique).not.toHaveBeenCalled();
  });

  it("o arquivo baixado mantém o nome do backup", async () => {
    let nome = "";
    clique.mockImplementation(function (this: HTMLAnchorElement) { nome = this.download; });
    await entregarArquivo(arquivo(), "Backup", nav(EDGE_WINDOWS));
    expect(nome).toBe("gestao-backup.json");
  });

  it("reconhece iPad que se apresenta como Mac", () => {
    expect(ehCelular({ userAgent: "Macintosh", platform: "MacIntel", maxTouchPoints: 5 } as unknown as Navigator)).toBe(true);
    expect(ehCelular({ userAgent: "Macintosh", platform: "MacIntel", maxTouchPoints: 0 } as unknown as Navigator)).toBe(false);
  });
});
