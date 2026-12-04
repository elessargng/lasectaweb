import path from 'path';
import fs from 'fs';
import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import { SqliteConexionBD } from '@lasecta/backend-comun/database/sqlite/SqliteConexionBD';
import { migrar } from './sqlite/migraciones';

/** El archivo de la base de datos: DATABASE_FILE; si no, el de la raíz del proyecto o, si no está, el de server. */
export function archivoBaseDeDatos(): string {
  if (process.env.DATABASE_FILE) {
    return path.isAbsolute(process.env.DATABASE_FILE)
      ? process.env.DATABASE_FILE
      : path.resolve(process.cwd(), process.env.DATABASE_FILE);
  }
  const raiz = path.resolve(process.cwd(), '../database.sqlite');
  if (fs.existsSync(raiz)) return raiz;
  const local = path.resolve(process.cwd(), 'database.sqlite');
  if (fs.existsSync(local)) return local;
  return raiz;
}

let compartida: IConexionBD | null = null;

/**
 * La conexión que comparten todos los repositorios. Aquí, y solo aquí, se elige el
 * motor: para cambiarlo basta con otra implementación de IConexionBD.
 */
export function conexionBD(): IConexionBD {
  compartida ??= new SqliteConexionBD(archivoBaseDeDatos(), migrar);
  return compartida;
}
