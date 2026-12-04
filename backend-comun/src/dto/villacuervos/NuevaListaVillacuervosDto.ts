/** Una lista de inscripción para una partida nueva en Villacuervos. */
export interface NuevaListaVillacuervosDto {
  name: string;
  order: number;
  max_players?: number | null;
}
