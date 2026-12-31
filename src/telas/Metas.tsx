import { useEffect, useState } from "react";
import { repositorio } from "../dados";
import { FONTES_META, type DepositoFixo, type Etapa, type FonteMeta, type Meta, type TipoMeta } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { Carimbo, giroDe } from "../componentes/Carimbo";
import { IconeCima, IconeBaixo, IconeDir, IconeEsq, IconeMais, IconeMenos, IconeVisto, IconeX } from "../componentes/Icones";
import { dataPassaporte, paraData } from "../logica/datas";
import { moverEtapa, proximaEtapa } from "../logica/semana";
import { nomePeriodo, periodoAno, periodoMes } from "../logica/datas";
import { agoraIso, metaConcluida, novoId, progressoMeta } from "../logica/dia";
import { lerReais, reais } from "../logica/dinheiro";
import {
  diasDeTreino, fonteDe, FONTES_VAZIAS, lerFontes, noPeriodo, NOME_FONTE, RESUMO_FONTE, ritmoDaMeta, UNIDADE_FONTE, valorDaMeta,
  type FontesDasMetas, type Ritmo,
} from "../logica/metas";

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

  const [fontes, setFontes] = useState<FontesDasMetas>(FONTES_VAZIAS);
  useEffect(() => { repositorio.listarMetas().then(setMetas); lerFontes(repositorio).then(setFontes); }, []);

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
                depositos={fontes.depositosFixos}
                onCancelar={() => setEditandoId(null)}
                onApagar={() => apagar(m)}
                onSalvar={(v) => { salvar({ ...m, ...v, atualizadoEm: agoraIso() }); setEditandoId(null); }}
              />
            </li>
          ) : (
            <ItemMeta key={m.id} meta={m} fontes={fontes} hoje={agora} recem={recem === m.id}
              onEditar={() => setEditandoId(m.id)} onPasso={(d) => passo(m, d)} onSalvar={salvar} />
          ),
        )}
      </ul>

      {criando ? (
        <div style={{ marginTop: 12 }}>
          <FormMeta
            depositos={fontes.depositosFixos}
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

/** Número da meta com a unidade certa (R$ nas metas de dinheiro). */
function comUnidade(m: Meta, n: number): string {
  if (fonteDe(m) === "vendasValor") return reais(Math.round(n * 100));
  return `${formatar(n)}${m.unidade ? ` ${m.unidade}` : ""}`;
}

function textoRitmo(m: Meta, r: Ritmo): string {
  switch (r.tipo) {
    case "futuro": return "Ainda não começou";
    case "batida": return "Batida";
    case "nao-batida": return `Não batida · faltou ${comUnidade(m, r.faltou)}`;
    case "no-ritmo": return "No ritmo";
    case "adiantado": return `Adiantado · ${comUnidade(m, r.por)} à frente`;
    case "atrasado": return `Atrasado · faltam ${comUnidade(m, r.por)} para o ritmo`;
  }
}

function ItemMeta({ meta: m, fontes, hoje, recem, onEditar, onPasso, onSalvar }: {
  meta: Meta; fontes: FontesDasMetas; hoje: Date; recem: boolean;
  onEditar: () => void; onPasso: (delta: number) => void; onSalvar: (m: Meta) => void;
}) {
  const valor = valorDaMeta(m, fontes);
  const vm = { atual: valor, alvo: m.alvo };
  const feita = metaConcluida(vm);
  const ritmo = ritmoDaMeta(m, valor, hoje);
  const fonte = fonteDe(m);
  const deposito = fonte === "deposito" ? fontes.depositosFixos.find((d) => d.id === m.depositoId) : undefined;
  return (
    <li className={`painel meta ${feita ? "completa" : ""}`}>
      <div className="meta-topo">
        <button className="titulo-meta" onClick={onEditar} aria-label={`${m.titulo}. Tocar para editar`}>{m.titulo}</button>
        {feita && (
          <span className="selo-meta" aria-label="Cumprida">
            <Carimbo giro={giroDe(m.id)} data={m.tipo === "mes" ? nomePeriodo(m.periodo).slice(0, 3).toUpperCase() : m.periodo} cai={recem} />
          </span>
        )}
      </div>
      <div className="barra" role="progressbar" aria-label={`Progresso de ${m.titulo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressoMeta(vm)}>
        <span style={{ width: `${progressoMeta(vm)}%` }} />
      </div>
      <div className="meta-baixo">
        <span className="valor">{fonte === "vendasValor" ? reais(Math.round(valor * 100)) : formatar(valor)} de {comUnidade(m, m.alvo)} · {progressoMeta(vm)}%</span>
        {fonte === "manual" && (
          <>
            <button className="passo" aria-label="Diminuir 1" onClick={() => onPasso(-1)} disabled={m.atual <= 0}><IconeMenos /></button>
            <button className="passo mais" aria-label="Aumentar 1" onClick={() => onPasso(1)}><IconeMais /></button>
          </>
        )}
      </div>
      <div className="meta-info">
        <span className={`ritmo ${ritmo.tipo}`}>{textoRitmo(m, ritmo)}</span>
        {fonte !== "manual" && (
          <span className="fonte-meta">
            Conta sozinha: {fonte === "deposito" ? `depósito ${deposito ? `"${deposito.nome}"` : "apagado"}` : RESUMO_FONTE[fonte]}
          </span>
        )}
      </div>
      {fonte === "treinos" && <DiasExtras meta={m} fontes={fontes} hoje={hoje} onSalvar={onSalvar} />}
    </li>
  );
}

/** Treinos que não estão no Hevy (ex.: corrida): um dia só conta uma vez. */
function DiasExtras({ meta: m, fontes, hoje, onSalvar }: { meta: Meta; fontes: FontesDasMetas; hoje: Date; onSalvar: (m: Meta) => void }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const primeiro = m.tipo === "ano" ? `${m.periodo}-01-01` : `${m.periodo}-01`;
  const ultimo = m.tipo === "ano" ? `${m.periodo}-12-31` : paraData(new Date(Number(m.periodo.slice(0, 4)), Number(m.periodo.slice(5, 7)), 0));
  const hojeTxt = paraData(hoje);
  const [data, setData] = useState(hojeTxt < primeiro ? primeiro : hojeTxt > ultimo ? ultimo : hojeTxt);
  const extras = (m.diasExtras ?? []).filter((d) => noPeriodo(d, m)).sort();
  const doHevy = new Set(diasDeTreino({ ...m, diasExtras: [] }, fontes.series));

  function somar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (!data || !noPeriodo(data, m)) return setErro(`Escolha um dia de ${m.tipo === "ano" ? m.periodo : nomePeriodo(m.periodo)}.`);
    if (extras.includes(data)) return setErro("Esse dia já está somado.");
    if (doHevy.has(data)) return setErro("Esse dia já tem treino no Hevy e já conta.");
    onSalvar({ ...m, diasExtras: [...(m.diasExtras ?? []), data].sort(), atualizadoEm: agoraIso() });
    setAberto(false);
  }
  function tirar(d: string) {
    onSalvar({ ...m, diasExtras: (m.diasExtras ?? []).filter((x) => x !== d), atualizadoEm: agoraIso() });
  }

  return (
    <div className="dias-extras">
      {extras.length > 0 && (
        <ul aria-label="Dias fora do Hevy">
          {extras.map((d) => (
            <li key={d}>
              {dataPassaporte(d).slice(0, 5)}
              <button aria-label={`Tirar o dia ${dataPassaporte(d)}`} onClick={() => tirar(d)}><IconeX /></button>
            </li>
          ))}
        </ul>
      )}
      {aberto ? (
        <form className="somar-dia" onSubmit={somar}>
          <input className="entrada" type="date" value={data} min={primeiro} max={ultimo} onChange={(e) => setData(e.target.value)} aria-label="Dia do treino" />
          <button type="submit" className="botao principal-btn">Somar</button>
          <button type="button" className="botao" onClick={() => { setAberto(false); setErro(""); }}>Cancelar</button>
        </form>
      ) : (
        <button className="texto-botao" onClick={() => setAberto(true)}>+ Dia fora do Hevy</button>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  );
}

type Valores = Pick<Meta, "titulo" | "atual" | "alvo" | "unidade" | "fonte"> & { depositoId?: string };

function FormMeta({ inicial, depositos, onSalvar, onCancelar, onApagar }: {
  inicial?: Meta;
  depositos: DepositoFixo[];
  onSalvar: (v: Valores) => void;
  onCancelar: () => void;
  onApagar?: () => void;
}) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [fonte, setFonte] = useState<FonteMeta>(inicial ? fonteDe(inicial) : "manual");
  const [depositoId, setDepositoId] = useState(inicial?.depositoId ?? depositos[0]?.id ?? "");
  const [alvo, setAlvo] = useState(() => {
    if (!inicial) return "";
    return fonteDe(inicial) === "vendasValor" ? formatar(inicial.alvo) : String(inicial.alvo);
  });
  const [atual, setAtual] = useState(String(inicial?.atual ?? "0"));
  const [unidade, setUnidade] = useState(inicial?.unidade ?? "");
  const [erro, setErro] = useState("");

  function trocarFonte(f: FonteMeta) {
    // Mantém a unidade que a pessoa escreveu; troca só se estiver vazia ou for a sugerida por outra fonte.
    if (UNIDADE_FONTE[f] && (!unidade || Object.values(UNIDADE_FONTE).includes(unidade))) setUnidade(UNIDADE_FONTE[f]);
    if (f === "vendasValor" && alvo) setAlvo(alvo.replace(".", ","));
    setFonte(f);
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const centavos = fonte === "vendasValor" ? lerReais(alvo) : null;
    const nAlvo = fonte === "vendasValor" ? (centavos ?? NaN) / 100 : Number(alvo.replace(",", "."));
    const nAtual = Number(atual.replace(",", ".") || "0");
    if (!titulo.trim()) return setErro("Dê um nome para a meta.");
    if (!Number.isFinite(nAlvo) || nAlvo <= 0) return setErro(fonte === "vendasValor" ? "Escreva o alvo em reais. Ex.: 5.000" : "O alvo precisa ser um número maior que zero. Ex.: 12");
    if (!Number.isFinite(nAtual) || nAtual < 0) return setErro("O progresso atual precisa ser zero ou mais.");
    if (fonte === "deposito" && !depositoId) {
      return setErro("Escolha qual depósito fixo conta.");
    }
    const v: Valores = {
      titulo: titulo.trim().slice(0, 200), alvo: nAlvo, atual: nAtual,
      unidade: fonte === "vendasValor" ? "" : unidade.trim().slice(0, 30), fonte,
    };
    if (fonte === "deposito") v.depositoId = depositoId;
    onSalvar(v);
  }

  return (
    <form className="painel form" onSubmit={enviar}>
      <label><span className="rotulo">Meta</span>
        <input className="entrada" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Ler 2 livros" maxLength={200} autoFocus />
      </label>
      <label><span className="rotulo">De onde vem o número</span>
        <select className="entrada" value={fonte} onChange={(e) => trocarFonte(e.target.value as FonteMeta)}>
          {FONTES_META.map((f) => <option key={f} value={f}>{NOME_FONTE[f]}</option>)}
        </select>
      </label>
      {fonte === "deposito" && (
        depositos.length > 0 ? (
          <label><span className="rotulo">Qual depósito fixo conta</span>
            <select className="entrada" value={depositoId} onChange={(e) => setDepositoId(e.target.value)}>
              {depositos.map((d) => <option key={d.id} value={d.id}>{d.nome}{d.ativo ? "" : " (pausado)"}</option>)}
            </select>
          </label>
        ) : (
          <p className="aviso-dados">Você ainda não tem depósito fixo. Crie um em Dinheiro, na poupança Sonhos.</p>
        )
      )}
      {fonte !== "manual" && (
        <p className="aviso-dados">
          {fonte === "deposito"
            ? "Conta um mês quando esse depósito entrou. Os outros depósitos e a parte das vendas não contam."
            : fonte === "treinos"
              ? "Conta os dias com treino no Hevy. Dá para somar na mão os dias fora do Hevy, como uma corrida."
              : "Conta sozinha, só o que for deste período."}
        </p>
      )}
      <div className="linha-form">
        <label><span className="rotulo">{fonte === "vendasValor" ? "Alvo (R$)" : "Alvo"}</span>
          <input className="entrada" value={alvo} onChange={(e) => setAlvo(e.target.value)} inputMode="decimal" placeholder={fonte === "vendasValor" ? "Ex.: 5.000" : "Ex.: 2"} />
        </label>
        {fonte !== "vendasValor" && (
          <label><span className="rotulo">Unidade</span>
            <input className="entrada" value={unidade} onChange={(e) => setUnidade(e.target.value)} placeholder="livros" maxLength={30} />
          </label>
        )}
      </div>
      {inicial && fonte === "manual" && (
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
