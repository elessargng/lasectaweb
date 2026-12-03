/** Quien tiene sus estadísticas públicas, con cuántas partidas lleva. */
export interface JugadorPublicoDto {
  userId: string;
  username: string;
  profilePicture: string | null;
  partidas: number;
}
