import type { SkinDto } from './SkinDto';

/** Las skins que se pueden usar (las publicadas) y la de temporada que toca hoy, si hay. */
export interface CatalogoSkinsDto {
  skins: { id: string; nombre: string; descripcion?: string }[];
  temporada: SkinDto | null;
}
