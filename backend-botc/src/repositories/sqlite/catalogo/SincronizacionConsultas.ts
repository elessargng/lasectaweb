import type { Consulta } from '@lasecta/backend-comun/database/Consulta';

/** El SQL del estado de las sincronizaciones (tabla sincronizaciones). */
export class SincronizacionConsultas {
  todas(): Consulta {
    return { sql: 'SELECT id, ultimoIntento, ultimoExito, error FROM sincronizaciones ORDER BY id', parametros: [] };
  }

  exito(id: string, fecha: string): Consulta {
    return {
      sql: `INSERT INTO sincronizaciones (id, ultimoIntento, ultimoExito, error) VALUES (?, ?, ?, NULL)
            ON CONFLICT(id) DO UPDATE SET ultimoIntento = excluded.ultimoIntento, ultimoExito = excluded.ultimoExito, error = NULL`,
      parametros: [id, fecha, fecha],
    };
  }

  /** No toca la fecha del último éxito. */
  fallo(id: string, fecha: string, error: string): Consulta {
    return {
      sql: `INSERT INTO sincronizaciones (id, ultimoIntento, ultimoExito, error) VALUES (?, ?, NULL, ?)
            ON CONFLICT(id) DO UPDATE SET ultimoIntento = excluded.ultimoIntento, error = excluded.error`,
      parametros: [id, fecha, error],
    };
  }
}
