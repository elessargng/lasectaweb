import type { NuevaListaVillacuervosDto } from './NuevaListaVillacuervosDto';

/** Una partida nueva para publicar en Villacuervos. */
export interface NuevaPartidaPublicadaVillacuervosDto {
  name: string;
  date: string;
  text?: string | null;
  script_id?: number | null;
  link?: string | null;
  address?: string | null;
  rules_explanation?: boolean;
  roles_explanation?: boolean;
  multiple_lists?: boolean;
  difficulty?: number | null;
  age_limit?: number | null;
  public?: boolean;
  in_person?: boolean;
  lists: NuevaListaVillacuervosDto[];
}
