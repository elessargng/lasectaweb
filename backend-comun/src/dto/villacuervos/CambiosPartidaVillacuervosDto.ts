/** Lo que se cambia de una partida publicada en Villacuervos. */
export interface CambiosPartidaVillacuervosDto {
  name?: string | null;
  date?: string | null;
  text?: string | null;
  script_id?: number | null;
  link?: string | null;
  address?: string | null;
  rules_explanation?: boolean | null;
  roles_explanation?: boolean | null;
  multiple_lists?: boolean | null;
  difficulty?: number | null;
  age_limit?: number | null;
  public?: boolean | null;
  in_person?: boolean | null;
}
