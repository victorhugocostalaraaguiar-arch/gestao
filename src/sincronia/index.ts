import { aoGravarDados, repositorio } from "../dados";
import { lerConfig } from "./config";
import { criarSincronizador } from "./sincronizador";

// A sincronização do app (uma só). Ela sincroniza:
// - ao abrir o app;
// - alguns segundos depois de cada mudança;
// - quando a internet volta;
// - quando a pessoa volta para o app (iPhone: ao reabrir da tela inicial);
// - a cada 2 minutos enquanto o app está aberto na tela (ex.: o computador que fica ligado).
export const sincronizador = criarSincronizador({ repo: repositorio, config: () => lerConfig() });

let ligado = false;
export function ligarSincronizacaoAutomatica() {
  if (ligado) return;
  ligado = true;
  aoGravarDados(() => sincronizador.agendar());
  addEventListener("online", () => void sincronizador.sincronizar());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void sincronizador.sincronizar();
  });
  setInterval(() => {
    if (document.visibilityState === "visible") void sincronizador.sincronizar();
  }, 2 * 60_000);
  void sincronizador.sincronizar();
}
