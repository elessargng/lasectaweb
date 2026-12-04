import type { ParticipacionPartidaDto } from './ParticipacionPartidaDto';

/** Alguien con cuenta en una partida del historial, con su nombre y si sus estadísticas son públicas. */
export interface ParticipanteHistorialDto
  extends Omit<ParticipacionPartidaDto, 'partidaId' | 'fecha' | 'guion' | 'edicion' | 'ganador' | 'dias' | 'jugadores'> {
  userId: string;
  username: string;
  profilePicture: string | null;
  estadisticasPublicas: boolean;
}
