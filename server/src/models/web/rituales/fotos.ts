import { comprobarImagen, leerDataUrl, type FormatoImagen } from '@lasecta/backend-comun/models/imagenes';
import type { RitualDto } from '../../../dto/web/rituales/RitualDto';
import type { RitualPhotoDto } from '../../../dto/web/rituales/RitualPhotoDto';
import { FOTO_RITUAL, MAX_PHOTOS_PER_PERSON, MAX_PHOTOS_PER_UPLOAD, MAX_RITUAL_PHOTO_ALT } from './rituals';

/** Una foto que llega, ya comprobada y por guardar. */
export interface FotoNueva {
  alt: string;
  public: boolean;
  formato: FormatoImagen;
  datos: Buffer;
}

/** Solo los eventos de La Secta llevan fotos. */
export function llevaFotos(ritual: RitualDto): boolean {
  return ritual.type === 'jornada' && ritual.source === 'secta';
}

/** El ritual al que se suben fotos tiene que existir y ser un evento. */
export function comprobarEventoConFotos(ritual: RitualDto | undefined): void {
  if (!ritual) throw new Error('El ritual no existe.');
  if (ritual.type !== 'jornada') throw new Error('Solo los eventos llevan fotos.');
}

/** Las fotos que llegan (en data URL), comprobadas: cada una con lo que se ve en ella y si es pública. */
export function comprobarFotos(raw: unknown): FotoNueva[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new Error('Elige alguna foto.');
  if (raw.length > MAX_PHOTOS_PER_UPLOAD) throw new Error(`Se pueden subir ${MAX_PHOTOS_PER_UPLOAD} fotos de una vez como mucho.`);
  return raw.map((foto): FotoNueva => {
    const alt = typeof foto?.alt === 'string' ? foto.alt.trim() : '';
    if (!alt) throw new Error('Describe cada foto: lo que se ve en ella, para quien no puede verla.');
    if (alt.length > MAX_RITUAL_PHOTO_ALT) {
      throw new Error(`La descripción de una foto no puede pasar de ${MAX_RITUAL_PHOTO_ALT} caracteres.`);
    }
    const imagen = leerDataUrl(foto.src);
    if (!imagen) throw new Error(FOTO_RITUAL.noValida);
    const comprobada = comprobarImagen(imagen.datos, FOTO_RITUAL);
    if ('error' in comprobada) throw new Error(comprobada.error);
    return { alt, public: foto.public === true, formato: comprobada.formato, datos: imagen.datos };
  });
}

/** Cada persona sube a un evento un número limitado de fotos. */
export function comprobarCupoDeFotos(yaSubidas: number, nuevas: number): void {
  if (yaSubidas + nuevas > MAX_PHOTOS_PER_PERSON) {
    throw new Error(`Cada persona puede subir ${MAX_PHOTOS_PER_PERSON} fotos a un evento como mucho (llevas ${yaSubidas}).`);
  }
}

/** La pública o privada solo la cambia quien la subió. */
export function comprobarCambioDeVisibilidad(foto: RitualPhotoDto, userId: string): void {
  if (foto.uploadedBy !== userId) throw new Error('Acceso denegado. Solo quien subió la foto puede cambiarla.');
}

/** La borra quien la subió, o quien organiza (narración y administración). */
export function puedeBorrarFoto(foto: RitualPhotoDto, userId: string, organiza: boolean): boolean {
  return foto.uploadedBy === userId || organiza;
}
