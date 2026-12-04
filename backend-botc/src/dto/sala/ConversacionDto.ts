/** Una conversación privada (voz y vídeo) entre dos o más jugadores o narradores. */
export interface ConversacionDto {
  id: string;
  /** ids de los que hablan en ella (jugadores y narradores). */
  miembros: string[];
  /**
   * ids de los visitantes que la escuchan (ni hablan ni se ven). A los jugadores
   * no se les manda: no saben que están.
   */
  oyentes: string[];
}
