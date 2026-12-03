import { EstadisticasRepository } from '../../../repositories/sqlite/botc/estadisticas/EstadisticasRepository';
import { PersonajeRepository } from '../../../repositories/sqlite/botc/catalogo/PersonajeRepository';
import type { IEstadisticasRepository } from '../../../interfaces/repositories/botc/estadisticas/IEstadisticasRepository';
import type { IPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { ResumenEstadisticasDto } from '../../../dto/botc/estadisticas/ResumenEstadisticasDto';
import type { HistorialPartidasDto } from '../../../dto/botc/estadisticas/HistorialPartidasDto';
import type { JugadorPublicoDto } from '../../../dto/botc/estadisticas/JugadorPublicoDto';
import type { PerfilPublicoDto } from '../../../dto/botc/estadisticas/PerfilPublicoDto';
import { EstadisticasModel } from '../../../models/botc/estadisticas/EstadisticasModel';
import { contar, ULTIMAS, verPartida } from '../../../models/botc/estadisticas/estadisticas';
import { PersonajeModel } from '../../../models/botc/catalogo/PersonajeModel';
import { CAUSAS_CON_VICTORIA, causaCuenta } from '../../../models/botc/partida/causasFin';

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
    if (!publicas && quienMira !== userId) return null;

    const todas = await this.estadisticas.participaciones(userId);
    const jugadas = todas.filter((p) => p.papel === 'jugador');
    const en = (bando: 'bueno' | 'malvado') => jugadas.filter((p) => p.alineamientoFinal === bando);
    const roles = contar(jugadas.flatMap((p) => p.roles));
    // Los logros que exigen ganar solo cuentan en las partidas ganadas (también las guardadas antes de exigirlo)
    const causas = contar(jugadas.flatMap((p) => p.causas.filter((c) => causaCuenta(c, p.gano))));
    const ids = [...new Set([...roles.map((r) => r.id), ...causas.map((c) => c.id), ...jugadas.flatMap((p) => p.roles)])];
    const personajes = Object.fromEntries(
      (await this.personajes.porIds(ids)).map((p) => [p.id, { nombre: p.nombre, icono: p.icono, tipo: p.tipo }]),
    );
    const suma = (campo: 'nominaciones' | 'nominado' | 'votos' | 'ejecutado') => jugadas.reduce((t, p) => t + p[campo], 0);

    return {
      usuario: { userId, ...usuario },
      publicas,
      jugadas: jugadas.length,
      ganadas: jugadas.filter((p) => p.gano).length,
      porBando: {
        bueno: { jugadas: en('bueno').length, ganadas: en('bueno').filter((p) => p.gano).length },
        malvado: { jugadas: en('malvado').length, ganadas: en('malvado').filter((p) => p.gano).length },
      },
      empezo: {
        bueno: jugadas.filter((p) => p.alineamientoInicial === 'bueno').length,
        malvado: jugadas.filter((p) => p.alineamientoInicial === 'malvado').length,
      },
      cambiosDeBando: jugadas.filter((p) => p.alineamientoInicial && p.alineamientoFinal && p.alineamientoInicial !== p.alineamientoFinal).length,
      vivoAlFinal: jugadas.filter((p) => p.vivo).length,
      nominaciones: suma('nominaciones'),
      nominado: suma('nominado'),
      votos: suma('votos'),
      ejecutado: suma('ejecutado'),
      narradas: todas.filter((p) => p.papel === 'narrador').length,
      roles,
      causas,
      causasConVictoria: [...CAUSAS_CON_VICTORIA],
      guiones: contar(jugadas.map((p) => p.guion)),
      personajes,
      ultimas: todas.slice(0, ULTIMAS),
    };
  }

  /**
   * El historial de partidas de alguien (con las mismas reglas que el resumen: las
   * propias siempre, las de otro si son públicas), con lo guardado de cada una
   * como lo ve quien mira (ver verPartida).
   */
  async historial(userId: string, quienMira: string | null): Promise<HistorialPartidasDto | null> {
    const usuario = await this.estadisticas.nombreDe(userId);
    if (!usuario) return null;
    if (!(await this.estadisticas.sonPublicas(userId)) && quienMira !== userId) return null;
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
