import { IdiomaRepository } from '../../../repositories/sqlite/botc/catalogo/IdiomaRepository';
import { TraduccionRepository } from '../../../repositories/sqlite/botc/catalogo/TraduccionRepository';
import type { IIdiomaRepository } from '../../../interfaces/repositories/botc/catalogo/IIdiomaRepository';
import type { ITraduccionRepository } from '../../../interfaces/repositories/botc/catalogo/ITraduccionRepository';
import type { IdiomaDto } from '../../../dto/botc/catalogo/IdiomaDto';
import type { TraduccionesDeIdiomaDto } from '../../../dto/botc/catalogo/TraduccionesDeIdiomaDto';
import { GENEROS, GENERO_POR_DEFECTO } from '../../../models/botc/catalogo/Genero';
import { IDIOMA_ORIGINAL } from '../../../models/botc/catalogo/Idioma';
import { TraduccionModel } from '../../../models/botc/catalogo/TraduccionModel';

/** Los idiomas en los que se pueden ver los personajes y sus traducciones (de la copia local). */
export class TraduccionService {
  private readonly traducciones: TraduccionModel;

  constructor(
    idiomas: IIdiomaRepository = new IdiomaRepository(),
    traducciones: ITraduccionRepository = new TraduccionRepository(),
  ) {
    this.traducciones = new TraduccionModel(idiomas, traducciones);
  }

  /** El original (English) y después los demás, por nombre. */
  async disponibles(): Promise<IdiomaDto[]> {
    return [IDIOMA_ORIGINAL, ...(await this.traducciones.idiomasTraducidos())];
  }

  /** Las traducciones de un idioma (ninguna para el original), en el género pedido (si no es uno de GENEROS, el de por defecto); null si no existe. */
  async deIdioma(id: string, generoPedido: unknown): Promise<TraduccionesDeIdiomaDto | null> {
    if (id === IDIOMA_ORIGINAL.id) return { idioma: IDIOMA_ORIGINAL, traducciones: [] };
    const idioma = await this.traducciones.idioma(id);
    if (!idioma) return null;
    const genero = GENEROS.find((g) => g === generoPedido) ?? GENERO_POR_DEFECTO;
    return { idioma, traducciones: await this.traducciones.deIdioma(id, genero) };
  }
}
