import { useEffect, useState } from "react";
import { repositorio } from "../dados";
import type { DepositoFixo, Lancamento, MetaSonhos, Pote } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { IconeVisto } from "../componentes/Icones";
import { SeletorMes } from "../componentes/SeletorMes";
import { nomePeriodo, paraData, periodoMes } from "../logica/datas";
import { agoraIso, novoId } from "../logica/dia";
import {
  depositoEntrou, doMes, idLancamentoDeposito, lancamentoDoDeposito, lerReais, reais, reaisCurto,
  saldos, situacaoMeta, totaisDoMes,
} from "../logica/dinheiro";

const NOMES_POTE: Record<Pote | "dividir", string> = { sonhos: "Sonhos", viver: "Viver agora", futuro: "Futuro", dividir: "Dividido 50/30/20" };
const SUB_POTE: Record<Pote, string> = { sonhos: "Intercâmbio · 50%", viver: "Dia a dia · 30%", futuro: "Reserva · 20%" };

export function Dinheiro({ agora }: { agora: Date }) {
  const avisar = useAviso();
  const hoje = paraData(agora);
  const mesAtual = periodoMes(agora);
  const [lancamentos, setLancamentos] = useState<Lancamento[] | null>(null);
  const [depositos, setDepositos] = useState<DepositoFixo[]>([]);
  const [meta, setMeta] = useState<MetaSonhos | null>(null);
  const [mes, setMes] = useState(mesAtual);
  const [novo, setNovo] = useState<"entrada" | "gasto" | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editandoMeta, setEditandoMeta] = useState(false);
  const [depForm, setDepForm] = useState<DepositoFixo | "novo" | null>(null);

  useEffect(() => {
    Promise.all([repositorio.listarLancamentos(), repositorio.listarDepositosFixos(), repositorio.lerMetaSonhos()])
      .then(([l, d, m]) => { setLancamentos(l); setDepositos(d); setMeta(m); });
  }, []);

  const todos = lancamentos ?? [];
  const potes = saldos(todos);
  const sit = meta && situacaoMeta(meta, Math.max(0, potes.sonhos), mesAtual, depositos, todos);
  const doMesSel = doMes(todos, mes);
  const totais = totaisDoMes(todos, mes);
  const ativos = depositos.filter((d) => d.ativo);

  async function salvarLanc(l: Lancamento) {
    setLancamentos((x) => [...(x ?? []).filter((y) => y.id !== l.id), l]);
    await repositorio.salvarLancamento(l).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }
  async function apagarLanc(l: Lancamento) {
    if (!confirm(`Apagar "${l.descricao || NOMES_POTE[l.pote]}" de ${reais(l.valor)}?`)) return;
    setLancamentos((x) => (x ?? []).filter((y) => y.id !== l.id));
    setEditandoId(null);
    await repositorio.apagarLancamento(l.id);
    avisar("Apagado.");
  }

  async function alternarDeposito(d: DepositoFixo) {
    const id = idLancamentoDeposito(d.id, mes);
    if (depositoEntrou(todos, d.id, mes)) {
      setLancamentos((x) => (x ?? []).filter((y) => y.id !== id));
      await repositorio.apagarLancamento(id);
      return;
    }
    const data = mes === mesAtual ? hoje : `${mes}-01`;
    await salvarLanc(lancamentoDoDeposito(d, mes, data, agoraIso()));
    navigator.vibrate?.(12);
    avisar(`${reaisCurto(d.valor)} de ${d.nome} na poupança Sonhos.`);
  }

  async function salvarDeposito(d: DepositoFixo) {
    setDepositos((x) => [...x.filter((y) => y.id !== d.id), d].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm)));
    setDepForm(null);
    await repositorio.salvarDepositoFixo(d);
  }
  async function apagarDeposito(d: DepositoFixo) {
    if (!confirm(`Tirar o depósito fixo de ${d.nome}? Os meses já marcados continuam guardados.`)) return;
    setDepositos((x) => x.filter((y) => y.id !== d.id));
    setDepForm(null);
    await repositorio.apagarDepositoFixo(d.id);
  }

  async function salvarMeta(m: MetaSonhos) {
    setMeta(m);
    setEditandoMeta(false);
    await repositorio.salvarMetaSonhos(m);
    avisar("Meta atualizada.");
  }

  const [anoPrazo = "", mesPrazo = ""] = meta?.prazo.split("-") ?? [];
  const prazoTxt = meta ? `${nomePeriodo(meta.prazo).split(" ")[0]} de ${anoPrazo}` : "";

  return (
    <main className="larga-media">
      <h1 className="titulo-tela">Dinheiro</h1>
      <div className="dinheiro-grade" style={{ marginTop: 18 }}>
        <div className="coluna">
          {editandoMeta ? (
            <FormMetaSonhos inicial={meta} onCancelar={() => setEditandoMeta(false)} onSalvar={salvarMeta} />
          ) : !sit ? (
            <section className="painel cartao-meta" aria-labelledby="t-sonhos">
              <div className="cabeca"><h2 id="t-sonhos">Poupança Sonhos</h2></div>
              <div className="linha-num">
                <span className="numero grande tinta-cor">{reaisCurto(Math.max(0, potes.sonhos))}</span>
                <span className="rotulo">guardado</span>
              </div>
              <p className="dica">Defina quanto quer juntar e até quando para ver quanto falta e a previsão.</p>
              <button className="botao principal-btn" onClick={() => setEditandoMeta(true)}>Definir meta</button>
            </section>
          ) : (
            <section className="painel cartao-meta" aria-labelledby="t-sonhos">
              <div className="cabeca">
                <h2 id="t-sonhos">Poupança Sonhos</h2>
                <button className="texto-botao" onClick={() => setEditandoMeta(true)}>Editar meta</button>
              </div>
              <div className="linha-num">
                <span className="numero grande tinta-cor">{reaisCurto(sit.guardado)}</span>
                <span className="rotulo">de {reaisCurto(sit.meta)}</span>
              </div>
              <div className="barra dupla" role="progressbar" aria-label="Já guardado da meta do intercâmbio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sit.porcento}>
                <span className="previsto" style={{ width: `${sit.porcentoPrevisto}%` }} />
                <span style={{ width: `${sit.porcento}%` }} />
              </div>
              <div className="fatos">
                <div className="fato"><span className="rotulo">Entra fixo</span><b>{reaisCurto(sit.fixoPorMes)}/mês</b></div>
                <div className="fato"><span className="rotulo">Até {mesPrazo}/{anoPrazo.slice(2)}</span><b>{sit.meses} {sit.meses === 1 ? "mês" : "meses"}</b></div>
                <div className="fato"><span className="rotulo">Falta hoje</span><b>{reaisCurto(sit.falta)}</b></div>
              </div>
              {sit.falta === 0 ? (
                <p className="dica">Meta batida. O intercâmbio está pago!</p>
              ) : sit.fixoPorMes === 0 ? (
                <p className="dica">Cadastre os depósitos fixos para ver a previsão até {prazoTxt}.</p>
              ) : (
                <div className="previsao">
                  <div><span className="rotulo">Previsão em {mesPrazo}/{anoPrazo.slice(2)}</span><b>{reaisCurto(sit.previsto)}</b></div>
                  <div><span className="rotulo">{sit.completar > 0 ? "Faltaria completar" : "Nada a completar"}</span><b>{reaisCurto(sit.completar)}</b></div>
                  <p>Com o que já está guardado e os depósitos fixos. Cada venda paga diminui essa diferença.</p>
                </div>
              )}
            </section>
          )}

          <div className="painel potes" style={{ marginTop: 10 }}>
            {(["sonhos", "viver", "futuro"] as const).map((p) => (
              <div key={p} className={`pote ${p}`}>
                <span className="rotulo">{NOMES_POTE[p]}</span>
                <span className={`numero ${potes[p] < 0 ? "negativo" : ""}`}>{reaisCurto(potes[p])}</span>
                <small className="rotulo" style={{ letterSpacing: ".06em", textTransform: "none", fontWeight: 600 }}>{SUB_POTE[p]}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="coluna">
          <SeletorMes mes={mes} atual={mesAtual} onMudar={(m) => { setMes(m); setNovo(null); setEditandoId(null); }} />
          <div className="totais" style={{ marginTop: 10 }}>
            <div className="painel total"><span className="rotulo">Entrou</span><span className="numero tinta-cor">{reaisCurto(totais.entradas)}</span></div>
            <div className="painel total"><span className="rotulo">Gastei</span><span className="numero">{reaisCurto(totais.gastos)}</span></div>
          </div>

          <section aria-labelledby="t-dep">
            <div className="cabeca">
              <h2 id="t-dep">Depósitos fixos</h2>
              {depForm === null && <button className="texto-botao" onClick={() => setDepForm("novo")}>+ Adicionar</button>}
            </div>
            {depForm !== null && (
              <FormDeposito inicial={depForm === "novo" ? undefined : depForm}
                onCancelar={() => setDepForm(null)}
                onApagar={depForm === "novo" ? undefined : () => apagarDeposito(depForm)}
                onSalvar={(nome, valor) => {
                  const t = agoraIso();
                  salvarDeposito(depForm === "novo"
                    ? { id: novoId(), nome, valor, ativo: true, criadoEm: t, atualizadoEm: t }
                    : { ...depForm, nome, valor, atualizadoEm: t });
                }} />
            )}
            {ativos.length === 0 && depForm === null ? (
              <div className="painel vazio-msg"><p>Cadastre o que entra todo mês na poupança, como uma ajuda da família. Depois é só marcar quando entrar.</p></div>
            ) : (
              <ul className="painel lista-simples">
                {ativos.map((d) => {
                  const entrou = depositoEntrou(todos, d.id, mes);
                  return (
                    <li key={d.id} className="deposito">
                      <button className="nome-dep" onClick={() => setDepForm(d)} aria-label={`${d.nome}, ${reais(d.valor)} por mês. Tocar para editar`}>
                        {d.nome}<small>{reaisCurto(d.valor)} por mês</small>
                      </button>
                      <button className={`entrou ${entrou ? "feito" : ""}`} aria-pressed={entrou} aria-label={`Depósito de ${d.nome} entrou em ${nomePeriodo(mes)}`} onClick={() => alternarDeposito(d)}>
                        <span className="bola"><IconeVisto /></span>{entrou ? "Entrou" : "Marcar"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="t-mov">
            <div className="cabeca"><h2 id="t-mov">Entradas e gastos</h2></div>
            {novo ? (
              <FormLancamento tipo={novo} dataPadrao={mes === mesAtual ? hoje : `${mes}-01`} onCancelar={() => setNovo(null)}
                onSalvar={(v) => {
                  const t = agoraIso();
                  salvarLanc({ id: novoId(), tipo: novo, ...v, origem: { tipo: "manual" }, criadoEm: t, atualizadoEm: t });
                  setNovo(null);
                  avisar(novo === "entrada" ? "Entrada anotada." : "Gasto anotado.");
                }} />
            ) : (
              <div className="acoes-topo" style={{ marginTop: 0 }}>
                <button className="botao principal-btn" onClick={() => { setNovo("entrada"); setEditandoId(null); }}>+ Entrada</button>
                <button className="botao" onClick={() => { setNovo("gasto"); setEditandoId(null); }}>+ Gasto</button>
              </div>
            )}
            {lancamentos && doMesSel.length === 0 ? (
              <div className="painel vazio-msg" style={{ marginTop: 10 }}><p>Nada em {nomePeriodo(mes)} ainda. As vendas pagas e os depósitos marcados aparecem aqui sozinhos.</p></div>
            ) : (
              <ul className="painel lista-simples" style={{ marginTop: 10 }}>
                {doMesSel.map((l) => editandoId === l.id ? (
                  <li key={l.id} style={{ padding: 6 }}>
                    <FormLancamento tipo={l.tipo} inicial={l} dataPadrao={l.data} onCancelar={() => setEditandoId(null)} onApagar={() => apagarLanc(l)}
                      onSalvar={(v) => { salvarLanc({ ...l, ...v, atualizadoEm: agoraIso() }); setEditandoId(null); }} />
                  </li>
                ) : (
                  <li key={l.id}>
                    <button className="lanc" disabled={l.origem.tipo !== "manual"} onClick={() => { setEditandoId(l.id); setNovo(null); }}
                      title={l.origem.tipo === "venda" ? "Vem da aba Clientes" : l.origem.tipo === "deposito" ? "Desmarque em Depósitos fixos" : undefined}>
                      <time dateTime={l.data}>{l.data.slice(8, 10)}·{l.data.slice(5, 7)}</time>
                      <span>{l.descricao || (l.tipo === "entrada" ? "Entrada" : "Gasto")}
                        <small>{l.origem.tipo === "venda" ? "Venda · 50/30/20" : NOMES_POTE[l.pote]}</small>
                      </span>
                      <span className={`valor ${l.tipo === "entrada" ? "positivo" : ""}`}>{l.tipo === "entrada" ? "+" : "−"} {reaisCurto(l.valor)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

type ValoresLanc = Pick<Lancamento, "valor" | "descricao" | "data" | "pote">;

function FormLancamento({ tipo, inicial, dataPadrao, onSalvar, onCancelar, onApagar }: {
  tipo: "entrada" | "gasto"; inicial?: Lancamento; dataPadrao: string;
  onSalvar: (v: ValoresLanc) => void; onCancelar: () => void; onApagar?: () => void;
}) {
  const [valor, setValor] = useState(inicial ? (inicial.valor / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [data, setData] = useState(inicial?.data ?? dataPadrao);
  const [pote, setPote] = useState<Lancamento["pote"]>(inicial?.pote ?? (tipo === "entrada" ? "dividir" : "viver"));
  const [erro, setErro] = useState("");
  const opcoes: Array<Lancamento["pote"]> = tipo === "entrada" ? ["dividir", "sonhos", "viver", "futuro"] : ["viver", "futuro", "sonhos"];

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const c = lerReais(valor);
    if (c === null || c === 0) return setErro("Escreva um valor maior que zero. Ex.: 49,90");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return setErro("Escolha a data.");
    onSalvar({ valor: c, descricao: descricao.trim().slice(0, 200), data, pote });
  }

  return (
    <form className="painel form" onSubmit={enviar}>
      <div className="linha-form">
        <label><span className="rotulo">{tipo === "entrada" ? "Valor da entrada" : "Valor do gasto"}</span>
          <input className="entrada" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="0,00" autoFocus />
        </label>
        <label><span className="rotulo">Data</span>
          <input className="entrada" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </label>
      </div>
      <label><span className="rotulo">Descrição</span>
        <input className="entrada" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder={tipo === "entrada" ? "Ex.: Presente de aniversário" : "Ex.: Mercado"} maxLength={200} />
      </label>
      <label><span className="rotulo">{tipo === "entrada" ? "Vai para" : "Sai de"}</span>
        <select className="entrada" value={pote} onChange={(e) => setPote(e.target.value as Lancamento["pote"])}>
          {opcoes.map((p) => <option key={p} value={p}>{NOMES_POTE[p]}</option>)}
        </select>
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar</button>
        <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>
        {onApagar && <button type="button" className="botao perigo" onClick={onApagar}>Apagar</button>}
      </div>
    </form>
  );
}

function FormDeposito({ inicial, onSalvar, onCancelar, onApagar }: {
  inicial?: DepositoFixo; onSalvar: (nome: string, valor: number) => void; onCancelar: () => void; onApagar?: () => void;
}) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [valor, setValor] = useState(inicial ? (inicial.valor / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "");
  const [erro, setErro] = useState("");
  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const c = lerReais(valor);
    if (!nome.trim()) return setErro("De quem é o depósito? Ex.: Família");
    if (c === null || c === 0) return setErro("Escreva um valor maior que zero. Ex.: 500,00");
    onSalvar(nome.trim().slice(0, 60), c);
  }
  return (
    <form className="painel form" onSubmit={enviar} style={{ marginBottom: 10 }}>
      <div className="linha-form">
        <label><span className="rotulo">De quem</span>
          <input className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Família" maxLength={60} autoFocus />
        </label>
        <label><span className="rotulo">Valor por mês</span>
          <input className="entrada" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="500,00" />
        </label>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar</button>
        <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>
        {onApagar && <button type="button" className="botao perigo" onClick={onApagar}>Tirar</button>}
      </div>
    </form>
  );
}

function FormMetaSonhos({ inicial, onSalvar, onCancelar }: { inicial: MetaSonhos | null; onSalvar: (m: MetaSonhos) => void; onCancelar: () => void }) {
  const [valor, setValor] = useState(inicial ? (inicial.valor / 100).toLocaleString("pt-BR") : "");
  const [prazo, setPrazo] = useState(inicial?.prazo ?? "");
  const [erro, setErro] = useState("");
  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const c = lerReais(valor);
    if (c === null || c === 0) return setErro("Escreva um valor maior que zero. Ex.: 20.000");
    if (!/^\d{4}-\d{2}$/.test(prazo)) return setErro("Escolha o mês do prazo.");
    onSalvar({ valor: c, prazo, atualizadoEm: agoraIso() });
  }
  return (
    <form className="painel form" onSubmit={enviar}>
      <h2>Meta do intercâmbio</h2>
      <div className="linha-form">
        <label><span className="rotulo">Juntar (R$)</span>
          <input className="entrada" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="20.000" autoFocus />
        </label>
        <label><span className="rotulo">Até o mês</span>
          <input className="entrada" type="month" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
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
