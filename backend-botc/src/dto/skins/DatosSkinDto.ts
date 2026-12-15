import type { DefinicionSkinDto } from './DefinicionSkinDto';

/**
 * Lo que guarda una skin, tal cual: su nombre, de quién hereda, si está publicada y lo
 * que cambia, con las rutas de sus archivos relativas a su carpeta. Llega sin comprobar:
 * lo valida models/skins/skins.ts (validarSkin).
 */
export interface DatosSkinDto extends DefinicionSkinDto {
  nombre?: string;
  /** El id de la skin de la que hereda (sin él, de la de serie). */
  hereda?: string | null;
  publicada?: boolean;
}
