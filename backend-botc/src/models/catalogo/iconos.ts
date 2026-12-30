import path from 'path';
import type { PersonajeDeFuenteDto } from '../../dto/catalogo/PersonajeDeFuenteDto';
import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import type { PersonajeGuardadoDto } from '../../dto/catalogo/PersonajeGuardadoDto';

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

/** Un icono de un personaje en la fuente, con la copia que hubiera de él (de qué origen era y dónde está). */
export interface IconoDeFuente {
  personajeId: string;
  /** La variante: «-bueno», «-malvado» o nada (el de por defecto). */
  sufijo: string;
  origen: string | null;
  origenPrevio?: string | null;
  rutaPrevia?: string | null;
}

/** La copia de un icono: su ruta pública (o null si no hay) y si ha habido que descargarlo. */
export interface CopiaIcono {
  ruta: string | null;
  descargado: boolean;
}

/** Los tres iconos de un personaje de la fuente (el de por defecto, el bueno y el malvado, en ese orden). */
export function iconosDe(p: PersonajeDeFuenteDto, previo?: PersonajeGuardadoDto): IconoDeFuente[] {
  return [
    { personajeId: p.id, sufijo: '', origen: p.iconoOrigen, origenPrevio: previo?.iconoOrigen, rutaPrevia: previo?.icono },
    { personajeId: p.id, sufijo: '-bueno', origen: p.iconoBuenoOrigen, origenPrevio: previo?.iconoBuenoOrigen, rutaPrevia: previo?.iconoBueno },
    { personajeId: p.id, sufijo: '-malvado', origen: p.iconoMalvadoOrigen, origenPrevio: previo?.iconoMalvadoOrigen, rutaPrevia: previo?.iconoMalvado },
  ];
}

/** El archivo de la copia que ya había de ese mismo origen (falta ver que siga ahí), o null si no hay o es de otro. */
export function archivoPrevio(icono: IconoDeFuente): string | null {
  return icono.origen && icono.origenPrevio === icono.origen && icono.rutaPrevia ? archivoDeRuta(icono.rutaPrevia) : null;
}

/** El personaje como se guarda: con las copias de sus tres iconos (en el orden de iconosDe) y cuándo se ha sincronizado. */
export function personajeAGuardar(p: PersonajeDeFuenteDto, copias: CopiaIcono[], sincronizadoEn: string): PersonajeGuardadoDto {
  const [icono, iconoBueno, iconoMalvado] = copias.map((c) => c.ruta);
  return { ...p, icono, iconoBueno, iconoMalvado, sincronizadoEn };
}
