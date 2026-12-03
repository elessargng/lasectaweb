import type { RitualDto } from '../../../../dto/web/rituales/RitualDto';
import type { RitualInputDto } from '../../../../dto/web/rituales/RitualInputDto';
import type { NuevoRitualDto } from '../../../../dto/web/rituales/NuevoRitualDto';

/** Los rituales convocados en La Secta. */
export interface IRitualRepository {
  /**
   * Los que pueden caer en el intervalo [from, to): los que empiezan dentro, las
   * jornadas de varios días que empezaron antes y siguen abiertas, y las series
   * periódicas que ya empezaron y no han terminado.
   */
  listBetween(from: string, to: string): Promise<RitualDto[]>;
  /** Los que tienen alguna foto. */
  listWithPhotos(): Promise<RitualDto[]>;
  findById(id: string): Promise<RitualDto | undefined>;
  create(ritual: NuevoRitualDto): Promise<void>;
  update(id: string, input: RitualInputDto): Promise<void>;
  delete(id: string): Promise<void>;
}
