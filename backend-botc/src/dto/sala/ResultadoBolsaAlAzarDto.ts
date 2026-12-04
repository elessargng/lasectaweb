/** Llenada al azar: lo que ha salido y no va (con el tipo que falta) y los tipos de los que el guion no tiene bastantes. */
export type ResultadoBolsaAlAzarDto =
  | { ok: true; fuera: { personaje: string; falta: string }[]; escasos: string[] }
  | { ok: false; error: string };
