import type { RitualInputDto } from './RitualInputDto';
import type { PartidaVillacuervosDto } from './PartidaVillacuervosDto';

/** Un ritual que se convoca: lo que se da, quién lo convoca y, si se publicó también allí, su partida de Villacuervos. */
export interface NuevoRitualDto extends RitualInputDto {
  id: string;
  createdBy: string;
  villacuervos?: PartidaVillacuervosDto;
}
