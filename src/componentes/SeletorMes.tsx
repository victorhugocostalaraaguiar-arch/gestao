import { nomePeriodo, periodoMes } from "../logica/datas";
import { IconeDir, IconeEsq } from "./Icones";

export function moverMes(mes: string, passo: number): string {
  const [a, m] = mes.split("-").map(Number);
  return periodoMes(new Date(a, m - 1 + passo, 1));
}

/** "‹ Dezembro de 2026 ›" com atalho de volta para o mês atual. */
export function SeletorMes({ mes, atual, onMudar }: { mes: string; atual: string; onMudar: (m: string) => void }) {
  return (
    <>
      <div className="periodo">
        <button className="seta" aria-label="Mês anterior" onClick={() => onMudar(moverMes(mes, -1))}><IconeEsq /></button>
        <h2>{nomePeriodo(mes)}</h2>
        <button className="seta" aria-label="Próximo mês" onClick={() => onMudar(moverMes(mes, 1))}><IconeDir /></button>
      </div>
      {mes !== atual && (
        <div style={{ textAlign: "center" }}>
          <button className="texto-botao" style={{ padding: 0 }} onClick={() => onMudar(atual)}>Voltar para este mês</button>
        </div>
      )}
    </>
  );
}
