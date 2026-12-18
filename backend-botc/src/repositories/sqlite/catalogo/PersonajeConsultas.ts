import { marcas, type Consulta } from '@lasecta/backend-comun/database/Consulta';
import type { TipoPersonaje } from '../../../models/catalogo/TipoPersonaje';
import { COLUMNAS_PERSONAJE, type FilaPersonaje } from './PersonajeFilas';

const COLUMNAS = COLUMNAS_PERSONAJE.join(', ');
/** Al guardar uno que ya existe, se cambia todo menos el id. */
const CAMBIOS = COLUMNAS_PERSONAJE.slice(1).map((c) => `${c} = excluded.${c}`).join(', ');

/** El SQL del catálogo de personajes (tabla personajes). */
export class PersonajeConsultas {
  todos(): Consulta {
    return { sql: `SELECT ${COLUMNAS} FROM personajes ORDER BY id`, parametros: [] };
  }

  conIds(ids: string[]): Consulta {
    return { sql: `SELECT ${COLUMNAS} FROM personajes WHERE id IN (${marcas(ids.length)})`, parametros: ids };
  }

  deEdicion(edicion: string, tipos: readonly TipoPersonaje[]): Consulta {
    return { sql: `SELECT ${COLUMNAS} FROM personajes WHERE edicion = ? AND tipo IN (${marcas(tipos.length)}) ORDER BY id`, parametros: [edicion, ...tipos] };
  }

  ultimaSincronizacion(): Consulta {
    return { sql: 'SELECT MAX(sincronizadoEn) AS ultima FROM personajes', parametros: [] };
  }

  /** Lo guarda, o lo actualiza si ya existe. */
  guardar(fila: FilaPersonaje): Consulta {
    return {
      sql: `INSERT INTO personajes (${COLUMNAS}) VALUES (${marcas(COLUMNAS_PERSONAJE.length)}) ON CONFLICT(id) DO UPDATE SET ${CAMBIOS}`,
      parametros: COLUMNAS_PERSONAJE.map((c) => fila[c]),
    };
  }
}
