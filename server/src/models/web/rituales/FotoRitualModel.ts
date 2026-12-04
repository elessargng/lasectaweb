import type { IRitualPhotoRepository } from '../../../interfaces/repositories/web/rituales/IRitualPhotoRepository';
import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import type { RitualPhotoDto } from '../../../dto/web/rituales/RitualPhotoDto';
import type { RitualPhotoEnDto } from '../../../dto/web/rituales/RitualPhotoEnDto';
import type { FormatoImagen } from '@lasecta/backend-comun/models/imagenes';

/** Cada evento guarda los archivos de sus fotos en su colección. */
export const coleccionDeFotos = (ritualId: string) => `rituales/${ritualId}`;

/** Las fotos de los eventos: sus datos (en la base de datos) y sus archivos (en las imágenes). */
export class FotoRitualModel {
  constructor(
    private readonly fotos: IRitualPhotoRepository,
    private readonly imagenes: IImagenRepository,
  ) {}

  /** Las fotos de cada uno de esos rituales (todas: quién puede verlas lo dice puedeVerFoto). */
  deRituales(ritualIds: string[]): Promise<Map<string, RitualPhotoDto[]>> {
    return this.fotos.listForRituals(ritualIds);
  }

  /** Una foto, con el ritual al que pertenece. */
  buscar(id: string): Promise<RitualPhotoEnDto | undefined> {
    return this.fotos.findById(id);
  }

  /** Cuántas fotos ha subido esa persona a ese evento. */
  subidasPor(ritualId: string, userId: string): Promise<number> {
    return this.fotos.countByUser(ritualId, userId);
  }

  /** Apunta las fotos, cuyos archivos ya están guardados (guardarArchivo). */
  guardar(ritualId: string, fotos: RitualPhotoDto[]): Promise<void> {
    return this.fotos.add(ritualId, fotos);
  }

  cambiarVisibilidad(id: string, publica: boolean): Promise<void> {
    return this.fotos.setPublic(id, publica);
  }

  /** La quita de la base de datos (el archivo, con borrarArchivo). */
  borrar(id: string): Promise<void> {
    return this.fotos.delete(id);
  }

  /** Guarda el archivo de una foto en la colección del evento y devuelve su ruta pública. */
  guardarArchivo(ritualId: string, formato: FormatoImagen, datos: Buffer): string {
    return this.imagenes.guardar(coleccionDeFotos(ritualId), formato, datos);
  }

  borrarArchivo(ritualId: string, src: string): void {
    this.imagenes.borrar(coleccionDeFotos(ritualId), src);
  }
}
