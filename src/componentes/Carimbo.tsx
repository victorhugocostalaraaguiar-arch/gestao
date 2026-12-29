/** O carimbo verde de "feito". `cai` liga a animação de carimbar. */
export function Carimbo({ giro, data, cai, texto = "Feito" }: { giro: number; data: string; cai?: boolean; texto?: string }) {
  return (
    <span className={`carimbo ${cai ? "cai" : ""}`} style={{ "--giro": `${giro}deg` } as React.CSSProperties}>
      {texto}<small>{data}</small>
    </span>
  );
}

/** Um giro levemente diferente a cada carimbo, como na vida real. Estável por id. */
export function giroDe(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return -22 + (Math.abs(h) % 17);
}
