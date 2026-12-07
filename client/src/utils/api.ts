import { notifySessionExpired } from './session';

/**
 * Helper utility to safely parse API fetch responses and handle error statuses cleanly.
 */
export async function parseApiResponse<T = any>(response: Response): Promise<T> {
  let data: any = null;
  const contentType = response.headers.get('content-type') || '';

  try {
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        // Plain text response (or HTML error page)
        data = { message: text };
      }
    }
  } catch {
    data = null;
  }

  if (!response.ok) {
    const authError = data?.error || data?.message;
    const hasAuthMessage = typeof authError === 'string' && authError !== 'Forbidden' && authError !== 'Unauthorized';

    if (response.status === 401) {
      // El servidor no acepta la sesión: se cierra también en la web, para no
      // seguir mostrándote dentro. (Un 401 sin código es un login fallido.)
      if (data?.code === 'SESSION_EXPIRED' || data?.code === 'NO_SESSION') {
        notifySessionExpired();
      }
      throw new Error(hasAuthMessage ? authError : 'Necesitas iniciar sesión para hacer esto.');
    }

    if (response.status === 403) {
      throw new Error(hasAuthMessage ? authError : 'No tienes permisos para realizar esta acción.');
    }

    const errorMessage = data?.error || data?.message || `Error en el servidor (${response.status})`;
    throw new Error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
  }

  return data as T;
}

/** La API de la web (cuentas, rituales, Biblioteca, La Plaza…). */
export const API_WEB: string = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';

/** La API de Clocktower online (catálogo de personajes, sala, estadísticas): es otro servidor. */
export const API_BOTC: string = import.meta.env.VITE_BOTC_API_URL || 'http://127.0.0.1:5010/api';

/** Lo que sirve Clocktower online: las subidas de la sala, los iconos de los personajes y los archivos de las skins. */
const SUBIDAS_BOTC = ['/uploads/sala/', '/uploads/personajes/', '/uploads/skins/', '/skins-archivos/'];

/**
 * La dirección completa de un archivo servido por uno de los servidores
 * (/uploads/… o los de las skins, /skins-archivos/…), que pueden estar en otro
 * origen que la web. Otras rutas (de la propia web, https, base64) se devuelven tal cual.
 */
export function urlDelServidor(ruta: string): string {
  if (!ruta.startsWith('/uploads/') && !ruta.startsWith('/skins-archivos/')) return ruta;
  const api = SUBIDAS_BOTC.some((s) => ruta.startsWith(s)) ? API_BOTC : API_WEB;
  return `${api.replace(/\/api\/?$/, '')}${ruta}`;
}

/**
 * Helper to get the correct URL for avatar images.
 * Handles server-side uploads (/uploads/...), default frontend assets (/avatars/...), and base64.
 */
export function getAvatarUrl(avatarPath?: string | null): string {
  if (!avatarPath) return '/avatar.png';
  return urlDelServidor(avatarPath);
}
