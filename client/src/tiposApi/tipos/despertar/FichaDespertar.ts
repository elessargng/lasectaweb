/**
 * Lo que se puede mandar al despertar a alguien de noche. Las fichas las usan
 * el narrador y el jugador despierto; las tarjetas, solo el narrador. El
 * cliente tiene el mismo catálogo (client/src/botc/despertar.ts).
 */
export const FICHAS_DESPERTAR = [
  'entendido', 'si', 'no', 'bueno', 'malvado',
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco',
  'jugador', 'personaje', 'personalizado',
] as const;

/** Con lo que contesta el jugador a lo que le manda el despertar guiado (si no le pide que elija). */
export const FICHAS_RESPUESTA_GUIADA: readonly FichaDespertar[] = ['entendido', 'personalizado'];

export type FichaDespertar = (typeof FICHAS_DESPERTAR)[number];
