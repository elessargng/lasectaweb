import type { PartidaJugadaDto } from './PartidaJugadaDto';
import type { ParticipanteGuardadoDto } from './ParticipanteGuardadoDto';

/** Una partida terminada como se guarda: sus participantes, sin lo de su cuenta. */
export interface PartidaGuardadaDto extends Omit<PartidaJugadaDto, 'participantes'> {
  participantes: ParticipanteGuardadoDto[];
}
