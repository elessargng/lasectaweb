/** Un rol (personaje) tal como lo da la API de Villacuervos. */
export interface RolVillacuervosDto {
  key: string;
  name: string;
  type: string;
  edition: string;
  ability: string;
  reminders: string | null;
  global_reminders: string | null;
  first_night: string | null;
  other_nights: string | null;
  first_night_order: number | null;
  other_nights_order: number | null;
  setup: boolean;
  special: string | null;
  image: string | null;
}
