/** La partida en curso de la sala, guardada para recuperarla tras un reinicio: lo que sea (en JSON), con la versión de su forma. */
export interface PartidaEnCursoDto {
  version: number;
  datos: unknown;
}
