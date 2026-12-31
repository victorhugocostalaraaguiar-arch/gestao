import { nomeMesEmbarque, textoFaltam, type Viagem } from "../logica/viagem";

/** O cartão de passagem do topo do Hoje: de onde, para onde e quanto falta para o embarque. */
export function CartaoPassagem({ viagem, hoje }: { viagem: Viagem; hoje: Date }) {
  const faltam = textoFaltam(viagem.embarque, hoje);
  return (
    <section className="passagem" aria-label={`Viagem: ${viagem.origem} para ${viagem.destino}. Embarque em ${nomeMesEmbarque(viagem.embarque)}, ${faltam}`}>
      <div className="passagem-rota" aria-hidden="true">
        <div>
          <span className="passagem-rotulo">Você está em</span>
          <b>{viagem.origem}</b>
        </div>
        <svg className="passagem-seta" viewBox="0 0 48 16" aria-hidden="true">
          <path d="M2 8h42M36 2l8 6-8 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="destino">
          <span className="passagem-rotulo">Destino</span>
          <b>{viagem.destino}</b>
        </div>
      </div>
      <div className="passagem-pe" aria-hidden="true">
        <span>Embarque: {nomeMesEmbarque(viagem.embarque)}</span>
        <strong>{faltam}</strong>
      </div>
    </section>
  );
}
