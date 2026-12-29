import { useEffect, useRef, useState } from "react";
import { repositorio } from "../dados";
import type { LeituraDia, Livro, MetaLeitura } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { Carimbo, giroDe } from "../componentes/Carimbo";
import { IconeMais, IconeMenos } from "../componentes/Icones";
import { dataPassaporte, paraData } from "../logica/datas";
import { agoraIso, novoId } from "../logica/dia";
import { irParaPagina, lendo, lidos, lidosNoAno, progressoLivro, registrarPaginas, situacaoMetaLivros, terminar } from "../logica/leitura";

export function Leitura({ agora }: { agora: Date }) {
  const avisar = useAviso();
  const [livros, setLivros] = useState<Livro[] | null>(null);
  const [criando, setCriando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [recem, setRecem] = useState<string | null>(null);
  const [meta, setMeta] = useState<MetaLeitura | null | undefined>(undefined);
  const [editandoMeta, setEditandoMeta] = useState(false);
  const hoje = paraData(agora);
  const diaLeitura = useRef<LeituraDia>({ data: hoje, paginas: 0, atualizadoEm: "" });
  const [paginasHoje, setPaginasHoje] = useState(0);

  useEffect(() => {
    Promise.all([repositorio.listarLivros(), repositorio.lerMetaLeitura()]).then(([l, m]) => { setLivros(l); setMeta(m); });
  }, []);
  useEffect(() => {
    repositorio.lerLeituraDia(hoje).then((d) => { diaLeitura.current = d; setPaginasHoje(d.paginas); });
  }, [hoje]);

  /** Muda a página do livro e soma (ou desconta) as páginas lidas hoje, gravando os dois juntos. */
  async function irPara(l: Livro, pagina: number) {
    const novo = irParaPagina(l, pagina, agoraIso());
    const dia = registrarPaginas(diaLeitura.current, novo.paginaAtual - l.paginaAtual, agoraIso());
    diaLeitura.current = dia;
    setPaginasHoje(dia.paginas);
    setLivros((x) => [...(x ?? []).filter((y) => y.id !== novo.id), novo]);
    await repositorio.salvarLivroComLeitura(novo, dia).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }
  async function salvarMeta(m: MetaLeitura) {
    setMeta(m);
    setEditandoMeta(false);
    await repositorio.salvarMetaLeitura(m).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }

  async function salvar(l: Livro) {
    setLivros((x) => [...(x ?? []).filter((y) => y.id !== l.id), l]);
    await repositorio.salvarLivro(l).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }
  async function apagar(l: Livro) {
    if (!confirm(`Apagar "${l.titulo}" e as anotações dele?`)) return;
    setLivros((x) => (x ?? []).filter((y) => y.id !== l.id));
    setEditandoId(null);
    await repositorio.apagarLivro(l.id);
  }
  function concluir(l: Livro) {
    if (!confirm(`Terminou "${l.titulo}"?`)) return;
    salvar(terminar(l, paraData(agora), agoraIso()));
    setRecem(l.id);
    navigator.vibrate?.(12);
    avisar("Livro carimbado. Mais um lido!");
  }

  const atuais = lendo(livros ?? []);
  const terminados = lidos(livros ?? []);

  return (
    <main className="estreita">
      <h1 className="titulo-tela">Leitura</h1>

      {livros && meta !== undefined && (editandoMeta ? (
        <FormMetaLeitura inicial={meta} ano={agora.getFullYear()} onCancelar={() => setEditandoMeta(false)} onSalvar={salvarMeta} />
      ) : (
        <PainelMetas meta={meta} agora={agora} livros={livros} paginasHoje={paginasHoje} onEditar={() => setEditandoMeta(true)} />
      ))}

      {livros && atuais.length === 0 && !criando && (
        <div className="painel vazio-msg" style={{ marginTop: 18 }}>
          <p>Nenhum livro em leitura. Cadastre o que você está lendo para acompanhar as páginas.</p>
          <button className="botao principal-btn" onClick={() => setCriando(true)}>Começar um livro</button>
        </div>
      )}

      <div className="lista-livros">
        {atuais.map((l) => editandoId === l.id ? (
          <FormLivro key={l.id} inicial={l} onCancelar={() => setEditandoId(null)} onApagar={() => apagar(l)}
            onSalvar={(v) => { salvar({ ...l, ...v, paginaAtual: Math.min(l.paginaAtual, v.totalPaginas), atualizadoEm: agoraIso() }); setEditandoId(null); }} />
        ) : (
          <CartaoLivro key={l.id} livro={l} onSalvar={salvar} onIrPara={(p) => irPara(l, p)} onEditar={() => setEditandoId(l.id)} onTerminar={() => concluir(l)} />
        ))}
      </div>

      {criando ? (
        <div style={{ marginTop: 12 }}>
          <FormLivro onCancelar={() => setCriando(false)} onSalvar={(v) => {
            const t = agoraIso();
            salvar({ id: novoId(), ...v, paginaAtual: 0, status: "lendo", fimEm: "", notas: [], criadoEm: t, atualizadoEm: t });
            setCriando(false);
          }} />
        </div>
      ) : atuais.length > 0 && (
        <button className="botao largo" style={{ width: "100%", marginTop: 12 }} onClick={() => setCriando(true)}>+ Outro livro</button>
      )}

      {terminados.length > 0 && (
        <section aria-labelledby="t-lidos">
          <div className="cabeca"><h2 id="t-lidos">Lidos · {terminados.length}</h2></div>
          <ul className="painel lista-simples lidos">
            {terminados.map((l) => (
              <li key={l.id} className="lido">
                <span><b>{l.titulo}</b><small>{l.autor || "Autor não informado"}{l.totalPaginas ? ` · ${l.totalPaginas} páginas` : ""}{l.notas.length ? ` · ${l.notas.length} ${l.notas.length === 1 ? "anotação" : "anotações"}` : ""}</small></span>
                <span className="mini-carimbo" aria-label={`Terminado em ${dataPassaporte(l.fimEm)}`}>
                  <Carimbo giro={giroDe(l.id)} texto="Lido" data={l.fimEm ? dataPassaporte(l.fimEm).slice(0, 5) : ""} cai={recem === l.id} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function PainelMetas({ meta, agora, livros, paginasHoje, onEditar }: {
  meta: MetaLeitura | null; agora: Date; livros: Livro[]; paginasHoje: number; onEditar: () => void;
}) {
  const ano = agora.getFullYear();
  if (!meta || (meta.livrosAno === 0 && meta.paginasDia === 0)) {
    return (
      <section className="painel metas-leitura" aria-labelledby="t-meta-leitura" style={{ marginTop: 18 }}>
        <h2 id="t-meta-leitura">Meta de {ano}</h2>
        <p className="texto-2">Quantos livros você quer ler este ano? Se quiser, defina também quantas páginas por dia.</p>
        <button className="botao principal-btn" onClick={onEditar}>Definir meta</button>
      </section>
    );
  }
  const s = situacaoMetaLivros(lidosNoAno(livros, String(ano)), meta.livrosAno, agora);
  const pctPaginas = meta.paginasDia > 0 ? Math.min(100, Math.floor((paginasHoje / meta.paginasDia) * 100)) : 0;
  return (
    <section className="painel metas-leitura" aria-labelledby="t-meta-leitura" style={{ marginTop: 18 }}>
      <div className="cabeca">
        <h2 id="t-meta-leitura">Meta de {ano}</h2>
        <button className="texto-botao" onClick={onEditar}>Editar meta</button>
      </div>
      {meta.livrosAno > 0 && (
        <>
          <div className="linha-num">
            <span className="numero grande tinta-cor">{s.lidos}</span>
            <span className="rotulo">de {s.alvo} {s.alvo === 1 ? "livro" : "livros"}</span>
          </div>
          <div className="barra" role="progressbar" aria-label={`Livros lidos em ${ano}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.porcento}>
            <span style={{ width: `${s.porcento}%` }} />
          </div>
          <p className="texto-2">
            {s.batida ? "Meta batida. Parabéns!"
              : `${s.faltam === 1 ? "Falta 1 livro" : `Faltam ${s.faltam} livros`}. ${s.atras > 0 ? `Você está ${s.atras} atrás do ritmo.` : "Você está no ritmo."}`}
          </p>
        </>
      )}
      {meta.paginasDia > 0 && (
        <div className="paginas-hoje">
          <div className="linha-num">
            <span className="rotulo">Páginas hoje</span>
            <b>{paginasHoje} de {meta.paginasDia}</b>
          </div>
          <div className="barra" role="progressbar" aria-label="Páginas lidas hoje" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pctPaginas}>
            <span style={{ width: `${pctPaginas}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}

function FormMetaLeitura({ inicial, ano, onSalvar, onCancelar }: {
  inicial: MetaLeitura | null; ano: number; onSalvar: (m: MetaLeitura) => void; onCancelar: () => void;
}) {
  const [livros, setLivros] = useState(inicial?.livrosAno ? String(inicial.livrosAno) : "");
  const [paginas, setPaginas] = useState(inicial?.paginasDia ? String(inicial.paginasDia) : "");
  const [erro, setErro] = useState("");
  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const nL = Number(livros || 0);
    const nP = Number(paginas || 0);
    if (nL <= 0 || nL > 1000) return setErro("Quantos livros no ano? Escreva um número maior que zero. Ex.: 12");
    if (nP > 10_000) return setErro("Páginas por dia: escreva um número menor. Ex.: 20");
    onSalvar({ livrosAno: nL, paginasDia: nP, atualizadoEm: agoraIso() });
  }
  return (
    <form className="painel form" onSubmit={enviar} style={{ marginTop: 18 }}>
      <h2>Meta de {ano}</h2>
      <div className="linha-form">
        <label><span className="rotulo">Livros no ano</span>
          <input className="entrada" value={livros} onChange={(e) => setLivros(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" placeholder="12" autoFocus />
        </label>
        <label><span className="rotulo">Páginas por dia (opcional)</span>
          <input className="entrada" value={paginas} onChange={(e) => setPaginas(e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" placeholder="Sem meta" />
        </label>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar</button>
        <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

function CartaoLivro({ livro: l, onSalvar, onIrPara, onEditar, onTerminar }: {
  livro: Livro; onSalvar: (l: Livro) => void; onIrPara: (pagina: number) => void; onEditar: () => void; onTerminar: () => void;
}) {
  const [pagina, setPagina] = useState(String(l.paginaAtual));
  const [nota, setNota] = useState("");
  useEffect(() => setPagina(String(l.paginaAtual)), [l.paginaAtual]);
  const pct = progressoLivro(l);
  const ir = onIrPara;

  function anotar(e: React.FormEvent) {
    e.preventDefault();
    const texto = nota.trim().slice(0, 2000);
    if (!texto) return;
    onSalvar({ ...l, notas: [{ id: novoId(), pagina: l.paginaAtual || null, texto, criadaEm: agoraIso() }, ...l.notas], atualizadoEm: agoraIso() });
    setNota("");
  }

  return (
    <article className="painel livro" aria-label={l.titulo}>
      <div className="livro-topo">
        <div>
          <span className="rotulo">Lendo agora</span>
          <h2>{l.titulo}</h2>
          {l.autor && <p>{l.autor}</p>}
        </div>
        <button className="texto-botao" onClick={onEditar}>Editar</button>
      </div>

      <div className="barra" role="progressbar" aria-label={`Progresso de ${l.titulo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="paginas">
        <label className="pagina-atual">
          <span className="rotulo">Página</span>
          <input className="entrada" inputMode="numeric" value={pagina} aria-label="Página atual"
            onChange={(e) => setPagina(e.target.value.replace(/\D/g, "").slice(0, 6))}
            onBlur={() => pagina !== String(l.paginaAtual) && ir(Number(pagina || 0))}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          <span className="de">de {l.totalPaginas || "?"} · {pct}%</span>
        </label>
        <button className="passo" aria-label="Voltar 1 página" onClick={() => ir(l.paginaAtual - 1)} disabled={l.paginaAtual <= 0}><IconeMenos /></button>
        <button className="passo mais" aria-label="Avançar 1 página" onClick={() => ir(l.paginaAtual + 1)}><IconeMais /></button>
        <button className="botao compacto" onClick={() => ir(l.paginaAtual + 10)}>+10</button>
      </div>

      <form className="nova-nota" onSubmit={anotar}>
        <input className="entrada" value={nota} onChange={(e) => setNota(e.target.value)} maxLength={2000}
          placeholder={`Anotação${l.paginaAtual ? ` da página ${l.paginaAtual}` : ""}`} aria-label={`Nova anotação sobre ${l.titulo}`} />
        <button type="submit" className="botao" disabled={!nota.trim()}>Anotar</button>
      </form>
      {l.notas.length > 0 && (
        <ul className="notas-livro">
          {l.notas.map((n) => (
            <li key={n.id}>
              {n.pagina !== null && <span className="rotulo">p. {n.pagina}</span>}
              <p>{n.texto}</p>
              <button className="remover-nota" aria-label="Apagar anotação" onClick={() => confirm("Apagar esta anotação?") && onSalvar({ ...l, notas: l.notas.filter((x) => x.id !== n.id), atualizadoEm: agoraIso() })}>×</button>
            </li>
          ))}
        </ul>
      )}

      <button className="botao principal-btn" onClick={onTerminar}>Terminei este livro</button>
    </article>
  );
}

type ValoresLivro = Pick<Livro, "titulo" | "autor" | "totalPaginas">;

function FormLivro({ inicial, onSalvar, onCancelar, onApagar }: {
  inicial?: Livro; onSalvar: (v: ValoresLivro) => void; onCancelar: () => void; onApagar?: () => void;
}) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [autor, setAutor] = useState(inicial?.autor ?? "");
  const [total, setTotal] = useState(inicial ? String(inicial.totalPaginas) : "");
  const [erro, setErro] = useState("");
  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(total);
    if (!titulo.trim()) return setErro("Escreva o nome do livro.");
    if (!/^\d+$/.test(total) || n <= 0 || n > 100_000) return setErro("Total de páginas precisa ser um número maior que zero. Ex.: 320");
    onSalvar({ titulo: titulo.trim().slice(0, 200), autor: autor.trim().slice(0, 120), totalPaginas: n });
  }
  return (
    <form className="painel form" onSubmit={enviar}>
      <label><span className="rotulo">Livro</span>
        <input className="entrada" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Nome do livro" maxLength={200} autoFocus />
      </label>
      <div className="linha-form">
        <label><span className="rotulo">Autor</span>
          <input className="entrada" value={autor} onChange={(e) => setAutor(e.target.value)} placeholder="Quem escreveu" maxLength={120} />
        </label>
        <label><span className="rotulo">Total de páginas</span>
          <input className="entrada" value={total} onChange={(e) => setTotal(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="320" />
        </label>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar</button>
        <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>
        {onApagar && <button type="button" className="botao perigo" onClick={onApagar}>Apagar</button>}
      </div>
    </form>
  );
}
