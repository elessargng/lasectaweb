import { marcas, type Consulta } from '@lasecta/backend-comun/database/Consulta';
import type { ReglaDjinnDto } from '../../../dto/catalogo/ReglaDjinnDto';

/** El SQL de las reglas del Djinn (tabla reglas_djinn). */
export class DjinnConsultas {
  /** Las dos mitades del par, entre los ids. */
  entrePersonajes(ids: string[]): Consulta {
    const lista = marcas(ids.length);
    return {
      sql: `SELECT personajeA, personajeB, texto FROM reglas_djinn WHERE personajeA IN (${lista}) AND personajeB IN (${lista}) ORDER BY personajeA, personajeB`,
      parametros: [...ids, ...ids],
    };
  }

  ultimaSincronizacion(): Consulta {
    return { sql: 'SELECT MAX(sincronizadoEn) AS ultima FROM reglas_djinn', parametros: [] };
  }

  borrarTodas(): Consulta {
    return { sql: 'DELETE FROM reglas_djinn', parametros: [] };
  }

  /** Un par repetido se queda con la primera. */
  crear({ personajes: [a, b], texto }: ReglaDjinnDto, sincronizadoEn: string): Consulta {
    return {
      sql: `INSERT INTO reglas_djinn (personajeA, personajeB, texto, sincronizadoEn) VALUES (?, ?, ?, ?)
            ON CONFLICT(personajeA, personajeB) DO NOTHING`,
      parametros: [a, b, texto, sincronizadoEn],
    };
  }
}
