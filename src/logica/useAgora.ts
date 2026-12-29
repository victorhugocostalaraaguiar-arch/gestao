import { useEffect, useState } from "react";

/** A hora atual, atualizada a cada minuto e quando o app volta a ficar visível. */
export function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const atualizar = () => setAgora(new Date());
    const id = window.setInterval(atualizar, 60_000);
    const vis = () => { if (document.visibilityState === "visible") atualizar(); };
    document.addEventListener("visibilitychange", vis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return agora;
}
