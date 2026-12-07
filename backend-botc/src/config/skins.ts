import path from 'path';

/**
 * Dónde están las skins de la sala: las del repositorio (la de serie y las que vienen
 * con el código, que no se cambian) y las que se crean desde el gestor (en una carpeta
 * que no pisa un despliegue). Se lee del entorno aquí, una vez.
 */
export interface ConfigSkins {
  /** Las del repositorio (skins/ en la raíz): solo se leen. */
  carpetaRepo: string;
  /** Las del gestor (SKINS_DIR, por defecto backend-botc/skins-locales): se leen y se escriben. */
  carpetaLocal: string;
  /** La ruta pública con la que se sirven sus archivos. */
  rutaPublica: string;
}

/** La ruta pública de los archivos de las skins: /skins-archivos/<skin>/<archivo>. */
export const RUTA_ARCHIVOS_SKINS = '/skins-archivos';

export function leerConfigSkins(env: NodeJS.ProcessEnv = process.env): ConfigSkins {
  const absoluta = (carpeta: string) => (path.isAbsolute(carpeta) ? carpeta : path.resolve(process.cwd(), carpeta));
  return {
    // Desde src/config o dist/config, la raíz del repositorio está tres carpetas arriba
    carpetaRepo: env.SKINS_REPO_DIR ? absoluta(env.SKINS_REPO_DIR) : path.resolve(__dirname, '../../../skins'),
    carpetaLocal: absoluta(env.SKINS_DIR || './skins-locales'),
    rutaPublica: RUTA_ARCHIVOS_SKINS,
  };
}
