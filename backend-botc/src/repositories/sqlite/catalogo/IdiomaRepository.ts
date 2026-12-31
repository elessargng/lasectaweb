import { BaseBDRepository } from '../../BaseBDRepository';
import type { IIdiomaRepository } from '../../../interfaces/repositories/catalogo/IIdiomaRepository';
import type { IdiomaDto } from '../../../dto/catalogo/IdiomaDto';
import { IdiomaConsultas } from './IdiomaConsultas';
import { SincronizadoFilas, type FilaUltima } from './SincronizadoFilas';

/** Una fila de idiomas: tieneGeneros, en 0 o 1. */
type FilaIdioma = Omit<IdiomaDto, 'tieneGeneros'> & { tieneGeneros: number };
const aDto = (f: FilaIdioma): IdiomaDto => ({ ...f, tieneGeneros: !!f.tieneGeneros });

/** Los idiomas (paquetes de traducción) de los personajes (tabla idiomas). Solo guarda y lee. */
export class IdiomaRepository extends BaseBDRepository implements IIdiomaRepository {
  private readonly consultas = new IdiomaConsultas();
  private readonly sincronizado = new SincronizadoFilas();

  async listar(): Promise<IdiomaDto[]> {
    return (await this.todasDe<FilaIdioma>(this.consultas.todos())).map(aDto);
  }

  async buscar(id: string): Promise<IdiomaDto | undefined> {
    const fila = await this.unaDe<FilaIdioma>(this.consultas.uno(id));
    return fila ? aDto(fila) : undefined;
  }

  /**
   * Cuándo se sincronizó por última vez (el más reciente), o null si no hay
   * ninguno. Para forzar que se vuelva a sincronizar, se marcan todos como caducados.
   */
  async ultimaSincronizacion(): Promise<Date | null> {
    return this.sincronizado.fecha(await this.unaDe<FilaUltima>(this.consultas.ultimaSincronizacion()));
  }

  async guardar(idioma: IdiomaDto, sincronizadoEn: string): Promise<void> {
    await this.ejecutar(this.consultas.guardar(idioma, sincronizadoEn));
  }
}
