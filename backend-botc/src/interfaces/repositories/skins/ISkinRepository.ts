import type { DatosSkinDto } from '../../../dto/skins/DatosSkinDto';
import type { SkinGuardadaDto } from '../../../dto/skins/SkinGuardadaDto';

/**
 * Las skins de la sala de juego: las que vienen con el código (solo se leen) y las del
 * gestor (se leen y se escriben). Sus archivos sueltos, en IArchivoSkinRepository.
 */
export interface ISkinRepository {
  /** Todas, de los dos sitios. */
  listar(): Promise<SkinGuardadaDto[]>;
  /** null si no existe. */
  leer(id: string): Promise<SkinGuardadaDto | null>;
  /** Guarda lo que guarda una del gestor (la crea si no existe). */
  guardar(id: string, datos: DatosSkinDto): Promise<void>;
  /** Copia una entera (de cualquiera de los dos sitios, sin lo subido aparte) a una nueva del gestor. */
  copiar(origen: string, destino: string): Promise<void>;
  /** Borra una del gestor. false si no existía. */
  borrar(id: string): Promise<boolean>;
}
