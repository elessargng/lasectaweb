/**
 * Lo que aún no cumple las reglas de tamaño y responsabilidad (2026-12-15) en
 * backend-comun. El refactor (ver el plan refactor-reglas-botc) vacía estas listas: cuando algo
 * se arregla, se quita de aquí (el test falla si sobra o si falta algo). No se añade nada nuevo.
 */
export const PENDIENTES = {
  /** Funciones de más de 10 líneas, por archivo (las justificadas van en JUSTIFICADAS). */
  funcionesLargas: {} as Record<string, string[]>,
  /** Repositorios y modelos que leen el entorno (process.env) en lugar de recibir su configuración. */
  leenElEntorno: [] as string[],
};

/**
 * Funciones de más de 10 líneas que se quedan así, con su motivo (archivo:nombre → motivo).
 * Solo en controllers, repositories y database, y revisadas una a una.
 */
export const JUSTIFICADAS: Record<string, string> = {};
