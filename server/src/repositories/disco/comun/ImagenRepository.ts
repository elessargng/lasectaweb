import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { carpetaUploads, RUTA_UPLOADS } from '../../../config/uploads';
import type { IImagenRepository } from '../../../interfaces/repositories/comun/IImagenRepository';

/** El nombre que se le da a cada imagen guardada: un UUID con su extensión. */
const NOMBRE = /^[0-9a-f-]{36}\.[a-z0-9]+$/;

/** El nombre de archivo de una ruta pública de esa colección, o null si no es de ella. */
function nombreEn(rutaBase: string, coleccion: string, ruta: string): string | null {
  const prefijo = `${rutaBase}/${coleccion}/`;
  if (!ruta.startsWith(prefijo)) return null;
  const nombre = ruta.slice(prefijo.length);
  return NOMBRE.test(nombre) ? nombre : null;
}

/** Imágenes en una carpeta del disco (UPLOAD_DIR), servidas con una ruta pública (/uploads/…). */
export class ImagenDiscoRepository implements IImagenRepository {
  constructor(
    private readonly carpeta: string = carpetaUploads(),
    private readonly rutaBase: string = RUTA_UPLOADS,
  ) {}

  guardar(coleccion: string, extension: string, datos: Buffer): string {
    const destino = path.join(this.carpeta, coleccion);
    fs.mkdirSync(destino, { recursive: true });
    const nombre = `${randomUUID()}.${extension}`;
    fs.writeFileSync(path.join(destino, nombre), datos);
    return `${this.rutaBase}/${coleccion}/${nombre}`;
  }

  existe(coleccion: string, ruta: string): boolean {
    const nombre = nombreEn(this.rutaBase, coleccion, ruta);
    return !!nombre && fs.existsSync(path.join(this.carpeta, coleccion, nombre));
  }

  borrar(coleccion: string, ruta: string): void {
    const nombre = nombreEn(this.rutaBase, coleccion, ruta);
    if (nombre) fs.rmSync(path.join(this.carpeta, coleccion, nombre), { force: true });
  }
}

/** Imágenes en memoria (para los tests): solo se apunta su ruta. */
export class MemoriaImagenRepository implements IImagenRepository {
  private readonly guardadas = new Set<string>();

  constructor(private readonly rutaBase = '/uploads') {}

  guardar(coleccion: string, extension: string): string {
    const ruta = `${this.rutaBase}/${coleccion}/${randomUUID()}.${extension}`;
    this.guardadas.add(ruta);
    return ruta;
  }

  existe(coleccion: string, ruta: string): boolean {
    return nombreEn(this.rutaBase, coleccion, ruta) !== null && this.guardadas.has(ruta);
  }

  borrar(coleccion: string, ruta: string): void {
    if (nombreEn(this.rutaBase, coleccion, ruta) !== null) this.guardadas.delete(ruta);
  }
}
