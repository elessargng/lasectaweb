import type { DefinicionSkinDto } from './DefinicionSkinDto';

/**
 * Una skin para el gestor: lo suyo y lo que hereda, por separado (con las rutas públicas
 * de los archivos), de quién sale cada valor heredado y si se puede cambiar.
 */
export interface SkinGestionDto {
  id: string;
  nombre: string;
  publicada: boolean;
  actualizadaEn: string;
  /** repo: viene con el código (no se cambia: se clona o se versiona); local: del gestor. */
  origen: 'repo' | 'local';
  editable: boolean;
  /** De quién hereda (null: de nadie, la de serie). */
  hereda: string | null;
  /** Las que heredan de ella (mientras las haya, no se puede borrar). */
  hijas: string[];
  /** Lo que pone ella. */
  propia: DefinicionSkinDto;
  /** Lo que hereda (de la de serie hasta su madre). */
  heredada: DefinicionSkinDto;
  /** De qué skin (su id) sale cada valor heredado: clave con puntos, como «plaza.ciudad.sol». */
  procedencia: Record<string, string>;
  /** Si su skin.yml o su herencia no valen, por qué (y no sale en la sala). */
  error?: string;
}
