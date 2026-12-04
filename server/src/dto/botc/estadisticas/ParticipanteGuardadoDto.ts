import type { ParticipanteHistorialDto } from './ParticipanteHistorialDto';

/** Lo guardado de alguien con cuenta en una partida (su nombre y su avatar son de la web). */
export interface ParticipanteGuardadoDto extends Omit<ParticipanteHistorialDto, 'username' | 'profilePicture' | 'estadisticasPublicas'> {}
