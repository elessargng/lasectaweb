/**
 * Los idiomas en que se ven los personajes: las dos versiones de La Secta, que genera
 * el servidor (backend-botc: models/catalogo/versionesLaSecta), y la traducción propia
 * que cada uno puede subir en su navegador (botc/traduccionPropia). El original en
 * inglés ya no se ofrece: es lo que se ve si a un idioma le falta algo.
 */
export const ESPANOL_LA_SECTA = 'lasecta-es';
export const INGLES_LA_SECTA = 'lasecta-en';
/** La traducción que ha subido quien mira (solo existe en su navegador). */
export const TRADUCCION_PROPIA = 'propia';

/** El de entrada. */
export const IDIOMA_DEFECTO = ESPANOL_LA_SECTA;

/** El id del original (el catálogo, en inglés), que antes se podía elegir. */
export const ORIGINAL = 'en';

/** En qué se puede ver lo que no traiga una traducción propia. */
export const BASES_TRADUCCION: { id: string; nombre: string }[] = [
  { id: 'bumble3ee', nombre: 'Bumblebee (español)' },
  { id: ORIGINAL, nombre: 'Inglés oficial' },
  { id: ESPANOL_LA_SECTA, nombre: 'Español (La Secta)' },
  { id: INGLES_LA_SECTA, nombre: 'English (La Secta)' },
];
export const BASE_DEFECTO = BASES_TRADUCCION[0].id;

/**
 * El idioma que vale hoy para uno guardado: quien tenía el original (inglés) pasa a
 * la versión en inglés; quien tenía cualquier otra traducción (ya no existen), a la
 * versión en español.
 */
export function idiomaVigente(guardado: unknown): string {
  if (guardado === ESPANOL_LA_SECTA || guardado === INGLES_LA_SECTA || guardado === TRADUCCION_PROPIA) return guardado;
  if (guardado === ORIGINAL) return INGLES_LA_SECTA;
  return IDIOMA_DEFECTO;
}
