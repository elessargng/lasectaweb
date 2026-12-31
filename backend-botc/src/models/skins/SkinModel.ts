import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import type { IArchivoSkinRepository } from '../../interfaces/repositories/skins/IArchivoSkinRepository';
import type { DatosSkinDto } from '../../dto/skins/DatosSkinDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';

/** Las skins de la sala de juego, como están guardadas (lo que significan, en skins.ts). */
export class SkinModel {
  constructor(
    private readonly skins: ISkinRepository,
    private readonly archivos: IArchivoSkinRepository,
  ) {}

  /** Todas, de los dos sitios. */
  todas(): Promise<SkinGuardadaDto[]> {
    return this.skins.listar();
  }

  buscar(id: string): Promise<SkinGuardadaDto | null> {
    return this.skins.leer(id);
  }

  guardar(id: string, datos: DatosSkinDto): Promise<void> {
    return this.skins.guardar(id, datos);
  }

  /** Un archivo subido, aparte hasta que se guarde la skin: su ruta. */
  subir(id: string, datos: Buffer, extension: string): Promise<string> {
    return this.archivos.subir(id, datos, extension);
  }

  moverArchivo(id: string, de: string, a: string): Promise<void> {
    return this.archivos.moverArchivo(id, de, a);
  }

  borrarArchivo(id: string, ruta: string): Promise<void> {
    return this.archivos.borrarArchivo(id, ruta);
  }

  copiar(origen: string, destino: string): Promise<void> {
    return this.skins.copiar(origen, destino);
  }

  /** false si no existía. */
  borrar(id: string): Promise<boolean> {
    return this.skins.borrar(id);
  }
}
