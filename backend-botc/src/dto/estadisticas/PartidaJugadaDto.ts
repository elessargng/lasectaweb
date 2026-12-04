import type { AsientoPartida } from '../../models/partida/proyecciones/resumenPartida';
import type { RegistroVotacion } from '../../models/partida/tiposPartida';
import type { EntradaDiario } from '../../models/partida/diario';
import type { ParticipanteHistorialDto } from './ParticipanteHistorialDto';

/** Una partida terminada, con todo lo guardado de ella. */
export interface PartidaJugadaDto {
  partidaId: string;
  fecha: string;
  guion: string | null;
  edicion: string | null;
  ganador: 'bueno' | 'malvado';
  dias: number;
  causas: string[];
  participantes: ParticipanteHistorialDto[];
  /** null en las partidas de antes de guardar la mesa entera. */
  mesa: AsientoPartida[] | null;
  narradoresNombres: string[] | null;
  npcs: string[] | null;
  votaciones: RegistroVotacion[] | null;
  /** null en las partidas de antes de guardar el diario. */
  diario: EntradaDiario[] | null;
}
