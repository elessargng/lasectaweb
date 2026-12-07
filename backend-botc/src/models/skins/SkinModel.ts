import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import type { CarpetaSkinDto } from '../../dto/skins/CarpetaSkinDto';

/** Las carpetas de las skins de la sala de juego (lo que significan, en skins.ts). */
export class SkinModel {
  constructor(private readonly skins: ISkinRepository) {}

  /** Todas, de los dos sitios. */
  todas(): Promise<CarpetaSkinDto[]> {
    return this.skins.listar();
  }

  buscar(id: string): Promise<CarpetaSkinDto | null> {
    return this.skins.leer(id);
  }

  guardarYml(id: string, texto: string): Promise<void> {
    return this.skins.guardarYml(id, texto);
  }

  guardarArchivo(id: string, ruta: string, datos: Buffer): Promise<void> {
    return this.skins.guardarArchivo(id, ruta, datos);
  }

  moverArchivo(id: string, de: string, a: string): Promise<void> {
    return this.skins.moverArchivo(id, de, a);
  }

  borrarArchivo(id: string, ruta: string): Promise<void> {
    return this.skins.borrarArchivo(id, ruta);
  }

  copiar(origen: string, destino: string): Promise<void> {
    return this.skins.copiar(origen, destino);
  }

  /** false si no existía. */
  borrar(id: string): Promise<boolean> {
    return this.skins.borrar(id);
  }
}
