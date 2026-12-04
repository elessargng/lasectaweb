import type { IEstadisticasRepository } from '../../../interfaces/repositories/botc/estadisticas/IEstadisticasRepository';
import type { RegistroPartida } from '../partida/proyecciones/resumenPartida';
import type { ParticipacionPartidaDto } from '../../../dto/botc/estadisticas/ParticipacionPartidaDto';
import type { PartidaGuardadaDto } from '../../../dto/botc/estadisticas/PartidaGuardadaDto';
import type { PartidasDeJugadorDto } from '../../../dto/botc/estadisticas/PartidasDeJugadorDto';

/** Las partidas terminadas de la sala y lo de cada uno en ellas (las reglas, en estadisticas.ts). */
export class EstadisticasModel {
  constructor(private readonly estadisticas: IEstadisticasRepository) {}

  /** Guarda una partida terminada (si ya estaba, la sustituye). */
  guardar(registro: RegistroPartida): Promise<void> {
    return this.estadisticas.guardar(registro);
  }

  /** Las partidas de alguien, de la más reciente a la más antigua. */
  participaciones(userId: string): Promise<ParticipacionPartidaDto[]> {
    return this.estadisticas.participaciones(userId);
  }

  /** Las partidas en las que ha estado alguien, con todo lo guardado. */
  partidas(userId: string): Promise<PartidaGuardadaDto[]> {
    return this.estadisticas.historial(userId);
  }

  /** Cuántas ha jugado (como jugador). */
  contarPartidas(userId: string): Promise<number> {
    return this.estadisticas.contarPartidas(userId);
  }

  /** Cuántas partidas lleva cada uno con cuenta (jugando o narrando). */
  jugadores(): Promise<PartidasDeJugadorDto[]> {
    return this.estadisticas.jugadores();
  }
}
