import path from 'path';
import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import { SqliteConexionBD } from '@lasecta/backend-comun/database/sqlite/SqliteConexionBD';
import { migracionesBotc } from './sqlite/migraciones';

/** Una ruta del entorno, absoluta (las relativas, desde la carpeta del servidor). */
const ruta = (valor: string) => (path.isAbsolute(valor) ? valor : path.resolve(process.cwd(), valor));

/** El archivo de la base de Clocktower online: BOTC_DATABASE_FILE; si no, botc.sqlite en la raíz del proyecto. */
export function archivoBaseDeDatos(): string {
  return ruta(process.env.BOTC_DATABASE_FILE || '../botc.sqlite');
}

/**
 * La base de la web, de la que se copian las tablas de Clocktower online la primera
 * vez (ver migraciones): WEB_DATABASE_FILE; si no, la de la web (DATABASE_FILE, si es
 * absoluta) o database.sqlite en la raíz del proyecto.
 */
export function archivoBaseDeLaWeb(): string {
  const web = process.env.WEB_DATABASE_FILE || (process.env.DATABASE_FILE && path.isAbsolute(process.env.DATABASE_FILE) ? process.env.DATABASE_FILE : '');
  return ruta(web || '../database.sqlite');
}

let compartida: IConexionBD | null = null;

/**
 * La conexión que comparten todos los repositorios. Aquí, y solo aquí, se elige el
 * motor: para cambiarlo basta con otra implementación de IConexionBD.
 */
export function conexionBD(): IConexionBD {
  compartida ??= new SqliteConexionBD(archivoBaseDeDatos(), migracionesBotc(archivoBaseDeLaWeb()));
  return compartida;
}
