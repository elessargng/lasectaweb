import type { PartidaJugadaDto } from './PartidaJugadaDto';
import type { ParticipanteHistorialDto } from './ParticipanteHistorialDto';
import type { ParticipanteConLogrosDto } from './ParticipanteConLogrosDto';
import type { AsientoHistorialDto } from './AsientoHistorialDto';

/** Una partida del historial, como la ve quien mira (ver EstadisticasService.historial). */
export interface HistorialPartidaDto extends Omit<PartidaJugadaDto, 'participantes' | 'mesa'> {
  /** Lo de la persona cuyo historial es. */
  propia: ParticipanteConLogrosDto | null;
  /** Los demás con cuenta que se pueden ver. */
  participantes: ParticipanteHistorialDto[];
  /** Los que no se pueden ver (estadísticas privadas, y quien mira no estuvo). */
  ocultos: number;
  mesa: AsientoHistorialDto[] | null;
}
