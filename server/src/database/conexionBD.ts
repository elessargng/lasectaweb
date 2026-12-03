import type { IConexionBD } from '../interfaces/database/IConexionBD';
import { SqliteConexionBD } from './sqlite/SqliteConexionBD';

let compartida: IConexionBD | null = null;

/**
 * La conexión que comparten todos los repositorios. Aquí, y solo aquí, se elige el
 * motor: para cambiarlo basta con otra implementación de IConexionBD.
 */
export function conexionBD(): IConexionBD {
  compartida ??= new SqliteConexionBD();
  return compartida;
}
