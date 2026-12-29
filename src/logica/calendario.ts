import type { Refeicao } from "../dados/tipos";

// Gera um arquivo de calendário (.ics) que o Calendário do iPhone, do Google e do Outlook sabem importar.
// Cada refeição vira um evento que se repete todo dia, com alerta na hora.

const FIM = "\r\n";

/** Texto seguro dentro do .ics: barra, ponto e vírgula, vírgula e quebra de linha precisam de escape. */
export function escaparIcs(texto: string): string {
  return texto
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Linhas do .ics têm no máximo 75 bytes; o resto continua na linha de baixo, começando com espaço. */
export function dobrarLinha(linha: string): string {
  const cod = new TextEncoder();
  const partes: string[] = [];
  let atual = "";
  let bytes = 0;
  for (const ch of linha) {
    const n = cod.encode(ch).length;
    const limite = partes.length === 0 ? 75 : 74; // a continuação já gasta 1 byte com o espaço
    if (bytes + n > limite) {
      partes.push(atual);
      atual = "";
      bytes = 0;
    }
    atual += ch;
    bytes += n;
  }
  partes.push(atual);
  return partes.join(FIM + " ");
}

const p2 = (n: number) => String(n).padStart(2, "0");

/** "20261229" a partir da data local. */
function dataIcs(d: Date): string {
  return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
}

/** Carimbo de criação, em UTC. */
function carimboUtc(d: Date): string {
  return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}Z`;
}

/**
 * Um calendário com uma refeição por evento, todo dia a partir de hoje.
 * A hora fica "local" (sem fuso): o celular usa o fuso dele, então o alerta toca na hora certa.
 */
export function calendarioDieta(plano: Refeicao[], agora: Date): string {
  const hoje = dataIcs(agora);
  const carimbo = carimboUtc(agora);
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gestao//Dieta//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const r of [...plano].sort((a, b) => a.hora.localeCompare(b.hora))) {
    const [h, m] = r.hora.split(":");
    linhas.push(
      "BEGIN:VEVENT",
      `UID:refeicao-${r.id}@gestao`,
      `DTSTAMP:${carimbo}`,
      `DTSTART:${hoje}T${h}${m}00`,
      "DURATION:PT30M",
      "RRULE:FREQ=DAILY",
      `SUMMARY:${escaparIcs(r.nome)}`,
      ...(r.itens ? [`DESCRIPTION:${escaparIcs(r.itens)}`] : []),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escaparIcs(r.nome)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  linhas.push("END:VCALENDAR");
  return linhas.map(dobrarLinha).join(FIM) + FIM;
}
