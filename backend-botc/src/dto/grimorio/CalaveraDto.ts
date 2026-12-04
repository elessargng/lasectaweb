/**
 * La calavera: el único jugador marcado para ser ejecutado y con cuántos votos se
 * le puso (desde una nominación ya votada), o null si se puso a mano.
 */
export interface CalaveraDto {
  jugadorId: string;
  votos: number | null;
}
