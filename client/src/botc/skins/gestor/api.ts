import { API_BOTC, parseApiResponse } from '../../../utils/api';
import type { DefinicionSkin, SkinGestion } from '../tipos';

/** Un archivo subido para una skin: su ruta y qué es. */
export interface RecursoSkin {
  url: string;
  tipo: 'imagen' | 'video' | 'audio' | 'fuente';
}

const cabeceras = (token: string, json = false): HeadersInit => ({
  Authorization: `Bearer ${token}`,
  ...(json ? { 'Content-Type': 'application/json' } : {}),
});

const enviar = async <T,>(token: string, ruta: string, metodo: string, cuerpo?: unknown): Promise<T> =>
  parseApiResponse<T>(
    await fetch(`${API_BOTC}${ruta}`, {
      method: metodo,
      headers: cabeceras(token, cuerpo !== undefined),
      ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
    }),
  );

/** Todas las skins, también las que no están publicadas (solo administración). */
export const listarSkins = (token: string): Promise<SkinGestion[]> => enviar(token, '/skins/gestion', 'GET');

/** Una nueva (sin publicar) que hereda de otra y no cambia nada todavía: sigue lo que cambie la otra. */
export const versionarSkin = (token: string, id: string, nombre: string): Promise<SkinGestion> =>
  enviar(token, `/skins/${encodeURIComponent(id)}/versionar`, 'POST', { nombre });

/** Una copia entera de otra (sus archivos y lo que cambia), sin publicar. */
export const clonarSkin = (token: string, id: string, nombre: string): Promise<SkinGestion> =>
  enviar(token, `/skins/${encodeURIComponent(id)}/clonar`, 'POST', { nombre });

/** Cambia el nombre, de quién hereda, lo que cambia o si está publicada. */
export const cambiarSkin = (
  token: string,
  id: string,
  cambios: { nombre?: string; hereda?: string; definicion?: DefinicionSkin; publicada?: boolean },
): Promise<SkinGestion> => enviar(token, `/skins/${encodeURIComponent(id)}`, 'PUT', cambios);

/** Borra una skin del gestor (si no hereda ninguna de ella). */
export const borrarSkin = async (token: string, id: string): Promise<void> => {
  const r = await fetch(`${API_BOTC}/skins/${encodeURIComponent(id)}`, { method: 'DELETE', headers: cabeceras(token) });
  if (!r.ok) await parseApiResponse(r);
};

/** Sube un archivo para una skin (imagen, vídeo, sonido o fuente): toma su nombre fijo al guardarla. */
export const subirArchivoSkin = async (token: string, id: string, archivo: File): Promise<RecursoSkin> => {
  const datos = new FormData();
  datos.append('archivo', archivo);
  return parseApiResponse<RecursoSkin>(
    await fetch(`${API_BOTC}/skins/${encodeURIComponent(id)}/archivos`, { method: 'POST', headers: cabeceras(token), body: datos }),
  );
};
