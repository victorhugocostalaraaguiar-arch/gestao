import { useEffect, useState } from "react";
import { repositorio } from "../dados";
import type { DietaDia, Refeicao } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { IconeVisto } from "../componentes/Icones";
import { minutosDoDia, paraData } from "../logica/datas";
import { agoraIso, novoId } from "../logica/dia";
import { alternarRefeicao, progressoDieta } from "../logica/dieta";
import { calendarioDieta } from "../logica/calendario";

/** iPhone e iPad (o iPad novo se apresenta como Mac com toque). */
function ehIos() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Plano alimentar por refeição. Só marcar o que fez: sem calorias, sem peso. */
export function Dieta({ agora }: { agora: Date }) {
  const avisar = useAviso();
  const hoje = paraData(agora);
  const [plano, setPlano] = useState<Refeicao[] | null>(null);
  const [dia, setDia] = useState<DietaDia | null>(null);
  const [editando, setEditando] = useState(false);
  const [formId, setFormId] = useState<string | "nova" | null>(null);

  useEffect(() => {
    Promise.all([repositorio.listarRefeicoes(), repositorio.lerDietaDia(hoje)]).then(([p, d]) => { setPlano(p); setDia(d); });
  }, [hoje]);

  if (!plano || !dia) return <main aria-busy="true" />;

  const ordenado = [...plano].sort((a, b) => a.hora.localeCompare(b.hora));
  const prog = progressoDieta(plano, dia);
  const minutos = agora.getHours() * 60 + agora.getMinutes();
  const proxima = ordenado.find((r) => !dia.feitas.includes(r.id) && minutosDoDia(r.hora) >= minutos - 60);

  function marcar(r: Refeicao) {
    const novo = alternarRefeicao(dia!, r.id, agoraIso());
    setDia(novo);
    if (novo.feitas.includes(r.id)) navigator.vibrate?.(12);
    repositorio.salvarDietaDia(novo).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }
  function criarLembretes() {
    const arquivo = new File([calendarioDieta(plano!, agora)], "lembretes-refeicoes.ics", { type: "text/calendar" });
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement("a");
    a.href = url;
    // No iPhone, abrir o arquivo mostra a tela do Calendário com "Adicionar tudo". No computador, ele é baixado.
    if (!ehIos()) a.download = arquivo.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    avisar(ehIos() ? "Toque em \"Adicionar tudo\" no Calendário." : "Arquivo baixado. Abra ele para adicionar ao calendário.");
  }
  async function salvarRefeicao(r: Refeicao) {
    setPlano((x) => [...(x ?? []).filter((y) => y.id !== r.id), r]);
    setFormId(null);
    await repositorio.salvarRefeicao(r);
  }
  async function apagar(r: Refeicao) {
    if (!confirm(`Tirar "${r.nome}" do plano?`)) return;
    setPlano((x) => (x ?? []).filter((y) => y.id !== r.id));
    setFormId(null);
    await repositorio.apagarRefeicao(r.id);
  }

  return (
    <main className="estreita">
      <h1 className="titulo-tela">Dieta</h1>
      <div className="cabeca">
        <h2>{plano.length ? `Hoje · ${prog.feitos} de ${prog.total}` : "Plano alimentar"}</h2>
        {plano.length > 0 && <button className="texto-botao" onClick={() => { setEditando(!editando); setFormId(null); }}>{editando ? "Pronto" : "Editar plano"}</button>}
      </div>

      {plano.length > 0 && !editando && (
        <div className="barra" role="progressbar" aria-label="Refeições feitas hoje" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={prog.total ? Math.round((prog.feitos / prog.total) * 100) : 0} style={{ margin: "4px 6px 14px" }}>
          <span style={{ width: `${prog.total ? (prog.feitos / prog.total) * 100 : 0}%` }} />
        </div>
      )}

      {plano.length === 0 && formId === null && (
        <div className="painel vazio-msg">
          <p>Monte seu plano por refeição: horário, nome e o que comer. Depois é só marcar o que fez no dia.</p>
          <button className="botao principal-btn" onClick={() => { setEditando(true); setFormId("nova"); }}>Adicionar a primeira refeição</button>
        </div>
      )}

      {plano.length > 0 && (
        <ul className="painel lista-simples refeicoes">
          {ordenado.map((r) => {
            const feita = dia.feitas.includes(r.id);
            if (editando && formId === r.id) {
              return <li key={r.id} style={{ padding: 6 }}><FormRefeicao inicial={r} onCancelar={() => setFormId(null)} onApagar={() => apagar(r)} onSalvar={(v) => salvarRefeicao({ ...r, ...v, atualizadoEm: agoraIso() })} /></li>;
            }
            return (
              <li key={r.id}>
                <button className={`refeicao ${feita ? "feito" : ""} ${!editando && proxima?.id === r.id ? "atual" : ""}`}
                  aria-pressed={editando ? undefined : feita}
                  aria-label={editando ? `Editar ${r.nome}` : undefined}
                  onClick={() => (editando ? setFormId(r.id) : marcar(r))}>
                  <time>{r.hora}</time>
                  <span><b>{r.nome}</b>{r.itens && <small>{r.itens}</small>}</span>
                  {editando ? <span className="texto-botao" aria-hidden="true">Editar</span> : <span className="bola" aria-hidden="true"><IconeVisto /></span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {editando && (formId === "nova" ? (
        <div style={{ marginTop: 12 }}>
          <FormRefeicao onCancelar={() => { setFormId(null); if (!plano.length) setEditando(false); }}
            onSalvar={(v) => salvarRefeicao({ id: novoId(), ...v, atualizadoEm: agoraIso() })} />
        </div>
      ) : (
        <button className="botao largo" style={{ width: "100%", marginTop: 12 }} onClick={() => setFormId("nova")}>+ Refeição</button>
      ))}

      {plano.length > 0 && !editando && (
        <section className="painel lembretes" aria-labelledby="t-lembretes" style={{ marginTop: 14 }}>
          <h2 id="t-lembretes">Lembretes no celular</h2>
          <p className="dica">Cria um alerta na hora de cada refeição, todo dia, no Calendário. Se mudar o plano, apague os lembretes antigos no Calendário antes de criar de novo.</p>
          <button className="botao principal-btn" onClick={criarLembretes}>Criar lembretes</button>
        </section>
      )}
    </main>
  );
}

type ValoresRefeicao = Pick<Refeicao, "hora" | "nome" | "itens">;

function FormRefeicao({ inicial, onSalvar, onCancelar, onApagar }: {
  inicial?: Refeicao; onSalvar: (v: ValoresRefeicao) => void; onCancelar: () => void; onApagar?: () => void;
}) {
  const [hora, setHora] = useState(inicial?.hora ?? "");
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [itens, setItens] = useState(inicial?.itens ?? "");
  const [erro, setErro] = useState("");
  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return setErro("Escolha o horário.");
    if (!nome.trim()) return setErro("Dê um nome à refeição. Ex.: Café da manhã");
    onSalvar({ hora, nome: nome.trim().slice(0, 120), itens: itens.trim().slice(0, 1000) });
  }
  return (
    <form className="painel form" onSubmit={enviar}>
      <div className="linha-form">
        <label><span className="rotulo">Horário</span>
          <input className="entrada" type="time" value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Horário da refeição" />
        </label>
        <label><span className="rotulo">Refeição</span>
          <input className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Café da manhã" maxLength={120} autoFocus />
        </label>
      </div>
      <label><span className="rotulo">O que comer</span>
        <textarea className="entrada" value={itens} onChange={(e) => setItens(e.target.value)} placeholder="Ex.: ovos, pão integral e fruta" maxLength={1000} rows={2} />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar</button>
        <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>
        {onApagar && <button type="button" className="botao perigo" onClick={onApagar}>Tirar</button>}
      </div>
    </form>
  );
}
