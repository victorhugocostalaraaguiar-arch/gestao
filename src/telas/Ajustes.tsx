import { useEffect, useRef, useState } from "react";
import { repositorio } from "../dados";
import { criarBackup, ErroBackup, lerBackup, nomeArquivoBackup } from "../dados/backup";
import { useAviso } from "../componentes/Aviso";
import { dataPassaporte, diasDesde, paraData } from "../logica/datas";
import { entregarArquivo } from "../logica/arquivo";
import { Sincronizar } from "./Sincronizar";
import { apagarViagem, lerViagem, salvarViagem, viagemValida, type Viagem } from "../logica/viagem";
import { lerUltimoBackup, marcarBackup, type Tema } from "../logica/preferencias";

export function Ajustes({ agora, tema, onTema, onDadosTrocados }: {
  agora: Date;
  tema: Tema;
  onTema: (t: Tema) => void;
  onDadosTrocados: () => void;
}) {
  const avisar = useAviso();
  const arquivo = useRef<HTMLInputElement>(null);
  const [ultimo, setUltimo] = useState(lerUltimoBackup);
  const [persistente, setPersistente] = useState<boolean | null>(null);
  const [erro, setErro] = useState("");
  /** Importar troca os dados deste aparelho: antes, a pessoa baixa um backup do que está aqui. */
  const [preparandoImportar, setPreparandoImportar] = useState(false);
  const [backupAntesDeImportar, setBackupAntesDeImportar] = useState(false);

  useEffect(() => { navigator.storage?.persisted?.().then(setPersistente); }, []);

  async function exportar(): Promise<boolean> {
    setErro("");
    try {
      const texto = JSON.stringify(criarBackup(await repositorio.lerTudo()), null, 2);
      const file = new File([texto], nomeArquivoBackup(), { type: "application/json" });
      // No iPhone abre o menu de compartilhar (salvar em Arquivos / iCloud Drive); no computador, baixa.
      const r = await entregarArquivo(file, "Backup do Gestão");
      if (r === "cancelado") return false;
      marcarBackup();
      setUltimo(lerUltimoBackup());
      avisar(r === "baixado" ? "Backup baixado. Ele está na pasta Downloads." : "Backup salvo.");
      return true;
    } catch {
      setErro("Não consegui criar o backup. Tente de novo.");
      return false;
    }
  }

  async function importar(f: File | undefined) {
    setErro("");
    if (!f) return;
    try {
      const backup = lerBackup(await f.text());
      const d = backup.dados;
      const quando = backup.exportadoEm ? ` de ${dataPassaporte(paraData(new Date(backup.exportadoEm)))}` : "";
      const ok = confirm(
        `Importar o backup${quando}?\n\nTem ${d.dias.length} dias, ${d.metas.length} metas, ${d.rotina.length} horários de rotina, ${d.anotacoes.length} anotações, ${d.vendas.length} vendas, ${d.lancamentos.length} entradas e gastos, ${d.livros.length} livros, ${d.series.length} séries de treino e ${d.refeicoes.length} refeições.\n\nTudo que está neste aparelho agora será substituído.`,
      );
      if (!ok) return;
      await repositorio.substituirTudo(d);
      setPreparandoImportar(false);
      setBackupAntesDeImportar(false);
      onDadosTrocados();
      avisar("Backup importado.");
    } catch (e) {
      setErro(e instanceof ErroBackup ? e.message : "Não consegui ler este arquivo. Nada foi alterado.");
    } finally {
      if (arquivo.current) arquivo.current.value = "";
    }
  }

  const dias = diasDesde(ultimo, agora);

  return (
    <main className="estreita">
      <h1 className="titulo-tela">Ajustes</h1>

      <div className="cabeca"><h2>Aparência</h2></div>
      <div className="segmento" role="group" aria-label="Tema">
        <button aria-pressed={tema === "escuro"} onClick={() => onTema("escuro")}>Escuro</button>
        <button aria-pressed={tema === "claro"} onClick={() => onTema("claro")}>Claro</button>
      </div>

      <div className="cabeca"><h2>Sua viagem</h2></div>
      <SuaViagem />

      <div className="cabeca"><h2>Backup</h2></div>
      <div className="painel bloco">
        <p>
          {ultimo
            ? <>Último backup: <strong>{dias === 0 ? "hoje" : dias === 1 ? "ontem" : `há ${dias} dias`}</strong> ({dataPassaporte(paraData(new Date(ultimo)))}).</>
            : <>Você ainda <strong>não fez nenhum backup</strong>.</>}
        </p>
        <p className="aviso-dados">
          Seus dados ficam neste aparelho. Para levar de um aparelho para o outro, ligue a sincronização abaixo
          ou exporte aqui e importe lá. Faça um backup toda semana.
        </p>
        <div className="botoes">
          <button className="botao principal-btn largo" onClick={exportar}>Exportar backup</button>
          <button className="botao largo" onClick={() => { setPreparandoImportar(!preparandoImportar); setBackupAntesDeImportar(false); }}>Importar backup</button>
        </div>
        {preparandoImportar && (
          <ol className="passos" aria-label="Importar backup">
            <li className={backupAntesDeImportar ? "feito" : ""}>
              <span>Importar troca tudo o que está neste aparelho. Antes, baixe um backup do que está aqui.</span>
              <button className="botao" onClick={async () => { if (await exportar()) setBackupAntesDeImportar(true); }}>
                {backupAntesDeImportar ? "Backup baixado ✓" : "Baixar backup deste aparelho"}
              </button>
            </li>
            <li>
              <span>Depois, escolha o arquivo do backup que vai entrar.</span>
              <button className="botao principal-btn" disabled={!backupAntesDeImportar} onClick={() => arquivo.current?.click()}>Escolher arquivo</button>
            </li>
          </ol>
        )}
        <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={(e) => importar(e.target.files?.[0])} />
        {erro && <p className="erro" role="alert">{erro}</p>}
      </div>

      <div className="cabeca"><h2>Sincronizar entre aparelhos</h2></div>
      <Sincronizar />

      <div className="cabeca"><h2>Sobre os dados</h2></div>
      <div className="painel bloco">
        <p>
          {persistente === true && <>O navegador vai <strong>guardar os dados de forma permanente</strong>. </>}
          {persistente === false && <>O navegador pode apagar os dados se o aparelho ficar sem espaço. No iPhone, use o app pela Tela de Início e faça backups. </>}
          Se você apagar o app ou limpar os dados do navegador, os dados somem. O backup é a sua garantia.
        </p>
      </div>
    </main>
  );
}

