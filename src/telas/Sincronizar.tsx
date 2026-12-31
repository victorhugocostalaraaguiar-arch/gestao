import { useEffect, useState, useSyncExternalStore } from "react";
import { repositorio } from "../dados";
import { nomeArquivoBackup } from "../dados/backup";
import type { TodosOsDados } from "../dados/tipos";
import { useAviso } from "../componentes/Aviso";
import { baixarBackup } from "../logica/arquivo";
import { marcarBackup } from "../logica/preferencias";
import { apagarConfig, lerConfig, salvarConfig } from "../sincronia/config";
import { configValida, ErroSincronia } from "../sincronia/github";
import { sincronizador } from "../sincronia";
import type { AnalisePrimeira, Estado, EscolhaPrimeira } from "../sincronia/sincronizador";

export function useEstadoSincronia(): Estado {
  return useSyncExternalStore(sincronizador.assinar, sincronizador.estado);
}

const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function Sincronizar() {
  const estado = useEstadoSincronia();
  const [cfg, setCfg] = useState(lerConfig);
  const [jaSincronizou, setJaSincronizou] = useState<boolean | null>(null);
  useEffect(() => { repositorio.lerSincronia().then((s) => setJaSincronizou(!!s)); }, [estado]);

  async function desligar() {
    if (!confirm("Desligar a sincronização neste aparelho?\n\nO token é apagado deste aparelho. Os dados deste aparelho e os do GitHub continuam como estão.")) return;
    await sincronizador.desligar(apagarConfig);
    setCfg(null);
  }

  if (!cfg) return <FormConfig onPronto={(c) => { salvarConfig(c); setCfg(c); }} />;
  if (jaSincronizou === null) return null;
  if (!jaSincronizou) return <PrimeiraVez onDesligar={desligar} />;
  return <Ligada estado={estado} usuario={cfg.usuario} repositorio={cfg.repositorio} onDesligar={desligar} />;
}

function FormConfig({ onPronto }: { onPronto: (c: { usuario: string; repositorio: string; token: string }) => void }) {
  const [usuario, setUsuario] = useState("");
  const [repo, setRepo] = useState("gestao-dados");
  const [token, setToken] = useState("");
  const [erro, setErro] = useState("");
  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const c = { usuario: usuario.trim(), repositorio: repo.trim(), token: token.trim() };
    if (!configValida(c)) return setErro("Confira os três campos. O token começa com github_pat_ e é bem comprido.");
    setToken("");
    onPronto(c);
  }
  return (
    <form className="painel form" onSubmit={enviar} autoComplete="off">
      <p className="texto-2">Use um repositório <strong>privado</strong> do GitHub para levar os dados entre o iPhone e o computador. O token fica guardado só neste aparelho.</p>
      <label><span className="rotulo">Seu usuário do GitHub</span>
        <input className="entrada" value={usuario} onChange={(e) => setUsuario(e.target.value)} autoCapitalize="none" spellCheck={false} placeholder="usuario" />
      </label>
      <label><span className="rotulo">Repositório privado</span>
        <input className="entrada" value={repo} onChange={(e) => setRepo(e.target.value)} autoCapitalize="none" spellCheck={false} />
      </label>
      <label><span className="rotulo">Token</span>
        <input className="entrada" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="new-password" autoCapitalize="none" spellCheck={false} placeholder="github_pat_…" aria-label="Token do GitHub" />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes"><button type="submit" className="botao principal-btn largo">Conferir e continuar</button></div>
    </form>
  );
}

