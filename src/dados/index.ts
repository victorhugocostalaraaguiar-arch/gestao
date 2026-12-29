import { criarRepositorioLocal } from "./local";
import type { Repositorio } from "./repositorio";

// Aqui se escolhe onde os dados ficam.
// Para ligar um banco online no futuro, troque esta linha por outra implementação.
export const repositorio: Repositorio = criarRepositorioLocal();
