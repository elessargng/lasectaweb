import type { IIconoPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IIconoPersonajeRepository';

/** Las copias locales de los iconos de los personajes (cómo se llaman, en iconos.ts). */
export class IconoPersonajeModel {
  constructor(private readonly iconos: IIconoPersonajeRepository) {}

  existe(archivo: string): boolean {
    return this.iconos.existe(archivo);
  }

  /** Lo guarda y devuelve su ruta pública. */
  guardar(archivo: string, datos: Buffer): string {
    return this.iconos.guardar(archivo, datos);
  }
}
