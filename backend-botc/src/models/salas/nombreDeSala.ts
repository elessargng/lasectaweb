/** Cuánto puede medir el nombre de una sala. */
export const NOMBRE_SALA = { min: 3, max: 30 };

/** Los nombres que no puede tener una sala: bajo /botc/ ya son otra cosa (la API, las subidas, las skins). */
const RESERVADOS = ['api', 'uploads', 'skins-archivos', 'docs'];

/** Minúsculas, números y guiones sueltos entre ellos: lo que cabe en un enlace sin escribirlo raro. */
const FORMA = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Por qué ese nombre no vale para una sala (el mensaje es para quien la crea), o
 * null si vale. El nombre es el final de su enlace: /botc/nombre.
 */
export function motivoNombreInvalido(nombre: unknown): string | null {
  if (typeof nombre !== 'string' || !nombre) return 'Escribe un nombre para la sala.';
  if (nombre.length < NOMBRE_SALA.min || nombre.length > NOMBRE_SALA.max) {
    return `El nombre tiene que tener entre ${NOMBRE_SALA.min} y ${NOMBRE_SALA.max} caracteres.`;
  }
  if (!FORMA.test(nombre)) return 'Solo valen minúsculas sin tilde, números y guiones (sin espacios).';
  if (RESERVADOS.includes(nombre)) return 'Ese nombre está reservado: elige otro.';
  return null;
}
