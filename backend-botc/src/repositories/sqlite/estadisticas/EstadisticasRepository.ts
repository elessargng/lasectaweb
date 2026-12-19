import { BaseBDRepository } from '../../BaseBDRepository';
import type { PartidaTerminadaDto } from '../../../dto/estadisticas/PartidaTerminadaDto';
import type { IEstadisticasRepository } from '../../../interfaces/repositories/estadisticas/IEstadisticasRepository';
import type { ParticipacionPartidaDto } from '../../../dto/estadisticas/ParticipacionPartidaDto';
import type { PartidaGuardadaDto } from '../../../dto/estadisticas/PartidaGuardadaDto';
import type { PartidasDeJugadorDto } from '../../../dto/estadisticas/PartidasDeJugadorDto';
import { EstadisticasConsultas } from './EstadisticasConsultas';
import { EstadisticasFilas, type FilaParticipacion, type FilaParticipante, type FilaPartida } from './EstadisticasFilas';

/**
 * Las partidas de la sala que han terminado (tabla sala_partidas) y lo de cada
 * jugador y narrador con cuenta en ellas (sala_partidas_participantes).
 */
export class EstadisticasRepository extends BaseBDRepository implements IEstadisticasRepository {
  private readonly consultas = new EstadisticasConsultas();
  private readonly filas = new EstadisticasFilas();

  /**
   * Guarda una partida terminada y lo de cada uno, de una vez. Si ya estaba guardada
   * (se deshizo la revelación y se volvió a revelar), la sustituye. Quien narraba, si
   * también jugaba en ella (no debería), cuenta como jugador.
   */
  async guardar(r: PartidaTerminadaDto): Promise<void> {
    await this.enTransaccion([
      ...this.consultas.borrar(r.id),
      this.consultas.crearPartida(this.filas.aFilaPartida(r)),
      ...r.jugadores.map((j) => this.consultas.crearJugador(this.filas.aFilaJugador(r.id, j))),
      ...r.narradores.map((userId) => this.consultas.crearNarrador(r.id, userId)),
    ]);
  }

  /** Las partidas de alguien, de la más reciente a la más antigua. */
  async participaciones(userId: string): Promise<ParticipacionPartidaDto[]> {
    return (await this.todasDe<FilaParticipacion>(this.consultas.participaciones(userId))).map((f) => this.filas.participacion(f));
  }

  /**
   * Las partidas en las que ha estado alguien (jugando o narrando), de la más
   * reciente a la más antigua, con todo lo guardado y todos los que tenían cuenta.
   */
  async historial(userId: string): Promise<PartidaGuardadaDto[]> {
    const partidas = await this.todasDe<FilaPartida>(this.consultas.partidasDe(userId));
    if (partidas.length === 0) return [];
    const participantes = await this.todasDe<FilaParticipante>(this.consultas.participantesDe(partidas.map((p) => p.id)));
    return partidas.map((p) => this.filas.partida(p, participantes));
  }

  /** Cuántas partidas ha jugado alguien (como jugador). */
  async contarPartidas(userId: string): Promise<number> {
    return (await this.unaDe<{ n: number }>(this.consultas.contarPartidas(userId)))?.n ?? 0;
  }

  /** Cuántas partidas lleva cada uno con cuenta (jugando o narrando). */
  jugadores(): Promise<PartidasDeJugadorDto[]> {
    return this.todasDe<PartidasDeJugadorDto>(this.consultas.jugadores());
  }
}
