/**
 * Lo que aún no cumple las reglas de tamaño y responsabilidad (2026-12-15) en
 * backend-botc. El refactor (ver el plan refactor-reglas-botc) vacía estas listas: cuando algo
 * se arregla, se quita de aquí (el test falla si sobra o si falta algo). No se añade nada nuevo.
 */
export const PENDIENTES = {
  /** Clases de más de 100 líneas (archivo:Clase): partirlas por responsabilidad única. */
  clasesLargas: [
  ],
  /** Archivos con más de 100 líneas de código fuera de las clases: agruparlo mejor. */
  codigoSuelto: [
  ],
  /** Funciones de más de 4 parámetros (archivo:nombre). */
  muchosParametros: [
  ],
  /** Funciones de más de 10 líneas, por archivo (las justificadas van en JUSTIFICADAS). */
  funcionesLargas: {
  } as Record<string, string[]>,
  /** Servicios que usan otros servicios. */
  serviciosQueUsanServicios: [] as string[],
  /** Modelos que leen el entorno (process.env) en lugar de recibirlo. */
  modelosQueLeenElEntorno: [] as string[],
  /** Archivos con SQL fuera de las clases XConsultas y de database/. */
  sqlFueraDeConsultas: [] as string[],
};

/**
 * Funciones de más de 10 líneas que se quedan así, con su motivo (archivo:nombre → motivo).
 * Solo en controllers, repositories y database, y revisadas una a una.
 */
export const JUSTIFICADAS: Record<string, string> = {
  'database/sqlite/migraciones.ts:migracionesBotc': 'Envuelve a migrar: es el SQL de las migraciones ya aplicadas, que no se edita ni se mueve',
  'database/sqlite/migraciones.ts:migrar': 'Lleva, en orden, el SQL de las migraciones ya aplicadas, que no se edita ni se mueve',
  'database/sqlite/migraciones.ts:(anónima)': 'Cada migración con su SQL entero: es el SQL de las migraciones ya aplicadas, que no se edita ni se mueve',
};
