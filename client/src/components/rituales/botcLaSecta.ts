/**
 * Clocktower online, la sala de juego de La Secta: una partida online se puede
 * jugar ahí en vez de en botc.app. Se guarda como el enlace de la partida
 * (absoluto: también va a Villacuervos), y al entrar se abre la de esta misma web
 * (en local, la local).
 */
export const BOTC_LA_SECTA = 'https://www.lasecta.es/botc.html';

/** La ruta de Clocktower online en esta web: la lista de salas (para abrirla con la sesión de quien entra). */
export const RUTA_BOTC = '/botc.html';

/** La ruta de antes: los rituales guardados aún la llevan (redirige a RUTA_BOTC). */
const RUTA_ANTIGUA = '/sala.html';

/** Una sala concreta (/botc/nombre). */
const RUTA_DE_SALA = /^\/botc\/[a-z0-9-]+\/?$/;

/** La lista de salas (también por /botc y por la ruta de antes) o una sala concreta. */
const esRutaBotc = (ruta: string) => [RUTA_BOTC, '/botc', '/botc/', RUTA_ANTIGUA].includes(ruta) || RUTA_DE_SALA.test(ruta);

/** Si un enlace es de Clocktower online de La Secta: la lista de salas o una sala (con www o sin él, y también el de antes). */
export function esBotcLaSecta(enlace: string | null | undefined): boolean {
  if (!enlace) return false;
  try {
    const url = new URL(enlace);
    return /(^|\.)lasecta\.es$/.test(url.hostname) && esRutaBotc(url.pathname);
  } catch {
    return false;
  }
}

/**
 * La ruta en esta web de un enlace de Clocktower online de La Secta (ver
 * esBotcLaSecta): la sala que diga o, si no dice ninguna, la lista de salas.
 */
export function rutaBotcDe(enlace: string): string {
  const ruta = new URL(enlace).pathname;
  return RUTA_DE_SALA.test(ruta) ? ruta : RUTA_BOTC;
}
