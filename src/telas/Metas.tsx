import { useEffect, useState } from "react";
import { repositorio } from "../dados";
import type { Etapa, Meta, TipoMeta } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { Carimbo, giroDe } from "../componentes/Carimbo";
import { IconeCima, IconeBaixo, IconeDir, IconeEsq, IconeMais, IconeMenos, IconeVisto, IconeX } from "../componentes/Icones";
import { dataPassaporte, paraData } from "../logica/datas";
import { moverEtapa, proximaEtapa } from "../logica/semana";
import { nomePeriodo, periodoAno, periodoMes } from "../logica/datas";
import { agoraIso, metaConcluida, novoId, progressoMeta } from "../logica/dia";

function moverPeriodo(tipo: TipoMeta, periodo: string, passo: number): string {
  if (tipo === "ano") return String(Number(periodo) + passo);
  const [a, m] = periodo.split("-").map(Number);
  const d = new Date(a, m - 1 + passo, 1);
  return periodoMes(d);
}

export function Metas({ agora }: { agora: Date }) {
  const avisar = useAviso();
  const [tipo, setTipo] = useState<TipoMeta>("mes");
  const [periodo, setPeriodo] = useState(() => periodoMes(agora));
  const [metas, setMetas] = useState<Meta[] | null>(null);
  const [criando, setCriando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [recem, setRecem] = useState<string | null>(null);

  useEffect(() => { repositorio.listarMetas().then(setMetas); }, []);

  function trocarTipo(t: TipoMeta) {
    setTipo(t);
    setPeriodo(t === "mes" ? periodoMes(agora) : periodoAno(agora));
    setCriando(false);
    setEditandoId(null);
  }

  async function salvar(meta: Meta) {
    setMetas((lista) => [...(lista ?? []).filter((m) => m.id !== meta.id), meta]);
    await repositorio.salvarMeta(meta).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }

  async function apagar(meta: Meta) {
    if (!confirm(`Apagar a meta "${meta.titulo}"?`)) return;
    setMetas((lista) => (lista ?? []).filter((m) => m.id !== meta.id));
    setEditandoId(null);
    await repositorio.apagarMeta(meta.id);
    avisar("Meta apagada.");
  }

  function passo(meta: Meta, delta: number) {
    const atual = Math.max(0, Math.round((meta.atual + delta) * 100) / 100);
    const nova = { ...meta, atual, atualizadoEm: agoraIso() };
    salvar(nova);
    if (!metaConcluida(meta) && metaConcluida(nova)) {
      setRecem(meta.id);
      navigator.vibrate?.(12);
      avisar("Meta cumprida. Carimbado!");
    }
  }

  const doPeriodo = (metas ?? [])
    .filter((m) => m.tipo === tipo && m.periodo === periodo)
    .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm));
  const atualDoPeriodo = tipo === "mes" ? periodoMes(agora) : periodoAno(agora);

  return (
    <main className="estreita larga-media">
      <h1 className="titulo-tela">Metas</h1>
      <EtapasIntercambio hoje={paraData(agora)} />
      <div className="segmento" style={{ marginTop: 18 }} role="group" aria-label="Tipo de meta">
        <button aria-pressed={tipo === "mes"} onClick={() => trocarTipo("mes")}>Do mês</button>
        <button aria-pressed={tipo === "ano"} onClick={() => trocarTipo("ano")}>Do ano</button>
      </div>

      <div className="periodo">
        <button className="seta" aria-label="Período anterior" onClick={() => setPeriodo(moverPeriodo(tipo, periodo, -1))}><IconeEsq /></button>
        <h2>{nomePeriodo(periodo)}</h2>
        <button className="seta" aria-label="Próximo período" onClick={() => setPeriodo(moverPeriodo(tipo, periodo, 1))}><IconeDir /></button>
      </div>
      {periodo !== atualDoPeriodo && (
        <div style={{ textAlign: "center" }}>
          <button className="texto-botao" style={{ padding: 0 }} onClick={() => setPeriodo(atualDoPeriodo)}>Voltar para {tipo === "mes" ? "este mês" : "este ano"}</button>
        </div>
      )}

      {metas && doPeriodo.length === 0 && !criando && (
        <div className="painel vazio-msg" style={{ marginTop: 12 }}>
          <p>Nenhuma meta para {tipo === "mes" ? nomePeriodo(periodo) : periodo} ainda.</p>
          <button className="botao principal-btn" onClick={() => setCriando(true)}>Criar a primeira</button>
        </div>
      )}

      <ul className="lista-metas" style={{ marginTop: 12 }}>
        {doPeriodo.map((m) =>
          editandoId === m.id ? (
            <li key={m.id}>
              <FormMeta
                inicial={m}
                onCancelar={() => setEditandoId(null)}
                onApagar={() => apagar(m)}
                onSalvar={(v) => { salvar({ ...m, ...v, atualizadoEm: agoraIso() }); setEditandoId(null); }}
              />
            </li>
          ) : (
            <li key={m.id} className={`painel meta ${metaConcluida(m) ? "completa" : ""}`}>
              <div className="meta-topo">
                <button className="titulo-meta" onClick={() => setEditandoId(m.id)} aria-label={`${m.titulo}. Tocar para editar`}>{m.titulo}</button>
                {metaConcluida(m) && (
                  <span className="selo-meta" aria-label="Cumprida">
                    <Carimbo giro={giroDe(m.id)} data={m.tipo === "mes" ? nomePeriodo(m.periodo).slice(0, 3).toUpperCase() : m.periodo} cai={recem === m.id} />
                  </span>
                )}
              </div>
              <div className="barra" role="progressbar" aria-label={`Progresso de ${m.titulo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressoMeta(m)}>
                <span style={{ width: `${progressoMeta(m)}%` }} />
              </div>
              <div className="meta-baixo">
                <span className="valor">{formatar(m.atual)} de {formatar(m.alvo)}{m.unidade ? ` ${m.unidade}` : ""} · {progressoMeta(m)}%</span>
                <button className="passo" aria-label="Diminuir 1" onClick={() => passo(m, -1)} disabled={m.atual <= 0}><IconeMenos /></button>
                <button className="passo mais" aria-label="Aumentar 1" onClick={() => passo(m, 1)}><IconeMais /></button>
              </div>
            </li>
          ),
        )}
      </ul>

      {criando ? (
        <div style={{ marginTop: 12 }}>
          <FormMeta
            onCancelar={() => setCriando(false)}
            onSalvar={(v) => {
              const agoraTxt = agoraIso();
              salvar({ id: novoId(), tipo, periodo, ...v, criadaEm: agoraTxt, atualizadoEm: agoraTxt });
              setCriando(false);
              avisar("Meta criada.");
            }}
          />
        </div>
      ) : (
        doPeriodo.length > 0 && (
          <button className="botao largo" style={{ width: "100%", marginTop: 12 }} onClick={() => setCriando(true)}>+ Nova meta</button>
        )
      )}
    </main>
  );
}

const formatar = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

type Valores = Pick<Meta, "titulo" | "atual" | "alvo" | "unidade">;

function FormMeta({ inicial, onSalvar, onCancelar, onApagar }: {
  inicial?: Valores;
  onSalvar: (v: Valores) => void;
  onCancelar: () => void;
  onApagar?: () => void;
}) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [alvo, setAlvo] = useState(String(inicial?.alvo ?? ""));
  const [atual, setAtual] = useState(String(inicial?.atual ?? "0"));
  const [unidade, setUnidade] = useState(inicial?.unidade ?? "");
  const [erro, setErro] = useState("");

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const nAlvo = Number(alvo.replace(",", "."));
    const nAtual = Number(atual.replace(",", ".") || "0");
    if (!titulo.trim()) return setErro("Dê um nome para a meta.");
    if (!Number.isFinite(nAlvo) || nAlvo <= 0) return setErro("O alvo precisa ser um número maior que zero. Ex.: 12");
    if (!Number.isFinite(nAtual) || nAtual < 0) return setErro("O progresso atual precisa ser zero ou mais.");
    onSalvar({ titulo: titulo.trim().slice(0, 200), alvo: nAlvo, atual: nAtual, unidade: unidade.trim().slice(0, 30) });
  }

  return (
    <form className="painel form" onSubmit={enviar}>
      <label><span className="rotulo">Meta</span>
        <input className="entrada" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Ler 2 livros" maxLength={200} autoFocus />
      </label>
      <div className="linha-form">
        <label><span className="rotulo">Alvo</span>
          <input className="entrada" value={alvo} onChange={(e) => setAlvo(e.target.value)} inputMode="decimal" placeholder="Ex.: 2" />
        </label>
        <label><span className="rotulo">Unidade</span>
          <input className="entrada" value={unidade} onChange={(e) => setUnidade(e.target.value)} placeholder="livros" maxLength={30} />
        </label>
      </div>
      {inicial && (
        <label><span className="rotulo">Progresso atual</span>
          <input className="entrada" value={atual} onChange={(e) => setAtual(e.target.value)} inputMode="decimal" />
        </label>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar</button>
        <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>
        {onApagar && <button type="button" className="botao perigo" onClick={onApagar}>Apagar</button>}
      </div>
    </form>
  );
}

/** Checklist do intercâmbio. O primeiro item não marcado é o próximo passo. */
function EtapasIntercambio({ hoje }: { hoje: string }) {
  const avisar = useAviso();
  const [etapas, setEtapas] = useState<Etapa[] | null>(null);
  const [nova, setNova] = useState("");
  const [editando, setEditando] = useState(false);
  const [recem, setRecem] = useState<string | null>(null);
  useEffect(() => { repositorio.listarEtapas().then(setEtapas); }, []);
  if (!etapas) return null;

  const ordenadas = [...etapas].sort((a, b) => a.ordem - b.ordem);
  const proxima = proximaEtapa(etapas);
  const feitas = etapas.filter((e) => e.feita).length;

  function trocar(lista: Etapa[]) {
    setEtapas((x) => [...(x ?? []).filter((e) => !lista.some((l) => l.id === e.id)), ...lista]);
    repositorio.salvarEtapas(lista).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }
  function alternar(e: Etapa) {
    const nova = { ...e, feita: !e.feita, feitaEm: e.feita ? "" : hoje, atualizadoEm: agoraIso() };
    trocar([nova]);
    if (nova.feita) { setRecem(e.id); navigator.vibrate?.(12); }
  }
  function criar(ev: React.FormEvent) {
    ev.preventDefault();
    const titulo = nova.trim().slice(0, 200);
    if (!titulo) return;
    const ordem = Math.max(0, ...etapas!.map((e) => e.ordem)) + 1;
    trocar([{ id: novoId(), titulo, feita: false, feitaEm: "", ordem, atualizadoEm: agoraIso() }]);
    setNova("");
  }
  async function apagar(e: Etapa) {
    if (!confirm(`Apagar a etapa "${e.titulo}"?`)) return;
    setEtapas((x) => (x ?? []).filter((y) => y.id !== e.id));
    await repositorio.apagarEtapa(e.id);
  }

  return (
    <section className="etapas-sec" aria-labelledby="t-etapas">
      <div className="cabeca">
        <h2 id="t-etapas">Etapas do intercâmbio</h2>
        {etapas.length > 0 && <button className="texto-botao" onClick={() => setEditando(!editando)}>{editando ? "Pronto" : "Organizar"}</button>}
      </div>
      {proxima && !editando && (
        <button className="painel proximo" onClick={() => alternar(proxima)} aria-label={`Próximo passo: ${proxima.titulo}. Tocar para marcar como feito`}>
          <span className="rotulo">Próximo passo · {feitas} de {etapas.length} feitas</span>
          <b>{proxima.titulo}</b>
          <span className="bola" aria-hidden="true"><IconeVisto /></span>
        </button>
      )}
      {etapas.length > 0 && !proxima && <div className="painel vazio-msg"><p>Todas as etapas feitas. Boa viagem!</p></div>}
      <ul className="painel etapas">
        {ordenadas.map((e, i) => (
          <li key={e.id} className={`etapa ${e.feita ? "feito" : ""} ${proxima?.id === e.id ? "atual" : ""}`}>
            {editando ? (
              <>
                <span className="titulo-etapa">{e.titulo}</span>
                <button className="botao-icone neutro" aria-label={`Subir ${e.titulo}`} disabled={i === 0} onClick={() => trocar(moverEtapa(etapas, e.id, -1, agoraIso()))}><IconeCima /></button>
                <button className="botao-icone neutro" aria-label={`Descer ${e.titulo}`} disabled={i === ordenadas.length - 1} onClick={() => trocar(moverEtapa(etapas, e.id, 1, agoraIso()))}><IconeBaixo /></button>
                <button className="botao-icone neutro" aria-label={`Apagar ${e.titulo}`} onClick={() => apagar(e)}><IconeX /></button>
              </>
            ) : (
              <button className="marcar-etapa" aria-pressed={e.feita} onClick={() => alternar(e)}>
                <span className="bola" aria-hidden="true"><IconeVisto /></span>
                <span className="titulo-etapa">{e.titulo}</span>
                {e.feita && e.feitaEm && (
                  <span className="mini-carimbo" aria-hidden="true">
                    <Carimbo giro={giroDe(e.id)} texto="" data={dataPassaporte(e.feitaEm).slice(0, 5)} cai={recem === e.id} />
                  </span>
                )}
              </button>
            )}
          </li>
        ))}
        <li>
          <form className="nova-etapa" onSubmit={criar}>
            <input className="entrada" value={nova} onChange={(e) => setNova(e.target.value)} maxLength={200}
              placeholder={etapas.length ? "Nova etapa" : "Primeira etapa. Ex.: Tirar o passaporte"} aria-label="Nova etapa do intercâmbio" />
            <button type="submit" className="botao" disabled={!nova.trim()}>Adicionar</button>
          </form>
        </li>
      </ul>
    </section>
  );
}
