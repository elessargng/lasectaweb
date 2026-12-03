import type { IdiomaDto } from '../../../../dto/botc/catalogo/IdiomaDto';

/** Los idiomas (paquetes de traducción) de los personajes. Solo guarda y lee. */
export interface IIdiomaRepository {
  /** Por nombre. */
  listar(): Promise<IdiomaDto[]>;
  buscar(id: string): Promise<IdiomaDto | undefined>;
  /** Cuándo se sincronizó por última vez (el más reciente), o null si no hay ninguno. */
  ultimaSincronizacion(): Promise<Date | null>;
  /** Lo guarda, o lo actualiza si ya existe. */
  guardar(idioma: IdiomaDto, sincronizadoEn: string): Promise<void>;
}
