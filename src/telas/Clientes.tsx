import { useEffect, useState } from "react";
import { repositorio } from "../dados";
import { STATUS_VENDA, type StatusVenda, type Venda } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { Carimbo, giroDe } from "../componentes/Carimbo";
import { IconeLapis, IconeWhats } from "../componentes/Icones";
import { SeletorMes } from "../componentes/SeletorMes";
import { filtrar, linkWhatsapp, mudarStatus, NOMES_STATUS, NOMES_STATUS_CURTO, nomesDeClientes, totaisClientes, type Filtro } from "../logica/clientes";
import { paraData, periodoMes } from "../logica/datas";
import { agoraIso, novoId } from "../logica/dia";
import { lancamentoDaVenda, lerReais, reais, reaisCurto } from "../logica/dinheiro";

const FILTROS: Array<[Filtro, string]> = [["todos", "Todos"], ["andamento", "Abertos"], ["receber", "Receber"], ["pagos", "Pagos"]];

/** Guarda a venda junto com a entrada de dinheiro dela (só existe quando está paga). */
export async function guardarVenda(v: Venda) {
  await repositorio.salvarVenda(v, lancamentoDaVenda(v, agoraIso()));
}

export function Clientes({ agora }: { agora: Date }) {
  const avisar = useAviso();
  const hoje = paraData(agora);
  const mesAtual = periodoMes(agora);
  const [vendas, setVendas] = useState<Venda[] | null>(null);
  const [mes, setMes] = useState(mesAtual);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [criando, setCriando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [recem, setRecem] = useState<string | null>(null);

  useEffect(() => { repositorio.listarVendas().then(setVendas); }, []);

  async function salvar(v: Venda) {
    setVendas((l) => [...(l ?? []).filter((x) => x.id !== v.id), v]);
    await guardarVenda(v).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }

  function trocarStatus(v: Venda, status: StatusVenda) {
    if (status === v.status) return;
    const nova = mudarStatus(v, status, hoje, agoraIso());
    salvar(nova);
    if (status === "pago") {
      setRecem(v.id);
      navigator.vibrate?.(12);
      avisar(`Pago! ${reaisCurto(v.valor)} entrou no Dinheiro.`);
    } else if (v.status === "pago") {
      avisar("Desfeito: a entrada saiu do Dinheiro.");
    }
  }

  async function apagar(v: Venda) {
    const extra = v.status === "pago" ? " A entrada dela no Dinheiro também sai." : "";
    if (!confirm(`Apagar a venda de ${v.cliente}?${extra}`)) return;
    setVendas((l) => (l ?? []).filter((x) => x.id !== v.id));
    setEditandoId(null);
    await repositorio.apagarVenda(v.id);
    avisar("Venda apagada.");
  }

  const totais = totaisClientes(vendas ?? [], mes);
  const lista = filtrar(vendas ?? [], filtro);
  const nomes = nomesDeClientes(vendas ?? []);

  return (
    <main className="estreita larga-media">
      <h1 className="titulo-tela">Clientes</h1>

      <SeletorMes mes={mes} atual={mesAtual} onMudar={setMes} />
      <div className="totais" style={{ marginTop: 10 }}>
        <div className="painel total">
          <span className="rotulo">Vendido no mês</span>
          <span className="numero" aria-label={`Vendido no mês: ${reais(totais.vendido)}`}>{reaisCurto(totais.vendido)}</span>
        </div>
        <div className="painel total">
          <span className="rotulo">Recebido no mês</span>
          <span className="numero tinta-cor" aria-label={`Recebido no mês: ${reais(totais.recebido)}`}>{reaisCurto(totais.recebido)}</span>
        </div>
      </div>

      {criando ? (
        <div style={{ marginTop: 14 }}>
          <FormVenda
            nomes={nomes}
            onCancelar={() => setCriando(false)}
            onSalvar={(v) => {
              const t = agoraIso();
              const base: Venda = { id: novoId(), ...v, status: "conversando", fechadoEm: "", pagoEm: "", criadaEm: t, atualizadoEm: t };
              salvar(v.status === "conversando" ? base : mudarStatus(base, v.status, hoje, t));
              setCriando(false);
              avisar("Cliente anotado.");
            }}
          />
        </div>
      ) : (
        <button className="botao principal-btn" style={{ width: "100%", marginTop: 14 }} onClick={() => setCriando(true)}>+ Nova venda</button>
      )}

      {vendas && vendas.length > 0 && (
        <div className="segmento" style={{ margin: "18px 0 12px" }} role="group" aria-label="Filtrar vendas">
          {FILTROS.map(([f, nome]) => <button key={f} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{nome}</button>)}
        </div>
      )}

      {vendas && vendas.length === 0 && !criando && (
        <div className="painel vazio-msg" style={{ marginTop: 12 }}>
          <p>Nenhum cliente ainda. Anote cada conversa: quem é, o que você está vendendo e quando chamar de novo.</p>
        </div>
      )}
      {vendas && vendas.length > 0 && lista.length === 0 && (
        <div className="painel vazio-msg"><p>Nada aqui por enquanto.</p></div>
      )}

      <ul className="lista-vendas">
        {lista.map((v) =>
          editandoId === v.id ? (
            <li key={v.id}>
              <FormVenda
                inicial={v}
                nomes={nomes}
                onCancelar={() => setEditandoId(null)}
                onApagar={() => apagar(v)}
                onSalvar={(x) => {
                  const t = agoraIso();
                  const base = { ...v, ...x, status: v.status, atualizadoEm: t };
                  salvar(x.status === v.status ? base : mudarStatus(base, x.status, hoje, t));
                  setEditandoId(null);
                }}
              />
            </li>
          ) : (
            <CartaoVenda key={v.id} v={v} hoje={hoje} recem={recem === v.id}
              onStatus={(s) => trocarStatus(v, s)}
              onChamarEm={(d) => salvar({ ...v, chamarEm: d, atualizadoEm: agoraIso() })}
              onEditar={() => setEditandoId(v.id)} />
          ),
        )}
      </ul>
    </main>
  );
}

function CartaoVenda({ v, hoje, recem, onStatus, onChamarEm, onEditar }: {
  v: Venda; hoje: string; recem: boolean;
  onStatus: (s: StatusVenda) => void; onChamarEm: (d: string) => void; onEditar: () => void;
}) {
  const etapa = STATUS_VENDA.indexOf(v.status);
  const whats = linkWhatsapp(v.contato);
  const atrasado = v.chamarEm !== "" && v.chamarEm < hoje && v.status !== "pago";
  return (
    <li className={`painel venda ${v.status === "pago" ? "paga" : ""}`}>
      <div className="venda-topo">
        <div>
          <h3>{v.cliente}</h3>
          <p>{v.oQue}{v.oQue && v.contato ? " · " : ""}{v.contato && <span className="contato">{v.contato}</span>}{!v.oQue && !v.contato && "Sem detalhes"}</p>
        </div>
        {v.status === "pago" && (
          <span className="selo-meta" role="img" aria-label="Carimbo: pago">
            <Carimbo giro={giroDe(v.id)} texto="Pago" data={v.pagoEm.slice(8, 10) + "·" + v.pagoEm.slice(5, 7)} cai={recem} />
          </span>
        )}
        <span className="numero">{reaisCurto(v.valor)}</span>
      </div>
      <div className="trilha" role="group" aria-label={`Status de ${v.cliente}`}>
        {STATUS_VENDA.map((s, i) => (
          <button key={s} className={i < etapa ? "passou" : ""} aria-pressed={v.status === s} aria-label={NOMES_STATUS[s]} onClick={() => onStatus(s)}>
            {NOMES_STATUS_CURTO[s]}
          </button>
        ))}
      </div>
      <div className="venda-baixo">
        <label className={`chamar-em ${atrasado ? "atrasado" : ""}`}>
          <span className="rotulo">{atrasado ? "Atrasado" : "Chamar em"}</span>
          <input type="date" value={v.chamarEm} onChange={(e) => onChamarEm(e.target.value)} aria-label={`Data para chamar ${v.cliente} de novo`} />
        </label>
        {whats && <a className="botao-icone" href={whats} target="_blank" rel="noreferrer" aria-label={`Chamar ${v.cliente} no WhatsApp`}><IconeWhats /></a>}
        <button className="botao-icone neutro" onClick={onEditar} aria-label={`Editar venda de ${v.cliente}`}><IconeLapis /></button>
      </div>
    </li>
  );
}

type ValoresVenda = Pick<Venda, "cliente" | "contato" | "oQue" | "valor" | "status" | "chamarEm">;

function FormVenda({ inicial, nomes, onSalvar, onCancelar, onApagar }: {
  inicial?: Venda; nomes: string[];
  onSalvar: (v: ValoresVenda) => void; onCancelar: () => void; onApagar?: () => void;
}) {
  const [cliente, setCliente] = useState(inicial?.cliente ?? "");
  const [contato, setContato] = useState(inicial?.contato ?? "");
  const [oQue, setOQue] = useState(inicial?.oQue ?? "");
  const [valor, setValor] = useState(inicial ? (inicial.valor / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "");
  const [status, setStatus] = useState<StatusVenda>(inicial?.status ?? "conversando");
  const [chamarEm, setChamarEm] = useState(inicial?.chamarEm ?? "");
  const [erro, setErro] = useState("");

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const centavos = valor.trim() === "" ? 0 : lerReais(valor);
    if (!cliente.trim()) return setErro("Escreva o nome do cliente.");
    if (centavos === null) return setErro("Valor inválido. Escreva assim: 1.500,00");
    if (status !== "conversando" && status !== "proposta" && centavos === 0) return setErro("Venda fechada precisa de um valor.");
    onSalvar({ cliente: cliente.trim().slice(0, 120), contato: contato.trim().slice(0, 120), oQue: oQue.trim().slice(0, 200), valor: centavos, status, chamarEm });
  }

  return (
    <form className="painel form" onSubmit={enviar}>
      <label><span className="rotulo">Cliente</span>
        <input className="entrada" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nome" maxLength={120} list="nomes-clientes" autoFocus={!inicial} />
        <datalist id="nomes-clientes">{nomes.map((n) => <option key={n} value={n} />)}</datalist>
      </label>
      <label><span className="rotulo">Contato</span>
        <input className="entrada" value={contato} onChange={(e) => setContato(e.target.value)} placeholder="WhatsApp, @ ou e-mail" maxLength={120} />
      </label>
      <label><span className="rotulo">O que vendi</span>
        <input className="entrada" value={oQue} onChange={(e) => setOQue(e.target.value)} placeholder="Ex.: Site para a padaria" maxLength={200} />
      </label>
      <div className="linha-form">
        <label><span className="rotulo">Valor (R$)</span>
          <input className="entrada" value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="1.500,00" />
        </label>
        <label><span className="rotulo">Chamar em</span>
          <input className="entrada" type="date" value={chamarEm} onChange={(e) => setChamarEm(e.target.value)} />
        </label>
      </div>
      <label><span className="rotulo">Status</span>
        <select className="entrada" value={status} onChange={(e) => setStatus(e.target.value as StatusVenda)}>
          {STATUS_VENDA.map((s) => <option key={s} value={s}>{NOMES_STATUS[s]}</option>)}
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
