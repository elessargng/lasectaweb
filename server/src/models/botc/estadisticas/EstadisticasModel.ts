import type { IEstadisticasRepository } from '../../../interfaces/repositories/botc/estadisticas/IEstadisticasRepository';
import type { RegistroPartida } from '../partida/proyecciones/resumenPartida';
import type { ParticipacionPartidaDto } from '../../../dto/botc/estadisticas/ParticipacionPartidaDto';
import type { PartidaJugadaDto } from '../../../dto/botc/estadisticas/PartidaJugadaDto';
import type { JugadorPublicoDto } from '../../../dto/botc/estadisticas/JugadorPublicoDto';
import type { PerfilPublicoDto } from '../../../dto/botc/estadisticas/PerfilPublicoDto';
import type { NombreUsuarioDto } from '../../../dto/botc/estadisticas/NombreUsuarioDto';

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
  partidas(userId: string): Promise<PartidaJugadaDto[]> {
    return this.estadisticas.historial(userId);
  }

  /** Cuántas ha jugado (como jugador). */
  contarPartidas(userId: string): Promise<number> {
    return this.estadisticas.contarPartidas(userId);
  }

  sonPublicas(userId: string): Promise<boolean> {
    return this.estadisticas.sonPublicas(userId);
  }

  publicos(): Promise<JugadorPublicoDto[]> {
    return this.estadisticas.publicos();
  }

  perfil(userId: string): Promise<PerfilPublicoDto | null> {
    return this.estadisticas.perfil(userId);
  }

  nombreDe(userId: string): Promise<NombreUsuarioDto | null> {
    return this.estadisticas.nombreDe(userId);
  }
}
