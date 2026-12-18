import path from 'path';

/** Dónde están las bases de datos de Clocktower online. Se lee del entorno aquí, una vez, y se inyecta. */
export interface ConfigBD {
  /** La de Clocktower online. */
  archivo: string;
  /** La de la web, de la que se copian las tablas de Clocktower online la primera vez (ver migraciones). */
  archivoWeb: string;
}

/** Una ruta del entorno, absoluta (las relativas, desde la carpeta del servidor). */
const ruta = (valor: string) => (path.isAbsolute(valor) ? valor : path.resolve(process.cwd(), valor));

/**
 * BOTC_DATABASE_FILE (si no, botc.sqlite en la raíz del proyecto) y la de la web:
 * WEB_DATABASE_FILE; si no, DATABASE_FILE si es absoluta, o database.sqlite en la raíz.
 */
export function leerConfigBD(env: NodeJS.ProcessEnv = process.env): ConfigBD {
  const web = env.WEB_DATABASE_FILE || (env.DATABASE_FILE && path.isAbsolute(env.DATABASE_FILE) ? env.DATABASE_FILE : '');
  return { archivo: ruta(env.BOTC_DATABASE_FILE || '../botc.sqlite'), archivoWeb: ruta(web || '../database.sqlite') };
}
