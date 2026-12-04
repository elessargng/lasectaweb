import { EstadisticasRepository } from '../../../repositories/sqlite/botc/estadisticas/EstadisticasRepository';
import { PersonajeRepository } from '../../../repositories/sqlite/botc/catalogo/PersonajeRepository';
import type { IEstadisticasRepository } from '../../../interfaces/repositories/botc/estadisticas/IEstadisticasRepository';
import type { IPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { ResumenEstadisticasDto } from '../../../dto/botc/estadisticas/ResumenEstadisticasDto';
import type { HistorialPartidasDto } from '../../../dto/botc/estadisticas/HistorialPartidasDto';
import type { JugadorPublicoDto } from '../../../dto/botc/estadisticas/JugadorPublicoDto';
import type { PerfilPublicoDto } from '../../../dto/botc/estadisticas/PerfilPublicoDto';
import { EstadisticasModel } from '../../../models/botc/estadisticas/EstadisticasModel';
import { personajesDelResumen, puedeVerEstadisticas, resumenDe, verPartida } from '../../../models/botc/estadisticas/estadisticas';
import { PersonajeModel } from '../../../models/botc/catalogo/PersonajeModel';

/**
 * Las estadísticas de un jugador, calculadas de sus partidas guardadas. Las
 * suyas las ve siempre; las de otro, solo si las tiene públicas.
 */
export class EstadisticasService {
  private readonly estadisticas: EstadisticasModel;
  private readonly personajes: PersonajeModel;

  constructor(
    estadisticas: IEstadisticasRepository = new EstadisticasRepository(),
    personajes: IPersonajeRepository = new PersonajeRepository(),
  ) {
    this.estadisticas = new EstadisticasModel(estadisticas);
    this.personajes = new PersonajeModel(personajes);
  }

  /** El resumen de alguien, o null si no existe o no se pueden ver (son privadas y no es quien mira). */
  async resumen(userId: string, quienMira: string | null): Promise<ResumenEstadisticasDto | null> {
    const usuario = await this.estadisticas.nombreDe(userId);
    if (!usuario) return null;
    const publicas = await this.estadisticas.sonPublicas(userId);
    if (!puedeVerEstadisticas(publicas, userId, quienMira)) return null;

    const todas = await this.estadisticas.participaciones(userId);
    const personajes = Object.fromEntries(
      (await this.personajes.porIds(personajesDelResumen(todas))).map((p) => [p.id, { nombre: p.nombre, icono: p.icono, tipo: p.tipo }]),
    );
    return resumenDe(userId, usuario, publicas, todas, personajes);
  }

  /**
   * El historial de partidas de alguien (con las mismas reglas que el resumen: las
   * propias siempre, las de otro si son públicas), con lo guardado de cada una
   * como lo ve quien mira (ver verPartida).
   */
  async historial(userId: string, quienMira: string | null): Promise<HistorialPartidasDto | null> {
    const usuario = await this.estadisticas.nombreDe(userId);
    if (!usuario) return null;
    if (!puedeVerEstadisticas(await this.estadisticas.sonPublicas(userId), userId, quienMira)) return null;
    const partidas = await this.estadisticas.partidas(userId);
    return { partidas: partidas.map((p) => verPartida(p, userId, quienMira)) };
  }

  /** El perfil público de alguien, o null si no existe. */
  perfil(userId: string): Promise<PerfilPublicoDto | null> {
    return this.estadisticas.perfil(userId);
  }

  /** Quienes tienen sus estadísticas públicas. */
  publicos(): Promise<JugadorPublicoDto[]> {
    return this.estadisticas.publicos();
  }
}
