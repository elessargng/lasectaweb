import type { ResultadoEjecucionDto } from '../../dto/database/ResultadoEjecucionDto';

/**
 * La conexión con la base de datos, sea cual sea el motor (hoy SQLite, ver
 * database/sqlite/SqliteConexionBD). Los repositorios solo conocen esto (ver
 * repositories/BaseBDRepository). Los parámetros van con `?`.
 */
export interface IConexionBD {
  /** Deja la conexión lista (y el esquema al día). Las demás operaciones la abren si hace falta. */
  abrir(): Promise<void>;
  /** Todas las filas de una consulta. */
  todas<T>(sql: string, parametros?: readonly unknown[]): Promise<T[]>;
  /** La primera fila de una consulta, o undefined si no hay ninguna. */
  una<T>(sql: string, parametros?: readonly unknown[]): Promise<T | undefined>;
  /** Una sentencia que escribe. */
  ejecutar(sql: string, parametros?: readonly unknown[]): Promise<ResultadoEjecucionDto>;
  /** Varias sentencias seguidas, sin parámetros. */
  script(sql: string): Promise<void>;
  /** Hace el trabajo en una transacción: se confirma si va bien y se deshace (y falla) si no. */
  transaccion<T>(trabajo: (bd: IConexionBD) => Promise<T>): Promise<T>;
}
