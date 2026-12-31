import { IdiomaRepository } from '../../repositories/sqlite/catalogo/IdiomaRepository';
import { TraduccionRepository } from '../../repositories/sqlite/catalogo/TraduccionRepository';
import type { IIdiomaRepository } from '../../interfaces/repositories/catalogo/IIdiomaRepository';
import type { ITraduccionRepository } from '../../interfaces/repositories/catalogo/ITraduccionRepository';
import type { IdiomaDto } from '../../dto/catalogo/IdiomaDto';
import type { TraduccionesDeIdiomaDto } from '../../dto/catalogo/TraduccionesDeIdiomaDto';
import { GENEROS, GENERO_POR_DEFECTO } from '../../models/catalogo/Genero';
import { IDIOMA_ORIGINAL } from '../../models/catalogo/Idioma';
import { TraduccionModel } from '../../models/catalogo/TraduccionModel';
import { VERSIONES_LA_SECTA } from '../../models/catalogo/versionesLaSecta';

/** Los idiomas en los que se pueden ver los personajes y sus traducciones (de la copia local). */
export class TraduccionService {
  private readonly traducciones: TraduccionModel;

  constructor(
    idiomas: IIdiomaRepository = new IdiomaRepository(),
    traducciones: ITraduccionRepository = new TraduccionRepository(),
  ) {
    this.traducciones = new TraduccionModel(idiomas, traducciones);
  }

  /** Las dos versiones de La Secta (español e inglés), en ese orden; el original no se ofrece. */
  async disponibles(): Promise<IdiomaDto[]> {
    return VERSIONES_LA_SECTA.map((v) => v.idioma);
  }

  /** Las traducciones de un idioma (ninguna para el original, que es lo que se ve si falta una), en el género pedido (si no es uno de GENEROS, el de por defecto); null si no existe. */
  async deIdioma(id: string, generoPedido: unknown): Promise<TraduccionesDeIdiomaDto | null> {
    if (id === IDIOMA_ORIGINAL.id) return { idioma: IDIOMA_ORIGINAL, traducciones: [] };
    const idioma = await this.traducciones.idioma(id);
    if (!idioma) return null;
    const genero = GENEROS.find((g) => g === generoPedido) ?? GENERO_POR_DEFECTO;
    return { idioma, traducciones: await this.traducciones.deIdioma(id, genero) };
  }
}
