import { marcas, type Consulta } from '@lasecta/backend-comun/database/Consulta';
import type { Genero } from '../../../models/catalogo/Genero';
import { COLUMNAS_TRADUCCION, type FilaTraduccion } from './TraduccionFilas';

const COLUMNAS = COLUMNAS_TRADUCCION.join(', ');

/** El SQL de las traducciones de los personajes (tabla traducciones_personajes; genero '' si el idioma no los distingue). */
export class TraduccionConsultas {
  /** Las de ese género o las que no tienen. */
  deIdioma(idiomaId: string, genero: Genero): Consulta {
    return {
      sql: `SELECT ${COLUMNAS} FROM traducciones_personajes WHERE idiomaId = ? AND genero IN ('', ?) ORDER BY personajeId`,
      parametros: [idiomaId, genero],
    };
  }

  borrarDeIdioma(idiomaId: string): Consulta {
    return { sql: 'DELETE FROM traducciones_personajes WHERE idiomaId = ?', parametros: [idiomaId] };
  }

  /** Una repetida (mismo idioma, género y personaje) se queda con la primera. */
  crear(idiomaId: string, genero: Genero | null, fila: FilaTraduccion): Consulta {
    return {
      sql: `INSERT INTO traducciones_personajes (idiomaId, genero, ${COLUMNAS}) VALUES (?, ?, ${marcas(COLUMNAS_TRADUCCION.length)})
            ON CONFLICT(idiomaId, genero, personajeId) DO NOTHING`,
      parametros: [idiomaId, genero ?? '', ...COLUMNAS_TRADUCCION.map((c) => fila[c])],
    };
  }
}
