import { EstadisticasRepository } from '../../../repositories/sqlite/botc/estadisticas/EstadisticasRepository';
import { PersonajeRepository } from '../../../repositories/sqlite/botc/catalogo/PersonajeRepository';
import { CuentaRepository } from '../../../repositories/api/botc/cuentas/CuentaRepository';
import type { ICuentaRepository } from '../../../interfaces/repositories/botc/cuentas/ICuentaRepository';
import type { IEstadisticasRepository } from '../../../interfaces/repositories/botc/estadisticas/IEstadisticasRepository';
import type { IPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { ResumenEstadisticasDto } from '../../../dto/botc/estadisticas/ResumenEstadisticasDto';
import type { HistorialPartidasDto } from '../../../dto/botc/estadisticas/HistorialPartidasDto';
import type { JugadorPublicoDto } from '../../../dto/botc/estadisticas/JugadorPublicoDto';
import { EstadisticasModel } from '../../../models/botc/estadisticas/EstadisticasModel';
import { conCuentas, cuentasDePartidas, jugadoresPublicos, personajesDelResumen, puedeVerEstadisticas, resumenDe, verPartida } from '../../../models/botc/estadisticas/estadisticas';
import { CuentaModel } from '../../../models/botc/cuentas/CuentaModel';
import { PersonajeModel } from '../../../models/botc/catalogo/PersonajeModel';

/**
 * Las estadísticas de un jugador, calculadas de sus partidas guardadas. Las
 * suyas las ve siempre; las de otro, solo si las tiene públicas. Las cuentas
 * (el nombre, el avatar y si son públicas) son de la web: se leen de su API.
 */
export class EstadisticasService {
  private readonly estadisticas: EstadisticasModel;
  private readonly personajes: PersonajeModel;
  private readonly cuentas: CuentaModel;

  constructor(
    estadisticas: IEstadisticasRepository = new EstadisticasRepository(),
    personajes: IPersonajeRepository = new PersonajeRepository(),
    cuentas: ICuentaRepository = new CuentaRepository(),
  ) {
    this.estadisticas = new EstadisticasModel(estadisticas);
    this.personajes = new PersonajeModel(personajes);
    this.cuentas = new CuentaModel(cuentas);
  }

  /** El resumen de alguien, o null si no existe o no se pueden ver (son privadas y no es quien mira). */
  async resumen(userId: string, quienMira: string | null): Promise<ResumenEstadisticasDto | null> {
    const cuenta = await this.cuentas.una(userId);
    if (!cuenta) return null;
    const publicas = cuenta.estadisticasPublicas;
    if (!puedeVerEstadisticas(publicas, userId, quienMira)) return null;
    const usuario = { username: cuenta.username, profilePicture: cuenta.profilePicture };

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
    const cuenta = await this.cuentas.una(userId);
    if (!cuenta || !puedeVerEstadisticas(cuenta.estadisticasPublicas, userId, quienMira)) return null;
    const partidas = await this.estadisticas.partidas(userId);
    const cuentas = await this.cuentas.varias(cuentasDePartidas(partidas));
    return { partidas: partidas.map((p) => verPartida(conCuentas(p, cuentas), userId, quienMira)) };
  }

  /** Quienes tienen sus estadísticas públicas. */
  async publicos(): Promise<JugadorPublicoDto[]> {
    const jugadores = await this.estadisticas.jugadores();
    return jugadoresPublicos(jugadores, await this.cuentas.varias(jugadores.map((j) => j.userId)));
  }
}
