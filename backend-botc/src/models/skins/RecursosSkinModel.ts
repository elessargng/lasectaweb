import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import type { FormatoArchivo } from '@lasecta/backend-comun/models/archivos';
import { COLECCION_SKINS } from './skins';

/** Los archivos de las skins (imágenes, vídeos, sonidos, fuentes), en su colección de las subidas. */
export class RecursosSkinModel {
  constructor(private readonly archivos: IImagenRepository) {}

  /** Lo guarda con un nombre nuevo: su ruta pública. Llega ya comprobado. */
  guardar(formato: FormatoArchivo, datos: Buffer): string {
    return this.archivos.guardar(COLECCION_SKINS, formato, datos);
  }

  /** Si no es de las skins, nada. */
  borrar(ruta: string): void {
    this.archivos.borrar(COLECCION_SKINS, ruta);
  }
}
