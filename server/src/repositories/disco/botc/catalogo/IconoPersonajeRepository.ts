import fs from 'fs';
import path from 'path';
import { leerConfigPersonajes } from '../../../../config/personajes';
import type { IIconoPersonajeRepository } from '../../../../interfaces/repositories/botc/catalogo/IIconoPersonajeRepository';

/** Los iconos de los personajes en una carpeta del disco, servidos con una ruta pública (/uploads/…). */
export class IconoPersonajeDiscoRepository implements IIconoPersonajeRepository {
  constructor(
    private carpeta: string = leerConfigPersonajes().carpetaIconos,
    private rutaBase: string = leerConfigPersonajes().rutaPublicaIconos,
  ) {}

  existe(archivo: string): boolean {
    return fs.existsSync(path.join(this.carpeta, archivo));
  }

  guardar(archivo: string, datos: Buffer): string {
    fs.mkdirSync(this.carpeta, { recursive: true });
    fs.writeFileSync(path.join(this.carpeta, archivo), datos);
    return this.rutaPublica(archivo);
  }

  private rutaPublica(archivo: string): string {
    return `${this.rutaBase}/${archivo}`;
  }
}
