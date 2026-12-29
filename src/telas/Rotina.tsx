import { useEffect, useState } from "react";
import { repositorio } from "../dados";
import type { DiaSemana, ItemRotina } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { IconeLapis } from "../componentes/Icones";
import { minutosDoDia, NOMES_SEMANA, SIGLAS_SEMANA } from "../logica/datas";
import { agoraIso, novoId } from "../logica/dia";

const RE_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function Rotina({ agora, diaInicial }: { agora: Date; diaInicial?: DiaSemana }) {
  const avisar = useAviso();
  const hoje = agora.getDay() as DiaSemana;
  const [ds, setDs] = useState<DiaSemana>(diaInicial ?? hoje);
  const [todos, setTodos] = useState<ItemRotina[] | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [copiarDe, setCopiarDe] = useState("");

  useEffect(() => { repositorio.listarRotina().then(setTodos); }, []);
  useEffect(() => { if (diaInicial !== undefined) setDs(diaInicial); }, [diaInicial]);

  const itens = (todos ?? []).filter((i) => i.diaSemana === ds).sort((a, b) => minutosDoDia(a.hora) - minutosDoDia(b.hora));

  async function salvar(item: ItemRotina) {
    setTodos((l) => [...(l ?? []).filter((i) => i.id !== item.id), item]);
    await repositorio.salvarItemRotina(item).catch(() => avisar("Não consegui guardar. Tente de novo."));
  }

  async function apagar(item: ItemRotina) {
    setTodos((l) => (l ?? []).filter((i) => i.id !== item.id));
    setEditandoId(null);
    await repositorio.apagarItemRotina(item.id);
    avisar(`"${item.titulo}" saiu da rotina.`);
  }

  async function copiar() {
    if (copiarDe === "") return;
    const origem = Number(copiarDe) as DiaSemana;
    const fonte = (todos ?? []).filter((i) => i.diaSemana === origem);
    if (itens.length > 0 && !confirm(`Trocar a rotina de ${NOMES_SEMANA[ds]} pela de ${NOMES_SEMANA[origem]}?`)) return;
    const novos = fonte.map((i) => ({ ...i, id: novoId(), diaSemana: ds, atualizadoEm: agoraIso() }));
    await repositorio.substituirRotinaDoDia(ds, novos);
    setTodos((l) => [...(l ?? []).filter((i) => i.diaSemana !== ds), ...novos]);
    setCopiarDe("");
    avisar(`Rotina de ${NOMES_SEMANA[origem]} copiada para ${NOMES_SEMANA[ds]}.`);
  }

  return (
    <main className="estreita">
      <h1 className="titulo-tela">Rotina</h1>
      <p className="sub-tela">Cada dia da semana tem a sua. O sábado começa livre.</p>

      <div className="dias-semana" role="group" aria-label="Dia da semana">
        {SIGLAS_SEMANA.map((s, i) => (
          <button key={s} aria-pressed={ds === i} className={i === hoje ? "hoje-dia" : ""} aria-label={`${NOMES_SEMANA[i]}${i === hoje ? " (hoje)" : ""}`}
            onClick={() => { setDs(i as DiaSemana); setEditandoId(null); }}>
            {s}
          </button>
        ))}
      </div>

      <div className="cabeca"><h2 style={{ textTransform: "capitalize" }}>{NOMES_SEMANA[ds]}</h2></div>

      {todos && (
        itens.length === 0 ? (
          <div className="painel vazio-msg"><p>Dia livre. Adicione um horário abaixo ou copie a rotina de outro dia.</p></div>
        ) : (
          <ul className="editor-rotina painel">
            {itens.map((it) => (
              <li key={it.id}>
                {editandoId === it.id ? (
                  <FormItem
                    inicial={it}
                    onSalvar={(v) => { salvar({ ...it, ...v, atualizadoEm: agoraIso() }); setEditandoId(null); }}
                    onCancelar={() => setEditandoId(null)}
                    onApagar={() => apagar(it)}
                  />
                ) : (
                  <button className="linha-rotina" onClick={() => setEditandoId(it.id)} aria-label={`${it.hora} ${it.titulo}. Tocar para editar`}>
                    <time>{it.hora}</time>
                    <span>{it.titulo}{it.detalhe && <small>{it.detalhe}</small>}</span>
                    <IconeLapis />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )
      )}

      <div className="cabeca"><h2>Adicionar horário</h2></div>
      <div className="painel">
        <FormItem
          key={`novo-${ds}-${itens.length}`}
          onSalvar={(v) => { salvar({ id: novoId(), diaSemana: ds, ...v, atualizadoEm: agoraIso() }); avisar("Horário adicionado."); }}
        />
      </div>

      <div className="painel copiar" style={{ marginTop: 12 }}>
        <label htmlFor="copiar" className="rotulo" style={{ width: "100%" }}>Copiar a rotina de outro dia</label>
        <select id="copiar" className="entrada" value={copiarDe} onChange={(e) => setCopiarDe(e.target.value)}>
          <option value="">Escolha o dia…</option>
          {NOMES_SEMANA.map((n, i) => i !== ds && <option key={n} value={i}>{n}</option>)}
        </select>
        <button className="botao" onClick={copiar} disabled={copiarDe === ""}>Copiar</button>
      </div>
    </main>
  );
}

type Valores = Pick<ItemRotina, "hora" | "titulo" | "detalhe">;

function FormItem({ inicial, onSalvar, onCancelar, onApagar }: {
  inicial?: Valores;
  onSalvar: (v: Valores) => void;
  onCancelar?: () => void;
  onApagar?: () => void;
}) {
  const [hora, setHora] = useState(inicial?.hora ?? "");
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [detalhe, setDetalhe] = useState(inicial?.detalhe ?? "");
  const [erro, setErro] = useState("");

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!RE_HORA.test(hora)) return setErro("Escolha o horário.");
    if (!titulo.trim()) return setErro("Escreva o que é para fazer.");
    onSalvar({ hora, titulo: titulo.trim().slice(0, 120), detalhe: detalhe.trim().slice(0, 200) });
  }

  return (
    <form className="form" onSubmit={enviar}>
      <div className="linha-form" style={{ gridTemplateColumns: "120px 1fr" }}>
        <label><span className="rotulo">Horário</span>
          <input className="entrada" type="time" value={hora} onChange={(e) => setHora(e.target.value)} required />
        </label>
        <label><span className="rotulo">O quê</span>
          <input className="entrada" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Treino" maxLength={120} />
        </label>
      </div>
      <label><span className="rotulo">Detalhe (opcional)</span>
        <input className="entrada" value={detalhe} onChange={(e) => setDetalhe(e.target.value)} placeholder="Ex.: Academia" maxLength={200} />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">{inicial ? "Guardar" : "Adicionar"}</button>
        {onCancelar && <button type="button" className="botao" onClick={onCancelar}>Cancelar</button>}
        {onApagar && <button type="button" className="botao perigo" onClick={onApagar}>Apagar</button>}
      </div>
    </form>
  );
}
