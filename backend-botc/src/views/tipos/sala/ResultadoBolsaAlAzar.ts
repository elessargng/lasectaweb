/** Lo que contesta la sala al llenar la bolsa al azar: lo que ha salido y no va (con el tipo que falta) y los tipos que escasean. */
export type ResultadoBolsaAlAzar =
  | { ok: true; fuera: { personaje: string; falta: string }[]; escasos: string[] }
  | { ok: false; error: string };
