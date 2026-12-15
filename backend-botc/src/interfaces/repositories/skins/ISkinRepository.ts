import type { DatosSkinDto } from '../../../dto/skins/DatosSkinDto';
import type { SkinGuardadaDto } from '../../../dto/skins/SkinGuardadaDto';

/**
 * Las skins de la sala de juego: las que vienen con el código (solo se leen) y las del
 * gestor (se leen y se escriben). Las rutas de sus archivos son relativas a cada skin (con «/»).
 */
export interface ISkinRepository {
  /** Todas, de los dos sitios. */
  listar(): Promise<SkinGuardadaDto[]>;
  /** null si no existe. */
  leer(id: string): Promise<SkinGuardadaDto | null>;
  /** Guarda lo que guarda una del gestor (la crea si no existe). */
  guardar(id: string, datos: DatosSkinDto): Promise<void>;
  /** Guarda un archivo subido para una del gestor, aparte hasta que se guarde la skin: su ruta. */
  subir(id: string, datos: Buffer, extension: string): Promise<string>;
  /** Cambia de nombre (o de carpeta) un archivo de una del gestor. */
  moverArchivo(id: string, de: string, a: string): Promise<void>;
  /** Borra un archivo de una del gestor. */
  borrarArchivo(id: string, ruta: string): Promise<void>;
  /** Copia una entera (de cualquiera de los dos sitios, sin lo subido aparte) a una nueva del gestor. */
  copiar(origen: string, destino: string): Promise<void>;
  /** Borra una del gestor. false si no existía. */
  borrar(id: string): Promise<boolean>;
}
