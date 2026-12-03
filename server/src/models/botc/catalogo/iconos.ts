import path from 'path';
import type { PersonajeDto } from '../../../dto/botc/catalogo/PersonajeDto';
import type { PersonajeGuardadoDto } from '../../../dto/botc/catalogo/PersonajeGuardadoDto';

const EXTENSIONES = ['.png', '.webp', '.jpg', '.jpeg', '.gif'];

/**
 * Cómo se llama la copia local de un icono: el id del personaje, su variante
 * («-bueno», «-malvado» o nada) y la extensión del original (si no es de
 * imagen, .png).
 */
export function archivoDeIcono(personajeId: string, origen: string, sufijo: string): string {
  const ext = path.extname(new URL(origen).pathname).toLowerCase();
  return `${personajeId}${sufijo}${EXTENSIONES.includes(ext) ? ext : '.png'}`;
}

/** El nombre de archivo de una ruta pública («/uploads/personajes/imp.png» → «imp.png»). */
export const archivoDeRuta = (ruta: string): string => path.basename(ruta);

/** El personaje sin lo que solo sirve para sincronizarlo (de dónde salieron sus iconos y cuándo). */
export function sinDatosDeSincronizacion(p: PersonajeGuardadoDto): PersonajeDto {
  const { iconoOrigen: _, iconoBuenoOrigen: __, iconoMalvadoOrigen: ___, sincronizadoEn: ____, ...personaje } = p;
  return personaje;
}
