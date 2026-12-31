import type { CatalogoSkinsDto } from '../../dto/skins/CatalogoSkinsDto';
import type { SkinDto } from '../../dto/skins/SkinDto';
import { esIdSkin, SKIN_DE_SERIE, skinDeTemporada } from '../../models/skins/skins';
import { SkinsLeidas, type Leida } from './SkinsLeidas';

/**
 * Las skins publicadas, como las ve la sala de juego: el catálogo para elegir, una
 * de ellas y la de temporada que toca hoy (clase común: la usan SkinService, para la
 * API, y la sala de juego, para la skin que pone el narrador y la de estreno).
 */
export class CatalogoSkins {
  constructor(
    private readonly lectura: SkinsLeidas = new SkinsLeidas(),
    private readonly hoy: () => Date = () => new Date(),
  ) {}

  /** Las publicadas (para elegir) y la de temporada que toca hoy, entera. */
  async catalogo(): Promise<CatalogoSkinsDto> {
    const todas = await this.lectura.leidas();
    const publicadas = this.publicadas(todas);
    const serie = todas.get(SKIN_DE_SERIE);
    return {
      skins: publicadas.map((s) => ({ id: s.id, nombre: s.nombre, ...(s.definicion.descripcion ? { descripcion: s.definicion.descripcion } : {}) })),
      temporada: skinDeTemporada(publicadas, this.hoy()),
      deSerie: serie ? this.lectura.conRutas(serie) : {},
    };
  }

  /** Una publicada, como la ve la sala (null si no existe, no está publicada o no vale). */
  async publicada(id: string): Promise<SkinDto | null> {
    if (!esIdSkin(id)) return null;
    const skin = this.lectura.paraLaSala(id, await this.lectura.leidas());
    return skin?.publicada ? skin : null;
  }

  /** La de temporada que toca hoy (con ella se estrena cada sala), o null si no hay. */
  async deTemporada(): Promise<SkinDto | null> {
    return (await this.catalogo()).temporada;
  }

  /** Las publicadas que valen, por nombre. */
  private publicadas(todas: Map<string, Leida>): SkinDto[] {
    return [...todas.keys()]
      .map((id) => this.lectura.paraLaSala(id, todas))
      .filter((s): s is SkinDto => s !== null && s.publicada)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }
}
