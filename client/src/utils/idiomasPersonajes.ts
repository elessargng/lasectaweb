/**
 * Los idiomas en que se ven los personajes: las dos versiones de La Secta, que genera
 * el servidor (backend-botc: models/catalogo/versionesLaSecta). El original en inglés
 * ya no se ofrece: solo se ve lo que le falte a una versión.
 */
export const ESPANOL_LA_SECTA = 'lasecta-es';
export const INGLES_LA_SECTA = 'lasecta-en';

/** El de entrada. */
export const IDIOMA_DEFECTO = ESPANOL_LA_SECTA;

/** El id del original, que antes se podía elegir. */
const ORIGINAL = 'en';

/**
 * El idioma que vale hoy para uno guardado: quien tenía el original (inglés) pasa a
 * la versión en inglés; quien tenía cualquier otra traducción (ya no existen), a la
 * versión en español.
 */
export function idiomaVigente(guardado: unknown): string {
  if (guardado === ESPANOL_LA_SECTA || guardado === INGLES_LA_SECTA) return guardado;
  if (guardado === ORIGINAL) return INGLES_LA_SECTA;
  return IDIOMA_DEFECTO;
}
