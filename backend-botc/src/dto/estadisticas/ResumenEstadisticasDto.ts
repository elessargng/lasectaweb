import type { ConteoDto } from './ConteoDto';
import type { ParticipacionPartidaDto } from './ParticipacionPartidaDto';

/** Las estadísticas de un jugador, calculadas de sus partidas guardadas. */
export interface ResumenEstadisticasDto {
  usuario: { userId: string; username: string; profilePicture: string | null };
  publicas: boolean;
  jugadas: number;
  ganadas: number;
  /** Las que acabó en cada bando y cuántas de ellas ganó. */
  porBando: Record<'bueno' | 'malvado', { jugadas: number; ganadas: number }>;
  /** Con qué bando empezó. */
  empezo: Record<'bueno' | 'malvado', number>;
  /** Las que acabó en otro bando del que empezó. */
  cambiosDeBando: number;
  vivoAlFinal: number;
  nominaciones: number;
  nominado: number;
  votos: number;
  ejecutado: number;
  narradas: number;
  roles: ConteoDto[];
  causas: ConteoDto[];
  /** Los logros que solo cuentan si se gana la partida. */
  causasConVictoria: string[];
  guiones: ConteoDto[];
  /** Nombre e icono de los personajes que salen (roles y causas). */
  personajes: Record<string, { nombre: string; icono: string | null; tipo: string }>;
  /** Las últimas partidas, de la más reciente a la más antigua. */
  ultimas: ParticipacionPartidaDto[];
}
