import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { repositorio } from "../dados";
import { LIMITE_METAS_DIA, type Anotacao, type Data, type Dia, type ItemRotina, type Meta, type Venda } from "../dados/tipos";
import { giroDe } from "../componentes/Carimbo";
import { useAviso } from "../componentes/Aviso";
import { IconeVisto, IconeWhats, IconeX } from "../componentes/Icones";
import { linkWhatsapp, NOMES_STATUS, paraChamar } from "../logica/clientes";
import { guardarVenda } from "./Clientes";
import { diasDaSemana, passaporteDaSemana, passoDe, somarDias, sugestoesDoMes } from "../logica/semana";
import { periodoMes, SIGLAS_SEMANA } from "../logica/datas";
import { FONTES_VAZIAS, lerFontes, valorDaMeta, type FontesDasMetas } from "../logica/metas";
import { lerViagem } from "../logica/viagem";
import { CartaoPassagem } from "../componentes/CartaoPassagem";
import { BotaoTema } from "../componentes/Menu";
import { dataPassaporte, diaDaSemana, diasDesde, NOMES_SEMANA, nomeMes, paraData, saudacao } from "../logica/datas";
import {
  adicionarMetaDia, agoraIso, alternarMetaDia, alternarRotina, editarMetaDia, ErroRegra,
  indiceAgora, progressoDoDia, removerMetaDia, rotinaDoDia,
} from "../logica/dia";
import { lerPrimeiroUso, lerUltimoBackup, type Tema } from "../logica/preferencias";

