import type { Consulta } from '@lasecta/backend-comun/database/Consulta';
import type { IdiomaDto } from '../../../dto/catalogo/IdiomaDto';

const COLUMNAS = 'id, nombre, codigo, tieneGeneros';

/** El SQL de los idiomas de los personajes (tabla idiomas). */
export class IdiomaConsultas {
  todos(): Consulta {
    return { sql: `SELECT ${COLUMNAS} FROM idiomas ORDER BY nombre COLLATE NOCASE`, parametros: [] };
  }

  uno(id: string): Consulta {
    return { sql: `SELECT ${COLUMNAS} FROM idiomas WHERE id = ?`, parametros: [id] };
  }

  ultimaSincronizacion(): Consulta {
    return { sql: 'SELECT MAX(sincronizadoEn) AS ultima FROM idiomas', parametros: [] };
  }

  /** Lo guarda, o lo actualiza si ya existe. */
  guardar({ id, nombre, codigo, tieneGeneros }: IdiomaDto, sincronizadoEn: string): Consulta {
    return {
      sql: `INSERT INTO idiomas (id, nombre, codigo, tieneGeneros, sincronizadoEn) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, codigo = excluded.codigo,
              tieneGeneros = excluded.tieneGeneros, sincronizadoEn = excluded.sincronizadoEn`,
      parametros: [id, nombre, codigo, tieneGeneros ? 1 : 0, sincronizadoEn],
    };
  }
}
