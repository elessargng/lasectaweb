/** Una lista de inscripción de una partida de Villacuervos (narración, jugadores...). */
export interface RitualSignupListDto {
  name: string;
  order: number;
  /** Vacío: sin límite. */
  maxPlayers?: number;
  playerCount: number;
}