/** "Sua viagem": fica só neste aparelho, como o tema (não vai para o backup nem para a sincronização). */
function SuaViagem() {
  const avisar = useAviso();
  const [salva, setSalva] = useState<Viagem | null>(lerViagem);
  const [origem, setOrigem] = useState(salva?.origem ?? "Brasil");
  const [destino, setDestino] = useState(salva?.destino ?? "");
  const [embarque, setEmbarque] = useState(salva?.embarque ?? "");
  const [erro, setErro] = useState("");

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    const v = { origem: origem.trim(), destino: destino.trim(), embarque };
    if (!viagemValida(v)) return setErro("Preencha de onde, para onde e o mês do embarque.");
    salvarViagem(v);
    setSalva(v);
    setErro("");
    avisar("Viagem guardada. Ela aparece no topo do Hoje.");
  }
  function tirar() {
    apagarViagem();
    setSalva(null);
    setDestino("");
    setEmbarque("");
    avisar("Viagem tirada do Hoje.");
  }

  return (
    <form className="painel form" onSubmit={guardar} aria-label="Sua viagem">
      <p className="aviso-dados">Aparece como um cartão de passagem no topo do Hoje, com quantos meses faltam. Fica só neste aparelho: preencha também no outro.</p>
      <div className="linha-form">
        <label><span className="rotulo">Você está em</span>
          <input className="entrada" value={origem} onChange={(e) => setOrigem(e.target.value)} maxLength={40} />
        </label>
        <label><span className="rotulo">Destino</span>
          <input className="entrada" value={destino} onChange={(e) => setDestino(e.target.value)} maxLength={40} placeholder="Ex.: Portugal" />
        </label>
      </div>
      <label><span className="rotulo">Mês do embarque</span>
        <input className="entrada" type="month" value={embarque} onChange={(e) => setEmbarque(e.target.value)} />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="botoes">
        <button type="submit" className="botao principal-btn largo">Guardar viagem</button>
        {salva && <button type="button" className="botao" onClick={tirar}>Tirar do Hoje</button>}
      </div>
    </form>
  );
}
