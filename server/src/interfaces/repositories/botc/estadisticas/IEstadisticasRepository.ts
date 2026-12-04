import type { RegistroPartida } from '../../../../models/botc/partida/proyecciones/resumenPartida';
import type { ParticipacionPartidaDto } from '../../../../dto/botc/estadisticas/ParticipacionPartidaDto';
import type { PartidaGuardadaDto } from '../../../../dto/botc/estadisticas/PartidaGuardadaDto';
import type { PartidasDeJugadorDto } from '../../../../dto/botc/estadisticas/PartidasDeJugadorDto';

/** Las partidas de la sala que han terminado y lo de cada jugador y narrador con cuenta en ellas (las cuentas son de la web: ver ICuentaRepository). */
export interface IEstadisticasRepository {
  /** Guarda una partida terminada y lo de cada uno, de una vez; si ya estaba guardada, la sustituye. */
  guardar(r: RegistroPartida): Promise<void>;
  /** Las partidas de alguien, de la más reciente a la más antigua. */
  participaciones(userId: string): Promise<ParticipacionPartidaDto[]>;
  /** Las partidas en las que ha estado alguien, con todo lo guardado y todos los que tenían cuenta. */
  historial(userId: string): Promise<PartidaGuardadaDto[]>;
  /** Cuántas partidas ha jugado alguien (como jugador). */
  contarPartidas(userId: string): Promise<number>;
  /** Cuántas partidas lleva cada uno con cuenta (jugando o narrando). */
  jugadores(): Promise<PartidasDeJugadorDto[]>;
}
