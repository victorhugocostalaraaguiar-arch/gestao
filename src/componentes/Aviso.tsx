import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

const Contexto = createContext<(msg: string) => void>(() => {});

/** Mostra uma mensagem curta no topo da tela. */
export function useAviso() {
  return useContext(Contexto);
}

export function ProvedorAviso({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState("");
  const [visivel, setVisivel] = useState(false);
  const tempo = useRef<number | undefined>(undefined);
  const avisar = useCallback((m: string) => {
    setMsg(m);
    setVisivel(true);
    window.clearTimeout(tempo.current);
    tempo.current = window.setTimeout(() => setVisivel(false), 2600);
  }, []);
  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div className={`aviso ${visivel ? "mostrar" : ""}`} role="status" aria-live="polite">{msg}</div>
    </Contexto.Provider>
  );
}