export function Hoje({ agora, tema, onTrocarTema, anotacoes, onAlternarAnotacao }: {
  agora: Date;
  tema: Tema;
  onTrocarTema: () => void;
  anotacoes: Anotacao[];
  onAlternarAnotacao: (a: Anotacao) => void;
}) {
  const avisar = useAviso();
  const data = paraData(agora);
  const [dia, setDia] = useState<Dia | null>(null);
  const [rotina, setRotina] = useState<ItemRotina[]>([]);
  const [recemCarimbada, setRecemCarimbada] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [larga, setLarga] = useState(() => matchMedia("(min-width: 900px)").matches);
  const [mostrarPassados, setMostrarPassados] = useState(false);
  const [metasMes, setMetasMes] = useState<Meta[]>([]);
  const [planejando, setPlanejando] = useState(false);

  const [fontes, setFontes] = useState<FontesDasMetas>(FONTES_VAZIAS);
  const [viagem] = useState(lerViagem);
  useEffect(() => { repositorio.listarMetas().then(setMetasMes); lerFontes(repositorio).then(setFontes); }, []);
  const valorDe = (m: Meta) => valorDaMeta(m, fontes);

  useEffect(() => {
    let vivo = true;
    Promise.all([repositorio.lerDia(data), repositorio.listarRotina()]).then(([d, r]) => {
      if (vivo) { setDia(d); setRotina(r); }
    });
    return () => { vivo = false; };
  }, [data]);

  useEffect(() => {
    const mq = matchMedia("(min-width: 900px)");
    const f = () => setLarga(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  const salvar = useCallback((novo: Dia) => {
    setDia(novo);
    repositorio.salvarDia(novo).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }, [avisar]);

  const rotinaHoje = useMemo(() => rotinaDoDia(rotina, data), [rotina, data]);
  const minutos = agora.getHours() * 60 + agora.getMinutes();
  const atual = indiceAgora(rotinaHoje, minutos);

  if (!dia) return <main aria-busy="true" />;

  const prog = progressoDoDia(dia, rotinaHoje);
  const feitas = dia.metas.filter((m) => m.feita).length;
  const semana = NOMES_SEMANA[diaDaSemana(data)];
  const anotadasHoje = anotacoes.filter((a) => paraData(new Date(a.criadaEm)) === data);

  // Lembrete de backup: nunca fez (e já usa há 7 dias) ou o último tem mais de 7 dias.
  const desdeBackup = diasDesde(lerUltimoBackup(), agora);
  const precisaBackup = desdeBackup === null ? (diasDesde(lerPrimeiroUso(), agora) ?? 0) >= 7 : desdeBackup >= 7;

  function tentar(f: () => Dia) {
    try { salvar(f()); } catch (e) { if (e instanceof ErroRegra) avisar(e.message); else throw e; }
  }

  function carimbar(id: string) {
    const meta = dia!.metas.find((m) => m.id === id)!;
    const novo = alternarMetaDia(dia!, id);
    salvar(novo);
    if (!meta.feita) {
      setRecemCarimbada(id);
      navigator.vibrate?.(12);
      if (novo.metas.length === LIMITE_METAS_DIA && novo.metas.every((m) => m.feita)) {
        window.setTimeout(() => avisar("Três carimbos. Dia cumprido!"), 450);
      }
    } else setRecemCarimbada(null);
  }

  return (
    <main>
      <div className="grade">
        <div className="coluna principal">
          {precisaBackup && (
            <div className="lembrete" role="note">
              <p>{desdeBackup === null ? "Você ainda não fez backup." : `Último backup há ${desdeBackup} dias.`} Seus dados só existem neste aparelho.</p>
              <a href="#ajustes">Fazer agora</a>
            </div>
          )}
          <header>
            <div className="barra-topo">
              <span className="nome-app">Gestão<i>.</i></span>
              <BotaoTema tema={tema} onTrocar={onTrocarTema} />
            </div>
            {viagem && <CartaoPassagem viagem={viagem} hoje={agora} />}
            <div className="topo">
              <p className="data-hoje">
                {saudacao(agora.getHours())} · <span className="maiuscula">{semana}</span>, {agora.getDate()} de {nomeMes(agora.getMonth() + 1)}
              </p>
              <h1 className="titulo-hoje">
                Metas de hoje
                {dia.metas.length > 0 && (
                  <span className="conta" aria-label={`${feitas} de ${dia.metas.length} metas carimbadas`}>
                    {" · "}<strong key={feitas} className={feitas ? "sobe" : ""}>{feitas} de {dia.metas.length}</strong>
                  </span>
                )}
              </h1>
            </div>
            <div className="progresso">
              <div className="barra" role="progressbar" aria-label="Progresso do dia" aria-valuemin={0} aria-valuemax={100} aria-valuenow={prog.porcento}>
                <span style={{ width: `${prog.porcento}%` }} />
              </div>
              <p>
                <span className="rotulo">Progresso do dia</span>
                <span className="rotulo">{prog.total ? `${prog.feitos} de ${prog.total} · ${prog.porcento}%` : "Nada marcado ainda"}</span>
              </p>
            </div>
          </header>

          <section className="metas-sec" aria-labelledby="t-metas">
            <h2 id="t-metas" className="so-leitor">Metas do dia</h2>
            <ul className="vistos">
              {dia.metas.map((m) =>
                editando ? (
                  <li key={m.id}>
                    <div className="visto editando">
                      <input
                        defaultValue={m.titulo}
                        maxLength={200}
                        aria-label="Editar meta"
                        onBlur={(e) => e.target.value.trim() && e.target.value !== m.titulo && tentar(() => editarMetaDia(dia, m.id, e.target.value))}
                        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      />
                      <button className="remover" aria-label={`Remover meta ${m.titulo}`} onClick={() => salvar(removerMetaDia(dia, m.id))}><IconeX /></button>
                    </div>
                  </li>
                ) : (
                  <li key={m.id}>
                    <button className={`visto ${m.feita ? "feito" : ""} ${recemCarimbada === m.id ? "tinta" : ""}`} aria-pressed={m.feita} onClick={() => carimbar(m.id)}>
                      <p>{m.titulo}</p>
                      <span className="slot" aria-hidden="true">
                        {m.feita
                          ? <span className={`selo-feito ${recemCarimbada === m.id ? "cai" : ""}`} style={{ "--giro": `${giroDe(m.id) / 2}deg` } as React.CSSProperties}>Feito</span>
                          : <span className="caixa" />}
                      </span>
                    </button>
                  </li>
                ),
              )}
              {Array.from({ length: LIMITE_METAS_DIA - dia.metas.length }, (_, i) => (
                <li key={`vazio-${dia.metas.length + i}`}>
                  <NovaMeta
                    numero={dia.metas.length + i + 1}
                    sugestoes={i === 0 ? sugestoesDoMes(metasMes, periodoMes(agora), dia.metas.map((m) => m.titulo), valorDe) : []}
                    onCriar={(t) => tentar(() => adicionarMetaDia(dia, t))}
                  />
                </li>
              ))}
            </ul>
            <div className="acoes-metas">
              {dia.metas.length > 0 && (
                <button className="texto-botao" onClick={() => setEditando(!editando)}>{editando ? "Pronto" : "Editar metas"}</button>
              )}
              <button className="texto-botao" aria-expanded={planejando} onClick={() => setPlanejando(!planejando)}>
                {planejando ? "Fechar amanhã" : "Planejar amanhã"}
              </button>
            </div>
            {planejando && <PlanoAmanha amanha={somarDias(data, 1)} sugestoes={metasMes} valorDe={valorDe} periodo={periodoMes(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1))} />}
          </section>

          <PassaporteSemana hoje={data} diaHoje={dia} />

          <ChamarHoje hoje={data} />

          <section className="painel bom">
            <label htmlFor="bom" className="rotulo">O que vivi de bom hoje</label>
            <CampoBom valor={dia.bom} onSalvar={(bom) => salvar({ ...dia, bom, atualizadoEm: agoraIso() })} />
          </section>

          {anotadasHoje.length > 0 && (
            <section className="notas-sec" aria-labelledby="t-notas">
              <div className="cabeca"><h2 id="t-notas">Anotado hoje</h2></div>
              <ul className="notas painel">
                {anotadasHoje.map((a) => (
                  <li key={a.id}>
                    <button className={`nota ${a.concluida ? "concluida feito" : ""}`} onClick={() => onAlternarAnotacao(a)} aria-pressed={a.tipo === "tarefa" ? a.concluida : undefined} disabled={a.tipo === "ideia"}>
                      <span className="rotulo">{a.tipo === "ideia" ? "Ideia" : "Tarefa"}</span>
                      <span>{a.texto}</span>
                      {a.tipo === "tarefa" && <span className="bola"><IconeVisto /></span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className="coluna sec-rotina" aria-labelledby="t-rotina">
          <div className="cabeca">
            <h2 id="t-rotina">Rotina de {semana}</h2>
            <a className="texto-botao" href={`#rotina/${diaDaSemana(data)}`}>Editar</a>
          </div>
          {rotinaHoje.length === 0 ? (
            <div className="painel vazio-msg">
              <p>{diaDaSemana(data) === 6 ? "Sábado livre. Nada na rotina hoje." : `Nenhum horário na rotina de ${semana}.`}</p>
              <a className="botao" href={`#rotina/${diaDaSemana(data)}`}>Montar rotina de {semana}</a>
            </div>
          ) : (
            <Regua
              itens={rotinaHoje}
              feitos={dia.rotinaFeita}
              atual={atual}
              recolher={!larga && !mostrarPassados}
              onMostrar={() => setMostrarPassados(true)}
              onMarcar={(id) => salvar(alternarRotina(dia, id))}
            />
          )}
        </section>
      </div>
    </main>
  );
}

function NovaMeta({ numero, onCriar, sugestoes = [], quando = "hoje" }: {
  numero: number; onCriar: (titulo: string) => void; sugestoes?: Meta[]; quando?: "hoje" | "amanhã";
}) {
  const [texto, setTexto] = useState("");
  const [foco, setFoco] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const enviar = () => {
    // Só a meta do mês, sem o passo escrito: não guarda ainda.
    if (texto.trim() && !sugestoes.some((m) => passoDe(m).trim() === texto.trim())) { onCriar(texto); setTexto(""); }
  };
  const mostrarSugestoes = foco && sugestoes.length > 0 && (texto === "" || sugestoes.some((m) => passoDe(m) === texto));
  return (
    <div className="visto vazio">
      <input
        ref={campo}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && enviar()}
        onFocus={() => setFoco(true)}
        onBlur={() => { setFoco(false); enviar(); }}
        placeholder={numero === 1 ? `Qual a meta mais importante de ${quando}?` : `Meta ${numero} (opcional)`}
        maxLength={200}
        enterKeyHint="done"
        aria-label={`Meta ${numero} ${quando === "hoje" ? "do dia" : "de amanhã"}`}
      />
      {mostrarSugestoes && (
        <div className="sugestoes" role="group" aria-label="Metas do mês para virar um passo">
          <span className="rotulo">Um passo para uma meta do mês</span>
          {sugestoes.map((m) => (
            <button key={m.id} type="button" className="chip" onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setTexto(passoDe(m)); campo.current?.focus(); }}>
              {m.titulo}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** As metas de amanhã, escritas na noite anterior. Ficam guardadas no dia de amanhã. */
function PlanoAmanha({ amanha, sugestoes, valorDe, periodo }: { amanha: Data; sugestoes: Meta[]; valorDe: (m: Meta) => number; periodo: string }) {
  const avisar = useAviso();
  const [dia, setDia] = useState<Dia | null>(null);
  useEffect(() => { repositorio.lerDia(amanha).then(setDia); }, [amanha]);
  if (!dia) return null;
  const salvar = (novo: Dia) => { setDia(novo); repositorio.salvarDia(novo).catch(() => avisar("Não consegui guardar. Tente de novo.")); };
  function criar(t: string) {
    try { salvar(adicionarMetaDia(dia!, t)); avisar("Guardada para amanhã."); }
    catch (e) { if (e instanceof ErroRegra) avisar(e.message); else throw e; }
  }
  return (
    <div className="painel amanha">
      <span className="rotulo">Amanhã · {NOMES_SEMANA[diaDaSemana(amanha)]} {dataPassaporte(amanha).slice(0, 5)}</span>
      <ul className="vistos">
        {dia.metas.map((m) => (
          <li key={m.id} className="visto editando">
            <p>{m.titulo}</p>
            <button className="remover" aria-label={`Tirar ${m.titulo} de amanhã`} onClick={() => salvar(removerMetaDia(dia, m.id))}><IconeX /></button>
          </li>
        ))}
        {dia.metas.length < LIMITE_METAS_DIA && (
          <li key={`novo-${dia.metas.length}`}>
            <NovaMeta numero={dia.metas.length + 1} quando="amanhã" onCriar={criar}
              sugestoes={sugestoesDoMes(sugestoes, periodo, dia.metas.map((m) => m.titulo), valorDe)} />
          </li>
        )}
      </ul>
    </div>
  );
}

/** Sete espaços, de segunda a domingo. Carimbo nos dias com pelo menos uma meta feita. Sem contar sequência. */
function PassaporteSemana({ hoje, diaHoje }: { hoje: Data; diaHoje: Dia }) {
  const [dias, setDias] = useState<Dia[]>([]);
  const semana = diasDaSemana(hoje);
  useEffect(() => { repositorio.listarDias(semana[0], semana[6]).then(setDias); }, [semana[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  const espacos = passaporteDaSemana(hoje, [...dias.filter((d) => d.data !== hoje), diaHoje]);
  const carimbados = espacos.filter((e) => e.estado === "carimbado").length;
  return (
    <section className="semana-sec" aria-labelledby="t-semana">
      <div className="cabeca"><h2 id="t-semana">Carimbos da semana</h2></div>
      <ol className="painel semana" aria-label={`${carimbados} de 7 dias carimbados nesta semana`}>
        {espacos.map((e) => {
          const ds = diaDaSemana(e.data);
          return (
            <li key={e.data} className={`espaco ${e.estado} ${e.data === hoje ? "hoje" : ""}`}
              aria-label={`${NOMES_SEMANA[ds]} ${dataPassaporte(e.data).slice(0, 5)}: ${e.estado === "carimbado" ? "carimbado" : e.estado === "futuro" ? "ainda vai chegar" : "sem carimbo"}`}>
              <span className="sigla" aria-hidden="true">{SIGLAS_SEMANA[ds]}</span>
              <span className="casa" aria-hidden="true">
                {Number(e.data.slice(8, 10))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function CampoBom({ valor, onSalvar }: { valor: string; onSalvar: (v: string) => void }) {
  const [texto, setTexto] = useState(valor);
  const tempo = useRef<number | undefined>(undefined);
  useEffect(() => setTexto(valor), [valor]);
  function mudar(v: string) {
    setTexto(v);
    window.clearTimeout(tempo.current);
    tempo.current = window.setTimeout(() => onSalvar(v), 600);
  }
  return (
    <input
      id="bom"
      className="campo-linha"
      value={texto}
      onChange={(e) => mudar(e.target.value)}
      onBlur={() => { window.clearTimeout(tempo.current); if (texto !== valor) onSalvar(texto); }}
      placeholder="Uma coisa boa, mesmo pequena…"
      autoComplete="off"
      maxLength={500}
    />
  );
}

function Regua({ itens, feitos, atual, recolher, onMostrar, onMarcar }: {
  itens: ItemRotina[];
  feitos: string[];
  atual: number;
  recolher: boolean;
  onMostrar: () => void;
  onMarcar: (id: string) => void;
}) {
  const lista = useRef<HTMLOListElement>(null);
  const [pulo, setPulo] = useState<string | null>(null);
  const corte = recolher ? Math.max(0, atual - 1) : 0;

  useLayoutEffect(() => {
    const el = lista.current;
    if (!el) return;
    const medir = () => {
      const linhas = el.querySelectorAll<HTMLElement>(".item");
      if (!linhas.length) return;
      const meio = (x: HTMLElement) => x.offsetTop + x.offsetHeight / 2;
      const primeiro = meio(linhas[0]), ultimo = meio(linhas[linhas.length - 1]);
      const marco = linhas[0].querySelector<HTMLElement>(".marco")!;
      el.style.setProperty("--x", `${linhas[0].offsetLeft + marco.offsetLeft + marco.offsetWidth / 2 - 1}px`);
      el.style.setProperty("--topo", `${primeiro}px`);
      el.style.setProperty("--fim", `${el.clientHeight - ultimo}px`);
      const alvo = el.querySelector<HTMLElement>(".item.agora");
      el.style.setProperty("--cheio", `${alvo ? meio(alvo) - primeiro : 0}px`);
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  });

  return (
    <ol className="regua painel" ref={lista}>
      {corte > 0 && (
        <li>
          <button className="item recolhidos" onClick={onMostrar}>
            <time>{itens[0].hora}</time>
            <span className="marco" aria-hidden="true" />
            <span className="nome">{corte} antes<b>Mostrar</b></span>
            <span />
          </button>
        </li>
      )}
      {itens.map((it, i) => {
        if (i < corte) return null;
        const feito = feitos.includes(it.id);
        return (
          <li key={it.id}>
            <button
              className={`item ${feito ? "feito" : ""} ${i === atual ? "agora" : ""} ${i < atual ? "passado" : ""}`}
              aria-pressed={feito}
              onClick={() => { onMarcar(it.id); setPulo(feito ? null : it.id); }}
            >
              <time>{it.hora}</time>
              <span className="marco" aria-hidden="true" />
              <span className="nome">
                {it.titulo}
                {i === atual && <span className="agora-selo">AGORA</span>}
                {it.detalhe && <small>{it.detalhe}</small>}
              </span>
              <span className={`bola ${pulo === it.id ? "pulo" : ""}`}><IconeVisto /></span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Clientes marcados para hoje (ou atrasados). Some quando não há ninguém. */
function ChamarHoje({ hoje }: { hoje: Data }) {
  const avisar = useAviso();
  const [vendas, setVendas] = useState<Venda[]>([]);
  useEffect(() => { repositorio.listarVendas().then(setVendas); }, []);
  const lista = paraChamar(vendas, hoje);
  if (lista.length === 0) return null;

  async function chamei(v: Venda) {
    const nova = { ...v, chamarEm: "" as const, atualizadoEm: agoraIso() };
    setVendas((l) => l.map((x) => (x.id === v.id ? nova : x)));
    await guardarVenda(nova);
    avisar(`Pronto. Se precisar, marque outra data em Clientes.`);
  }

  return (
    <section className="chamar-sec" aria-labelledby="t-chamar">
      <div className="cabeca">
        <h2 id="t-chamar">Chamar hoje</h2>
        <a className="texto-botao" href="#clientes">Clientes</a>
      </div>
      <ul className="painel lista-simples">
        {lista.map((v) => {
          const whats = linkWhatsapp(v.contato);
          const atrasado = v.chamarEm < hoje;
          return (
            <li key={v.id} className="chamar">
              <a className="nome-cliente" href="#clientes">
                {v.cliente}
                <small className={atrasado ? "atrasado" : ""}>
                  {atrasado ? `Era para ${v.chamarEm.slice(8, 10)}·${v.chamarEm.slice(5, 7)}` : v.oQue || NOMES_STATUS[v.status]}
                </small>
              </a>
              {whats ? <a className="botao-icone" href={whats} target="_blank" rel="noreferrer" aria-label={`Chamar ${v.cliente} no WhatsApp`}><IconeWhats /></a> : <span />}
              <button className="botao compacto" onClick={() => chamei(v)}>Chamei</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
