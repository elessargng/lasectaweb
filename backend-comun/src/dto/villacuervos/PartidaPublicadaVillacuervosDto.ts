import type { ListaVillacuervosDto } from './ListaVillacuervosDto';

/** Una partida publicada en Villacuervos. */
export interface PartidaPublicadaVillacuervosDto {
  id: number;
  name: string;
  slug: string;
  date: string;
  script_name: string | null;
  in_person: boolean;
  lists: ListaVillacuervosDto[];
}
