import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import { SqliteConexionBD } from '@lasecta/backend-comun/database/sqlite/SqliteConexionBD';
import { leerConfigBD, type ConfigBD } from '../config/bd';
import { migracionesBotc } from './sqlite/migraciones';

let compartida: IConexionBD | null = null;

/**
 * La conexión que comparten todos los repositorios. Aquí, y solo aquí, se elige el
 * motor: para cambiarlo basta con otra implementación de IConexionBD.
 */
export function conexionBD(config: ConfigBD = leerConfigBD()): IConexionBD {
  compartida ??= new SqliteConexionBD(config.archivo, migracionesBotc(config.archivoWeb));
  return compartida;
}
