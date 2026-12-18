import { BaseBDRepository } from '../../BaseBDRepository';
import type { IDjinnRepository } from '../../../interfaces/repositories/catalogo/IDjinnRepository';
import type { ReglaDjinnDto } from '../../../dto/catalogo/ReglaDjinnDto';
import { DjinnConsultas } from './DjinnConsultas';
import { SincronizadoFilas, type FilaUltima } from './SincronizadoFilas';

/** Una fila de reglas_djinn. */
interface FilaDjinn {
  personajeA: string;
  personajeB: string;
  texto: string;
}

/**
 * Las reglas del Djinn (tabla reglas_djinn), copia local de las de la fuente.
 * Solo guarda y lee: no sabe de dónde vienen ni cómo se sincronizan.
 */
export class DjinnRepository extends BaseBDRepository implements IDjinnRepository {
  private readonly consultas = new DjinnConsultas();
  private readonly sincronizado = new SincronizadoFilas();

  /** Las reglas entre dos de estos personajes (las dos mitades del par, entre los ids). */
  async entrePersonajes(ids: string[]): Promise<ReglaDjinnDto[]> {
    if (ids.length < 2) return [];
    const filas = await this.todasDe<FilaDjinn>(this.consultas.entrePersonajes(ids));
    return filas.map((f) => ({ personajes: [f.personajeA, f.personajeB], texto: f.texto }));
  }

  /** Cuándo se sincronizó por última vez, o null si no hay ninguna regla. */
  async ultimaSincronizacion(): Promise<Date | null> {
    return this.sincronizado.fecha(await this.unaDe<FilaUltima>(this.consultas.ultimaSincronizacion()));
  }

  /**
   * Sustituye todas las reglas por estas, de una vez (si algo falla a medias, se
   * quedan las anteriores). Un par repetido se queda con la primera.
   */
  async reemplazarTodas(reglas: ReglaDjinnDto[], sincronizadoEn: string): Promise<void> {
    await this.enTransaccion([this.consultas.borrarTodas(), ...reglas.map((r) => this.consultas.crear(r, sincronizadoEn))]);
  }
}
