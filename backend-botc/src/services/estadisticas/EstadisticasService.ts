import { EstadisticasRepository } from '../../repositories/sqlite/estadisticas/EstadisticasRepository';
import { PersonajeRepository } from '../../repositories/sqlite/catalogo/PersonajeRepository';
import { CuentaRepository } from '../../repositories/api/cuentas/CuentaRepository';
import type { ICuentaRepository } from '../../interfaces/repositories/cuentas/ICuentaRepository';
import type { IEstadisticasRepository } from '../../interfaces/repositories/estadisticas/IEstadisticasRepository';
import type { IPersonajeRepository } from '../../interfaces/repositories/catalogo/IPersonajeRepository';
import type { ResumenEstadisticasDto } from '../../dto/estadisticas/ResumenEstadisticasDto';
import type { HistorialPartidasDto } from '../../dto/estadisticas/HistorialPartidasDto';
import type { JugadorPublicoDto } from '../../dto/estadisticas/JugadorPublicoDto';
import { EstadisticasModel } from '../../models/estadisticas/EstadisticasModel';
import { conCuentas, cuentasDePartidas, jugadoresPublicos, puedeVerEstadisticas, verPartida } from '../../models/estadisticas/estadisticas';
import { personajesDelResumen, resumenDe } from '../../models/estadisticas/resumen';
import { CuentaModel } from '../../models/cuentas/CuentaModel';
import { PersonajeModel } from '../../models/catalogo/PersonajeModel';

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
    if (!cuenta || !puedeVerEstadisticas(cuenta.estadisticasPublicas, userId, quienMira)) return null;
    const de = { userId, usuario: { username: cuenta.username, profilePicture: cuenta.profilePicture }, publicas: cuenta.estadisticasPublicas };
    const todas = await this.estadisticas.participaciones(userId);
    const leidos = await this.personajes.porIds(personajesDelResumen(todas));
    const personajes = Object.fromEntries(leidos.map((p) => [p.id, { nombre: p.nombre, icono: p.icono, tipo: p.tipo }]));
    return resumenDe(de, todas, personajes);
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
