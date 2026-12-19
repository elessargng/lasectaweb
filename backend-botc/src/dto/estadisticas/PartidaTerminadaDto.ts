import type { Alineamiento } from '../../models/partida/alineamiento';
import type { AsientoPartida } from '../../models/partida/proyecciones/resumenPartida';
import type { RegistroVotacion } from '../../models/partida/tiposPartida';
import type { EntradaDiario } from '../../models/partida/diario';
import type { JugadorTerminadoDto } from './JugadorTerminadoDto';

/** Una partida terminada para guardarla (la saca del diario la proyección resumenPartida). */
export interface PartidaTerminadaDto {
  /** Si se vuelve a guardar (se deshizo la revelación y se reveló otra vez), sustituye a la guardada. */
  id: string;
  fecha: Date;
  guion: string | null;
  edicion: string | null;
  ganador: Alineamiento;
  /** Hasta qué día (o noche) se jugó. */
  dias: number;
  causas: string[];
  jugadores: JugadorTerminadoDto[];
  /** Los narradores con cuenta. */
  narradores: string[];
  mesa: AsientoPartida[];
  narradoresNombres: string[];
  npcs: string[];
  votaciones: RegistroVotacion[];
  diario: EntradaDiario[];
}
