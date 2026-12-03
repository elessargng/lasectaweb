/** Una lista de inscripción de una partida de Villacuervos. */
export interface ListaVillacuervosDto {
  id: number;
  name: string;
  order: number;
  max_players: number | null;
  player_count: number;
}
