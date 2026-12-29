import { useEffect, useMemo, useRef, useState } from "react";
import { repositorio } from "../dados";
import type { SerieTreino } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { SeletorMes } from "../componentes/SeletorMes";
import { dataPassaporte, deData, paraData, periodoMes, SIGLAS_SEMANA } from "../logica/datas";
import { diasTreinados, ErroHevy, evolucao, exercicios, lerHevy } from "../logica/hevy";

const kg = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`;

export function Treinos({ agora }: { agora: Date }) {
  const avisar = useAviso();
  const hoje = paraData(agora);
  const mesAtual = periodoMes(agora);
  const [series, setSeries] = useState<SerieTreino[] | null>(null);
  const [mes, setMes] = useState(mesAtual);
  const [exercicio, setExercicio] = useState("");
  const [importando, setImportando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);

  useEffect(() => { repositorio.listarSeries().then(setSeries); }, []);

  const lista = useMemo(() => exercicios(series ?? []), [series]);
  const treinados = useMemo(() => diasTreinados(series ?? []), [series]);
  const escolhido = lista.includes(exercicio) ? exercicio : lista[0] ?? "";
  const pontos = useMemo(() => evolucao(series ?? [], escolhido), [series, escolhido]);

  async function importar(f: File) {
    setImportando(true);
    try {
      const novas = lerHevy(await f.text());
      const r = await repositorio.importarSeries(novas);
      setSeries(await repositorio.listarSeries());
      avisar(r.novas === 0 ? "Nada novo: esses treinos já estavam aqui." : `${r.novas} séries novas importadas${r.atualizadas ? ` (${r.atualizadas} já estavam aqui)` : ""}.`);
    } catch (e) {
      avisar(e instanceof ErroHevy ? e.message : "Não consegui ler o arquivo. Nada foi importado.");
    } finally {
      setImportando(false);
      if (arquivo.current) arquivo.current.value = "";
    }
  }

  async function apagarTudo() {
    if (!confirm("Apagar todos os treinos importados? Você pode importar o arquivo do Hevy de novo depois.")) return;
    await repositorio.apagarTodasSeries();
    setSeries([]);
  }

  const noMes = [...treinados].filter((d) => d.startsWith(mes)).length;

  return (
    <main className="larga-media">
      <h1 className="titulo-tela">Treinos</h1>
      <input ref={arquivo} type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && importar(e.target.files[0])} aria-label="Arquivo CSV do Hevy" />

      {series && series.length === 0 ? (
        <div className="painel vazio-msg" style={{ marginTop: 18 }}>
          <p>Importe seus treinos do Hevy. No app do Hevy: Perfil › Configurações › Exportar dados › Exportar treinos. Depois escolha o arquivo .csv aqui.</p>
          <button className="botao principal-btn" disabled={importando} onClick={() => arquivo.current?.click()}>{importando ? "Importando…" : "Importar CSV do Hevy"}</button>
        </div>
      ) : series && (
        <div className="dinheiro-grade" style={{ marginTop: 18 }}>
          <div className="coluna">
            <SeletorMes mes={mes} atual={mesAtual} onMudar={setMes} />
            <Calendario mes={mes} hoje={hoje} treinados={treinados} />
            <p className="rotulo" style={{ textAlign: "center", margin: "6px 0 0" }}>{noMes} {noMes === 1 ? "dia treinado" : "dias treinados"} no mês</p>
            <button className="botao" style={{ marginTop: 14 }} disabled={importando} onClick={() => arquivo.current?.click()}>
              {importando ? "Importando…" : "Importar de novo (não duplica)"}
            </button>
          </div>

          <section className="coluna treino-evolucao" aria-labelledby="t-evolucao">
            <div className="cabeca" style={{ marginTop: 0 }}><h2 id="t-evolucao">Evolução da carga</h2></div>
            <label className="painel escolher-exercicio">
              <span className="rotulo">Exercício</span>
              <select className="entrada" value={escolhido} onChange={(e) => setExercicio(e.target.value)}>
                {lista.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
            {pontos.length === 0 ? (
              <div className="painel vazio-msg"><p>Este exercício não tem carga registrada (ex.: prancha ou corrida).</p></div>
            ) : (
              <GraficoCarga pontos={pontos} exercicio={escolhido} />
            )}
            <button className="texto-botao" style={{ justifySelf: "start" }} onClick={apagarTudo}>Apagar treinos importados</button>
          </section>
        </div>
      )}
    </main>
  );
}

function Calendario({ mes, hoje, treinados }: { mes: string; hoje: string; treinados: Set<string> }) {
  const primeiro = deData(`${mes}-01`);
  const diasNoMes = new Date(primeiro.getFullYear(), primeiro.getMonth() + 1, 0).getDate();
  const vazios = (primeiro.getDay() + 6) % 7; // semana começa na segunda
  const ordemSiglas = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="painel calendario">
      {ordemSiglas.map((d) => <span key={d} className="rotulo sigla-cal" aria-hidden="true">{SIGLAS_SEMANA[d].slice(0, 1)}</span>)}
      {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
      {Array.from({ length: diasNoMes }, (_, i) => {
        const data = `${mes}-${String(i + 1).padStart(2, "0")}`;
        const t = treinados.has(data);
        return (
          <span key={data} className={`dia-cal ${t ? "treinou" : ""} ${data === hoje ? "hoje" : ""}`}
            aria-label={`${dataPassaporte(data)}${t ? ": treinou" : ""}`} role="img">
            {i + 1}
          </span>
        );
      })}
    </div>
  );
}

/** Uma linha: a maior carga de cada dia. Toque num ponto para ver o valor. */
function GraficoCarga({ pontos, exercicio }: { pontos: Array<{ data: string; kg: number; reps: number | null }>; exercicio: string }) {
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => setSel(null), [exercicio]);
  const L = 320, A = 170, me = 40, md = 14, mt = 14, mb = 26;
  const min = Math.min(...pontos.map((p) => p.kg)), max = Math.max(...pontos.map((p) => p.kg));
  const folga = Math.max(2.5, (max - min) * 0.15);
  const y0 = Math.max(0, Math.floor((min - folga) / 2.5) * 2.5), y1 = Math.ceil((max + folga) / 2.5) * 2.5;
  const x = (i: number) => me + (pontos.length === 1 ? (L - me - md) / 2 : (i * (L - me - md)) / (pontos.length - 1));
  const y = (v: number) => mt + (1 - (v - y0) / (y1 - y0 || 1)) * (A - mt - mb);
  const linhas = [y0, (y0 + y1) / 2, y1];
  const melhor = pontos.reduce((a, b) => (b.kg > a.kg ? b : a));
  const i = sel ?? pontos.length - 1;
  const p = pontos[i];
  const primeiro = pontos[0], ultimo = pontos[pontos.length - 1];
  const dif = ultimo.kg - primeiro.kg;

  return (
    <div className="painel grafico">
      <div className="leitura-ponto" aria-live="polite">
        <span className="rotulo">{sel === null ? "Último treino" : "Treino"} · {dataPassaporte(p.data).slice(0, 5)}</span>
        <b>{kg(p.kg)}{p.reps ? <small> × {p.reps}</small> : null}</b>
      </div>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Carga máxima de ${exercicio} em ${pontos.length} treinos, de ${kg(primeiro.kg)} a ${kg(ultimo.kg)}. Melhor: ${kg(melhor.kg)}.`}
        onPointerLeave={() => setSel(null)}>
        {linhas.map((v) => (
          <g key={v}>
            <line className="grade-linha" x1={me} x2={L - md} y1={y(v)} y2={y(v)} />
            <text className="eixo" x={me - 6} y={y(v) + 4} textAnchor="end">{v.toLocaleString("pt-BR")}</text>
          </g>
        ))}
        <text className="eixo" x={me} y={A - 6}>{dataPassaporte(primeiro.data).slice(0, 5)}</text>
        {pontos.length > 1 && <text className="eixo" x={L - md} y={A - 6} textAnchor="end">{dataPassaporte(ultimo.data).slice(0, 5)}</text>}
        {sel !== null && <line className="mira" x1={x(i)} x2={x(i)} y1={mt} y2={A - mb} />}
        <polyline className="linha-carga" points={pontos.map((q, k) => `${x(k)},${y(q.kg)}`).join(" ")} />
        {pontos.map((q, k) => (
          <circle key={q.data} className={`ponto ${k === i ? "ativo" : ""}`} cx={x(k)} cy={y(q.kg)} r={k === i ? 5 : 4} />
        ))}
        {/* Áreas de toque maiores que os pontos */}
        {pontos.map((q, k) => {
          const w = pontos.length === 1 ? L - me - md : (L - me - md) / (pontos.length - 1);
          return <rect key={`t${q.data}`} x={x(k) - w / 2} y={0} width={w} height={A} fill="transparent"
            onPointerEnter={() => setSel(k)} onClick={() => setSel(k)} />;
        })}
      </svg>
      <div className="fatos">
        <div className="fato"><span className="rotulo">Melhor</span><b>{kg(melhor.kg)}</b></div>
        <div className="fato"><span className="rotulo">Treinos</span><b>{pontos.length}</b></div>
        <div className="fato"><span className="rotulo">Desde o 1º</span><b>{dif > 0 ? "+" : dif < 0 ? "−" : ""}{kg(Math.abs(dif))}</b></div>
      </div>
      <details className="tabela-carga">
        <summary>Ver como lista</summary>
        <table>
          <thead><tr><th scope="col">Data</th><th scope="col">Carga</th><th scope="col">Reps</th></tr></thead>
          <tbody>
            {[...pontos].reverse().map((q) => (
              <tr key={q.data}><td>{dataPassaporte(q.data)}</td><td>{kg(q.kg)}</td><td>{q.reps ?? "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