/** Primeira sincronização: confere o repositório, obriga a baixar o(s) backup(s) e só então sincroniza. */
function PrimeiraVez({ onDesligar }: { onDesligar: () => void }) {
  const avisar = useAviso();
  const [analise, setAnalise] = useState<AnalisePrimeira | null>(null);
  const [erro, setErro] = useState("");
  const [escolha, setEscolha] = useState<EscolhaPrimeira>("juntar");
  const [backupAqui, setBackupAqui] = useState(false);
  const [backupGithub, setBackupGithub] = useState(false);
  const [indo, setIndo] = useState(false);

  async function conferir() {
    setErro("");
    try { setAnalise(await sincronizador.analisarPrimeira()); }
    catch (e) { setErro(e instanceof ErroSincronia ? e.message : "Não consegui conferir o repositório. Tente de novo."); }
  }
  useEffect(() => { void conferir(); }, []);

  async function baixar(dados: TodosOsDados, nome: string, onOk: () => void) {
    setErro("");
    try {
      const r = await baixarBackup(dados, nome);
      if (r === "cancelado") return;
      onOk();
    } catch {
      setErro("Não consegui criar o backup. Tente de novo.");
    }
  }

  const precisaGithub = !!analise?.precisaEscolher && escolha === "deste";
  const podeIr = !!analise && backupAqui && (!precisaGithub || backupGithub);

  async function sincronizar() {
    setIndo(true);
    await sincronizador.primeira(analise!.precisaEscolher ? escolha : "juntar");
    setIndo(false);
    const e = sincronizador.estado();
    if (e.tipo === "ok") avisar("Sincronizado!");
    else if (e.tipo === "erro") setErro(e.mensagem);
    else if (e.tipo === "sem-internet") setErro("Sem internet. Conecte e tente de novo.");
  }

  return (
    <section className="painel bloco" aria-label="Primeira sincronização">
      {!analise && !erro && <p>Conferindo o repositório…</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      {erro && <div className="botoes"><button className="botao" onClick={conferir}>Tentar de novo</button></div>}

      {analise && (
        <>
          <p>
            O repositório é <strong>privado</strong>.{" "}
            {analise.remotoVazio ? "Ainda não há dados nele: os dados deste aparelho serão enviados."
              : analise.localVazio ? "Ele já tem dados de outro aparelho: eles serão trazidos para cá."
              : "Ele já tem dados de outro aparelho, e este aparelho também tem. Escolha o que fazer:"}
          </p>

          {analise.precisaEscolher && (
            <div className="escolhas" role="radiogroup" aria-label="O que fazer com os dados">
              {([
                ["juntar", "Juntar os dois (recomendado)", "Nada é apagado. Se o mesmo item for diferente, o app pergunta."],
                ["deste", "Ficar com os deste aparelho", "O que está no GitHub é trocado pelos dados daqui."],
                ["outro", "Ficar com os do outro aparelho", "Os dados daqui são trocados pelos do GitHub."],
              ] as const).map(([v, titulo, dica]) => (
                <button key={v} className="escolha" role="radio" aria-checked={escolha === v} onClick={() => { setEscolha(v); setBackupGithub(false); }}>
                  <b>{titulo}</b><small>{dica}</small>
                </button>
              ))}
            </div>
          )}

          <ol className="passos">
            <li className={backupAqui ? "feito" : ""}>
              <span>Baixe um backup deste aparelho antes de sincronizar.</span>
              <button className="botao" onClick={async () => baixar(await repositorio.lerTudo(), nomeArquivoBackup(), () => { marcarBackup(); setBackupAqui(true); })}>
                {backupAqui ? "Backup baixado ✓" : "Baixar backup deste aparelho"}
              </button>
            </li>
            {precisaGithub && (
              <li className={backupGithub ? "feito" : ""}>
                <span>Os dados do GitHub serão trocados. Baixe uma cópia deles antes.</span>
                <button className="botao" onClick={() => baixar(analise.remoto!, nomeArquivoBackup().replace("gestao-backup", "gestao-backup-github"), () => setBackupGithub(true))}>
                  {backupGithub ? "Cópia baixada ✓" : "Baixar cópia do GitHub"}
                </button>
              </li>
            )}
          </ol>

          <div className="botoes">
            <button className="botao principal-btn largo" disabled={!podeIr || indo} onClick={sincronizar}>{indo ? "Sincronizando…" : "Sincronizar"}</button>
          </div>
        </>
      )}
      <button className="texto-botao" onClick={onDesligar}>Cancelar e apagar o token deste aparelho</button>
    </section>
  );
}

function Ligada({ estado, usuario, repositorio: repo, onDesligar }: { estado: Estado; usuario: string; repositorio: string; onDesligar: () => void }) {
  const [ultima, setUltima] = useState<string | null>(null);
  useEffect(() => { repositorio.lerSincronia().then((s) => setUltima(s?.em ?? null)); }, [estado]);
  const texto =
    estado.tipo === "sincronizando" ? "Sincronizando…"
    : estado.tipo === "ok" ? `Sincronizado às ${hora(estado.em)}.`
    : estado.tipo === "sem-internet" ? "Sem internet. As mudanças ficam guardadas aqui e vão quando a conexão voltar."
    : estado.tipo === "conflitos" ? `${estado.conflitos.length === 1 ? "Um item mudou" : `${estado.conflitos.length} itens mudaram`} nos dois aparelhos. Escolha o que manter no aviso do topo.`
    : estado.tipo === "erro" ? estado.mensagem
    : "";
  return (
    <section className="painel bloco" aria-label="Sincronização">
      <p>Ligada com <strong>{usuario}/{repo}</strong> (privado).</p>
      <p role="status" className={estado.tipo === "erro" ? "erro" : ""}>{texto}</p>
      {ultima && estado.tipo !== "ok" && <p className="aviso-dados">Última sincronização: {new Date(ultima).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}.</p>}
      <div className="botoes">
        <button className="botao principal-btn largo" disabled={estado.tipo === "sincronizando"} onClick={() => void sincronizador.sincronizar()}>Sincronizar agora</button>
        <button className="botao largo" onClick={onDesligar}>Desligar neste aparelho</button>
      </div>
    </section>
  );
}
