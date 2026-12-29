import type { Tema } from "../logica/preferencias";
import { IconeAjustes, IconeClientes, IconeDieta, IconeDinheiro, IconeHoje, IconeLivro, IconeLua, IconeMais3, IconeMetas, IconeRotina, IconeSol, IconeTreino } from "./Icones";

export type Aba = "hoje" | "clientes" | "dinheiro" | "metas" | "leitura" | "treinos" | "dieta" | "rotina" | "ajustes" | "mais";

// onde: "ambos", só no celular ("cel") ou só no computador ("pc").
const abas: Array<{ id: Aba; nome: string; Icone: () => React.JSX.Element; onde: "ambos" | "cel" | "pc" }> = [
  { id: "hoje", nome: "Hoje", Icone: IconeHoje, onde: "ambos" },
  { id: "dinheiro", nome: "Dinheiro", Icone: IconeDinheiro, onde: "ambos" },
  { id: "clientes", nome: "Clientes", Icone: IconeClientes, onde: "ambos" },
  { id: "mais", nome: "Mais", Icone: IconeMais3, onde: "cel" },
  { id: "metas", nome: "Metas", Icone: IconeMetas, onde: "pc" },
  { id: "leitura", nome: "Leitura", Icone: IconeLivro, onde: "pc" },
  { id: "treinos", nome: "Treinos", Icone: IconeTreino, onde: "pc" },
  { id: "dieta", nome: "Dieta", Icone: IconeDieta, onde: "pc" },
  { id: "rotina", nome: "Rotina", Icone: IconeRotina, onde: "pc" },
  { id: "ajustes", nome: "Ajustes", Icone: IconeAjustes, onde: "pc" },
];

const DENTRO_DO_MAIS: Aba[] = ["metas", "leitura", "treinos", "dieta", "rotina", "ajustes", "mais"];

export function BotaoTema({ tema, onTrocar }: { tema: Tema; onTrocar: () => void }) {
  return (
    <button className="tema" onClick={onTrocar} aria-label={tema === "escuro" ? "Trocar para tema claro" : "Trocar para tema escuro"}>
      {tema === "escuro" ? <IconeSol /> : <IconeLua />}
    </button>
  );
}

export function Menu({ atual, tema, onTrocarTema }: { atual: Aba; tema: Tema; onTrocarTema: () => void }) {
  return (
    <nav className="menu" aria-label="Menu principal">
      <div className="marca">Gestão<i>.</i></div>
      {abas.map(({ id, nome, Icone, onde }) => {
        const ativa = id === "mais" ? DENTRO_DO_MAIS.includes(atual) : atual === id;
        return (
          <span key={id} style={{ display: "contents" }}>
            {id === "clientes" && <span className="vao" aria-hidden="true" />}
            <a className={`aba ${onde === "cel" ? "so-cel" : onde === "pc" ? "so-pc" : ""}`} href={`#${id}`} aria-current={ativa ? "page" : undefined}>
              <Icone />
              {nome}
            </a>
          </span>
        );
      })}
      <BotaoTema tema={tema} onTrocar={onTrocarTema} />
    </nav>
  );
}
