import fs from 'fs';
import path from 'path';
import { carpetaBiblioteca } from '@lasecta/backend-comun/config/uploads';
import type { IArchivoBibliotecaRepository } from '../../../../interfaces/repositories/web/biblioteca/IArchivoBibliotecaRepository';

/** Los archivos de La Biblioteca, en su carpeta del disco (LIBRARY_STORAGE_PATH). */
export class ArchivoBibliotecaDiscoRepository implements IArchivoBibliotecaRepository {
  constructor(private readonly carpeta: string = carpetaBiblioteca()) {}

  buscar(nombre: string): string | null {
    const ruta = path.join(this.carpeta, nombre);
    return fs.existsSync(ruta) ? ruta : null;
  }

  borrar(nombre: string): void {
    const ruta = path.join(this.carpeta, nombre);
    if (fs.existsSync(ruta)) fs.unlinkSync(ruta);
  }
}
