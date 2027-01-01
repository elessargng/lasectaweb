import path from 'path';
import { carpetaUploads, RUTA_UPLOADS } from '@lasecta/backend-comun/config/uploads';

/**
 * Configuración del catálogo de personajes y sus traducciones: se lee del
 * entorno aquí, una vez, y se inyecta en quien la necesite (los servicios no
 * leen process.env).
 */
export interface ConfigPersonajes {
  /** Expresión cron de la sincronización (semanal); null si está deshabilitada. */
  cronSincronizacion: string | null;
  /** Tiempo tras el que una sincronización se considera caducada (al arrancar se rehace). */
  vigenciaMs: number;
  /** Pausa entre peticiones a la fuente al sincronizar traducciones (para no cargarla). */
  pausaEntrePeticionesMs: number;
  /** Carpeta donde se guardan las copias de los iconos. */
  carpetaIconos: string;
  /** Ruta pública con la que se sirven esos iconos. */
  rutaPublicaIconos: string;
  /**
   * Los iconos propios (personajes/iconos en la raíz del repositorio): se sirven con la misma ruta
   * y por delante de las copias, así que el que tenga el mismo nombre de archivo las sustituye.
   */
  carpetaIconosPropios: string;
}

const DESHABILITADO = ['off', 'none', 'false', 'disabled', 'never', '0'];
const UNA_SEMANA_MS = 7 * 24 * 60 * 60 * 1000;

/** Dónde están los iconos: las copias descargadas, su ruta pública y los propios del repositorio. */
const iconos = (env: NodeJS.ProcessEnv) => ({
  carpetaIconos: path.join(carpetaUploads(env), 'personajes'),
  rutaPublicaIconos: `${RUTA_UPLOADS}/personajes`,
  carpetaIconosPropios: path.resolve(__dirname, '../../../personajes/iconos'),
});

/** La sincronización, una vez por semana (los lunes a las 4:30): los datos apenas cambian y así se molesta poco a la fuente. */
export function leerConfigPersonajes(env: NodeJS.ProcessEnv = process.env): ConfigPersonajes {
  const cron = (env.PERSONAJES_SYNC_CRON || '30 4 * * 1').trim();
  return {
    cronSincronizacion: DESHABILITADO.includes(cron.toLowerCase()) ? null : cron,
    vigenciaMs: UNA_SEMANA_MS,
    pausaEntrePeticionesMs: 1000,
    ...iconos(env),
  };
}
