import type { RegistroPartida } from '../../../../models/botc/partida/proyecciones/resumenPartida';
import type { ParticipacionPartidaDto } from '../../../../dto/botc/estadisticas/ParticipacionPartidaDto';
import type { PartidaJugadaDto } from '../../../../dto/botc/estadisticas/PartidaJugadaDto';
import type { JugadorPublicoDto } from '../../../../dto/botc/estadisticas/JugadorPublicoDto';
import type { PerfilPublicoDto } from '../../../../dto/botc/estadisticas/PerfilPublicoDto';
import type { NombreUsuarioDto } from '../../../../dto/botc/estadisticas/NombreUsuarioDto';

/** Las partidas de la sala que han terminado y lo de cada jugador y narrador con cuenta en ellas. */
export interface IEstadisticasRepository {
  /** Guarda una partida terminada y lo de cada uno, de una vez; si ya estaba guardada, la sustituye. */
  guardar(r: RegistroPartida): Promise<void>;
  /** Las partidas de alguien, de la más reciente a la más antigua. */
  participaciones(userId: string): Promise<ParticipacionPartidaDto[]>;
  /** Las partidas en las que ha estado alguien, con todo lo guardado y todos los que tenían cuenta. */
  historial(userId: string): Promise<PartidaJugadaDto[]>;
  /** Cuántas partidas ha jugado alguien (como jugador). */
  contarPartidas(userId: string): Promise<number>;
  sonPublicas(userId: string): Promise<boolean>;
  /** Quienes tienen las estadísticas públicas y alguna partida, por nombre. */
  publicos(): Promise<JugadorPublicoDto[]>;
  /** Lo público de alguien, o null si no existe. */
  perfil(userId: string): Promise<PerfilPublicoDto | null>;
  nombreDe(userId: string): Promise<NombreUsuarioDto | null>;
}
