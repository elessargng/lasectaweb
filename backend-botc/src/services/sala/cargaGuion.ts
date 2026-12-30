import type { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import { GuionInvalidoError } from '../../models/catalogo/GuionInvalidoError';
import type { ServicioGuiones } from './puertos';

/** El guion que se pide cargar en la sala: uno por defecto o uno importado de un JSON. */
export type PeticionGuion = { predeterminado: string } | { json: unknown; archivo?: string };

/**
 * Carga un guion (lo interpreta y resuelve ResolutorGuiones) y lo pone en la sala con
 * `poner`. Devuelve el error para quien lo carga, o null. Lo usan la preparación de la
 * partida y el narrador virtual.
 */
export async function cargarGuion(guiones: ServicioGuiones, peticion: PeticionGuion, poner: (guion: GuionResueltoDto) => void): Promise<string | null> {
  try {
    poner('predeterminado' in peticion ? await guiones.guionPredeterminado(peticion.predeterminado) : await guiones.importar(peticion.json, peticion.archivo));
    return null;
  } catch (e) {
    return porQueNoSeCarga(e);
  }
}

/** Un guion inválido trae un mensaje para quien lo carga; cualquier otro fallo, no. */
function porQueNoSeCarga(e: unknown): string {
  if (e instanceof GuionInvalidoError) return e.message;
  console.error('[Sala] Error al cargar un guion:', e);
  return 'No se pudo cargar el guion. Inténtalo de nuevo.';
}
