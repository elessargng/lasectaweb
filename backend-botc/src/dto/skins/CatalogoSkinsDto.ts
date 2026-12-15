import type { DefinicionSkinDto } from './DefinicionSkinDto';
import type { SkinDto } from './SkinDto';

/**
 * Las skins que se pueden usar (las publicadas), la de temporada que toca hoy, si hay, y
 * la de serie: lo que se ve donde una skin no cambia nada (con las rutas públicas de sus archivos).
 */
export interface CatalogoSkinsDto {
  skins: { id: string; nombre: string; descripcion?: string }[];
  temporada: SkinDto | null;
  deSerie: DefinicionSkinDto;
}
