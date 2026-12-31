import { useCallback, useEffect, useState } from "react";
import { repositorio } from "./dados";
import type { Anotacao, DiaSemana, TipoAnotacao } from "./dados/tipos";
import { ProvedorAviso, useAviso } from "./componentes/Aviso";
import { FolhaAnotar } from "./componentes/FolhaAnotar";
import { IconeMais } from "./componentes/Icones";
import { Menu, type Aba } from "./componentes/Menu";
import { agoraIso, novoId } from "./logica/dia";
import { aplicarTema, lerPrimeiroUso, lerTema, type Tema } from "./logica/preferencias";
import { useAgora } from "./logica/useAgora";
import { Conflitos } from "./componentes/Conflitos";
import { ligarSincronizacaoAutomatica, sincronizador } from "./sincronia";
import { Ajustes } from "./telas/Ajustes";
import { Clientes } from "./telas/Clientes";
import { Dinheiro } from "./telas/Dinheiro";
import { Mais } from "./telas/Mais";
import { Dieta } from "./telas/Dieta";
import { Leitura } from "./telas/Leitura";
import { Treinos } from "./telas/Treinos";
import { Hoje } from "./telas/Hoje";
import { Metas } from "./telas/Metas";
import { Rotina } from "./telas/Rotina";

interface Rota { aba: Aba; dia?: DiaSemana }

// Roda uma vez só, mesmo que o React monte o app duas vezes.
let inicio: Promise<void> | null = null;
function prepararPrimeiroUso() {
  return (inicio ??= (async () => {
    // A rotina começa vazia: cada pessoa monta a sua na aba Rotina (ou importa um backup).
    lerPrimeiroUso();
    navigator.storage?.persist?.().catch(() => {});
  })());
}

function lerRota(): Rota {
  const [aba, extra] = location.hash.replace("#", "").split("/");
  if (aba === "metas" || aba === "ajustes" || aba === "clientes" || aba === "dinheiro" || aba === "mais" || aba === "leitura" || aba === "treinos" || aba === "dieta") return { aba };
  if (aba === "rotina") {
    const n = Number(extra);
    return { aba, dia: extra !== undefined && n >= 0 && n <= 6 ? (n as DiaSemana) : undefined };
  }
  return { aba: "hoje" };
}

export function App() {
  return (
    <ProvedorAviso>
      <Conteudo />
    </ProvedorAviso>
  );
}

function Conteudo() {
  const avisar = useAviso();
  const agora = useAgora();
  const [rota, setRota] = useState(lerRota);
  const [tema, setTema] = useState<Tema>(lerTema);
  const [pronto, setPronto] = useState(false);
  const [versao, setVersao] = useState(0); // muda quando os dados são trocados por um backup
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>([]);
  const [anotando, setAnotando] = useState(false);

  useEffect(() => {
    const f = () => { setRota(lerRota()); window.scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  // Primeiro uso: cria a rotina de férias (sábado livre) e pede armazenamento permanente.
  useEffect(() => {
    prepararPrimeiroUso().then(() => { setPronto(true); ligarSincronizacaoAutomatica(); });
  }, []);

  // Quando a sincronização traz mudanças do outro aparelho, as telas recarregam.
  useEffect(() => sincronizador.aoMudarDados(() => setVersao((v) => v + 1)), []);

  useEffect(() => { repositorio.listarAnotacoes().then(setAnotacoes); }, [versao]);

  const trocarTema = (t: Tema) => { aplicarTema(t); setTema(t); };
  const fecharAnotar = useCallback(() => setAnotando(false), []);

  async function guardarAnotacao(tipo: TipoAnotacao, texto: string) {
    const agoraTxt = agoraIso();
    const nova: Anotacao = { id: novoId(), tipo, texto, concluida: false, criadaEm: agoraTxt, atualizadoEm: agoraTxt };
    await repositorio.salvarAnotacao(nova);
    setAnotacoes((l) => [nova, ...l]);
    setAnotando(false);
    avisar(tipo === "ideia" ? "Ideia anotada!" : "Tarefa anotada!");
  }

  async function alternarAnotacao(a: Anotacao) {
    const nova = { ...a, concluida: !a.concluida, atualizadoEm: agoraIso() };
    setAnotacoes((l) => l.map((x) => (x.id === a.id ? nova : x)));
    await repositorio.salvarAnotacao(nova);
  }

  return (
    <>
      <Conflitos />
      <Menu atual={rota.aba} tema={tema} onTrocarTema={() => trocarTema(tema === "escuro" ? "claro" : "escuro")} />
      {pronto && (
        <div key={versao} style={{ display: "contents" }}>
          {rota.aba === "hoje" && (
            <Hoje agora={agora} tema={tema} onTrocarTema={() => trocarTema(tema === "escuro" ? "claro" : "escuro")} anotacoes={anotacoes} onAlternarAnotacao={alternarAnotacao} />
          )}
          {rota.aba === "clientes" && <Clientes agora={agora} />}
          {rota.aba === "dinheiro" && <Dinheiro agora={agora} />}
          {rota.aba === "mais" && <Mais />}
          {rota.aba === "leitura" && <Leitura agora={agora} />}
          {rota.aba === "treinos" && <Treinos agora={agora} />}
          {rota.aba === "dieta" && <Dieta agora={agora} />}
          {rota.aba === "metas" && <Metas agora={agora} />}
          {rota.aba === "rotina" && <Rotina agora={agora} diaInicial={rota.dia} />}
          {rota.aba === "ajustes" && <Ajustes agora={agora} tema={tema} onTema={trocarTema} onDadosTrocados={() => setVersao((v) => v + 1)} />}
        </div>
      )}
      <button className="anotar" onClick={() => setAnotando(true)}><IconeMais />Anotar</button>
      <FolhaAnotar aberta={anotando} onFechar={fecharAnotar} onGuardar={guardarAnotacao} />
    </>
  );
}
