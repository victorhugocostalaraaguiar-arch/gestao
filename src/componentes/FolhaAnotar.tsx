import { useEffect, useRef, useState } from "react";
import type { TipoAnotacao } from "../dados/tipos";

/** Janela de baixo (celular) ou do centro (computador) para anotar uma ideia ou tarefa. */
export function FolhaAnotar({ aberta, onFechar, onGuardar }: {
  aberta: boolean;
  onFechar: () => void;
  onGuardar: (tipo: TipoAnotacao, texto: string) => Promise<void>;
}) {
  const [tipo, setTipo] = useState<TipoAnotacao>("ideia");
  const [texto, setTexto] = useState("");
  const campo = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    document.body.classList.toggle("aberta", aberta);
    if (!aberta) return;
    const t = window.setTimeout(() => campo.current?.focus(), 300);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onFechar(); };
    document.addEventListener("keydown", esc);
    return () => { window.clearTimeout(t); document.removeEventListener("keydown", esc); };
  }, [aberta, onFechar]);

  async function guardar() {
    const t = texto.trim();
    if (!t) return;
    await onGuardar(tipo, t);
    setTexto("");
  }

  return (
    <>
      <div className="veu" onClick={onFechar} />
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="titulo-nota" aria-hidden={!aberta}>
        <div className="alca" />
        <h2 id="titulo-nota">Anotar rápido</h2>
        <div className="tipos" role="radiogroup" aria-label="Tipo">
          {(["ideia", "tarefa"] as const).map((t) => (
            <button key={t} className="tipo" role="radio" aria-checked={tipo === t} onClick={() => setTipo(t)}>
              {t === "ideia" ? "Ideia" : "Tarefa"}
            </button>
          ))}
        </div>
        <textarea
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) guardar(); }}
          placeholder={tipo === "ideia" ? "Qual é a ideia?" : "O que precisa ser feito?"}
          maxLength={2000}
          aria-label="Texto da anotação"
        />
        <button className="guardar" onClick={guardar} disabled={!texto.trim()}>Guardar</button>
      </div>
    </>
  );
}
