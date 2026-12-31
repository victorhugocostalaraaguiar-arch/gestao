import { useState } from "react";
import { dataPassaporte } from "../logica/datas";
import { separarChave } from "../sincronia/itens";
import type { Conflito, Escolha } from "../sincronia/juntar";
import { sincronizador } from "../sincronia";
import { useEstadoSincronia } from "../telas/Sincronizar";

const TIPOS: Record<string, string> = {
  dias: "Dia", metas: "Meta", rotina: "Horário da rotina", anotacoes: "Anotação", vendas: "Venda", lancamentos: "Entrada ou gasto",
  depositosFixos: "Depósito fixo", etapas: "Etapa do intercâmbio", livros: "Livro", series: "Treino", refeicoes: "Refeição",
  dietaDias: "Dieta marcada", leituraDias: "Páginas lidas", config: "Meta",
};

type Obj = Record<string, unknown>;

/** Nome curto do item, para a pessoa reconhecer. */
export function nomeDoConflito(c: Conflito): { tipo: string; nome: string } {
  const [gaveta, chave] = separarChave(c.chave);
  const v = (c.local ?? c.remoto) as Obj;
  const txt = (k: string) => (typeof v?.[k] === "string" ? (v[k] as string) : "");
  const data = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? dataPassaporte(d) : d);
  const nome =
    gaveta === "config" ? (chave === "metaSonhos" ? "Meta da poupança" : "Metas de leitura")
    : gaveta === "dias" || gaveta === "dietaDias" || gaveta === "leituraDias" ? data(chave)
    : gaveta === "rotina" ? `${txt("hora")} ${txt("titulo")}`
    : gaveta === "vendas" ? txt("cliente")
    : gaveta === "lancamentos" ? txt("descricao")
    : gaveta === "depositosFixos" || gaveta === "refeicoes" ? txt("nome")
    : gaveta === "anotacoes" ? txt("texto").slice(0, 60)
    : gaveta === "series" ? `${txt("exercicio")} · ${data(txt("data"))}`
    : txt("titulo");
  return { tipo: TIPOS[gaveta] ?? "Item", nome: nome.trim() || "Sem nome" };
}

function lado(v: unknown): string {
  if (v === undefined) return "Apagado";
  const em = (v as Obj)?.atualizadoEm;
  if (typeof em === "string" && !Number.isNaN(Date.parse(em))) {
    return `Alterado em ${new Date(em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`;
  }
  return "Alterado";
}

/** Aviso no topo + janela para escolher, item por item, o que manter. */
export function Conflitos() {
  const estado = useEstadoSincronia();
  const [aberta, setAberta] = useState(false);
  const [escolhas, setEscolhas] = useState<Record<string, Escolha>>({});
  if (estado.tipo !== "conflitos") return null;
  const lista = estado.conflitos;
  const faltam = lista.filter((c) => !escolhas[c.chave]).length;

  async function aplicar() {
    await sincronizador.resolverConflitos(escolhas);
    setAberta(false);
    setEscolhas({});
  }

  return (
    <>
      <div className="aviso-sincronia" role="alert">
        <span>{lista.length === 1 ? "Um item mudou" : `${lista.length} itens mudaram`} nos dois aparelhos. Nada foi apagado.</span>
        <button className="botao compacto" onClick={() => setAberta(true)}>Escolher</button>
      </div>
      {aberta && (
        <div className="veu-conflitos" onClick={() => setAberta(false)}>
          <div className="painel janela-conflitos" role="dialog" aria-modal="true" aria-labelledby="t-conflitos" onClick={(e) => e.stopPropagation()}>
            <h2 id="t-conflitos">O que manter?</h2>
            <p className="texto-2">Estes itens foram mudados nos dois aparelhos desde a última sincronização. Escolha qual versão fica em cada um.</p>
            <ul className="lista-conflitos">
              {lista.map((c) => {
                const { tipo, nome } = nomeDoConflito(c);
                return (
                  <li key={c.chave}>
                    <span className="rotulo">{tipo}</span>
                    <b>{nome}</b>
                    <div className="segmento" role="radiogroup" aria-label={`${tipo} ${nome}`}>
                      {(["local", "remoto"] as const).map((e) => (
                        <button key={e} role="radio" aria-checked={escolhas[c.chave] === e} aria-pressed={escolhas[c.chave] === e}
                          onClick={() => setEscolhas((x) => ({ ...x, [c.chave]: e }))}>
                          <span>{e === "local" ? "Deste aparelho" : "Do outro aparelho"}</span>
                          <small>{lado(e === "local" ? c.local : c.remoto)}</small>
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="botoes">
              <button className="botao principal-btn largo" disabled={faltam > 0} onClick={aplicar}>{faltam > 0 ? `Falta escolher ${faltam}` : "Guardar escolhas"}</button>
              <button className="botao" onClick={() => setAberta(false)}>Depois</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
