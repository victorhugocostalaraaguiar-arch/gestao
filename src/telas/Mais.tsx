import { IconeAjustes, IconeDieta, IconeLivro, IconeMetas, IconeRotina, IconeTreino } from "../componentes/Icones";

/** No celular, o que não cabe na barra de baixo. */
export function Mais() {
  const itens = [
    { href: "#metas", nome: "Metas", texto: "Metas do mês e do ano, etapas do intercâmbio", Icone: IconeMetas },
    { href: "#leitura", nome: "Leitura", texto: "O livro de agora e os lidos", Icone: IconeLivro },
    { href: "#treinos", nome: "Treinos", texto: "Dias treinados e evolução das cargas", Icone: IconeTreino },
    { href: "#dieta", nome: "Dieta", texto: "Plano por refeição", Icone: IconeDieta },
    { href: "#rotina", nome: "Rotina", texto: "Horários de cada dia da semana", Icone: IconeRotina },
    { href: "#ajustes", nome: "Ajustes", texto: "Tema e backup", Icone: IconeAjustes },
  ];
  return (
    <main className="estreita">
      <h1 className="titulo-tela">Mais</h1>
      <ul className="lista-mais">
        {itens.map(({ href, nome, texto, Icone }) => (
          <li key={href}>
            <a className="painel" href={href}><Icone /><span><b>{nome}</b><small>{texto}</small></span></a>
          </li>
        ))}
      </ul>
    </main>
  );
}
