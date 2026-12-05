import { API_BOTC, parseApiResponse } from '../../../utils/api';
import type { DefinicionSkin, Skin } from '../tipos';

/** Un archivo subido para las skins: su ruta y qué es. */
export interface RecursoSkin {
  url: string;
  tipo: 'imagen' | 'video' | 'audio' | 'fuente';
}

const cabeceras = (token: string, json = false): HeadersInit => ({
  Authorization: `Bearer ${token}`,
  ...(json ? { 'Content-Type': 'application/json' } : {}),
});

/** Todas las skins, también las que no están publicadas (solo administración). */
export const listarSkins = async (token: string): Promise<Skin[]> =>
  parseApiResponse<Skin[]>(await fetch(`${API_BOTC}/skins/gestion`, { headers: cabeceras(token) }));

/** Crea una skin (sin publicar). */
export const crearSkin = async (token: string, nombre: string, definicion: DefinicionSkin): Promise<Skin> =>
  parseApiResponse<Skin>(
    await fetch(`${API_BOTC}/skins`, { method: 'POST', headers: cabeceras(token, true), body: JSON.stringify({ nombre, definicion }) }),
  );

/** Cambia el nombre, la definición o si está publicada. */
export const cambiarSkin = async (
  token: string,
  id: number,
  cambios: { nombre?: string; definicion?: DefinicionSkin; publicada?: boolean },
): Promise<Skin> =>
  parseApiResponse<Skin>(
    await fetch(`${API_BOTC}/skins/${id}`, { method: 'PUT', headers: cabeceras(token, true), body: JSON.stringify(cambios) }),
  );

/** Borra una skin (y los archivos que solo usaba ella). */
export const borrarSkin = async (token: string, id: number): Promise<void> => {
  const r = await fetch(`${API_BOTC}/skins/${id}`, { method: 'DELETE', headers: cabeceras(token) });
  if (!r.ok) await parseApiResponse(r);
};

/** Sube un archivo para las skins (imagen, vídeo, sonido o fuente). */
export const subirRecursoSkin = async (token: string, archivo: File): Promise<RecursoSkin> => {
  const datos = new FormData();
  datos.append('archivo', archivo);
  return parseApiResponse<RecursoSkin>(await fetch(`${API_BOTC}/skins/recursos`, { method: 'POST', headers: cabeceras(token), body: datos }));
};
