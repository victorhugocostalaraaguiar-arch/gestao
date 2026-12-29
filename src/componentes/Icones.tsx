import type { ReactNode } from "react";

function Svg({ children, largura = 2 }: { children: ReactNode; largura?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={largura} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const IconeHoje = () => <Svg><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>;
export const IconeMetas = () => <Svg><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></Svg>;
export const IconeRotina = () => <Svg><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4" /></Svg>;
export const IconeAjustes = () => <Svg><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>;
export const IconeMais = () => <Svg largura={2.6}><path d="M12 5v14M5 12h14" /></Svg>;
export const IconeMenos = () => <Svg largura={2.6}><path d="M5 12h14" /></Svg>;
export const IconeX = () => <Svg largura={2.4}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
export const IconeSol = () => <Svg><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>;
export const IconeLua = () => <Svg><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></Svg>;
export const IconeEsq = () => <Svg largura={2.4}><path d="M15 18l-6-6 6-6" /></Svg>;
export const IconeDir = () => <Svg largura={2.4}><path d="M9 18l6-6-6-6" /></Svg>;
export const IconeLapis = () => <Svg><path d="M4 20h4L19 9l-4-4L4 16z" /></Svg>;
export const IconeVisto = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const IconeClientes = () => <Svg><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></Svg>;
export const IconeDinheiro = () => <Svg><rect x="2.5" y="6" width="19" height="13" rx="3" /><path d="M2.5 10h19M16.5 14.5h1.5" /></Svg>;
export const IconeMais3 = () => <Svg><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></Svg>;
export const IconeWhats = () => <Svg><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z" /><path d="M9.5 9.5c.3 2 2 3.8 4.5 4.6l1.2-1.2 1.8.8-.4 1.6c-3.6.3-7.4-3.4-7.3-7.2l1.6-.4.8 1.8z" /></Svg>;
export const IconeCima = () => <Svg largura={2.4}><path d="M6 15l6-6 6 6" /></Svg>;
export const IconeBaixo = () => <Svg largura={2.4}><path d="M6 9l6 6 6-6" /></Svg>;
export const IconeLivro = () => <Svg><path d="M5 17V6a2 2 0 0 1 2-2h12v13H7a2 2 0 0 0-2 2 2 2 0 0 0 2 2h12v-4" /></Svg>;
export const IconeTreino = () => <Svg><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></Svg>;
export const IconeDieta = () => <Svg><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17" /></Svg>;
