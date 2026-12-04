import type { ReglaImagen } from '@lasecta/backend-comun/models/imagenes';
import type { RitualPhotoDto } from '../../../dto/web/rituales/RitualPhotoDto';

export type RitualType = 'partida_online' | 'partida_presencial' | 'jornada';
export type RitualManager = 'secta' | 'villacuervos';
export type RitualStatus = 'programado' | 'cancelado';

export const RITUAL_TYPES: RitualType[] = ['partida_online', 'partida_presencial', 'jornada'];
export const RITUAL_MANAGERS: RitualManager[] = ['secta', 'villacuervos'];
export const RITUAL_STATUSES: RitualStatus[] = ['programado', 'cancelado'];

/**
 * Qué significa apuntarse: en las partidas online de La Secta, inscribirse
 * (cuenta el orden, frente a las plazas); en las presenciales y los eventos,
 * solo avisar de que se piensa ir, sin orden ni prioridad.
 */
export type RitualAttendanceMode = 'inscripcion' | 'intencion';

/** Si alguien (o nadie, sin sesión) puede ver una foto: las públicas, todos; las privadas, quien la subió. */
export function puedeVerFoto(foto: RitualPhotoDto, userId?: string): boolean {
  return foto.public || (!!userId && foto.uploadedBy === userId);
}

export const MAX_RECURRENCE_DAYS = 365;
export const MAX_RECURRENCE_MONTHS = 12;

/** Cuántas fotos se suben de una vez. */
export const MAX_PHOTOS_PER_UPLOAD = 8;
/** Cuántas fotos puede subir cada persona a un evento. */
export const MAX_PHOTOS_PER_PERSON = 40;
/** Lo que puede ocupar la descripción de cada foto. */
export const MAX_RITUAL_PHOTO_ALT = 300;

/**
 * Las fotos de un evento: imágenes de verdad (nunca SVG). El cliente las manda ya
 * reducidas (1600 px, JPEG), así que sobra margen.
 */
export const FOTO_RITUAL: ReglaImagen = {
  maximos: { jpg: 3 * 1024 * 1024, png: 3 * 1024 * 1024, webp: 3 * 1024 * 1024, gif: 3 * 1024 * 1024 },
  noValida: 'Alguna foto no es válida (JPEG, PNG, WebP o GIF).',
  demasiadoGrande: 'Alguna foto es demasiado grande (máximo 3 MB).',
};
